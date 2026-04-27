import { avatarPalette, initials, paletteToClasses } from '@/lib/design'

type Size = 'sm' | 'md' | 'lg' | 'xl'

const SIZES: Record<Size, string> = {
  sm: 'h-8 w-8 text-[11px]',
  md: 'h-10 w-10 text-sm',
  lg: 'h-14 w-14 text-lg',
  xl: 'h-[72px] w-[72px] text-2xl',
}

export default function Avatar({ name, size = 'md' }: { name: string; size?: Size }) {
  const palette = avatarPalette(name)
  const c = paletteToClasses[palette]
  return (
    <div
      className={`${SIZES[size]} ${c.bg} ${c.fg} rounded-full flex items-center justify-center font-medium flex-shrink-0 leading-none select-none`}
      aria-hidden
    >
      {initials(name)}
    </div>
  )
}
