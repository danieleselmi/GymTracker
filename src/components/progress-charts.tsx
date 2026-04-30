'use client'

import { useState, useMemo } from 'react'
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend
} from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { calcVolume, calcAvgKg } from '@/lib/calculations'
import type { Cycle } from '@/types/database'

type Props = {
  sessions: any[]
  cycle: Cycle
}

const MUSCLE_COLORS: Record<string, string> = {
  Petto: '#ef4444',
  Schiena: '#3b82f6',
  Spalle: '#f59e0b',
  Bicipiti: '#10b981',
  Tricipiti: '#8b5cf6',
  Gambe: '#f97316',
  Glutei: '#ec4899',
  Core: '#6366f1',
}

export function ProgressCharts({ sessions, cycle }: Props) {
  const [selectedExercise, setSelectedExercise] = useState<string>('all')

  // Extract all exercises from sessions
  const exercises = useMemo(() => {
    const map = new Map<string, string>()
    for (const session of sessions) {
      for (const set of (session.workout_sets ?? [])) {
        const ex = set.planned_exercises?.exercises
        if (ex) map.set(ex.id, ex.name)
      }
    }
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }))
  }, [sessions])

  // Volume per esercizio per settimana
  const exerciseWeeklyData = useMemo(() => {
    const byWeek = new Map<number, Map<string, { volume: number; totalReps: number; avgKg: number }>>()

    for (const session of sessions) {
      const week = session.week_number
      if (!byWeek.has(week)) byWeek.set(week, new Map())
      const weekMap = byWeek.get(week)!

      for (const set of (session.workout_sets ?? [])) {
        if (set.skipped) continue
        const exName = set.planned_exercises?.exercises?.name
        if (!exName) continue
        if (!weekMap.has(exName)) weekMap.set(exName, { volume: 0, totalReps: 0, avgKg: 0 })
        const entry = weekMap.get(exName)!
        entry.totalReps += set.reps ?? 0
        entry.volume += (set.reps ?? 0) * (set.kg ?? 0)
      }
    }

    const weeks = Array.from(byWeek.keys()).sort()
    return weeks.map(week => {
      const row: Record<string, number | string> = { week: `W${week}` }
      byWeek.get(week)!.forEach((val, name) => {
        row[name] = Math.round(val.volume)
      })
      return row
    })
  }, [sessions])

  // Volume per gruppo muscolare per settimana
  const muscleGroupData = useMemo(() => {
    const byWeek = new Map<number, Map<string, number>>()

    for (const session of sessions) {
      const week = session.week_number
      if (!byWeek.has(week)) byWeek.set(week, new Map())
      const weekMap = byWeek.get(week)!

      for (const set of (session.workout_sets ?? [])) {
        if (set.skipped) continue
        const mgName = set.planned_exercises?.exercises?.muscle_groups?.name
        if (!mgName) continue
        weekMap.set(mgName, (weekMap.get(mgName) ?? 0) + (set.reps ?? 0) * (set.kg ?? 0))
      }
    }

    const muscleGroups = new Set<string>()
    byWeek.forEach(wm => wm.forEach((_, mg) => muscleGroups.add(mg)))

    const weeks = Array.from(byWeek.keys()).sort()
    return weeks.map(week => {
      const row: Record<string, number | string> = { week: `W${week}` }
      muscleGroups.forEach(mg => {
        row[mg] = Math.round(byWeek.get(week)?.get(mg) ?? 0)
      })
      return row
    })
  }, [sessions])

  // Progressione singolo esercizio (peso medio)
  const singleExerciseData = useMemo(() => {
    if (selectedExercise === 'all') return []
    const byWeek = new Map<number, { kg: number[]; reps: number[]; volume: number }>()

    for (const session of sessions) {
      const week = session.week_number
      for (const set of (session.workout_sets ?? [])) {
        if (set.skipped || !set.planned_exercises?.exercises) continue
        if (set.planned_exercises.exercises.name !== selectedExercise) continue
        if (!byWeek.has(week)) byWeek.set(week, { kg: [], reps: [], volume: 0 })
        const entry = byWeek.get(week)!
        if (set.kg) entry.kg.push(set.kg)
        if (set.reps) entry.reps.push(set.reps)
        entry.volume += (set.reps ?? 0) * (set.kg ?? 0)
      }
    }

    return Array.from(byWeek.entries())
      .sort(([a], [b]) => a - b)
      .map(([week, data]) => ({
        week: `W${week}`,
        'Peso medio (kg)': data.kg.length ? Math.round((data.kg.reduce((a, b) => a + b, 0) / data.kg.length) * 10) / 10 : 0,
        'Volume (kg×rep)': Math.round(data.volume),
        'Rep totali': data.reps.reduce((a, b) => a + b, 0),
      }))
  }, [sessions, selectedExercise])

  const muscleGroupKeys = useMemo(() => {
    const keys = new Set<string>()
    muscleGroupData.forEach(row => Object.keys(row).filter(k => k !== 'week').forEach(k => keys.add(k)))
    return Array.from(keys)
  }, [muscleGroupData])

  const exerciseKeys = useMemo(() => {
    const keys = new Set<string>()
    exerciseWeeklyData.forEach(row => Object.keys(row).filter(k => k !== 'week').forEach(k => keys.add(k)))
    return Array.from(keys)
  }, [exerciseWeeklyData])

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Progressione — {cycle.name}</CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="gruppi">
          <TabsList className="mb-4">
            <TabsTrigger value="gruppi">Per gruppo muscolare</TabsTrigger>
            <TabsTrigger value="esercizi">Per esercizio</TabsTrigger>
            <TabsTrigger value="singolo">Singolo esercizio</TabsTrigger>
          </TabsList>

          <TabsContent value="gruppi">
            {muscleGroupData.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">Nessun dato disponibile</p>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={muscleGroupData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="week" />
                  <YAxis />
                  <Tooltip formatter={(v) => [`${v} kg×rep`, '']} />
                  <Legend />
                  {muscleGroupKeys.map(mg => (
                    <Bar key={mg} dataKey={mg} stackId="a" fill={MUSCLE_COLORS[mg] ?? '#94a3b8'} />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            )}
          </TabsContent>

          <TabsContent value="esercizi">
            {exerciseWeeklyData.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">Nessun dato disponibile</p>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={exerciseWeeklyData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="week" />
                  <YAxis />
                  <Tooltip formatter={(v) => [`${v} kg×rep`, '']} />
                  <Legend />
                  {exerciseKeys.map((ex, i) => (
                    <Line
                      key={ex}
                      type="monotone"
                      dataKey={ex}
                      stroke={`hsl(${(i * 47) % 360}, 70%, 50%)`}
                      dot={false}
                      strokeWidth={2}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            )}
          </TabsContent>

          <TabsContent value="singolo">
            <div className="mb-4">
              <Select value={selectedExercise} onValueChange={setSelectedExercise}>
                <SelectTrigger className="w-64">
                  <SelectValue placeholder="Seleziona esercizio" />
                </SelectTrigger>
                <SelectContent>
                  {exercises.map(ex => (
                    <SelectItem key={ex.id} value={ex.name}>{ex.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {singleExerciseData.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">
                {selectedExercise === 'all' ? 'Seleziona un esercizio' : 'Nessun dato disponibile'}
              </p>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={singleExerciseData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="week" />
                  <YAxis yAxisId="kg" orientation="left" />
                  <YAxis yAxisId="vol" orientation="right" />
                  <Tooltip />
                  <Legend />
                  <Line yAxisId="kg" type="monotone" dataKey="Peso medio (kg)" stroke="#3b82f6" strokeWidth={2} dot />
                  <Line yAxisId="vol" type="monotone" dataKey="Volume (kg×rep)" stroke="#10b981" strokeWidth={2} dot />
                  <Line yAxisId="vol" type="monotone" dataKey="Rep totali" stroke="#f59e0b" strokeWidth={2} dot />
                </LineChart>
              </ResponsiveContainer>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  )
}
