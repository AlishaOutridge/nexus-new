import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import QueryClient from './QueryClient'
import type { Event } from '@/lib/types'

export default async function QueryPage(props: PageProps<'/query'>) {
  const { q } = await props.searchParams
  const query = (Array.isArray(q) ? q[0] : q) ?? ''

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: events } = await supabase
    .from('events')
    .select('id,name,date,end_date,location,user_id,created_at')
    .order('date', { ascending: true })

  return <QueryClient initialQuery={query} events={(events ?? []) as Event[]} userId={user.id} />
}
