'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import AppFrame from '@/components/AppFrame'
import Avatar from '@/components/Avatar'
import Pill from '@/components/Pill'
import BackHeader from '@/components/BackHeader'
import { createClient } from '@/lib/supabase/client'
import { statusPalette, paletteToClasses } from '@/lib/design'
import type { Contact, Event, Invite, InviteStatus } from '@/lib/types'

type Row = Invite & { contact: Contact | null }

function fmtDate(d: string | null) {
  if (!d) return ''
  return new Date(d + 'T00:00:00').toLocaleDateString(undefined, {
    weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
  })
}

const FILTERS: Array<{ k: 'all' | InviteStatus; label: string }> = [
  { k: 'all', label: 'All' },
  { k: 'confirmed', label: 'Confirmed' },
  { k: 'invited', label: 'Invited' },
  { k: 'awaiting', label: 'Awaiting' },
]

const STATUS_ORDER: InviteStatus[] = ['confirmed', 'invited', 'awaiting', 'declined']

export default function EventDetail({
  event,
  invites: initialInvites,
  allContacts,
}: {
  event: Event
  invites: Row[]
  allContacts: Pick<Contact, 'id' | 'name' | 'company' | 'title' | 'tag'>[]
}) {
  const router = useRouter()
  const supabase = createClient()
  const [filter, setFilter] = useState<'all' | InviteStatus>('all')
  const [invites, setInvites] = useState<Row[]>(initialInvites)
  const [addOpen, setAddOpen] = useState(false)
  const [addQuery, setAddQuery] = useState('')
  const [adding, setAdding] = useState(false)

  const invitedIds = new Set(invites.map(i => i.contact_id))
  const candidates = useMemo(() => {
    const q = addQuery.trim().toLowerCase()
    return allContacts
      .filter(c => !invitedIds.has(c.id))
      .filter(c =>
        !q ||
        (c.name || '').toLowerCase().includes(q) ||
        (c.company || '').toLowerCase().includes(q)
      )
      .slice(0, 20)
  }, [allContacts, invitedIds, addQuery])

  const stats: Record<InviteStatus, number> = { confirmed: 0, invited: 0, awaiting: 0, declined: 0 }
  for (const i of invites) stats[i.status]++

  const awaitingList = invites.filter(i => i.status === 'awaiting')

  const filtered = useMemo(() => {
    const list = filter === 'all' ? invites : invites.filter(i => i.status === filter)
    return [...list].sort((a, b) => {
      const d = STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status)
      if (d !== 0) return d
      return (a.contact?.name || '').localeCompare(b.contact?.name || '')
    })
  }, [invites, filter])

  async function changeStatus(inviteId: string, next: InviteStatus) {
    setInvites(prev => prev.map(i => i.id === inviteId ? { ...i, status: next } : i))
    await supabase.from('invites').update({ status: next }).eq('id', inviteId)
    router.refresh()
  }

  async function addGuest(contactId: string) {
    setAdding(true)
    const { data, error } = await supabase
      .from('invites')
      .insert({ event_id: event.id, contact_id: contactId, status: 'invited' })
      .select('*, contact:contacts(*)')
      .single()
    setAdding(false)
    if (error) { alert(error.message); return }
    if (data) setInvites(prev => [...prev, data as Row])
  }

  return (
    <AppFrame>
      <BackHeader
        back="/events"
        backLabel="Events"
        action={
          <button
            onClick={() => setAddOpen(true)}
            className="px-3 h-9 bg-ink text-white rounded-full text-[13px] font-medium"
          >
            + Guest
          </button>
        }
      />

      <div className="px-5 pt-2">
        <h1 className="text-[24px] font-semibold tracking-tight leading-tight">{event.name}</h1>
        <p className="text-[13px] text-ink-mute mt-1">
          {[fmtDate(event.date), event.location].filter(Boolean).join(' · ') || '—'}
        </p>

        <div className="grid grid-cols-4 gap-2 mt-5">
          {(['confirmed', 'invited', 'awaiting', 'declined'] as InviteStatus[]).map(s => {
            const c = paletteToClasses[statusPalette[s]]
            return (
              <div key={s} className={`rounded-xl p-3 ${c.bg}`}>
                <p className={`text-[22px] font-semibold leading-none ${c.fg}`}>{stats[s]}</p>
                <p className={`text-[11px] mt-1 capitalize ${c.fg}`}>{s}</p>
              </div>
            )
          })}
        </div>

        {awaitingList.length > 0 && (
          <div className="mt-4 rounded-xl bg-amber-bg text-amber p-3 text-[13px]">
            <span className="font-medium">{awaitingList.length} awaiting</span>
            {' — '}
            {awaitingList.slice(0, 2).map(i => i.contact?.name || '—').join(', ')}
            {awaitingList.length > 2 && ` + ${awaitingList.length - 2} more`}
          </div>
        )}

        <div className="mt-5 flex gap-2 overflow-x-auto no-scrollbar -mx-1 px-1">
          {FILTERS.map(f => (
            <button
              key={f.k}
              onClick={() => setFilter(f.k)}
              className={`px-3 h-8 rounded-full text-[13px] whitespace-nowrap border ${
                filter === f.k
                  ? 'bg-ink text-white border-ink'
                  : 'bg-white text-ink-soft border-border'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <ul className="mt-3">
        {filtered.map(i => (
          <li key={i.id} className="flex items-center gap-3 px-5 py-3 border-b border-border">
            <Avatar name={i.contact?.name || '?'} size="md" />
            <div className="flex-1 min-w-0">
              <p className="text-[15px] font-medium truncate">{i.contact?.name || 'Unknown'}</p>
              <p className="text-[13px] text-ink-mute truncate">
                {[i.contact?.title, i.contact?.company].filter(Boolean).join(' · ') || i.attribution || '—'}
              </p>
            </div>
            <select
              value={i.status}
              onChange={e => changeStatus(i.id, e.target.value as InviteStatus)}
              className="appearance-none bg-transparent text-[12px] cursor-pointer focus:outline-none"
              aria-label="Change status"
            >
              {(['confirmed', 'invited', 'awaiting', 'declined'] as InviteStatus[]).map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <Pill palette={statusPalette[i.status]}>{i.status}</Pill>
          </li>
        ))}
        {filtered.length === 0 && (
          <li className="px-5 py-12 text-center text-sm text-ink-mute">No guests.</li>
        )}
      </ul>

      {addOpen && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-end sm:items-center justify-center">
          <div className="w-full max-w-[390px] bg-white rounded-t-2xl sm:rounded-2xl p-5 max-h-[70vh] flex flex-col">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-[17px] font-semibold">Add guest</h2>
              <button onClick={() => setAddOpen(false)} className="text-ink-soft text-sm">Done</button>
            </div>
            <input
              value={addQuery}
              onChange={e => setAddQuery(e.target.value)}
              placeholder="Search contacts"
              className="w-full h-10 px-3 border border-border rounded-xl text-[14px] focus:outline-none focus:border-ink mb-3"
            />
            <ul className="flex-1 overflow-y-auto -mx-1">
              {candidates.map(c => (
                <li key={c.id}>
                  <button
                    disabled={adding}
                    onClick={() => addGuest(c.id)}
                    className="w-full flex items-center gap-3 px-1 py-2 text-left disabled:opacity-50"
                  >
                    <Avatar name={c.name} size="md" />
                    <div className="flex-1 min-w-0">
                      <p className="text-[14px] font-medium truncate">{c.name}</p>
                      <p className="text-[12px] text-ink-mute truncate">
                        {[c.title, c.company].filter(Boolean).join(' · ') || '—'}
                      </p>
                    </div>
                    <span className="text-ink-mute text-sm">Add</span>
                  </button>
                </li>
              ))}
              {candidates.length === 0 && (
                <li className="py-8 text-center text-sm text-ink-mute">
                  {allContacts.length === invitedIds.size ? 'All contacts are already invited.' : 'No matches.'}
                </li>
              )}
            </ul>
          </div>
        </div>
      )}
    </AppFrame>
  )
}
