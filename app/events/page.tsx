import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import EventsClient from './EventsClient'
import type { Event, InviteStatus } from '@/lib/types'

export type EventWithStats = Event & {
  stats: Record<InviteStatus, number>
}

export default async function EventsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: events } = await supabase
    .from('events')
    .select('*')
    .order('date', { ascending: false })

  const eventIds = (events ?? []).map(e => e.id)
  let statsByEvent = new Map<string, Record<InviteStatus, number>>()
  if (eventIds.length) {
    const { data: invites } = await supabase
      .from('invites')
      .select('event_id,status')
      .in('event_id', eventIds)
    statsByEvent = (invites ?? []).reduce((acc, row) => {
      const cur = acc.get(row.event_id) ?? { confirmed: 0, invited: 0, awaiting: 0, declined: 0 }
      cur[row.status as InviteStatus] = (cur[row.status as InviteStatus] ?? 0) + 1
      acc.set(row.event_id, cur)
      return acc
    }, new Map<string, Record<InviteStatus, number>>())
  }

  const withStats: EventWithStats[] = (events ?? []).map(e => ({
    ...(e as Event),
    stats: statsByEvent.get(e.id) ?? { confirmed: 0, invited: 0, awaiting: 0, declined: 0 },
  }))

  return <EventsClient events={withStats} />
}
