import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Plus, CalendarDays, ChevronRight } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { it } from 'date-fns/locale'

export default async function CicliPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data: cycles } = await supabase
    .from('cycles')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  return (
    <div className="p-4 md:p-6 max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Cicli di allenamento</h1>
          <p className="text-sm text-muted-foreground">Gestisci le tue schede</p>
        </div>
        <Link href="/cicli/nuovo">
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Nuovo ciclo
          </Button>
        </Link>
      </div>

      {(!cycles || cycles.length === 0) ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <CalendarDays className="h-12 w-12 text-muted-foreground mb-4" />
            <CardTitle className="text-lg mb-2">Nessun ciclo</CardTitle>
            <CardDescription className="mb-4">
              Crea il primo ciclo di allenamento con i giorni e gli esercizi
            </CardDescription>
            <Link href="/cicli/nuovo">
              <Button><Plus className="h-4 w-4 mr-2" />Crea ciclo</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {cycles.map(cycle => (
            <Link key={cycle.id} href={`/cicli/${cycle.id}`}>
              <Card className="hover:bg-accent/50 transition-colors cursor-pointer">
                <CardContent className="flex items-center justify-between py-4 px-4">
                  <div className="flex items-center gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">{cycle.name}</span>
                        {cycle.is_active && <Badge variant="default" className="text-xs">Attivo</Badge>}
                      </div>
                      <div className="text-sm text-muted-foreground flex items-center gap-2 mt-0.5">
                        <span>{cycle.num_weeks} settimane</span>
                        {cycle.start_date && (
                          <>
                            <span>·</span>
                            <span>Inizio {format(parseISO(cycle.start_date), 'd MMM yyyy', { locale: it })}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
