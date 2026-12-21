import { useState } from 'react'
import { supabase, uploadFile } from '../supabase.js'
import { DEFAULT_THEME, PRESETS, applyTheme } from '../theme.js'
import Avatar from './Avatar.jsx'

const COLOR_FIELDS = [
  ['bg', 'Background'], ['panel', 'Panels'], ['sidebar', 'Sidebar'],
  ['accent', 'Accent'], ['text', 'Text'], ['muted', 'Faded text'], ['bubble', 'Code / bubbles'],
]
const FONTS = {
  Rounded: "'Nunito', system-ui, sans-serif",
  Clean: 'system-ui, sans-serif',
  Comic: "'Comic Sans MS', 'Comic Neue', cursive",
  Code: "'Courier New', monospace",
  Chunky: "Impact, 'Arial Black', sans-serif",
}

export default function Settings({ me, onClose }) {
  const [profile, setProfile] = useState(me)
  const [theme, setTheme] = useState({ ...DEFAULT_THEME, ...me.theme })
  const [saving, setSaving] = useState(false)

  function updateTheme(changes) {
    const t = { ...theme, ...changes }
    setTheme(t)
    applyTheme(t) // live preview
  }

  async function pickImage(field) {
    const input = document.createElement('input')
    input.type = 'file'; input.accept = 'image/*'
    input.onchange = async () => {
      const file = input.files[0]
      if (!file) return
      try {
        const url = await uploadFile(file, field === 'avatar' ? 'avatars' : 'backgrounds')
        if (field === 'avatar') setProfile((p) => ({ ...p, avatar_url: url }))
        else updateTheme({ bgImage: url })
      } catch (e) { alert(e.message) }
    }
    input.click()
  }

  async function save() {
    setSaving(true)
    const { error } = await supabase.from('profiles').update({
      username: profile.username, name_color: profile.name_color,
      status: profile.status, avatar_url: profile.avatar_url, theme,
    }).eq('id', me.id)
    setSaving(false)
    if (error) alert(error.message)
    else onClose()
  }

  function cancel() { applyTheme({ ...DEFAULT_THEME, ...me.theme }); onClose() }

  return (
    <div className="modal-bg" onClick={cancel}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>🎨 Customize</h2>

        <h3>Profile</h3>
        <div className="row">
          <button className="avatar-btn" onClick={() => pickImage('avatar')} title="Change avatar">
            <Avatar profile={profile} size={64} />
          </button>
          <div className="grow">
            <input value={profile.username} placeholder="Username"
              onChange={(e) => setProfile({ ...profile, username: e.target.value })} />
            <input value={profile.status || ''} placeholder="Status (e.g. 🔨 scripting the shop)"
              onChange={(e) => setProfile({ ...profile, status: e.target.value })} />
          </div>
          <label className="color">
            Name colour
            <input type="color" value={profile.name_color || '#ffffff'}
              onChange={(e) => setProfile({ ...profile, name_color: e.target.value })} />
          </label>
        </div>

        <h3>Theme presets</h3>
        <div className="presets">
          {Object.entries(PRESETS).map(([name, p]) => (
            <button key={name} className="preset" style={{ background: p.bg, color: p.text, borderColor: p.accent }}
              onClick={() => updateTheme({ ...p, bgImage: theme.bgImage })}>
              {name}
            </button>
          ))}
        </div>

        <h3>Colours</h3>
        <div className="colors">
          {COLOR_FIELDS.map(([key, label]) => (
            <label key={key} className="color">
              {label}
              <input type="color" value={theme[key]} onChange={(e) => updateTheme({ [key]: e.target.value })} />
            </label>
          ))}
        </div>

        <h3>Font &amp; shape</h3>
        <div className="row">
          <select value={theme.font} onChange={(e) => updateTheme({ font: e.target.value })}>
            {Object.entries(FONTS).map(([n, f]) => <option key={n} value={f}>{n}</option>)}
          </select>
          <label className="grow">
            Roundness
            <input type="range" min="0" max="28" value={parseInt(theme.radius)}
              onChange={(e) => updateTheme({ radius: e.target.value + 'px' })} />
          </label>
        </div>

        <h3>Background image</h3>
        <div className="row">
          <button onClick={() => pickImage('bg')}>Upload background (GIFs work!)</button>
          {theme.bgImage && <button onClick={() => updateTheme({ bgImage: '' })}>Remove</button>}
        </div>

        <div className="row end">
          <button className="secondary" onClick={cancel}>Cancel</button>
          <button onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
        </div>
      </div>
    </div>
  )
}
