'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import AppFrame from '@/components/AppFrame'
import Avatar from '@/components/Avatar'
import Pill from '@/components/Pill'
import BackHeader from '@/components/BackHeader'
import { createClient } from '@/lib/supabase/client'
import { tagPalette } from '@/lib/design'
import type { Contact, Event } from '@/lib/types'

type Match = {
  contactIds: string[]
  strong?: string[]
}

export default function QueryClient({
  initialQuery,
  events,
  userId,
}: {
  initialQuery: string
  events: Event[]
  userId: string
}) {
  const router = useRouter()
  const supabase = createClient()

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [matchedIds, setMatchedIds] = useState<string[]>([])
  const [strongIds, setStrongIds] = useState<Set<string>>(new Set())
  const [contacts, setContacts] = useState<Contact[]>([])
  const [saveOpen, setSaveOpen] = useState(false)

  useEffect(() => {
    if (!initialQuery.trim()) return
    let cancelled = false
    async function run() {
      setLoading(true)
      setError('')
      try {
        const res = await fetch('/api/query', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ query: initialQuery, userId }),
        })
        const json = await res.json()
        if (!res.ok) throw new Error(json?.error || 'Query failed')
        const match: Match = json
        if (cancelled) return
        setMatchedIds(match.contactIds || [])
        setStrongIds(new Set(match.strong || []))

        if (match.contactIds?.length) {
          const { data } = await supabase
            .from('contacts')
            .select('*')
            .in('id', match.contactIds)
          if (!cancelled) setContacts((data ?? []) as Contact[])
        } else {
          setContacts([])
        }
      } catch (e) {
        if (!cancelled) setError((e as Error).message)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    run()
    return () => { cancelled = true }
  }, [initialQuery, supabase, userId])

  const ordered = useMemo(() => {
    const byId = new Map(contacts.map(c => [c.id, c]))
    return matchedIds.map(id => byId.get(id)).filter(Boolean) as Contact[]
  }, [contacts, matchedIds])

  return (
    <AppFrame>
      <BackHeader
        back="/people"
        backLabel="People"
        action={
          ordered.length > 0 ? (
            <button
              onClick={() => setSaveOpen(true)}
              className="text-[14px] text-ink font-medium"
            >
              Save as event list
            </button>
          ) : null
        }
      />

      <div className="px-5 pt-2">
        <p className="text-[13px] text-ink-mute">Query</p>
        <p className="text-[15px] text-ink leading-snug mt-0.5">{initialQuery}</p>

        <div className="mt-4">
          {loading && <p className="text-sm text-ink-mute">Thinking…</p>}
          {error && <p className="text-sm text-red">{error}</p>}
          {!loading && !error && (
            <h2 className="text-[22px] font-semibold">
              {ordered.length} {ordered.length === 1 ? 'person' : 'people'} match
            </h2>
          )}
        </div>
      </div>

      <ul className="mt-3">
        {ordered.map(c => (
          <li key={c.id} className="flex items-center gap-3 px-5 py-3 border-b border-border">
            <Avatar name={c.name} size="md" />
            <div className="flex-1 min-w-0">
              <p className="text-[15px] font-medium truncate">{c.name}</p>
              <p className="text-[13px] text-ink-mute truncate">
                {[c.title, c.company].filter(Boolean).join(' · ') || '—'}
              </p>
            </div>
            {strongIds.has(c.id) ? (
              <Pill palette="green">strong match</Pill>
            ) : (
              <Pill palette="blue">match</Pill>
            )}
            {c.tag && <Pill palette={tagPalette(c.tag)}>{c.tag}</Pill>}
          </li>
        ))}
      </ul>

      {saveOpen && (
        <SaveAsEventList
          events={events}
          contactIds={matchedIds}
          onClose={() => setSaveOpen(false)}
          onDone={(eventId) => router.push(`/events/${eventId}`)}
          userId={userId}
        />
      )}
    </AppFrame>
  )
}

function SaveAsEventList({
  events, contactIds, onClose, onDone, userId,
}: {
  events: Event[]
  contactIds: string[]
  onClose: () => void
  onDone: (eventId: string) => void
  userId: string
}) {
  const supabase = createClient()
  const [mode, setMode] = useState<'pick' | 'new'>(events.length ? 'pick' : 'new')
  const [name, setName] = useState('')
  const [date, setDate] = useState('')
  const [busy, setBusy] = useState(false)

  async function addTo(eventId: string) {
    setBusy(true)
    const rows = contactIds.map(cid => ({ event_id: eventId, contact_id: cid, status: 'invited' as const }))
    await supabase.from('invites').upsert(rows, { onConflict: 'event_id,contact_id', ignoreDuplicates: true })
    setBusy(false)
    onDone(eventId)
  }

  async function createAndAdd() {
    if (!name || !date) return
    setBusy(true)
    const { data } = await supabase
      .from('events')
      .insert({ name, date, user_id: userId })
      .select('id')
      .single()
    if (data?.id) await addTo(data.id)
    else setBusy(false)
  }

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-end sm:items-center justify-center">
      <div className="w-full max-w-[390px] bg-white rounded-t-2xl sm:rounded-2xl p-5 max-h-[80vh] flex flex-col">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-[17px] font-semibold">Save {contactIds.length} to event</h2>
          <button onClick={onClose} className="text-ink-soft text-sm">Cancel</button>
        </div>

        <div className="flex gap-2 mb-3">
          <button
            onClick={() => setMode('pick')}
            disabled={events.length === 0}
            className={`flex-1 h-9 rounded-full text-[13px] border ${mode === 'pick' ? 'bg-ink text-white border-ink' : 'bg-white text-ink-soft border-border'} disabled:opacity-50`}
          >
            Pick event
          </button>
          <button
            onClick={() => setMode('new')}
            className={`flex-1 h-9 rounded-full text-[13px] border ${mode === 'new' ? 'bg-ink text-white border-ink' : 'bg-white text-ink-soft border-border'}`}
          >
            New event
          </button>
        </div>

        {mode === 'pick' ? (
          <ul className="flex-1 overflow-y-auto">
            {events.map(e => (
              <li key={e.id}>
                <button
                  disabled={busy}
                  onClick={() => addTo(e.id)}
                  className="w-full text-left p-3 border-b border-border disabled:opacity-50"
                >
                  <p className="text-[14px] font-medium truncate">{e.name}</p>
                  <p className="text-[12px] text-ink-mute truncate">{e.date}{e.location ? ` · ${e.location}` : ''}</p>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="space-y-3">
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Event name"
              className="w-full h-10 px-3 border border-border rounded-xl text-[14px] focus:outline-none focus:border-ink"
            />
            <input
              type="date"
              value={date}
              onChange={e => setDate(e.target.value)}
              className="w-full h-10 px-3 border border-border rounded-xl text-[14px] focus:outline-none focus:border-ink"
            />
            <button
              onClick={createAndAdd}
              disabled={!name || !date || busy}
              className="w-full h-11 bg-ink text-white rounded-full text-[14px] font-medium disabled:opacity-50"
            >
              {busy ? 'Creating…' : `Create event & add ${contactIds.length}`}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
