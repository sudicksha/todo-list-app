import { useState } from 'react'

export function LoginPage({ onLogin, authConfigured, connectionError }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setError('')
    if (!email.trim() || !password) { setError('Enter both your email and password to continue.'); return }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setError('Enter a valid email address.'); return }
    setLoading(true)
    try { await onLogin(email.trim(), password) } catch (issue) { setError(issue.message || 'Sign-in failed. Please try again.') } finally { setLoading(false) }
  }

  return <main className="login-shell">
    <section className="login-card" aria-labelledby="login-title">
      <div className="brand-mark" aria-hidden="true">✓</div>
      <p className="eyebrow">A little progress, every day</p>
      <h1 id="login-title">Welcome back</h1>
      <p className="subtitle">Sign in to pick up where you left off.</p>
      {connectionError && <p className="login-message" role="alert">Can’t reach the sign-in service. Start the API server and try again. ({connectionError})</p>}
      {authConfigured === false && <div className="login-message" role="status"><strong>Sign-in needs configuration.</strong><br />Set <code>TODO_LOGIN_EMAIL</code>, <code>TODO_LOGIN_PASSWORD</code>, and <code>TODO_AUTH_SECRET</code> in <code>todo/server/.env</code>, then restart the API. No demo credentials are enabled.</div>}
      <form onSubmit={submit} noValidate>
        <label className="login-label" htmlFor="login-email">Email address</label>
        <input className="login-input" id="login-email" type="email" autoComplete="username" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} required />
        <label className="login-label" htmlFor="login-password">Password</label>
        <div className="password-wrap"><input className="login-input" id="login-password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="Your password" value={password} onChange={(event) => setPassword(event.target.value)} required /><button className="password-toggle" type="button" onClick={() => setShowPassword((shown) => !shown)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? 'Hide' : 'Show'}</button></div>
        {error && <p className="login-error" role="alert">{error}</p>}
        <button className="login-submit" type="submit" disabled={loading || authConfigured !== true}>{loading ? 'Signing in…' : 'Sign in'}</button>
      </form>
      <p className="login-footnote">Your tasks are available after you sign in.</p>
    </section>
  </main>
}
