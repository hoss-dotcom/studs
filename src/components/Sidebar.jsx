import { supabase } from '../supabase.js'
import Avatar from './Avatar.jsx'
import Logo from './Logo.jsx'

export default function Sidebar({ channels, setChannels, channelId, onSelect, me, onOpenSettings }) {
  async function addChannel() {
    const name = prompt('Channel name?')?.trim().toLowerCase().replace(/\s+/g, '-')
    if (!name) return
    const emoji = prompt('Pick an emoji for it', '💬') || '💬'
    const { data, error } = await supabase.from('channels')
      .insert({ name, emoji, position: channels.length }).select().single()
    if (error) return alert(error.message)
    setChannels([...channels, data])
    onSelect(data.id)
  }

  return (
    <aside className="sidebar">
      <Logo size={34} />
      <div className="section-title">
        Channels <button className="icon" title="New channel" onClick={addChannel}>＋</button>
      </div>
      <nav>
        {channels.map((c) => (
          <button key={c.id} className={'channel' + (c.id === channelId ? ' active' : '')}
            onClick={() => onSelect(c.id)}>
            <span>{c.emoji}</span> {c.name}
          </button>
        ))}
      </nav>
      {me && (
        <div className="me">
          <Avatar profile={me} />
          <div className="me-text">
            <b style={{ color: me.name_color }}>{me.username}</b>
            <small className="muted">{me.status || 'no status'}</small>
          </div>
          <button className="icon" title="Customize" onClick={onOpenSettings}>🎨</button>
          <button className="icon" title="Log out" onClick={() => supabase.auth.signOut()}>🚪</button>
        </div>
      )}
    </aside>
  )
}
