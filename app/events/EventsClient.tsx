'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import AppFrame from '@/components/AppFrame'
import Pill from '@/components/Pill'
import { createClient } from '@/lib/supabase/client'
import type { EventWithStats } from './page'

function fmtDate(d: string | null) {
  if (!d) return ''
  const date = new Date(d + 'T00:00:00')
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

function EventCard({ e }: { e: EventWithStats }) {
  return (
    <Link
      href={`/events/${e.id}`}
      className="block rounded-2xl border border-border bg-white p-4 mb-3"
    >
      <p className="text-[16px] font-semibold leading-snug truncate">{e.name}</p>
      <p className="text-[13px] text-ink-mute mt-0.5 truncate">
        {[fmtDate(e.date), e.location].filter(Boolean).join(' · ') || '—'}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Pill palette="green">{e.stats.confirmed} confirmed</Pill>
        <Pill palette="blue">{e.stats.invited} invited</Pill>
        <Pill palette="amber">{e.stats.awaiting} awaiting</Pill>
      </div>
    </Link>
  )
}

export default function EventsClient({ events }: { events: EventWithStats[] }) {
  const router = useRouter()
  const supabase = createClient()
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState('')
  const [date, setDate] = useState('')
  const [location, setLocation] = useState('')
  const [saving, setSaving] = useState(false)

  const today = new Date().toISOString().slice(0, 10)
  const { upcoming, past } = useMemo(() => {
    const up: EventWithStats[] = []
    const pa: EventWithStats[] = []
    for (const e of events) {
      const when = e.end_date || e.date
      if (when && when >= today) up.push(e)
      else pa.push(e)
    }
    up.sort((a, b) => (a.date || '').localeCompare(b.date || ''))
    pa.sort((a, b) => (b.date || '').localeCompare(a.date || ''))
    return { upcoming: up, past: pa }
  }, [events, today])

  async function create() {
    if (!name || !date) return
    setSaving(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setSaving(false); return }
    const { data } = await supabase
      .from('events')
      .insert({ name, date, location: location || null, user_id: user.id })
      .select('id')
      .single()
    setSaving(false)
    setCreating(false)
    setName(''); setDate(''); setLocation('')
    if (data?.id) router.push(`/events/${data.id}`)
    else router.refresh()
  }

  return (
    <AppFrame>
      <div className="px-5 pt-5">
        <h1 className="text-[24px] font-semibold">Events</h1>
      </div>

      <div className="px-5 pt-5">
        {upcoming.length > 0 && (
          <>
            <h2 className="text-[11px] uppercase tracking-wider text-ink-mute font-semibold mb-2">Upcoming</h2>
            {upcoming.map(e => <EventCard key={e.id} e={e} />)}
          </>
        )}

        {past.length > 0 && (
          <>
            <h2 className="text-[11px] uppercase tracking-wider text-ink-mute font-semibold mt-4 mb-2">Past</h2>
            {past.map(e => <EventCard key={e.id} e={e} />)}
          </>
        )}

        {!creating && (
          <button
            onClick={() => setCreating(true)}
            className="w-full rounded-2xl border-2 border-dashed border-border py-5 text-[14px] text-ink-soft mt-1"
          >
            + New event
          </button>
        )}

        {creating && (
          <div className="rounded-2xl border border-border bg-white p-4 mt-1 space-y-3">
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
            <input
              value={location}
              onChange={e => setLocation(e.target.value)}
              placeholder="Location (optional)"
              className="w-full h-10 px-3 border border-border rounded-xl text-[14px] focus:outline-none focus:border-ink"
            />
            <div className="flex gap-2 pt-1">
              <button
                onClick={create}
                disabled={saving || !name || !date}
                className="flex-1 h-10 bg-ink text-white rounded-full text-[14px] font-medium disabled:opacity-50"
              >
                {saving ? 'Creating…' : 'Create'}
              </button>
              <button
                onClick={() => setCreating(false)}
                className="px-4 h-10 text-[14px] text-ink-soft"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </AppFrame>
  )
}
