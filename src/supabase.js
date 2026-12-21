import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!url || !key) {
  console.error('Missing Supabase keys! Copy .env.example to .env and fill it in.')
}

export const supabase = createClient(url, key)

// Upload a file to the "uploads" bucket and return its public URL
export async function uploadFile(file, folder = 'chat') {
  const ext = file.name?.split('.').pop() || 'png'
  const path = `${folder}/${crypto.randomUUID()}.${ext}`
  const { error } = await supabase.storage.from('uploads').upload(path, file)
  if (error) throw error
  return supabase.storage.from('uploads').getPublicUrl(path).data.publicUrl
}
