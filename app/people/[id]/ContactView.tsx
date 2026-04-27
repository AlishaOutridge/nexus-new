'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import AppFrame from '@/components/AppFrame'
import Avatar from '@/components/Avatar'
import Pill from '@/components/Pill'
import BackHeader from '@/components/BackHeader'
import { createClient } from '@/lib/supabase/client'
import { tagPalette } from '@/lib/design'
import type { Contact } from '@/lib/types'

type EditableKeys =
  | 'name' | 'personal_email' | 'work_email' | 'phone'
  | 'company' | 'title' | 'linkedin' | 'instagram' | 'tiktok'
  | 'preferred_contact' | 'tag' | 'introduced_by'
  | 'last_touchpoint_date' | 'last_touchpoint_note'

const ACTION_PILLS = [
  { k: 'email', label: 'Email' },
  { k: 'call', label: 'Call' },
  { k: 'text', label: 'Text' },
  { k: 'dm', label: 'DM' },
] as const

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-5 rounded-2xl border border-border overflow-hidden bg-white">
      <h3 className="px-4 pt-3 pb-1.5 text-[11px] uppercase tracking-wider text-ink-mute font-semibold">
        {title}
      </h3>
      <div className="px-4 pb-3 space-y-2">{children}</div>
    </section>
  )
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 py-1.5">
      <span className="text-[13px] text-ink-mute shrink-0">{label}</span>
      <span className="text-[14px] text-ink text-right min-w-0 break-words">{value || <span className="text-ink-mute">—</span>}</span>
    </div>
  )
}

function EditRow({
  label, name, value, onChange, type = 'text',
}: {
  label: string
  name: EditableKeys
  value: string
  onChange: (k: EditableKeys, v: string) => void
  type?: string
}) {
  return (
    <div className="flex items-center gap-3 py-1">
      <label htmlFor={name} className="text-[13px] text-ink-mute w-28 shrink-0">{label}</label>
      <input
        id={name}
        type={type}
        value={value}
        onChange={e => onChange(name, e.target.value)}
        className="flex-1 h-9 px-2 text-[14px] border border-border rounded-lg focus:outline-none focus:border-ink"
      />
    </div>
  )
}

