'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export default function LoginPage() {
  const router = useRouter()
  const supabase = createClient()
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    if (mode === 'signup') {
      const { data, error } = await supabase.auth.signUp({ email, password })
      if (error) { setError(error.message); setLoading(false); return }
      if (!data.session) {
        // Email confirmation may be on — try immediate sign-in.
        const r = await supabase.auth.signInWithPassword({ email, password })
        if (r.error) { setError(r.error.message); setLoading(false); return }
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) { setError(error.message); setLoading(false); return }
    }
    router.push('/people')
    router.refresh()
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-white px-5">
      <div className="w-full max-w-[390px]">
        <div className="text-center mb-8">
          <h1 className="text-[22px] font-semibold tracking-tight">Welcome to Nexus</h1>
          <p className="text-sm text-ink-soft mt-1">Your persistent people layer.</p>
        </div>

        <form onSubmit={submit} className="space-y-3">
          <div>
            <label className="block text-xs text-ink-soft mb-1">Email</label>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="w-full h-11 px-3 border border-border rounded-xl text-[15px] focus:outline-none focus:border-ink"
            />
          </div>
          <div>
            <label className="block text-xs text-ink-soft mb-1">Password</label>
            <input
              type="password"
              required
              minLength={6}
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="w-full h-11 px-3 border border-border rounded-xl text-[15px] focus:outline-none focus:border-ink"
            />
          </div>

          {error && <p className="text-sm text-red">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 bg-ink text-white rounded-full text-[15px] font-medium disabled:opacity-60"
          >
            {loading ? 'Working…' : mode === 'signup' ? 'Create account' : 'Sign in'}
          </button>
        </form>

        <button
          type="button"
          onClick={() => { setMode(mode === 'signup' ? 'signin' : 'signup'); setError('') }}
          className="mt-5 w-full text-sm text-ink-soft"
        >
          {mode === 'signup' ? 'Have an account? Sign in' : 'New here? Create an account'}
        </button>
      </div>
    </div>
  )
}
