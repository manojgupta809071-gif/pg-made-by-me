'use client'

import { ArrowRight, Building2, CheckCircle2, GraduationCap, Lock, Mail, ShieldAlert, User } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'

export default function LoginPage() {
  const router = useRouter()
  const [tab, setTab] = useState<'login' | 'register'>('login')
  const [role, setRole] = useState<'student' | 'landlord'>('student')

  // Form Fields
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [phone, setPhone] = useState('')
  const [collegeName, setCollegeName] = useState('BMS College of Engineering')

  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')

  // Quick fill demo credentials
  function fillDemoStudent() {
    setEmail('student@pghelp.in')
    setPassword('student123')
    setRole('student')
    setErrorMsg('')
  }

  function fillDemoLandlord() {
    setEmail('landlord@pghelp.in')
    setPassword('landlord123')
    setRole('landlord')
    setErrorMsg('')
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErrorMsg('')
    setSuccessMsg('')
    setLoading(true)

    try {
      const endpoint = tab === 'login' ? '/api/auth/login' : '/api/auth/register'
      const payload =
        tab === 'login'
          ? { email, password }
          : { name, email, password, role, phone, collegeName }

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      const data = await res.json()
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Authentication failed')
      }

      // Sync local storage for immediate client header and review state
      try {
        if (data.token) {
          localStorage.setItem('pghelp_token', data.token)
        }
        localStorage.setItem(
          'pg_help_user_session_v1',
          JSON.stringify({ name: data.user.name, role: data.user.role, email: data.user.email, id: data.user.id }),
        )
        window.dispatchEvent(new CustomEvent('pg_help_auth_changed', { detail: data.user }))
      } catch {
        // ignore
      }

      setSuccessMsg(
        tab === 'login'
          ? `Welcome back, ${data.user.name}!`
          : `Account created successfully! Welcome, ${data.user.name}.`,
      )

      setTimeout(() => {
        if (data.user.role === 'landlord') {
          router.push('/landlord')
        } else {
          router.push('/')
        }
        router.refresh()
      }, 800)
    } catch (err: any) {
      setErrorMsg(err.message || 'Something went wrong. Please check your details.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <SiteHeader />
      <main className="min-h-[85vh] bg-gradient-to-b from-background via-muted/20 to-background py-12 px-4 sm:px-6">
        <div className="mx-auto max-w-md">
          {/* Header */}
          <div className="text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-primary">
              Bangalore Stays Community
            </span>
            <h1 className="mt-4 font-serif text-3xl font-medium tracking-tight text-foreground md:text-4xl">
              {tab === 'login' ? 'Sign in to PG HELP' : 'Create an Account'}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Discover verified Bangalore PGs, post student reviews, or manage properties.
            </p>
          </div>

          {/* Quick Demo Credentials Pill Bar */}
          <div className="mt-6 rounded-2xl border border-border bg-card p-4 shadow-sm">
            <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              ⚡ Quick Demo One-Click Sign In:
            </div>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={fillDemoStudent}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-primary/20 bg-primary/5 py-2 px-3 text-xs font-medium text-foreground transition-all hover:bg-primary/10"
              >
                <GraduationCap className="size-3.5 text-primary" />
                Demo Student
              </button>
              <button
                type="button"
                onClick={fillDemoLandlord}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-secondary/40 bg-secondary/10 py-2 px-3 text-xs font-medium text-foreground transition-all hover:bg-secondary/20"
              >
                <Building2 className="size-3.5 text-amber-500" />
                Demo Landlord
              </button>
            </div>
          </div>

          {/* Main Card */}
          <div className="mt-6 rounded-2xl border border-border bg-card p-6 md:p-8 shadow-sm">
            {/* Tabs */}
            <div className="flex rounded-xl bg-muted p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setTab('login')}
                className={`flex-1 rounded-lg py-2 text-center transition-all ${
                  tab === 'login'
                    ? 'bg-card text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => setTab('register')}
                className={`flex-1 rounded-lg py-2 text-center transition-all ${
                  tab === 'register'
                    ? 'bg-card text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Register
              </button>
            </div>

            {/* Error & Success Messages */}
            {errorMsg && (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-xs font-medium text-destructive">
                <ShieldAlert className="size-4 shrink-0" />
                {errorMsg}
              </div>
            )}
            {successMsg && (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="size-4 shrink-0" />
                {successMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {tab === 'register' && (
                <>
                  <div>
                    <label className="text-xs font-semibold text-foreground">Select Your Role</label>
                    <div className="mt-1.5 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setRole('student')}
                        className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-semibold transition-all ${
                          role === 'student'
                            ? 'border-primary bg-primary/10 text-primary'
                            : 'border-border text-muted-foreground hover:bg-muted'
                        }`}
                      >
                        <GraduationCap className="size-4" />
                        Student / Seeker
                      </button>
                      <button
                        type="button"
                        onClick={() => setRole('landlord')}
                        className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-semibold transition-all ${
                          role === 'landlord'
                            ? 'border-amber-500 bg-amber-500/10 text-amber-600 dark:text-amber-400'
                            : 'border-border text-muted-foreground hover:bg-muted'
                        }`}
                      >
                        <Building2 className="size-4" />
                        Landlord / Owner
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-foreground">Full Name</label>
                    <div className="relative mt-1">
                      <User className="pointer-events-none absolute left-3 top-2.5 size-4 text-muted-foreground" />
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Aarav Sharma"
                        className="w-full rounded-xl border border-input bg-background py-2 pl-9 pr-3 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                    </div>
                  </div>

                  {role === 'student' ? (
                    <div>
                      <label className="text-xs font-semibold text-foreground">Your College in Bangalore</label>
                      <select
                        value={collegeName}
                        onChange={(e) => setCollegeName(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-input bg-background py-2 px-3 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                      >
                        <option value="BMS College of Engineering">BMS College of Engineering (BMSCE)</option>
                        <option value="RV College of Engineering">RV College of Engineering (RVCE)</option>
                        <option value="Ramaiah Institute of Technology">Ramaiah Institute of Technology (RIT)</option>
                        <option value="PES University">PES University (PESU)</option>
                        <option value="Bangalore Institute of Technology">Bangalore Institute of Technology (BIT)</option>
                        <option value="Dayananda Sagar College of Engineering">Dayananda Sagar College (DSCE)</option>
                        <option value="Christ University">Christ University</option>
                        <option value="Jain University">Jain University</option>
                      </select>
                    </div>
                  ) : (
                    <div>
                      <label className="text-xs font-semibold text-foreground">Phone Number</label>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98450 12345"
                        className="mt-1 w-full rounded-xl border border-input bg-background py-2 px-3 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                    </div>
                  )}
                </>
              )}

              <div>
                <label className="text-xs font-semibold text-foreground">Email Address</label>
                <div className="relative mt-1">
                  <Mail className="pointer-events-none absolute left-3 top-2.5 size-4 text-muted-foreground" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@pghelp.in"
                    className="w-full rounded-xl border border-input bg-background py-2 pl-9 pr-3 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-foreground">Password</label>
                <div className="relative mt-1">
                  <Lock className="pointer-events-none absolute left-3 top-2.5 size-4 text-muted-foreground" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-input bg-background py-2 pl-9 pr-3 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition-all hover:bg-primary/90 disabled:opacity-50"
              >
                {loading ? 'Please wait...' : tab === 'login' ? 'Sign In' : 'Create Account'}
                <ArrowRight className="size-4" />
              </button>
            </form>
          </div>

          <p className="mt-6 text-center text-xs text-muted-foreground">
            By signing in, you agree to verified Bangalore community standards and review authenticity policies.
          </p>
        </div>
      </main>
      <SiteFooter />
    </>
  )
}
