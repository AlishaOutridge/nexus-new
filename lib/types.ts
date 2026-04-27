export type Contact = {
  id: string
  user_id: string
  name: string
  personal_email: string | null
  work_email: string | null
  phone: string | null
  company: string | null
  title: string | null
  linkedin: string | null
  instagram: string | null
  tiktok: string | null
  preferred_contact: string | null
  source: string | null
  tag: string | null
  introduced_by: string | null
  last_touchpoint_date: string | null
  last_touchpoint_note: string | null
  created_at: string
}

export type Event = {
  id: string
  user_id: string
  name: string
  date: string
  end_date: string | null
  location: string | null
  created_at: string
}

export type InviteStatus = 'confirmed' | 'invited' | 'awaiting' | 'declined'

export type Invite = {
  id: string
  event_id: string
  contact_id: string
  status: InviteStatus
  attribution: string | null
  created_at: string
  contact?: Contact
}
