import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { ShareLinksManager } from '@/components/share-links-manager'

export default async function CondivisionePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data: cycles } = await supabase
    .from('cycles')
    .select('id, name, is_active')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  const { data: shareLinks } = await supabase
    .from('share_links')
    .select('*, cycles(name)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  return <ShareLinksManager cycles={cycles ?? []} shareLinks={shareLinks ?? []} />
}
