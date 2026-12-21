import Avatar from './Avatar.jsx'

// Splits text on ```code blocks``` so Luau snippets look nice
function renderContent(text) {
  if (!text) return null
  return text.split(/```(?:lua|luau)?\n?([\s\S]*?)```/g).map((part, i) =>
    i % 2 === 1
      ? <pre key={i} className="code"><code>{part}</code></pre>
      : <span key={i} className="text">{part}</span>
  )
}

export default function Message({ msg, profile, compact, mine, onDelete }) {
  const time = new Date(msg.created_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
  return (
    <div className={'message' + (compact ? ' compact' : '')}>
      {compact ? <div className="avatar-space" /> : <Avatar profile={profile} />}
      <div className="body">
        {!compact && (
          <div className="meta">
            <b style={{ color: profile?.name_color }}>{profile?.username || 'someone'}</b>
            <small className="muted">{time}</small>
          </div>
        )}
        {renderContent(msg.content)}
        {msg.attachment_url && (
          <img
            className={'attachment ' + (msg.attachment_type || '')}
            src={msg.attachment_url} alt=""
            onClick={() => window.open(msg.attachment_url, '_blank')}
          />
        )}
      </div>
      {mine && <button className="icon delete" title="Delete" onClick={onDelete}>🗑️</button>}
    </div>
  )
}