export default function ContactView({ initial }: { initial: Contact }) {
  const router = useRouter()
  const supabase = createClient()
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [c, setC] = useState<Contact>(initial)

  function update(k: EditableKeys, v: string) {
    setC(prev => ({ ...prev, [k]: v }))
  }

  async function save() {
    setSaving(true)
    const updates: Partial<Contact> = {
      name: c.name,
      personal_email: c.personal_email,
      work_email: c.work_email,
      phone: c.phone,
      company: c.company,
      title: c.title,
      linkedin: c.linkedin,
      instagram: c.instagram,
      tiktok: c.tiktok,
      preferred_contact: c.preferred_contact,
      tag: c.tag,
      introduced_by: c.introduced_by,
      last_touchpoint_date: c.last_touchpoint_date || null,
      last_touchpoint_note: c.last_touchpoint_note,
    }
    await supabase.from('contacts').update(updates).eq('id', c.id)
    setSaving(false)
    setEditing(false)
    router.refresh()
  }

  const primaryEmail = c.work_email || c.personal_email

  return (
    <AppFrame>
      <BackHeader
        back="/people"
        backLabel="People"
        action={
          editing ? (
            <button
              onClick={save}
              disabled={saving}
              className="text-[15px] text-ink font-medium disabled:opacity-50"
            >
              {saving ? 'Saving…' : 'Done'}
            </button>
          ) : (
            <button onClick={() => setEditing(true)} className="text-[15px] text-ink">
              Edit
            </button>
          )
        }
      />

      <div className="px-5 flex flex-col items-center pt-2 pb-4">
        <Avatar name={c.name} size="xl" />
        {editing ? (
          <input
            value={c.name}
            onChange={e => update('name', e.target.value)}
            className="mt-3 text-center text-[20px] font-semibold focus:outline-none border-b border-border"
          />
        ) : (
          <h1 className="mt-3 text-[20px] font-semibold tracking-tight text-center">{c.name}</h1>
        )}
        {(c.title || c.company) && (
          <p className="text-[13px] text-ink-mute mt-0.5 text-center">
            {[c.title, c.company].filter(Boolean).join(' · ')}
          </p>
        )}
        {c.tag && !editing && (
          <div className="mt-2">
            <Pill palette={tagPalette(c.tag)} size="md">{c.tag}</Pill>
          </div>
        )}

        <div className="mt-4 flex gap-2 flex-wrap justify-center">
          {ACTION_PILLS.map(a => {
            const enabled =
              a.k === 'email' ? !!primaryEmail :
              a.k === 'call' || a.k === 'text' ? !!c.phone :
              a.k === 'dm' ? !!(c.instagram || c.tiktok || c.linkedin) : false
            const href =
              a.k === 'email' && primaryEmail ? `mailto:${primaryEmail}` :
              a.k === 'call' && c.phone ? `tel:${c.phone}` :
              a.k === 'text' && c.phone ? `sms:${c.phone}` :
              a.k === 'dm' && c.instagram ? `https://instagram.com/${c.instagram.replace(/^@/, '')}` :
              a.k === 'dm' && c.linkedin ? c.linkedin : '#'
            return (
              <a
                key={a.k}
                href={enabled ? href : undefined}
                className={`px-4 h-9 inline-flex items-center rounded-full text-[13px] border ${
                  enabled ? 'border-ink text-ink' : 'border-border text-ink-mute pointer-events-none'
                }`}
              >
                {a.label}
              </a>
            )
          })}
        </div>
      </div>

      <div className="px-5 pb-6">
        {!editing ? (
          <>
            <Section title="Contact info">
              <Row label="Personal email" value={c.personal_email} />
              <Row label="Work email" value={c.work_email} />
              <Row label="Phone" value={c.phone} />
              <Row label="Company" value={c.company} />
              <Row label="Title" value={c.title} />
              <Row label="LinkedIn" value={c.linkedin} />
              <Row label="Instagram" value={c.instagram} />
              <Row label="TikTok" value={c.tiktok} />
            </Section>

            <Section title="Relationship">
              <Row label="Type" value={c.tag} />
              <Row label="Introduced by" value={c.introduced_by} />
            </Section>

            <Section title="Last touchpoint">
              <Row label="Date" value={c.last_touchpoint_date} />
              <Row label="Note" value={c.last_touchpoint_note} />
            </Section>
          </>
        ) : (
          <>
            <Section title="Contact info">
              <EditRow label="Personal email" name="personal_email" value={c.personal_email ?? ''} onChange={update} type="email" />
              <EditRow label="Work email" name="work_email" value={c.work_email ?? ''} onChange={update} type="email" />
              <EditRow label="Phone" name="phone" value={c.phone ?? ''} onChange={update} />
              <EditRow label="Company" name="company" value={c.company ?? ''} onChange={update} />
              <EditRow label="Title" name="title" value={c.title ?? ''} onChange={update} />
              <EditRow label="LinkedIn" name="linkedin" value={c.linkedin ?? ''} onChange={update} />
              <EditRow label="Instagram" name="instagram" value={c.instagram ?? ''} onChange={update} />
              <EditRow label="TikTok" name="tiktok" value={c.tiktok ?? ''} onChange={update} />
            </Section>

            <Section title="Relationship">
              <EditRow label="Tag" name="tag" value={c.tag ?? ''} onChange={update} />
              <EditRow label="Introduced by" name="introduced_by" value={c.introduced_by ?? ''} onChange={update} />
            </Section>

            <Section title="Last touchpoint">
              <EditRow label="Date" name="last_touchpoint_date" value={c.last_touchpoint_date ?? ''} onChange={update} type="date" />
              <EditRow label="Note" name="last_touchpoint_note" value={c.last_touchpoint_note ?? ''} onChange={update} />
            </Section>
          </>
        )}
      </div>
    </AppFrame>
  )
}
