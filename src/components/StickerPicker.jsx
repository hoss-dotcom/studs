import { useEffect, useRef, useState } from 'react'
import { supabase, uploadFile } from '../supabase.js'

// Shared sticker pack: anyone on the team can add PNG/GIF stickers
export default function StickerPicker({ onPick, onClose }) {
  const [stickers, setStickers] = useState([])
  const [busy, setBusy] = useState(false)
  const fileRef = useRef(null)

  useEffect(() => {
    supabase.from('stickers').select('*').order('created_at')
      .then(({ data }) => setStickers(data || []))
  }, [])

  async function addSticker(file) {
    if (!file) return
    const name = prompt('Sticker name?', file.name.replace(/\.\w+$/, '')) || 'sticker'
    setBusy(true)
    try {
      const url = await uploadFile(file, 'stickers')
      const { data, error } = await supabase.from('stickers').insert({ name, url }).select().single()
      if (error) throw error
      setStickers((s) => [...s, data])
    } catch (e) { alert(e.message) }
    setBusy(false)
  }

  return (
    <div className="popover stickers">
      <div className="popover-head">
        <b>Stickers</b>
        <button className="icon" onClick={onClose}>✕</button>
      </div>
      <div className="sticker-grid">
        {stickers.map((s) => (
          <button key={s.id} className="sticker" title={s.name} onClick={() => onPick(s)}>
            <img src={s.url} alt={s.name} />
          </button>
        ))}
        <button className="sticker add" disabled={busy} onClick={() => fileRef.current.click()}>
          {busy ? '…' : '＋'}
        </button>
      </div>
      <input ref={fileRef} type="file" accept="image/png,image/gif,image/webp" hidden
        onChange={(e) => { addSticker(e.target.files[0]); e.target.value = '' }} />
    </div>
  )
}
