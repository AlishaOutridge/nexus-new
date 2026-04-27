'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

export default function BottomNav() {
  const pathname = usePathname()
  const tabs = [
    { href: '/people', label: 'People' },
    { href: '/events', label: 'Events' },
  ]
  return (
    <nav
      className="fixed bottom-0 left-0 right-0 border-t border-border bg-white z-40"
      style={{ height: 82 }}
    >
      <div className="app-frame flex items-stretch h-full">
        {tabs.map(t => {
          const active = pathname === t.href || pathname.startsWith(t.href + '/')
          return (
            <Link
              key={t.href}
              href={t.href}
              className="flex-1 flex flex-col items-center justify-center gap-1 pt-2"
            >
              <span className={`h-1 w-8 rounded-full ${active ? 'bg-ink' : 'bg-transparent'}`} />
              <span className={`text-[13px] ${active ? 'text-ink font-medium' : 'text-ink-mute'}`}>
                {t.label}
              </span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
