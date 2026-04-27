'use client'

import { useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

type RawRow = Record<string, string>
type ParsedContact = {
  name: string
  work_email?: string
  personal_email?: string
  phone?: string
  company?: string
  title?: string
  source?: string
}

type Format = 'linkedin' | 'standard' | 'guest'

function splitCSVLine(line: string): string[] {
  const out: string[] = []
  let cur = ''
  let inQ = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '"') {
      if (inQ && line[i + 1] === '"') { cur += '"'; i++ } else { inQ = !inQ }
    } else if (ch === ',' && !inQ) {
      out.push(cur); cur = ''
    } else {
      cur += ch
    }
  }
  out.push(cur)
  return out.map(s => s.trim().replace(/^"|"$/g, ''))
}

function parseCSV(text: string): { headers: string[]; rows: RawRow[] } {
  const lines = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n').filter(l => l.length)
  if (!lines.length) return { headers: [], rows: [] }

  // LinkedIn CSV has a notes block at the top. Skip to the first row with >=2 commas.
  let headerIdx = 0
  for (let i = 0; i < Math.min(10, lines.length); i++) {
    const cells = splitCSVLine(lines[i]).filter(c => c.length)
    if (cells.length >= 2) { headerIdx = i; break }
  }
  const headers = splitCSVLine(lines[headerIdx])
  const rows: RawRow[] = []
  for (let i = headerIdx + 1; i < lines.length; i++) {
    const cells = splitCSVLine(lines[i])
    const row: RawRow = {}
    headers.forEach((h, idx) => { row[h.toLowerCase()] = cells[idx] ?? '' })
    if (Object.values(row).some(v => v && v.trim())) rows.push(row)
  }
  return { headers: headers.map(h => h.toLowerCase()), rows }
}

function detectFormat(headers: string[]): Format {
  const has = (...keys: string[]) => keys.every(k => headers.includes(k))
  if (has('first name', 'last name')) return 'linkedin'
  if (headers.includes('name') && (headers.includes('email') || headers.includes('company'))) return 'standard'
  return 'guest'
}

function normalize(rows: RawRow[], format: Format): ParsedContact[] {
  const out: ParsedContact[] = []
  for (const r of rows) {
    if (format === 'linkedin') {
      const name = [r['first name'], r['last name']].filter(Boolean).join(' ').trim()
      if (!name) continue
      out.push({
        name,
        work_email: r['email address'] || undefined,
        company: r['company'] || undefined,
        title: r['position'] || undefined,
        source: 'LinkedIn',
      })
    } else if (format === 'standard') {
      const name = (r['name'] || r['full name'] || '').trim()
      if (!name) continue
      out.push({
        name,
        work_email: r['email'] || r['email address'] || undefined,
        phone: r['phone'] || undefined,
        company: r['company'] || undefined,
        title: r['title'] || r['role'] || r['position'] || undefined,
        source: 'CSV',
      })
    } else {
      const name = (r['guest name'] || r['name'] || r['full name'] || Object.values(r)[0] || '').trim()
      if (!name) continue
      out.push({ name, source: 'Guest list' })
    }
  }
  return out
}

