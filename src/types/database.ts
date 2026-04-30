export type MuscleGroup = {
  id: string
  name: string
  color: string
}

export type Exercise = {
  id: string
  name: string
  muscle_group_id: string | null
  equipment: string | null
  notes: string | null
  created_at: string
  muscle_groups?: MuscleGroup
}

export type Cycle = {
  id: string
  user_id: string
  name: string
  start_date: string | null
  num_weeks: number
  is_active: boolean
  notes: string | null
  created_at: string
}

export type TrainingDay = {
  id: string
  cycle_id: string
  day_number: number
  name: string
  sort_order: number
}

export type PlannedExercise = {
  id: string
  training_day_id: string
  exercise_id: string
  sort_order: number
  notes: string | null
  is_superset: boolean
  superset_group: number | null
  exercises?: Exercise
  weekly_targets?: WeeklyTarget[]
}

export type WeeklyTarget = {
  id: string
  planned_exercise_id: string
  week_number: number
  target_sets: number | null
  target_reps: number | null
  target_kg: number | null
}

export type WorkoutSession = {
  id: string
  user_id: string
  training_day_id: string
  cycle_id: string
  week_number: number
  completed_at: string
  notes: string | null
  training_days?: TrainingDay
}

export type WorkoutSet = {
  id: string
  session_id: string
  planned_exercise_id: string
  set_number: number
  reps: number | null
  kg: number | null
  skipped: boolean
  notes: string | null
  planned_exercises?: PlannedExercise
}

export type ShareLink = {
  id: string
  user_id: string
  cycle_id: string | null
  token: string
  label: string
  can_comment: boolean
  created_at: string
  expires_at: string | null
}

export type PtComment = {
  id: string
  share_link_id: string
  session_id: string | null
  planned_exercise_id: string | null
  comment: string
  author_name: string
  created_at: string
}

// Aggregated types for UI
export type SessionWithSets = WorkoutSession & {
  workout_sets: (WorkoutSet & {
    planned_exercises: PlannedExercise & {
      exercises: Exercise & { muscle_groups: MuscleGroup }
    }
  })[]
}

export type ExerciseVolume = {
  week: number
  date: string
  sets: number
  reps: number
  kg: number
  volume: number // sets * reps * kg
  totalReps: number // sets * reps
}
