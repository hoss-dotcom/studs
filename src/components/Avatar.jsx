export default function Avatar({ profile, size = 36 }) {
  const style = { width: size, height: size }
  if (profile?.avatar_url) return <img className="avatar" src={profile.avatar_url} style={style} alt="" />
  return (
    <div className="avatar" style={{ ...style, background: profile?.name_color || '#666' }}>
      {(profile?.username || '?')[0].toUpperCase()}
    </div>
  )
}
