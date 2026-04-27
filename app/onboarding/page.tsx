'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import CSVImport from '@/components/CSVImport'

const STEPS = [
  { n: '01', t: 'Connect LinkedIn', d: 'Export your LinkedIn connections CSV and upload it here.' },
  { n: '02', t: 'Upload any list', d: 'Drop in CSVs from events, staff lists, or any format.' },
  { n: '03', t: 'Query your network', d: 'Ask in plain language, get a guest list for any event.' },
]

export default function OnboardingPage() {
  const router = useRouter()
  const [showImport, setShowImport] = useState(false)

  return (
    <div className="min-h-screen bg-white flex justify-center">
      <div className="app-frame px-5 pt-10 pb-10">
        {!showImport ? (
          <>
            <h1 className="text-[26px] font-semibold leading-tight tracking-tight">Your people layer</h1>
            <p className="text-[15px] text-ink-soft mt-2 leading-snug">
              Import your network once. Query it to build guest lists for every event.
            </p>

            <ol className="mt-8 space-y-3">
              {STEPS.map((s, i) => {
                const active = i === 0
                return (
                  <li
                    key={s.n}
                    className={`rounded-2xl p-4 border ${active ? 'border-blue bg-blue-bg' : 'border-border bg-white'}`}
                  >
                    <div className="flex items-start gap-3">
                      <span className={`text-xs font-semibold mt-0.5 ${active ? 'text-blue' : 'text-ink-mute'}`}>
                        {s.n}
                      </span>
                      <div className="flex-1">
                        <p className={`text-[15px] font-semibold ${active ? 'text-blue' : 'text-ink'}`}>{s.t}</p>
                        <p className={`text-[13px] mt-0.5 ${active ? 'text-blue/80' : 'text-ink-soft'}`}>{s.d}</p>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ol>

            <div className="mt-8 space-y-3">
              <button
                onClick={() => setShowImport(true)}
                className="w-full h-12 bg-ink text-white rounded-full text-[15px] font-medium"
              >
                Import LinkedIn CSV
              </button>
              <button
                onClick={() => setShowImport(true)}
                className="w-full h-12 bg-white text-ink border border-border rounded-full text-[15px] font-medium"
              >
                Upload another CSV
              </button>
            </div>

            <p className="text-[12px] text-ink-mute mt-4 leading-snug">
              LinkedIn doesn&apos;t allow direct API access — export your connections there, then upload the CSV here.
            </p>
          </>
        ) : (
          <CSVImport onDone={() => { router.push('/people'); router.refresh() }} />
        )}
      </div>
    </div>
  )
}
