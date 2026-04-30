'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Share2, Copy, Trash2, Plus, ExternalLink } from 'lucide-react'
import { toast } from 'sonner'
import { format, parseISO } from 'date-fns'
import { it } from 'date-fns/locale'

type Props = {
  cycles: { id: string; name: string; is_active: boolean }[]
  shareLinks: any[]
}

export function ShareLinksManager({ cycles, shareLinks: initialLinks }: Props) {
  const router = useRouter()
  const supabase = createClient()
  const [links, setLinks] = useState(initialLinks)
  const [selectedCycle, setSelectedCycle] = useState('')
  const [label, setLabel] = useState('Personal Trainer')
  const [creating, setCreating] = useState(false)

  async function createLink() {
    if (!selectedCycle) {
      toast.error('Seleziona un ciclo')
      return
    }
    setCreating(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { data, error } = await supabase
      .from('share_links')
      .insert({
        user_id: user.id,
        cycle_id: selectedCycle,
        label: label.trim() || 'Personal Trainer',
        can_comment: true,
      })
      .select('*, cycles(name)')
      .single()

    if (error || !data) {
      toast.error('Errore nella creazione del link')
    } else {
      setLinks(prev => [data, ...prev])
      toast.success('Link creato!')
    }
    setCreating(false)
  }

  async function deleteLink(id: string) {
    await supabase.from('share_links').delete().eq('id', id)
    setLinks(prev => prev.filter(l => l.id !== id))
    toast.success('Link eliminato')
  }

  function copyLink(token: string) {
    const url = `${window.location.origin}/condividi/${token}`
    navigator.clipboard.writeText(url)
    toast.success('Link copiato!')
  }

  return (
    <div className="p-4 md:p-6 max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Condivisione PT</h1>
        <p className="text-sm text-muted-foreground">Genera link per condividere i progressi con il tuo personal trainer</p>
      </div>

      {/* Crea nuovo link */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Crea nuovo link</CardTitle>
          <CardDescription>Il PT potrà vedere tutto il ciclo e aggiungere commenti</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Ciclo da condividere</Label>
            <Select value={selectedCycle} onValueChange={setSelectedCycle}>
              <SelectTrigger>
                <SelectValue placeholder="Seleziona ciclo..." />
              </SelectTrigger>
              <SelectContent>
                {cycles.map(c => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                    {c.is_active && ' (attivo)'}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Nome / etichetta</Label>
            <Input
              value={label}
              onChange={e => setLabel(e.target.value)}
              placeholder="Es. Personal Trainer, Coach Marco..."
            />
          </div>
          <Button onClick={createLink} disabled={creating || !selectedCycle} className="w-full">
            <Plus className="h-4 w-4 mr-2" />
            {creating ? 'Creazione...' : 'Genera link'}
          </Button>
        </CardContent>
      </Card>

      {/* Link esistenti */}
      {links.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Link attivi</h2>
          {links.map(link => (
            <Card key={link.id}>
              <CardContent className="pt-4 pb-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-sm">{link.label}</span>
                      <Badge variant="secondary" className="text-xs">{link.cycles?.name ?? '—'}</Badge>
                      {link.can_comment && (
                        <Badge variant="outline" className="text-xs">Può commentare</Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      Creato il {format(parseISO(link.created_at), "d MMM yyyy", { locale: it })}
                    </p>
                    <code className="text-xs text-muted-foreground truncate block mt-1">
                      {typeof window !== 'undefined' ? `${window.location.origin}/condividi/${link.token}` : `/condividi/${link.token}`}
                    </code>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => copyLink(link.token)}
                      title="Copia link"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </Button>
                    <a href={`/condividi/${link.token}`} target="_blank" rel="noreferrer">
                      <Button variant="ghost" size="icon" className="h-8 w-8" title="Apri link">
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Button>
                    </a>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      onClick={() => deleteLink(link.id)}
                      title="Elimina link"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {links.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <Share2 className="h-10 w-10 mx-auto mb-3 opacity-40" />
          <p className="text-sm">Nessun link ancora. Crea il primo per condividere con il tuo PT.</p>
        </div>
      )}
    </div>
  )
}
