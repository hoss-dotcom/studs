import { createClient } from '@supabase/supabase-js'

// The publishable key is safe to have in the app (Row Level Security protects the data).
// NEVER put the sb_secret_ / service_role key here.
const url = import.meta.env.VITE_SUPABASE_URL || 'https://luhinnrplueszxxilfnu.supabase.co'
const key = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_iVWZDJ9p2v2rtyAmCfiF4g_YJ2eaU-L'

export const supabase = createClient(url, key)

// Upload a file to the "uploads" bucket and return its public URL
export async function uploadFile(file, folder = 'chat') {
  const ext = file.name?.split('.').pop() || 'png'
  const path = `${folder}/${crypto.randomUUID()}.${ext}`
  const { error } = await supabase.storage.from('uploads').upload(path, file)
  if (error) throw error
  return supabase.storage.from('uploads').getPublicUrl(path).data.publicUrl
}
