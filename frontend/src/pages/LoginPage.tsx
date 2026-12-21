import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../components/Button'
import { TextField } from '../components/TextField'
import { api, ApiError } from '../lib/api'

export function LoginPage() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const navigate = useNavigate()

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!username.trim() || !password.trim()) {
      setError('Enter both fields to continue.')
      return
    }
    setError('')
    setSubmitting(true)
    try {
      await api.login(username.trim(), password)
      navigate('/wardrobe')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not reach the server.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="flex min-h-dvh flex-col md:flex-row">
      <section className="relative flex min-h-[40dvh] flex-col justify-between overflow-hidden bg-oxblood px-10 py-12 md:min-h-dvh md:w-[44%] md:px-14 md:py-16">
        <p className="relative z-10 text-[12px] font-semibold uppercase tracking-[0.16em] text-camel">
          Vestiary
        </p>
        <span
          aria-hidden="true"
          className="font-display pointer-events-none absolute -bottom-24 -left-10 text-[520px] italic leading-none text-parchment/10 md:-left-16"
        >
          V
        </span>
        <p className="relative z-10 max-w-xs text-[22px] font-semibold leading-snug text-parchment">
          A private room for what you already own.
        </p>
      </section>

      <section className="flex flex-1 items-center justify-center px-8 py-14 md:justify-start md:px-20">
        <div className="flex w-full max-w-2xl flex-col gap-10 md:flex-row md:items-start">
          <div className="w-full max-w-sm">
            <h1 className="font-display text-[48px] italic leading-none text-ink">Enter</h1>
            <p className="mt-3 text-[15px] text-ink-soft">
              Sign in with the access provided for judging.
            </p>

            <form onSubmit={handleSubmit} className="mt-10 flex flex-col gap-7" noValidate>
              <TextField
                label="Username"
                name="username"
                autoComplete="username"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
              />
              <TextField
                label="Password"
                name="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />

              {error && (
                <p role="alert" className="text-[13px] font-semibold text-oxblood">
                  {error}
                </p>
              )}

              <Button type="submit" className="mt-2 w-full" disabled={submitting}>
                {submitting ? 'Entering…' : 'Enter'}
              </Button>
            </form>
          </div>

          <div className="w-full shrink-0 border-2 border-ink bg-parchment-dim px-7 py-6 md:w-60 md:mt-[72px]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-camel-dim">
              Judging access
            </p>
            <dl className="mt-4 flex flex-col gap-4">
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-soft">
                  Username
                </dt>
                <dd className="font-display text-[22px] italic leading-none text-ink">judge</dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-soft">
                  Password
                </dt>
                <dd className="font-display text-[22px] italic leading-none text-ink">vestiary2026</dd>
              </div>
            </dl>
            <button
              type="button"
              onClick={() => {
                setUsername('judge')
                setPassword('vestiary2026')
              }}
              className="mt-5 text-[12px] font-semibold uppercase tracking-[0.1em] text-oxblood transition-colors duration-150 hover:opacity-70"
            >
              Fill these in →
            </button>
          </div>
        </div>
      </section>
    </main>
  )
}
