import { createClient } from '@/lib/supabase/server'
import { redirect, notFound } from 'next/navigation'
import { WorkoutLogger } from '@/components/workout-logger'

export default async function LogWorkoutPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data: session } = await supabase
    .from('workout_sessions')
    .select('*')
    .eq('id', id)
    .eq('user_id', user.id)
    .single()

  if (!session) notFound()

  const { data: day } = await supabase
    .from('training_days')
    .select('*')
    .eq('id', session.training_day_id)
    .single()

  const { data: plannedExercises } = await supabase
    .from('planned_exercises')
    .select(`
      *,
      exercises(*, muscle_groups(*)),
      weekly_targets(*)
    `)
    .eq('training_day_id', session.training_day_id)
    .order('sort_order', { ascending: true })

  // Carica serie già salvate
  const { data: existingSets } = await supabase
    .from('workout_sets')
    .select('*')
    .eq('session_id', id)

  // Storico per confronto settimana precedente
  const { data: prevSession } = session.week_number > 1 ? await supabase
    .from('workout_sessions')
    .select('id')
    .eq('training_day_id', session.training_day_id)
    .eq('cycle_id', session.cycle_id)
    .eq('week_number', session.week_number - 1)
    .single() : { data: null }

  const { data: prevSets } = prevSession ? await supabase
    .from('workout_sets')
    .select('*')
    .eq('session_id', prevSession.id) : { data: null }

  return (
    <WorkoutLogger
      session={session}
      day={day}
      plannedExercises={plannedExercises ?? []}
      existingSets={existingSets ?? []}
      prevSets={prevSets ?? []}
    />
  )
}
