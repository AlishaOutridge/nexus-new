import { notFound, redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import type { Contact, Event, Invite } from '@/lib/types'
import EventDetail from './EventDetail'

export default async function EventPage(props: PageProps<'/events/[id]'>) {
  const { id } = await props.params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: event } = await supabase
    .from('events')
    .select('*')
    .eq('id', id)
    .maybeSingle()
  if (!event) notFound()

  const { data: invites } = await supabase
    .from('invites')
    .select('*, contact:contacts(*)')
    .eq('event_id', id)

  const { data: contacts } = await supabase
    .from('contacts')
    .select('id,name,company,title,tag')
    .order('name', { ascending: true })

  return (
    <EventDetail
      event={event as Event}
      invites={(invites ?? []) as (Invite & { contact: Contact | null })[]}
      allContacts={(contacts ?? []) as Pick<Contact, 'id' | 'name' | 'company' | 'title' | 'tag'>[]}
    />
  )
}
