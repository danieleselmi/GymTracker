'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Zap, ZapOff, Trash2, MoreHorizontal } from 'lucide-react'
import { toast } from 'sonner'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

type Props = { cycleId: string; isActive: boolean }

export function CycleActions({ cycleId, isActive }: Props) {
  const router = useRouter()
  const supabase = createClient()
  const [loading, setLoading] = useState(false)

  async function toggleActive() {
    setLoading(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    if (!isActive) {
      // Disattiva tutti gli altri
      await supabase.from('cycles').update({ is_active: false }).eq('user_id', user.id)
    }
    await supabase.from('cycles').update({ is_active: !isActive }).eq('id', cycleId)
    toast.success(isActive ? 'Ciclo disattivato' : 'Ciclo attivato')
    router.refresh()
    setLoading(false)
  }

  async function deleteCycle() {
    setLoading(true)
    await supabase.from('cycles').delete().eq('id', cycleId)
    toast.success('Ciclo eliminato')
    router.push('/cicli')
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="icon">
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={toggleActive} disabled={loading}>
          {isActive ? (
            <><ZapOff className="h-4 w-4 mr-2" />Disattiva ciclo</>
          ) : (
            <><Zap className="h-4 w-4 mr-2" />Attiva ciclo</>
          )}
        </DropdownMenuItem>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <DropdownMenuItem
              className="text-destructive focus:text-destructive"
              onSelect={e => e.preventDefault()}
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Elimina ciclo
            </DropdownMenuItem>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Eliminare il ciclo?</AlertDialogTitle>
              <AlertDialogDescription>
                Verranno eliminati anche tutti i giorni, gli esercizi e le sessioni registrate. Questa azione non è reversibile.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Annulla</AlertDialogCancel>
              <AlertDialogAction onClick={deleteCycle} className="bg-destructive hover:bg-destructive/90">
                Elimina
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
