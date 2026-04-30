'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Play, Plus, ChevronDown, ChevronUp, CheckCircle2 } from 'lucide-react'
import { toast } from 'sonner'
import { ExerciseBuilderDialog } from '@/components/exercise-builder-dialog'

type Props = {
  day: any
  cycle: any
  currentWeek: number
  sessions: any[]
}

export function DayCard({ day, cycle, currentWeek, sessions }: Props) {
  const router = useRouter()
  const supabase = createClient()
  const [expanded, setExpanded] = useState(false)
  const [starting, setStarting] = useState(false)

  const hasSession = sessions.length > 0
  const exercises = day.planned_exercises?.sort((a: any, b: any) => a.sort_order - b.sort_order) ?? []

  async function startWorkout() {
    setStarting(true)
    // Crea sessione
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { data: session, error } = await supabase
      .from('workout_sessions')
      .insert({
        user_id: user.id,
        training_day_id: day.id,
        cycle_id: cycle.id,
        week_number: currentWeek,
        notes: null,
      })
      .select()
      .single()

    if (error || !session) {
      toast.error('Errore nell\'avvio della sessione')
      setStarting(false)
      return
    }

    router.push(`/sessioni/${session.id}/log`)
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <CardTitle className="text-base">{day.name}</CardTitle>
            {hasSession && (
              <Badge variant="secondary" className="text-xs gap-1">
                <CheckCircle2 className="h-3 w-3 text-green-500" />
                Completato W{currentWeek}
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => setExpanded(!expanded)}
            >
              {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </Button>
            <Button size="sm" onClick={startWorkout} disabled={starting}>
              <Play className="h-3.5 w-3.5 mr-1.5" />
              {starting ? 'Avvio...' : 'Allena'}
            </Button>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">{exercises.length} esercizi</p>
      </CardHeader>

      {expanded && (
        <CardContent className="pt-0 space-y-2">
          {exercises.length === 0 ? (
            <p className="text-sm text-muted-foreground py-2">Nessun esercizio aggiunto</p>
          ) : (
            exercises.map((pe: any, idx: number) => {
              const target = pe.weekly_targets?.find((t: any) => t.week_number === currentWeek)
                ?? pe.weekly_targets?.find((t: any) => t.week_number === 1)
              return (
                <div key={pe.id} className="flex items-center gap-3 py-1.5 border-b last:border-0">
                  <span className="text-xs text-muted-foreground w-5">{idx + 1}.</span>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">{pe.exercises?.name}</span>
                      {pe.exercises?.muscle_groups?.name && (
                        <Badge variant="outline" className="text-xs py-0">
                          {pe.exercises.muscle_groups.name}
                        </Badge>
                      )}
                    </div>
                    {pe.notes && <p className="text-xs text-muted-foreground">{pe.notes}</p>}
                  </div>
                  {target && (
                    <div className="text-xs text-right text-muted-foreground">
                      <div>{target.target_sets}×{target.target_reps} rep</div>
                      {target.target_kg ? <div>@{target.target_kg}kg</div> : null}
                    </div>
                  )}
                </div>
              )
            })
          )}
          <ExerciseBuilderDialog dayId={day.id} numWeeks={cycle.num_weeks} onAdded={() => router.refresh()} />
        </CardContent>
      )}
    </Card>
  )
}
