import type { WorkoutSet, ExerciseVolume } from '@/types/database'

export function calcVolume(sets: WorkoutSet[]): { totalReps: number; volume: number } {
  const active = sets.filter(s => !s.skipped && s.reps != null)
  const totalReps = active.reduce((sum, s) => sum + (s.reps ?? 0), 0)
  const volume = active.reduce((sum, s) => sum + (s.reps ?? 0) * (s.kg ?? 0), 0)
  return { totalReps, volume }
}

export function calcAvgKg(sets: WorkoutSet[]): number {
  const active = sets.filter(s => !s.skipped && s.kg != null && s.kg > 0)
  if (!active.length) return 0
  return active.reduce((sum, s) => sum + (s.kg ?? 0), 0) / active.length
}

export function deltaPercent(prev: number, curr: number): number | null {
  if (prev === 0) return null
  return (curr - prev) / prev
}

export function formatDelta(val: number | null): string {
  if (val === null) return '—'
  const sign = val >= 0 ? '+' : ''
  return `${sign}${(val * 100).toFixed(1)}%`
}

export function formatKg(kg: number): string {
  return kg % 1 === 0 ? `${kg}kg` : `${kg.toFixed(1)}kg`
}

export function groupSetsByExercise(sets: WorkoutSet[]): Map<string, WorkoutSet[]> {
  const map = new Map<string, WorkoutSet[]>()
  for (const s of sets) {
    const key = s.planned_exercise_id
    if (!map.has(key)) map.set(key, [])
    map.get(key)!.push(s)
  }
  return map
}
