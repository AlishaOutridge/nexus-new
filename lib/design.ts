// Design system helpers

export type Palette = 'blue' | 'green' | 'amber' | 'red' | 'purple' | 'pink' | 'gray'

export const paletteToClasses: Record<Palette, { bg: string; fg: string }> = {
  blue:   { bg: 'bg-blue-bg',   fg: 'text-blue'   },
  green:  { bg: 'bg-green-bg',  fg: 'text-green'  },
  amber:  { bg: 'bg-amber-bg',  fg: 'text-amber'  },
  red:    { bg: 'bg-red-bg',    fg: 'text-red'    },
  purple: { bg: 'bg-purple-bg', fg: 'text-purple' },
  pink:   { bg: 'bg-pink-bg',   fg: 'text-pink'   },
  gray:   { bg: 'bg-[#ededed]', fg: 'text-ink-soft' },
}

const AVATAR_PALETTE: Palette[] = ['blue', 'green', 'purple', 'pink', 'amber', 'gray']

export function avatarPalette(name: string): Palette {
  const ch = (name || '?').trim().charAt(0).toLowerCase()
  const code = ch.charCodeAt(0) || 0
  return AVATAR_PALETTE[code % AVATAR_PALETTE.length]
}

export function initials(name: string): string {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export function tagPalette(tag: string | null | undefined): Palette {
  const t = (tag || '').toLowerCase()
  if (t === 'founder') return 'green'
  if (t === 'investor') return 'purple'
  if (t === 'media') return 'blue'
  if (t === 'operator') return 'gray'
  return 'gray'
}

export type InviteStatus = 'confirmed' | 'invited' | 'awaiting' | 'declined'

export const statusPalette: Record<InviteStatus, Palette> = {
  confirmed: 'green',
  invited: 'blue',
  awaiting: 'amber',
  declined: 'red',
}

export const statusLabel: Record<InviteStatus, string> = {
  confirmed: 'Confirmed',
  invited: 'Invited',
  awaiting: 'Awaiting',
  declined: 'Declined',
}
