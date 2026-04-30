'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { ArrowLeft, Plus, Trash2 } from 'lucide-react'
import Link from 'next/link'
import { toast } from 'sonner'

type DayInput = { name: string }

export default function NuovoCicloPage() {
  const router = useRouter()
  const supabase = createClient()

  const [name, setName] = useState('')
  const [numWeeks, setNumWeeks] = useState(4)
  const [startDate, setStartDate] = useState('')
  const [notes, setNotes] = useState('')
  const [days, setDays] = useState<DayInput[]>([
    { name: 'Giorno 1' },
    { name: 'Giorno 2' },
    { name: 'Giorno 3' },
    { name: 'Giorno 4' },
  ])
  const [loading, setLoading] = useState(false)

  function addDay() {
    setDays(d => [...d, { name: `Giorno ${d.length + 1}` }])
  }

  function removeDay(i: number) {
    setDays(d => d.filter((_, idx) => idx !== i))
  }

  function updateDay(i: number, name: string) {
    setDays(d => d.map((day, idx) => idx === i ? { name } : day))
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    setLoading(true)

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    // Disattiva altri cicli
    await supabase
      .from('cycles')
      .update({ is_active: false })
      .eq('user_id', user.id)

    // Crea ciclo
    const { data: cycle, error } = await supabase
      .from('cycles')
      .insert({
        user_id: user.id,
        name: name.trim(),
        num_weeks: numWeeks,
        start_date: startDate || null,
        notes: notes || null,
        is_active: true,
      })
      .select()
      .single()

    if (error || !cycle) {
      toast.error('Errore nella creazione del ciclo')
      setLoading(false)
      return
    }

    // Crea giorni
    const daysToInsert = days
      .filter(d => d.name.trim())
      .map((d, i) => ({
        cycle_id: cycle.id,
        day_number: i + 1,
        name: d.name.trim(),
        sort_order: i,
      }))

    await supabase.from('training_days').insert(daysToInsert)

    toast.success('Ciclo creato!')
    router.push(`/cicli/${cycle.id}`)
  }

  return (
    <div className="p-4 md:p-6 max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/cicli">
          <Button variant="ghost" size="icon"><ArrowLeft className="h-4 w-4" /></Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold">Nuovo ciclo</h1>
          <p className="text-sm text-muted-foreground">Configura la scheda di allenamento</p>
        </div>
      </div>

      <form onSubmit={handleCreate} className="space-y-6">
        <Card>
          <CardHeader><CardTitle className="text-base">Informazioni ciclo</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Nome *</Label>
              <Input
                id="name"
                placeholder="Es. Scheda Ottobre 2024"
                value={name}
                onChange={e => setName(e.target.value)}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="weeks">Numero di settimane</Label>
                <Input
                  id="weeks"
                  type="number"
                  min={1}
                  max={16}
                  value={numWeeks}
                  onChange={e => setNumWeeks(Number(e.target.value))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="startDate">Data inizio (opzionale)</Label>
                <Input
                  id="startDate"
                  type="date"
                  value={startDate}
                  onChange={e => setStartDate(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="notes">Note (opzionale)</Label>
              <Textarea
                id="notes"
                placeholder="Obiettivi del ciclo..."
                value={notes}
                onChange={e => setNotes(e.target.value)}
                rows={2}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Giorni di allenamento</CardTitle>
            <CardDescription>
              Aggiungi gli esercizi dopo aver creato il ciclo
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {days.map((day, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground w-6">{i + 1}.</span>
                <Input
                  value={day.name}
                  onChange={e => updateDay(i, e.target.value)}
                  placeholder={`Giorno ${i + 1}`}
                  className="flex-1"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => removeDay(i)}
                  className="text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" onClick={addDay}>
              <Plus className="h-4 w-4 mr-2" />
              Aggiungi giorno
            </Button>
          </CardContent>
        </Card>

        <Button type="submit" className="w-full" disabled={loading || !name.trim()}>
          {loading ? 'Creazione...' : 'Crea ciclo e aggiungi esercizi →'}
        </Button>
      </form>
    </div>
  )
}
