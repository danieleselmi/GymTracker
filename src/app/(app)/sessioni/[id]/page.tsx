import { createClient } from '@/lib/supabase/server'
import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ArrowLeft, Edit } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { it } from 'date-fns/locale'
import { calcVolume } from '@/lib/calculations'

export default async function SessionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data: session } = await supabase
    .from('workout_sessions')
    .select('*, training_days(*)')
    .eq('id', id)
    .eq('user_id', user.id)
    .single()

  if (!session) notFound()

  const { data: sets } = await supabase
    .from('workout_sets')
    .select('*, planned_exercises(*, exercises(*, muscle_groups(*)))')
    .eq('session_id', id)
    .order('set_number', { ascending: true })

  // Raggruppa per esercizio
  const byExercise = new Map<string, { pe: any; sets: any[] }>()
  sets?.forEach(s => {
    const peId = s.planned_exercise_id
    if (!byExercise.has(peId)) {
      byExercise.set(peId, { pe: s.planned_exercises, sets: [] })
    }
    byExercise.get(peId)!.sets.push(s)
  })

  const totalVolume = sets?.reduce((sum, s) => sum + (!s.skipped ? (s.reps ?? 0) * (s.kg ?? 0) : 0), 0) ?? 0
  const totalReps = sets?.reduce((sum, s) => sum + (!s.skipped ? (s.reps ?? 0) : 0), 0) ?? 0

  return (
    <div className="p-4 md:p-6 max-w-2xl mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href={`/cicli/${session.cycle_id}`}>
            <Button variant="ghost" size="icon"><ArrowLeft className="h-4 w-4" /></Button>
          </Link>
          <div>
            <h1 className="text-xl font-bold">{(session.training_days as any)?.name ?? 'Sessione'}</h1>
            <p className="text-sm text-muted-foreground">
              {format(parseISO(session.completed_at), "EEEE d MMMM yyyy 'alle' HH:mm", { locale: it })}
              {' · '}Settimana {session.week_number}
            </p>
          </div>
        </div>
        <Link href={`/sessioni/${id}/log`}>
          <Button variant="outline" size="sm"><Edit className="h-3.5 w-3.5 mr-1.5" />Modifica</Button>
        </Link>
      </div>

      {/* Riepilogo */}
      <div className="grid grid-cols-2 gap-3">
        <Card>
          <CardContent className="pt-3 pb-3">
            <div className="text-xs text-muted-foreground mb-1">Volume totale</div>
            <div className="text-xl font-bold">{Math.round(totalVolume).toLocaleString()} kg</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-3 pb-3">
            <div className="text-xs text-muted-foreground mb-1">Rep totali</div>
            <div className="text-xl font-bold">{totalReps}</div>
          </CardContent>
        </Card>
      </div>

      {/* Esercizi */}
      {Array.from(byExercise.entries()).map(([peId, { pe, sets: exSets }]) => {
        const { totalReps: exReps, volume: exVol } = calcVolume(exSets)
        return (
          <Card key={peId}>
            <CardHeader className="pb-2">
              <div className="flex items-center gap-2">
                <CardTitle className="text-sm">{pe?.exercises?.name}</CardTitle>
                {pe?.exercises?.muscle_groups?.name && (
                  <Badge variant="outline" className="text-xs py-0">{pe.exercises.muscle_groups.name}</Badge>
                )}
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-1.5">
                {exSets.map((s: any) => (
                  <div key={s.id} className={`flex items-center gap-3 text-sm ${s.skipped ? 'opacity-40 line-through' : ''}`}>
                    <span className="text-muted-foreground w-5">{s.set_number}.</span>
                    <span className="font-medium">{s.reps ?? '—'} rep</span>
                    <span className="text-muted-foreground">@</span>
                    <span className="font-medium">{s.kg ?? '—'} kg</span>
                    {s.kg && s.reps && (
                      <span className="text-xs text-muted-foreground ml-auto">{Math.round(s.reps * s.kg)} kg vol</span>
                    )}
                  </div>
                ))}
              </div>
              <div className="text-xs text-muted-foreground pt-2 border-t mt-2 flex gap-4">
                <span>Rep: <strong>{exReps}</strong></span>
                <span>Volume: <strong>{Math.round(exVol)} kg</strong></span>
              </div>
            </CardContent>
          </Card>
        )
      })}

      {session.notes && (
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground mb-1">Note</p>
            <p className="text-sm">{session.notes}</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
