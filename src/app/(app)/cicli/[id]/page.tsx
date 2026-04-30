import { createClient } from '@/lib/supabase/server'
import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ArrowLeft, Plus, Play, Settings } from 'lucide-react'
import { CycleActions } from '@/components/cycle-actions'
import { DayCard } from '@/components/day-card'
import { format, parseISO } from 'date-fns'
import { it } from 'date-fns/locale'

export default async function CycleDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data: cycle } = await supabase
    .from('cycles')
    .select('*')
    .eq('id', id)
    .eq('user_id', user.id)
    .single()

  if (!cycle) notFound()

  const { data: days } = await supabase
    .from('training_days')
    .select(`
      *,
      planned_exercises(
        *,
        exercises(*, muscle_groups(*)),
        weekly_targets(*)
      )
    `)
    .eq('cycle_id', id)
    .order('sort_order', { ascending: true })

  const { data: sessions } = await supabase
    .from('workout_sessions')
    .select('*')
    .eq('cycle_id', id)
    .order('completed_at', { ascending: false })

  // Calcola settimana attuale basata sulla data inizio
  const currentWeek = (() => {
    if (!cycle.start_date) return 1
    const start = new Date(cycle.start_date)
    const now = new Date()
    const diff = Math.floor((now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24 * 7))
    return Math.min(Math.max(1, diff + 1), cycle.num_weeks)
  })()

  // Sessioni per giorno e settimana
  const sessionMap = new Map<string, typeof sessions>()
  sessions?.forEach(s => {
    const key = `${s.training_day_id}-${s.week_number}`
    if (!sessionMap.has(key)) sessionMap.set(key, [])
    sessionMap.get(key)!.push(s)
  })

  return (
    <div className="p-4 md:p-6 max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href="/cicli">
            <Button variant="ghost" size="icon"><ArrowLeft className="h-4 w-4" /></Button>
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold">{cycle.name}</h1>
              {cycle.is_active && <Badge>Attivo</Badge>}
            </div>
            <p className="text-sm text-muted-foreground">
              {cycle.num_weeks} settimane
              {cycle.start_date && ` · Inizio ${format(parseISO(cycle.start_date), 'd MMM yyyy', { locale: it })}`}
              {' · '}Settimana attuale: <strong>{currentWeek}</strong>
            </p>
          </div>
        </div>
        <CycleActions cycleId={cycle.id} isActive={cycle.is_active} />
      </div>

      {/* Settimane */}
      <div className="flex gap-2 flex-wrap">
        {Array.from({ length: cycle.num_weeks }, (_, i) => i + 1).map(w => (
          <Badge
            key={w}
            variant={w === currentWeek ? 'default' : 'outline'}
            className="cursor-default"
          >
            W{w}
          </Badge>
        ))}
      </div>

      {/* Giorni */}
      {(!days || days.length === 0) ? (
        <Card className="border-dashed">
          <CardContent className="text-center py-12">
            <p className="text-muted-foreground mb-4">Nessun giorno configurato</p>
            <p className="text-sm text-muted-foreground">Ricrea il ciclo per aggiungere i giorni</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {days.map(day => (
            <DayCard
              key={day.id}
              day={day}
              cycle={cycle}
              currentWeek={currentWeek}
              sessions={sessionMap.get(`${day.id}-${currentWeek}`) ?? []}
            />
          ))}
        </div>
      )}

      {/* Storico sessioni */}
      {sessions && sessions.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Storico sessioni</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {sessions.map(session => {
              const day = days?.find(d => d.id === session.training_day_id)
              return (
                <Link key={session.id} href={`/sessioni/${session.id}`}>
                  <div className="flex items-center justify-between rounded-lg border px-3 py-2 hover:bg-accent transition-colors">
                    <div className="flex items-center gap-3">
                      <Badge variant="secondary">{day?.name ?? `Giorno`}</Badge>
                      <span className="text-sm">Settimana {session.week_number}</span>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {format(parseISO(session.completed_at), 'd MMM HH:mm', { locale: it })}
                    </span>
                  </div>
                </Link>
              )
            })}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
