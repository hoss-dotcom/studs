import { useState } from 'react'
import { supabase } from '../supabase.js'
import Logo from './Logo.jsx'

// Shown when someone is logged in but hasn't entered a valid invite code yet
export default function JoinScreen() {
  const [invite, setInvite] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function join(e) {
    e.preventDefault()
    setBusy(true); setError('')
    const { data: ok, error: err } = await supabase.rpc('redeem_invite', { invite })
    setBusy(false)
    if (err) return setError('Couldn\'t check the code: ' + err.message)
    if (!ok) return setError("That invite code isn't valid.")
    window.dispatchEvent(new Event('studs-joined'))
  }

  return (
    <div className="auth">
      <form className="auth-box glass" onSubmit={join}>
        <Logo />
        <p className="muted tagline">You need the team's invite code to get in.</p>
        <label className="field">Invite code
          <input type="text" value={invite} autoComplete="off" placeholder="Ask the team for it"
            onChange={(e) => setInvite(e.target.value)} />
        </label>
        <p className="error" role="alert">{error}</p>
        <button className="primary" disabled={busy}>{busy ? 'Checking…' : 'Join Studs'}</button>
        <button type="button" className="linkbtn" onClick={() => supabase.auth.signOut()}>Sign out</button>
      </form>
    </div>
  )
}
