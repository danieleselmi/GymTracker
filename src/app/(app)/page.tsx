import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ProgressCharts } from '@/components/progress-charts'
import { CalendarDays, Dumbbell, TrendingUp, Plus, Play } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { it } from 'date-fns/locale'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  // Ciclo attivo
  const { data: activeCycle } = await supabase
    .from('cycles')
    .select('*, training_days(*)')
    .eq('user_id', user.id)
    .eq('is_active', true)
    .single()

  // Sessioni recenti
  const { data: recentSessions } = await supabase
    .from('workout_sessions')
    .select('*, training_days(name, day_number)')
    .eq('user_id', user.id)
    .order('completed_at', { ascending: false })
    .limit(5)

  // Sessioni del ciclo attivo per i grafici
  const { data: cycleSessions } = activeCycle ? await supabase
    .from('workout_sessions')
    .select(`
      *,
      workout_sets(
        *,
        planned_exercises(
          *,
          exercises(*, muscle_groups(*))
        )
      )
    `)
    .eq('cycle_id', activeCycle.id)
    .order('completed_at', { ascending: true }) : { data: [] }

  // Totali
  const { count: totalSessions } = await supabase
    .from('workout_sessions')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id)

  const { count: totalCycles } = await supabase
    .from('cycles')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id)

  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground text-sm">
            {format(new Date(), "EEEE d MMMM yyyy", { locale: it })}
          </p>
        </div>
        {activeCycle && (
          <Link href={`/cicli/${activeCycle.id}`}>
            <Button>
              <Play className="h-4 w-4 mr-2" />
              Inizia allenamento
            </Button>
          </Link>
        )}
      </div>

      {/* Statistiche rapide */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card>
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
              <CalendarDays className="h-3.5 w-3.5" />
              Cicli totali
            </div>
            <div className="text-2xl font-bold">{totalCycles ?? 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
              <Dumbbell className="h-3.5 w-3.5" />
              Sessioni totali
            </div>
            <div className="text-2xl font-bold">{totalSessions ?? 0}</div>
          </CardContent>
        </Card>
        {activeCycle && (
          <>
            <Card>
              <CardContent className="pt-4 pb-3">
                <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
                  <TrendingUp className="h-3.5 w-3.5" />
                  Ciclo attivo
                </div>
                <div className="text-sm font-semibold truncate">{activeCycle.name}</div>
                <div className="text-xs text-muted-foreground">{activeCycle.num_weeks} settimane</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4 pb-3">
                <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
                  <Dumbbell className="h-3.5 w-3.5" />
                  Sessioni nel ciclo
                </div>
                <div className="text-2xl font-bold">{cycleSessions?.length ?? 0}</div>
              </CardContent>
            </Card>
          </>
        )}
      </div>

      {/* Ciclo attivo + grafici */}
      {activeCycle && cycleSessions && cycleSessions.length > 0 ? (
        <ProgressCharts sessions={cycleSessions} cycle={activeCycle} />
      ) : (
        !activeCycle && (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <Dumbbell className="h-12 w-12 text-muted-foreground mb-4" />
              <CardTitle className="text-lg mb-2">Nessun ciclo attivo</CardTitle>
              <CardDescription className="mb-4">
                Crea il tuo primo ciclo di allenamento per iniziare a tracciare i progressi
              </CardDescription>
              <Link href="/cicli/nuovo">
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Crea ciclo
                </Button>
              </Link>
            </CardContent>
          </Card>
        )
      )}

      {/* Sessioni recenti */}
      {recentSessions && recentSessions.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Sessioni recenti</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {recentSessions.map(session => (
              <Link key={session.id} href={`/sessioni/${session.id}`}>
                <div className="flex items-center justify-between rounded-lg border px-3 py-2 hover:bg-accent transition-colors cursor-pointer">
                  <div className="flex items-center gap-3">
                    <Badge variant="secondary">
                      {(session.training_days as any)?.name || `Giorno ${(session.training_days as any)?.day_number}`}
                    </Badge>
                    <span className="text-sm">Settimana {session.week_number}</span>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {format(parseISO(session.completed_at), 'd MMM', { locale: it })}
                  </span>
                </div>
              </Link>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
