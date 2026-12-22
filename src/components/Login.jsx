import { useState } from 'react'
import { supabase } from '../supabase.js'
import Logo from './Logo.jsx'

// Supabase needs an email behind the scenes, so each username gets a made-up
// one. No emails are ever sent ("Confirm email" must be OFF in Supabase).
const enc = new TextEncoder()
export const emailFor = (name) => {
  const k = name.trim().toLowerCase()
  const safe = /^[a-z0-9._-]+$/.test(k) ? k : 'u' + [...enc.encode(k)].map((b) => b.toString(16).padStart(2, '0')).join('')
  return `${safe}@studs.chat`
}

export default function Login() {
  const [mode, setMode] = useState('in') // 'in' = sign in, 'up' = create account
  const [user, setUser] = useState('')
  const [pass, setPass] = useState('')
  const [pass2, setPass2] = useState('')
  const [invite, setInvite] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState('')

  function switchTo(m) { setMode(m); setError('') }

  async function submit(e) {
    e.preventDefault()
    setError('')
    const name = user.trim()
    if (!name) return setError('Pick a username.')

    if (mode === 'in') {
      setBusy('Signing in…')
      const { error } = await supabase.auth.signInWithPassword({ email: emailFor(name), password: pass })
      setBusy('')
      if (error) setError(/invalid/i.test(error.message) ? 'Wrong username or password.' : error.message)
      return
    }

    // ----- create account -----
    if (name.length < 2) return setError('Usernames need at least 2 characters.')
    if (pass.length < 6) return setError('Use at least 6 characters for your password.')
    if (pass !== pass2) return setError("Those passwords don't match.")

    setBusy('Checking…')
    const { data: ok, error: invErr } = await supabase.rpc('invite_valid', { invite })
    if (invErr) {
      setBusy('')
      return setError(/function|schema cache/i.test(invErr.message)
        ? 'The database isn\'t set up yet. Run supabase/schema.sql in the Supabase SQL Editor.'
        : 'Couldn\'t check the code: ' + invErr.message)
    }
    if (!ok) { setBusy(''); return setError("That invite code isn't valid.") }
    const { data: taken } = await supabase.rpc('username_taken', { name })
    if (taken) { setBusy(''); return setError('That username is taken. Pick another one.') }

    setBusy('Creating your account…')
    const { data, error } = await supabase.auth.signUp({
      email: emailFor(name), password: pass,
      options: { data: { username: name } },
    })
    if (error) {
      setBusy('')
      return setError(/registered|exists/i.test(error.message) ? 'That username is taken. Pick another one.' : error.message)
    }
    if (!data.session) {
      setBusy('')
      return setError('Turn off "Confirm email" in Supabase (Authentication → Sign In / Providers → Email), then try again.')
    }
    await supabase.rpc('redeem_invite', { invite })
    // The app notices the new session and opens automatically.
    window.dispatchEvent(new Event('studs-joined'))
  }

  return (
    <div className="auth">
      <form className="auth-box glass" onSubmit={submit} autoComplete="on">
        <Logo />
        <p className="muted tagline">The hangout for our Roblox dev team.</p>

        <div className="tabs" role="tablist">
          <button type="button" className={mode === 'in' ? 'on' : ''} onClick={() => switchTo('in')}>Sign in</button>
          <button type="button" className={mode === 'up' ? 'on' : ''} onClick={() => switchTo('up')}>Create account</button>
        </div>

        <label className="field">Username
          <input type="text" value={user} maxLength={32} autoComplete="username" required
            onChange={(e) => setUser(e.target.value)} />
        </label>
        <label className="field">Password
          <input type="password" value={pass} required
            autoComplete={mode === 'in' ? 'current-password' : 'new-password'}
            onChange={(e) => setPass(e.target.value)} />
        </label>
        {mode === 'up' && (
          <>
            <label className="field">Type it again
              <input type="password" value={pass2} autoComplete="new-password"
                onChange={(e) => setPass2(e.target.value)} />
            </label>
            <label className="field">Invite code
              <input type="text" value={invite} autoComplete="off" placeholder="Ask the team for it"
                onChange={(e) => setInvite(e.target.value)} />
            </label>
          </>
        )}

        <p className="error" role="alert">{error}</p>
        <button className="primary" disabled={!!busy}>
          {busy || (mode === 'in' ? 'Sign in' : 'Create account')}
        </button>
        <p className="note">Only people with the team's invite code can get in.</p>
      </form>
    </div>
  )
}
