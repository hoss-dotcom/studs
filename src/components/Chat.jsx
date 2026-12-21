import { useEffect, useRef, useState } from 'react'
import { supabase, uploadFile } from '../supabase.js'
import Message from './Message.jsx'
import StickerPicker from './StickerPicker.jsx'

export default function Chat({ channel, profiles, userId }) {
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const [uploading, setUploading] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [showStickers, setShowStickers] = useState(false)
  const bottomRef = useRef(null)
  const fileRef = useRef(null)

  // Load history + listen for new/deleted messages live
  useEffect(() => {
    supabase.from('messages').select('*').eq('channel_id', channel.id)
      .order('created_at', { ascending: false }).limit(100)
      .then(({ data }) => setMessages((data || []).reverse()))

    const sub = supabase.channel('msgs-' + channel.id)
      .on('postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter: `channel_id=eq.${channel.id}` },
        ({ new: m }) => setMessages((prev) => prev.some((x) => x.id === m.id) ? prev : [...prev, m]))
      .on('postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'messages' },
        ({ old }) => setMessages((prev) => prev.filter((x) => x.id !== old.id)))
      .subscribe()
    return () => { supabase.removeChannel(sub) }
  }, [channel.id])

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  async function send(fields) {
    const { error } = await supabase.from('messages').insert({ channel_id: channel.id, ...fields })
    if (error) alert(error.message)
  }

  async function sendText() {
    const content = text.trim()
    if (!content) return
    setText('')
    await send({ content })
  }

  async function sendFiles(files) {
    const images = [...files].filter((f) => f.type.startsWith('image/'))
    if (!images.length) return
    setUploading(true)
    try {
      for (const f of images) {
        const url = await uploadFile(f, 'chat')
        await send({ content: text.trim(), attachment_url: url, attachment_type: f.type === 'image/gif' ? 'gif' : 'image' })
        setText('')
      }
    } catch (e) { alert('Upload failed: ' + e.message) }
    setUploading(false)
  }

  function onKeyDown(e) {
    // Enter sends, Shift+Enter makes a new line (for code blocks)
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendText() }
  }

  function onPaste(e) {
    const files = [...e.clipboardData.files]
    if (files.length) { e.preventDefault(); sendFiles(files) } // Ctrl+V screenshots
  }

  return (
    <main className="chat"
      onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => { e.preventDefault(); setDragging(false); sendFiles(e.dataTransfer.files) }}>
      <header className="chat-header"><span>{channel.emoji}</span> {channel.name}</header>

      <div className="messages">
        {messages.length === 0 && <p className="muted empty">No messages yet. Say something! 👋</p>}
        {messages.map((m, i) => {
          const prev = messages[i - 1]
          // Group messages from the same person within 5 minutes
          const compact = prev && prev.user_id === m.user_id &&
            new Date(m.created_at) - new Date(prev.created_at) < 5 * 60 * 1000
          return (
            <Message key={m.id} msg={m} profile={profiles[m.user_id]} compact={compact}
              mine={m.user_id === userId}
              onDelete={async () => {
                setMessages((p) => p.filter((x) => x.id !== m.id))
                await supabase.from('messages').delete().eq('id', m.id)
              }} />
          )
        })}
        <div ref={bottomRef} />
      </div>

      {showStickers && (
        <StickerPicker
          onPick={(s) => { setShowStickers(false); send({ attachment_url: s.url, attachment_type: 'sticker' }) }}
          onClose={() => setShowStickers(false)} />
      )}

      <div className="composer">
        <button className="icon" title="Upload image" onClick={() => fileRef.current.click()}>📎</button>
        <input ref={fileRef} type="file" accept="image/*" multiple hidden
          onChange={(e) => { sendFiles(e.target.files); e.target.value = '' }} />
        <textarea rows={1} value={text} placeholder={uploading ? 'Uploading…' : `Message #${channel.name}`}
          onChange={(e) => setText(e.target.value)} onKeyDown={onKeyDown} onPaste={onPaste}
          disabled={uploading} />
        <button className="icon" title="Stickers" onClick={() => setShowStickers((s) => !s)}>🧸</button>
        <button onClick={sendText} disabled={uploading}>Send</button>
      </div>

      {dragging && <div className="drop-overlay">Drop to upload 📥</div>}
    </main>
  )
}
