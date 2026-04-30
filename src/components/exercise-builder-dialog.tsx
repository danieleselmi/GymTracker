'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import type { Exercise, MuscleGroup } from '@/types/database'

type WeekTarget = { sets: string; reps: string; kg: string }

type Props = { dayId: string; numWeeks: number; onAdded: () => void }

export function ExerciseBuilderDialog({ dayId, numWeeks, onAdded }: Props) {
  const supabase = createClient()
  const [open, setOpen] = useState(false)
  const [exercises, setExercises] = useState<Exercise[]>([])
  const [muscleGroups, setMuscleGroups] = useState<MuscleGroup[]>([])
  const [selectedExId, setSelectedExId] = useState('')
  const [newExName, setNewExName] = useState('')
  const [newExMg, setNewExMg] = useState('')
  const [notes, setNotes] = useState('')
  const [sameForAllWeeks, setSameForAllWeeks] = useState(true)
  const [weekTargets, setWeekTargets] = useState<WeekTarget[]>(
    Array.from({ length: numWeeks }, () => ({ sets: '3', reps: '10', kg: '' }))
  )
  const [loading, setLoading] = useState(false)
  const [tab, setTab] = useState<'existing' | 'new'>('existing')

  useEffect(() => {
    if (open) {
      supabase.from('exercises').select('*, muscle_groups(*)').order('name').then(({ data }) => {
        if (data) setExercises(data as Exercise[])
      })
      supabase.from('muscle_groups').select('*').order('name').then(({ data }) => {
        if (data) setMuscleGroups(data)
      })
    }
  }, [open])

  function updateWeekTarget(week: number, field: keyof WeekTarget, value: string) {
    if (sameForAllWeeks) {
      setWeekTargets(prev => prev.map(() => ({ ...prev[0], [field]: value })))
    } else {
      setWeekTargets(prev => prev.map((t, i) => i === week ? { ...t, [field]: value } : t))
    }
  }

  async function handleAdd() {
    setLoading(true)
    let exerciseId = selectedExId

    if (tab === 'new') {
      if (!newExName.trim()) {
        toast.error('Inserisci il nome dell\'esercizio')
        setLoading(false)
        return
      }
      // Crea o trova esercizio
      const { data: existing } = await supabase
        .from('exercises')
        .select('id')
        .ilike('name', newExName.trim())
        .single()

      if (existing) {
        exerciseId = existing.id
      } else {
        const { data: newEx, error } = await supabase
          .from('exercises')
          .insert({
            name: newExName.trim(),
            muscle_group_id: newExMg || null,
          })
          .select()
          .single()
        if (error || !newEx) {
          toast.error('Errore nella creazione dell\'esercizio')
          setLoading(false)
          return
        }
        exerciseId = newEx.id
      }
    }

    if (!exerciseId) {
      toast.error('Seleziona un esercizio')
      setLoading(false)
      return
    }

    // Conta esercizi esistenti per sort_order
    const { count } = await supabase
      .from('planned_exercises')
      .select('*', { count: 'exact', head: true })
      .eq('training_day_id', dayId)

    // Aggiungi planned_exercise
    const { data: pe, error } = await supabase
      .from('planned_exercises')
      .insert({
        training_day_id: dayId,
        exercise_id: exerciseId,
        sort_order: count ?? 0,
        notes: notes.trim() || null,
      })
      .select()
      .single()

    if (error || !pe) {
      toast.error('Errore nell\'aggiunta dell\'esercizio')
      setLoading(false)
      return
    }

    // Aggiungi target settimanali
    const targets = weekTargets
      .map((t, i) => ({
        planned_exercise_id: pe.id,
        week_number: i + 1,
        target_sets: t.sets ? Number(t.sets) : null,
        target_reps: t.reps ? Number(t.reps) : null,
        target_kg: t.kg ? Number(t.kg) : null,
      }))
      .filter(t => t.target_sets || t.target_reps)

    if (targets.length > 0) {
      await supabase.from('weekly_targets').insert(targets)
    }

    toast.success('Esercizio aggiunto!')
    setOpen(false)
    setSelectedExId('')
    setNewExName('')
    setNotes('')
    setWeekTargets(Array.from({ length: numWeeks }, () => ({ sets: '3', reps: '10', kg: '' })))
    setLoading(false)
    onAdded()
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="mt-2 w-full">
          <Plus className="h-4 w-4 mr-2" />
          Aggiungi esercizio
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Aggiungi esercizio</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Tab: esistente vs nuovo */}
          <div className="flex rounded-lg border p-1 gap-1">
            <button
              className={`flex-1 text-sm py-1.5 rounded transition-colors ${tab === 'existing' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}`}
              onClick={() => setTab('existing')}
            >
              Esercizio esistente
            </button>
            <button
              className={`flex-1 text-sm py-1.5 rounded transition-colors ${tab === 'new' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}`}
              onClick={() => setTab('new')}
            >
              Nuovo esercizio
            </button>
          </div>

          {tab === 'existing' ? (
            <div className="space-y-2">
              <Label>Esercizio</Label>
              <Select value={selectedExId} onValueChange={setSelectedExId}>
                <SelectTrigger>
                  <SelectValue placeholder="Cerca esercizio..." />
                </SelectTrigger>
                <SelectContent>
                  {exercises.map(ex => (
                    <SelectItem key={ex.id} value={ex.id}>
                      {ex.name}
                      {(ex as any).muscle_groups?.name ? ` — ${(ex as any).muscle_groups.name}` : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="space-y-2">
                <Label>Nome esercizio *</Label>
                <Input
                  placeholder="Es. Bench Press"
                  value={newExName}
                  onChange={e => setNewExName(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Gruppo muscolare</Label>
                <Select value={newExMg} onValueChange={setNewExMg}>
                  <SelectTrigger>
                    <SelectValue placeholder="Seleziona..." />
                  </SelectTrigger>
                  <SelectContent>
                    {muscleGroups.map(mg => (
                      <SelectItem key={mg.id} value={mg.id}>{mg.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <Label>Note / varianti (opzionale)</Label>
            <Textarea
              placeholder="Es. 3 fermi in discesa - 3-4 rep"
              value={notes}
              onChange={e => setNotes(e.target.value)}
              rows={2}
            />
          </div>

          {/* Target settimanali */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Target settimanali</Label>
              <label className="flex items-center gap-1.5 text-sm text-muted-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={sameForAllWeeks}
                  onChange={e => setSameForAllWeeks(e.target.checked)}
                  className="rounded"
                />
                Uguale per tutte le settimane
              </label>
            </div>

            {sameForAllWeeks ? (
              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-1">
                  <Label className="text-xs">Serie</Label>
                  <Input
                    type="number"
                    min={1}
                    value={weekTargets[0]?.sets}
                    onChange={e => updateWeekTarget(0, 'sets', e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Rep</Label>
                  <Input
                    type="number"
                    min={1}
                    value={weekTargets[0]?.reps}
                    onChange={e => updateWeekTarget(0, 'reps', e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Kg</Label>
                  <Input
                    type="number"
                    min={0}
                    step={0.5}
                    placeholder="—"
                    value={weekTargets[0]?.kg}
                    onChange={e => updateWeekTarget(0, 'kg', e.target.value)}
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {weekTargets.map((t, i) => (
                  <div key={i} className="grid grid-cols-4 gap-2 items-center">
                    <Label className="text-xs text-muted-foreground">W{i + 1}</Label>
                    <Input
                      type="number"
                      min={1}
                      placeholder="Serie"
                      value={t.sets}
                      onChange={e => updateWeekTarget(i, 'sets', e.target.value)}
                    />
                    <Input
                      type="number"
                      min={1}
                      placeholder="Rep"
                      value={t.reps}
                      onChange={e => updateWeekTarget(i, 'reps', e.target.value)}
                    />
                    <Input
                      type="number"
                      min={0}
                      step={0.5}
                      placeholder="Kg"
                      value={t.kg}
                      onChange={e => updateWeekTarget(i, 'kg', e.target.value)}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          <Button onClick={handleAdd} disabled={loading} className="w-full">
            {loading ? 'Aggiunta...' : 'Aggiungi'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
