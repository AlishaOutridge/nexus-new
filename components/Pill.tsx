import type { Palette } from '@/lib/design'
import { paletteToClasses } from '@/lib/design'

export default function Pill({
  children,
  palette = 'gray',
  size = 'sm',
}: {
  children: React.ReactNode
  palette?: Palette
  size?: 'sm' | 'md'
}) {
  const c = paletteToClasses[palette]
  const pad = size === 'md' ? 'px-3 py-1 text-[13px]' : 'px-2 py-0.5 text-[11px]'
  return (
    <span className={`${c.bg} ${c.fg} ${pad} rounded-full inline-flex items-center gap-1 font-medium whitespace-nowrap`}>
      {children}
    </span>
  )
}
