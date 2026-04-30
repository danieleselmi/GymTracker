'use client'

import { useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { ArrowLeft, Plus, Trash2, CheckCircle2, SkipForward, TrendingUp, TrendingDown, Minus } from 'lucide-react'
import Link from 'next/link'
import { toast } from 'sonner'
import { calcVolume, deltaPercent, formatDelta } from '@/lib/calculations'

type SetRow = {
  id?: string
  set_number: number
  reps: string
  kg: string
  skipped: boolean
  notes: string
  dirty: boolean
}

type Props = {
  session: any
  day: any
  plannedExercises: any[]
  existingSets: any[]
  prevSets: any[]
}

function buildInitialSets(pe: any, existingSets: any[], week: number): SetRow[] {
  const existing = existingSets.filter(s => s.planned_exercise_id === pe.id)
  if (existing.length > 0) {
    return existing.map(s => ({
      id: s.id,
      set_number: s.set_number,
      reps: s.reps?.toString() ?? '',
      kg: s.kg?.toString() ?? '',
      skipped: s.skipped,
      notes: s.notes ?? '',
      dirty: false,
    }))
  }
  // Usa target come default
  const target = pe.weekly_targets?.find((t: any) => t.week_number === week)
    ?? pe.weekly_targets?.find((t: any) => t.week_number === 1)
  const numSets = target?.target_sets ?? 3
  return Array.from({ length: numSets }, (_, i) => ({
    set_number: i + 1,
    reps: target?.target_reps?.toString() ?? '',
    kg: target?.target_kg?.toString() ?? '',
    skipped: false,
    notes: '',
    dirty: false,
  }))
}

export function WorkoutLogger({ session, day, plannedExercises, existingSets, prevSets }: Props) {
  const router = useRouter()
  const supabase = createClient()

  const [setsMap, setSetsMap] = useState<Map<string, SetRow[]>>(() => {
    const map = new Map<string, SetRow[]>()
    plannedExercises.forEach(pe => {
      map.set(pe.id, buildInitialSets(pe, existingSets, session.week_number))
    })
    return map
  })

  const [sessionNotes, setSessionNotes] = useState(session.notes ?? '')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  function updateSet(peId: string, idx: number, field: keyof SetRow, value: string | boolean) {
    setSetsMap(prev => {
      const next = new Map(prev)
      const sets = [...(next.get(peId) ?? [])]
      sets[idx] = { ...sets[idx], [field]: value, dirty: true }
      next.set(peId, sets)
      return next
    })
  }

  function addSet(peId: string) {
    setSetsMap(prev => {
      const next = new Map(prev)
      const sets = [...(next.get(peId) ?? [])]
      const last = sets[sets.length - 1]
      sets.push({
        set_number: sets.length + 1,
        reps: last?.reps ?? '',
        kg: last?.kg ?? '',
        skipped: false,
        notes: '',
        dirty: true,
      })
      next.set(peId, sets)
      return next
    })
  }

  function removeSet(peId: string, idx: number) {
    setSetsMap(prev => {
      const next = new Map(prev)
      const sets = (next.get(peId) ?? []).filter((_, i) => i !== idx).map((s, i) => ({ ...s, set_number: i + 1 }))
      next.set(peId, sets)
      return next
    })
  }

  function getPrevSetsForExercise(pe: any): any[] {
    return prevSets.filter(s => s.planned_exercise_id === pe.id)
  }

  function getVolumeDelta(pe: any, currentSets: SetRow[]) {
    const prev = getPrevSetsForExercise(pe)
    if (!prev.length) return null
    const prevVol = calcVolume(prev as any).volume
    const currVol = currentSets
      .filter(s => !s.skipped && s.reps)
      .reduce((sum, s) => sum + (Number(s.reps) || 0) * (Number(s.kg) || 0), 0)
    if (prevVol === 0 && currVol === 0) return null
    return deltaPercent(prevVol, currVol)
  }

  async function saveAll() {
    setSaving(true)
    const setsToUpsert: any[] = []

    setsMap.forEach((sets, peId) => {
      sets.forEach(s => {
        setsToUpsert.push({
          ...(s.id ? { id: s.id } : {}),
          session_id: session.id,
          planned_exercise_id: peId,
          set_number: s.set_number,
          reps: s.reps ? Number(s.reps) : null,
          kg: s.kg ? Number(s.kg) : null,
          skipped: s.skipped,
          notes: s.notes || null,
        })
      })
    })

    const { error } = await supabase.from('workout_sets').upsert(setsToUpsert, { onConflict: 'id' })

    if (sessionNotes !== session.notes) {
      await supabase.from('workout_sessions').update({ notes: sessionNotes }).eq('id', session.id)
    }

    if (error) {
      toast.error('Errore nel salvataggio')
    } else {
      setSaved(true)
      toast.success('Allenamento salvato!')
      setTimeout(() => router.push(`/cicli/${session.cycle_id}`), 800)
    }
    setSaving(false)
  }

  return (
    <div className="p-4 md:p-6 max-w-2xl mx-auto space-y-4 pb-24">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link href={`/cicli/${session.cycle_id}`}>
          <Button variant="ghost" size="icon"><ArrowLeft className="h-4 w-4" /></Button>
        </Link>
        <div>
          <h1 className="text-xl font-bold">{day?.name ?? 'Allenamento'}</h1>
          <p className="text-sm text-muted-foreground">Settimana {session.week_number}</p>
        </div>
      </div>

      {/* Esercizi */}
      {plannedExercises.map((pe, exIdx) => {
        const sets = setsMap.get(pe.id) ?? []
        const target = pe.weekly_targets?.find((t: any) => t.week_number === session.week_number)
          ?? pe.weekly_targets?.find((t: any) => t.week_number === 1)
        const delta = getVolumeDelta(pe, sets)
        const prevPeSets = getPrevSetsForExercise(pe)

        return (
          <Card key={pe.id}>
            <CardHeader className="pb-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <CardTitle className="text-sm font-semibold">{pe.exercises?.name}</CardTitle>
                    {pe.exercises?.muscle_groups?.name && (
                      <Badge variant="outline" className="text-xs py-0">{pe.exercises.muscle_groups.name}</Badge>
                    )}
                    {delta !== null && (
                      <Badge
                        variant={delta >= 0 ? 'default' : 'destructive'}
                        className="text-xs py-0 gap-1"
                      >
                        {delta >= 0.01 ? <TrendingUp className="h-2.5 w-2.5" /> : delta <= -0.01 ? <TrendingDown className="h-2.5 w-2.5" /> : <Minus className="h-2.5 w-2.5" />}
                        {formatDelta(delta)} vs W{session.week_number - 1}
                      </Badge>
                    )}
                  </div>
                  {pe.notes && <p className="text-xs text-muted-foreground mt-0.5">{pe.notes}</p>}
                  {target && (
                    <p className="text-xs text-muted-foreground">
                      Target: {target.target_sets}×{target.target_reps} rep{target.target_kg ? ` @${target.target_kg}kg` : ''}
                    </p>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              {/* Header colonne */}
              <div className="grid grid-cols-12 gap-1 text-xs text-muted-foreground px-1">
                <div className="col-span-1">#</div>
                <div className="col-span-4">Rep</div>
                <div className="col-span-4">Kg</div>
                <div className="col-span-3"></div>
              </div>

              {sets.map((s, i) => (
                <div key={i} className={`grid grid-cols-12 gap-1 items-center ${s.skipped ? 'opacity-40' : ''}`}>
                  <div className="col-span-1 text-xs text-muted-foreground font-medium">{i + 1}</div>
                  <div className="col-span-4">
                    <Input
                      type="number"
                      min={0}
                      step={1}
                      value={s.reps}
                      onChange={e => updateSet(pe.id, i, 'reps', e.target.value)}
                      disabled={s.skipped}
                      className="h-8 text-sm"
                      placeholder={prevPeSets[i]?.reps?.toString() ?? target?.target_reps?.toString() ?? '—'}
                    />
                  </div>
                  <div className="col-span-4">
                    <Input
                      type="number"
                      min={0}
                      step={0.5}
                      value={s.kg}
                      onChange={e => updateSet(pe.id, i, 'kg', e.target.value)}
                      disabled={s.skipped}
                      className="h-8 text-sm"
                      placeholder={prevPeSets[i]?.kg?.toString() ?? target?.target_kg?.toString() ?? '—'}
                    />
                  </div>
                  <div className="col-span-3 flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground"
                      onClick={() => updateSet(pe.id, i, 'skipped', !s.skipped)}
                      title="Salta serie"
                    >
                      <SkipForward className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      onClick={() => removeSet(pe.id, i)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))}

              {/* Volume riepilogo */}
              {sets.some(s => !s.skipped && s.reps) && (
                <div className="text-xs text-muted-foreground pt-1 border-t flex gap-4">
                  <span>
                    Rep totali: <strong>
                      {sets.filter(s => !s.skipped).reduce((sum, s) => sum + (Number(s.reps) || 0), 0)}
                    </strong>
                  </span>
                  <span>
                    Volume: <strong>
                      {Math.round(sets.filter(s => !s.skipped).reduce((sum, s) => sum + (Number(s.reps) || 0) * (Number(s.kg) || 0), 0))} kg
                    </strong>
                  </span>
                </div>
              )}

              <Button
                variant="outline"
                size="sm"
                className="w-full h-7 text-xs"
                onClick={() => addSet(pe.id)}
              >
                <Plus className="h-3 w-3 mr-1" />
                Aggiungi serie
              </Button>
            </CardContent>
          </Card>
        )
      })}

      {/* Note sessione */}
      <Card>
        <CardContent className="pt-4">
          <Label className="text-sm font-medium mb-2 block">Note sessione</Label>
          <Textarea
            placeholder="Come è andato l'allenamento?"
            value={sessionNotes}
            onChange={e => setSessionNotes(e.target.value)}
            rows={3}
          />
        </CardContent>
      </Card>

      {/* Salva */}
      <div className="fixed bottom-0 left-0 right-0 md:left-56 bg-background border-t p-4">
        <Button
          className="w-full max-w-2xl mx-auto flex"
          size="lg"
          onClick={saveAll}
          disabled={saving || saved}
        >
          {saved ? (
            <><CheckCircle2 className="h-4 w-4 mr-2" />Salvato!</>
          ) : saving ? (
            'Salvataggio...'
          ) : (
            'Salva allenamento'
          )}
        </Button>
      </div>
    </div>
  )
}

function Label({ children, className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement> & { className?: string }) {
  return <label className={className} {...props}>{children}</label>
}