export default function CSVImport({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState<'upload' | 'preview' | 'importing' | 'done'>('upload')
  const [format, setFormat] = useState<Format>('standard')
  const [fileName, setFileName] = useState('')
  const [contacts, setContacts] = useState<ParsedContact[]>([])
  const [imported, setImported] = useState(0)
  const [error, setError] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const supabase = createClient()

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setFileName(file.name)
    setError('')
    const reader = new FileReader()
    reader.onload = (ev) => {
      const text = String(ev.target?.result ?? '')
      const { headers, rows } = parseCSV(text)
      if (!rows.length) {
        setError('This CSV has no rows we can read.')
        return
      }
      const f = detectFormat(headers)
      const list = normalize(rows, f)
      if (!list.length) {
        setError("We couldn't find any contacts in this file.")
        return
      }
      setFormat(f)
      setContacts(list)
      setStep('preview')
    }
    reader.readAsText(file)
  }

  async function doImport() {
    setStep('importing')
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setError('Not signed in.'); setStep('preview'); return }

    // Pull existing to dedupe locally (RLS scopes to this user)
    const { data: existing } = await supabase
      .from('contacts')
      .select('id,name,company,work_email,personal_email')
    const keyOf = (c: { name?: string | null; company?: string | null; work_email?: string | null; personal_email?: string | null }) => {
      const email = (c.work_email || c.personal_email || '').toLowerCase().trim()
      if (email) return 'e:' + email
      return 'nc:' + (c.name || '').toLowerCase().trim() + '|' + (c.company || '').toLowerCase().trim()
    }
    const seen = new Set<string>((existing ?? []).map(keyOf))

    const toInsert = contacts
      .filter(c => {
        const k = keyOf(c)
        if (seen.has(k)) return false
        seen.add(k)
        return true
      })
      .map(c => ({
        user_id: user.id,
        name: c.name,
        work_email: c.work_email ?? null,
        personal_email: c.personal_email ?? null,
        phone: c.phone ?? null,
        company: c.company ?? null,
        title: c.title ?? null,
        source: c.source ?? null,
      }))

    // Batch insert in chunks of 200 to stay well under any row limits
    let total = 0
    for (let i = 0; i < toInsert.length; i += 200) {
      const batch = toInsert.slice(i, i + 200)
      const { error } = await supabase.from('contacts').insert(batch)
      if (error) { setError(error.message); setStep('preview'); return }
      total += batch.length
    }
    setImported(total)
    setStep('done')
  }

  const formatLabel =
    format === 'linkedin' ? 'LinkedIn export' :
    format === 'standard' ? 'Contact list' : 'Guest list (names only)'

  return (
    <div className="px-5 py-6">
      {step === 'upload' && (
        <>
          <h2 className="text-[17px] font-semibold mb-1">Import contacts</h2>
          <p className="text-sm text-ink-soft mb-5">LinkedIn exports, contact lists, or guest names — we&apos;ll figure it out.</p>
          {error && <p className="text-sm text-red mb-4">{error}</p>}
          <button
            onClick={() => fileRef.current?.click()}
            className="w-full border border-dashed border-border rounded-2xl p-10 text-center hover:border-ink-mute transition"
          >
            <p className="text-sm font-medium">Choose a CSV file</p>
            <p className="text-xs text-ink-mute mt-1">.csv up to 10MB</p>
          </button>
          <input ref={fileRef} type="file" accept=".csv,text/csv" onChange={handleFile} className="hidden" />
          <button onClick={onDone} className="mt-4 text-sm text-ink-mute w-full text-center">Cancel</button>
        </>
      )}

      {step === 'preview' && (
        <>
          <h2 className="text-[17px] font-semibold mb-1">Preview</h2>
          <p className="text-sm text-ink-soft mb-4">
            <span className="font-medium text-ink">{contacts.length}</span> contacts · detected as {formatLabel}
          </p>
          <p className="text-xs text-ink-mute mb-4 truncate">{fileName}</p>

          <div className="space-y-1 mb-5 border border-border rounded-xl overflow-hidden">
            {contacts.slice(0, 5).map((c, i) => (
              <div key={i} className="flex items-center gap-3 p-3 border-b border-border last:border-b-0">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{c.name}</p>
                  <p className="text-xs text-ink-mute truncate">
                    {[c.title, c.company].filter(Boolean).join(' · ') || c.work_email || '—'}
                  </p>
                </div>
              </div>
            ))}
            {contacts.length > 5 && (
              <div className="p-3 text-center text-xs text-ink-mute">
                + {contacts.length - 5} more
              </div>
            )}
          </div>

          {error && <p className="text-sm text-red mb-3">{error}</p>}

          <button
            onClick={doImport}
            className="w-full py-3 bg-ink text-white text-sm rounded-full font-medium mb-2"
          >
            Import {contacts.length} contacts
          </button>
          <button onClick={() => { setStep('upload'); setContacts([]); setError('') }} className="w-full py-2 text-sm text-ink-mute">
            Choose a different file
          </button>
        </>
      )}

      {step === 'importing' && (
        <div className="py-20 text-center text-sm text-ink-soft">Importing {contacts.length} contacts…</div>
      )}

      {step === 'done' && (
        <div className="py-12 text-center">
          <p className="text-2xl font-semibold mb-2">{imported} added</p>
          <p className="text-sm text-ink-soft mb-8">
            {contacts.length - imported > 0
              ? `${contacts.length - imported} skipped as duplicates.`
              : 'No duplicates.'}
          </p>
          <button onClick={onDone} className="px-5 py-3 bg-ink text-white text-sm rounded-full font-medium">
            View contacts
          </button>
        </div>
      )}
    </div>
  )
}
