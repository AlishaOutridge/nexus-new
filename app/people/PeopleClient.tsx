'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import AppFrame from '@/components/AppFrame'
import Avatar from '@/components/Avatar'
import Pill from '@/components/Pill'
import CSVImport from '@/components/CSVImport'
import { tagPalette } from '@/lib/design'
import type { Contact } from '@/lib/types'

const SUGGESTIONS = [
  'VCs at last event',
  'AI or fintech operators',
  'Haven’t seen lately',
]

export default function PeopleClient({ contacts }: { contacts: Contact[] }) {
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState('')
  const [showImport, setShowImport] = useState(false)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return contacts
    return contacts.filter(c =>
      (c.name || '').toLowerCase().includes(q) ||
      (c.company || '').toLowerCase().includes(q) ||
      (c.title || '').toLowerCase().includes(q) ||
      (c.tag || '').toLowerCase().includes(q)
    )
  }, [contacts, search])

  function runQuery(q: string) {
    const trimmed = q.trim()
    if (!trimmed) return
    router.push(`/query?q=${encodeURIComponent(trimmed)}`)
  }

  if (showImport) {
    return (
      <AppFrame showNav={false}>
        <div className="pt-4">
          <button
            onClick={() => setShowImport(false)}
            className="px-5 text-[15px] text-ink-soft"
          >
            ← People
          </button>
          <CSVImport onDone={() => { setShowImport(false); router.refresh() }} />
        </div>
      </AppFrame>
    )
  }

  return (
    <AppFrame>
      <div className="px-5 pt-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-[24px] font-semibold leading-tight">People</h1>
            <p className="text-[13px] text-ink-mute mt-0.5">{contacts.length} contacts</p>
          </div>
          <button
            onClick={() => alert('Manual add coming soon — use CSV import for now.')}
            className="px-4 h-9 bg-ink text-white rounded-full text-[13px] font-medium"
          >
            + Add
          </button>
        </div>

        <button
          onClick={() => setShowImport(true)}
          className="mt-4 px-4 h-8 bg-blue-bg text-blue rounded-full text-[12px] font-medium"
        >
          Import CSV
        </button>

        <div className="mt-6 rounded-2xl border border-border bg-white p-4">
          <p className="text-[10px] tracking-wider text-ink-mute font-semibold uppercase">Ask your network</p>
          <form
            onSubmit={e => { e.preventDefault(); runQuery(query) }}
            className="mt-2 flex gap-2"
          >
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="VCs in NYC I haven’t seen in 3 months…"
              className="flex-1 h-10 px-3 border border-border rounded-xl text-[14px] focus:outline-none focus:border-ink"
            />
            <button
              type="submit"
              className="px-4 h-10 bg-ink text-white rounded-xl text-[14px] font-medium"
            >
              Go
            </button>
          </form>
          <div className="mt-3 flex flex-wrap gap-2">
            {SUGGESTIONS.map(s => (
              <button
                key={s}
                onClick={() => runQuery(s)}
                className="px-3 h-7 bg-surface text-ink-soft rounded-full text-[12px]"
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4">
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search"
            className="w-full h-10 px-3 bg-surface rounded-xl text-[14px] focus:outline-none focus:bg-white focus:border focus:border-border"
          />
        </div>
      </div>

      <ul className="mt-4">
        {filtered.map(c => (
          <li key={c.id}>
            <Link
              href={`/people/${c.id}`}
              className="flex items-center gap-3 px-5 py-3 border-b border-border"
            >
              <Avatar name={c.name} size="md" />
              <div className="flex-1 min-w-0">
                <p className="text-[15px] font-medium truncate leading-snug">{c.name}</p>
                <p className="text-[13px] text-ink-mute truncate">
                  {[c.title, c.company].filter(Boolean).join(' · ') || '—'}
                </p>
              </div>
              {c.tag && <Pill palette={tagPalette(c.tag)}>{c.tag}</Pill>}
              <span className="text-ink-mute text-lg leading-none">›</span>
            </Link>
          </li>
        ))}
        {filtered.length === 0 && (
          <li className="px-5 py-12 text-center text-sm text-ink-mute">
            No matches.
          </li>
        )}
      </ul>
    </AppFrame>
  )
}
