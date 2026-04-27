import { notFound, redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import type { Contact } from '@/lib/types'
import ContactView from './ContactView'

export default async function ContactPage(props: PageProps<'/people/[id]'>) {
  const { id } = await props.params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: contact } = await supabase
    .from('contacts')
    .select('*')
    .eq('id', id)
    .maybeSingle()

  if (!contact) notFound()

  return <ContactView initial={contact as Contact} />
}
