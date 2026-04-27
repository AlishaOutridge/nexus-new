'use client'
import Link from 'next/link'

export default function BackHeader({
  back,
  backLabel,
  action,
}: {
  back: string
  backLabel: string
  action?: React.ReactNode
}) {
  return (
    <div className="px-5 pt-4 pb-2 flex items-center justify-between">
      <Link href={back} className="text-[15px] text-ink-soft">
        ← {backLabel}
      </Link>
      {action}
    </div>
  )
}
