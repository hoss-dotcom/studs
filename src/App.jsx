import { useEffect, useState } from 'react'
import { supabase } from './supabase.js'
import { applyTheme } from './theme.js'
import Login from './components/Login.jsx'
import Sidebar from './components/Sidebar.jsx'
import Chat from './components/Chat.jsx'
import Settings from './components/Settings.jsx'
import JoinScreen from './components/JoinScreen.jsx'

export default function App() {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)
  const [profiles, setProfiles] = useState({})   // id -> profile
  const [channels, setChannels] = useState([])
  const [channelId, setChannelId] = useState(null)
  const [showSettings, setShowSettings] = useState(false)
  const [notMember, setNotMember] = useState(false)
  const [reload, setReload] = useState(0)

  // Re-check membership right after someone enters the invite code
  useEffect(() => {
    const bump = () => setReload((n) => n + 1)
    window.addEventListener('studs-joined', bump)
    return () => window.removeEventListener('studs-joined', bump)
  }, [])

  // Auth
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setLoading(false) })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  // Load channels + profiles once logged in
  useEffect(() => {
    if (!session) return
    ;(async () => {
      const { data: ch } = await supabase.from('channels').select('*').order('position')
      if (!ch?.length) { setNotMember(true); return } // RLS hides everything from non-members
      setNotMember(false)
      setChannels(ch)
      setChannelId((cur) => cur ?? ch[0].id)

      const { data: ps } = await supabase.from('profiles').select('*')
      setProfiles(Object.fromEntries((ps || []).map((p) => [p.id, p])))
      const me = ps?.find((p) => p.id === session.user.id)
      if (me?.theme && Object.keys(me.theme).length) applyTheme(me.theme)
    })()

    // Live profile updates (name colours, avatars...)
    const sub = supabase.channel('profiles-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' },
        ({ new: p }) => p?.id && setProfiles((prev) => ({ ...prev, [p.id]: p })))
      .subscribe()
    return () => { supabase.removeChannel(sub) }
  }, [session, reload])

  if (loading) return <div className="center">Loading Studs…</div>
  if (!session) return <Login />
  if (notMember) return <JoinScreen />

  const me = profiles[session.user.id]
  const channel = channels.find((c) => c.id === channelId)

  return (
    <div className="app">
      <Sidebar
        channels={channels} setChannels={setChannels}
        channelId={channelId} onSelect={setChannelId}
        me={me} onOpenSettings={() => setShowSettings(true)}
      />
      {channel && <Chat key={channel.id} channel={channel} profiles={profiles} userId={session.user.id} />}
      {showSettings && me && <Settings me={me} onClose={() => setShowSettings(false)} />}
    </div>
  )
}
