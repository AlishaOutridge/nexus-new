import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import PeopleClient from './PeopleClient'
import type { Contact } from '@/lib/types'

export default async function PeoplePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: contacts } = await supabase
    .from('contacts')
    .select('*')
    .order('name', { ascending: true })

  if (!contacts || contacts.length === 0) redirect('/onboarding')

  return <PeopleClient contacts={contacts as Contact[]} />
}
