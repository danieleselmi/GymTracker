export const dynamic = 'force-dynamic'

import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Dumbbell } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { it } from 'date-fns/locale'
import { ProgressCharts } from '@/components/progress-charts'
import { PtCommentSection } from '@/components/pt-comment-section'
import { calcVolume } from '@/lib/calculations'

export default async function PtSharePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const supabase = await createClient()

  const { data: link } = await supabase
    .from('share_links')
    .select('*, cycles(*)')
    .eq('token', token)
    .single()

  if (!link) notFound()

  const cycle = link.cycles as any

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
    .eq('cycle_id', cycle.id)
    .order('sort_order', { ascending: true })

  const { data: sessions } = await supabase
    .from('workout_sessions')
    .select(`
      *,
      training_days(name, day_number),
      workout_sets(
        *,
        planned_exercises(
          *,
          exercises(*, muscle_groups(*))
        )
      )
    `)
    .eq('cycle_id', cycle.id)
    .order('completed_at', { ascending: false })

  const { data: comments } = await supabase
    .from('pt_comments')
    .select('*')
    .eq('share_link_id', link.id)
    .order('created_at', { ascending: true })

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card px-4 py-3">
        <div className="max-w-4xl mx-auto flex items-center gap-3">
          <Dumbbell className="h-6 w-6 text-primary" />
          <div>
            <h1 className="font-bold">Gym Tracker — Condivisione PT</h1>
            <p className="text-xs text-muted-foreground">
              Accesso condiviso: <strong>{link.label}</strong>
            </p>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto p-4 md:p-6 space-y-6">
        {/* Ciclo info */}
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <CardTitle>{cycle.name}</CardTitle>
              {cycle.is_active && <Badge>Attivo</Badge>}
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              {cycle.num_weeks} settimane
              {cycle.start_date && ` · Inizio ${format(parseISO(cycle.start_date), "d MMMM yyyy", { locale: it })}`}
              {' · '}{sessions?.length ?? 0} sessioni completate
            </p>
          </CardContent>
        </Card>

        {/* Grafici progressione */}
        {sessions && sessions.length > 0 && (
          <ProgressCharts
            sessions={[...sessions].reverse()}
            cycle={cycle}
          />
        )}

        {/* Sessioni */}
        <div className="space-y-4">
          <h2 className="font-semibold">Sessioni di allenamento</h2>
          {sessions?.map(session => {
            const allSets = session.workout_sets ?? []
            const totalVol = allSets.reduce((sum: number, s: any) =>
              sum + (!s.skipped ? (s.reps ?? 0) * (s.kg ?? 0) : 0), 0)

            // Raggruppa per esercizio
            const byEx = new Map<string, { name: string; sets: any[] }>()
            allSets.forEach((s: any) => {
              const exName = s.planned_exercises?.exercises?.name ?? 'Esercizio'
              if (!byEx.has(exName)) byEx.set(exName, { name: exName, sets: [] })
              byEx.get(exName)!.sets.push(s)
            })

            return (
              <Card key={session.id}>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary">{(session.training_days as any)?.name}</Badge>
                      <span className="text-sm text-muted-foreground">W{session.week_number}</span>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {format(parseISO(session.completed_at), "d MMM yyyy, HH:mm", { locale: it })}
                    </span>
                  </div>
                  {totalVol > 0 && (
                    <p className="text-xs text-muted-foreground">Volume totale: <strong>{Math.round(totalVol).toLocaleString()} kg</strong></p>
                  )}
                </CardHeader>
                <CardContent className="space-y-3">
                  {Array.from(byEx.entries()).map(([exName, { sets: exSets }]) => (
                    <div key={exName} className="space-y-1">
                      <p className="text-sm font-medium">{exName}</p>
                      <div className="flex flex-wrap gap-2">
                        {exSets.map((s: any, i: number) => (
                          <span key={i} className={`text-xs px-2 py-0.5 rounded-full border ${s.skipped ? 'opacity-40 line-through' : ''}`}>
                            {s.set_number}. {s.reps ?? '—'} rep @{s.kg ?? '—'} kg
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                  {session.notes && (
                    <p className="text-xs text-muted-foreground italic">{session.notes}</p>
                  )}

                  {/* Commenti PT per questa sessione */}
                  <PtCommentSection
                    shareLinkId={link.id}
                    sessionId={session.id}
                    canComment={link.can_comment}
                    initialComments={(comments ?? []).filter(c => c.session_id === session.id)}
                    authorName={link.label}
                  />
                </CardContent>
              </Card>
            )
          })}
        </div>

        {sessions?.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            <p>Nessuna sessione ancora registrata</p>
          </div>
        )}
      </div>
    </div>
  )
}
