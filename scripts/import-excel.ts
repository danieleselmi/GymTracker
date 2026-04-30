/**
 * Import Excel workout data into Supabase.
 * Run: npx tsx scripts/import-excel.ts
 * Requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local
 */

import { createClient } from '@supabase/supabase-js'
import * as dotenv from 'dotenv'
import * as path from 'path'

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') })

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!, // needs service role to bypass RLS
)

// ============================================================
// DATA EXTRACTED FROM: Daniele Selmi - Log allenamento.xlsx
// Sheet 1: Oct-Nov 2024 (4 weeks, 4 days)
// Sheet 2: Jan-Feb 2026 (5 weeks, 4 days)
// ============================================================

const MUSCLE_GROUPS: Record<string, string> = {}

async function loadMuscleGroups() {
  const { data } = await supabase.from('muscle_groups').select('id, name')
  data?.forEach(mg => { MUSCLE_GROUPS[mg.name] = mg.id })
}

async function ensureExercise(name: string, muscleGroup?: string): Promise<string> {
  const { data: existing } = await supabase
    .from('exercises')
    .select('id')
    .ilike('name', name)
    .single()

  if (existing) return existing.id

  const { data } = await supabase
    .from('exercises')
    .insert({
      name,
      muscle_group_id: muscleGroup ? MUSCLE_GROUPS[muscleGroup] : null,
    })
    .select('id')
    .single()

  return data!.id
}

// ============================================================
// CICLO 1: Ottobre–Novembre 2024
// ============================================================
const CYCLE1_EXERCISES: Record<string, { muscle: string; dayIndex: number }> = {
  'Bench Press': { muscle: 'Petto', dayIndex: 0 },
  'Cable Fly': { muscle: 'Petto', dayIndex: 0 },
  'Preacher curl': { muscle: 'Bicipiti', dayIndex: 0 },
  'Seat Incline Curl': { muscle: 'Bicipiti', dayIndex: 0 },
  'Skullcrusher': { muscle: 'Tricipiti', dayIndex: 0 },
  'Rope Pushdown': { muscle: 'Tricipiti', dayIndex: 0 },
  'Incline supinated DB chest press': { muscle: 'Petto', dayIndex: 0 },
  'Incline BD Hex Press': { muscle: 'Petto', dayIndex: 0 },

  'Pull up': { muscle: 'Schiena', dayIndex: 1 },
  'Lat pulldown': { muscle: 'Schiena', dayIndex: 1 },
  'Bent over row': { muscle: 'Schiena', dayIndex: 1 },
  'Lat Raise': { muscle: 'Spalle', dayIndex: 1 },
  'Shoulder press': { muscle: 'Spalle', dayIndex: 1 },
  'Hip Trust': { muscle: 'Glutei', dayIndex: 1 },

  'Hack Squat': { muscle: 'Gambe', dayIndex: 2 },
  'Bulgarian Split Squat': { muscle: 'Gambe', dayIndex: 2 },
  'Seated Leg Curl': { muscle: 'Gambe', dayIndex: 2 },
  'Back Extension': { muscle: 'Schiena', dayIndex: 2 },
  'Chest Press': { muscle: 'Petto', dayIndex: 2 },
  'Rear Delt Fly': { muscle: 'Spalle', dayIndex: 2 },

  'Push up': { muscle: 'Petto', dayIndex: 3 },
  'Dumbbell Row': { muscle: 'Schiena', dayIndex: 3 },
  'Overhead Curl': { muscle: 'Bicipiti', dayIndex: 3 },
  'Rope Cable Curl': { muscle: 'Bicipiti', dayIndex: 3 },
  'Triceps Kickback': { muscle: 'Tricipiti', dayIndex: 3 },
  'Overhead Tricep Extension': { muscle: 'Tricipiti', dayIndex: 3 },
}

// Sessioni ciclo 1 (data, dayIndex, week, sets per esercizio)
// Format: [exerciseName, sets, reps, kg][]
const CYCLE1_SESSIONS = [
  // Day 1 Week 1 – 27 Ottobre 2024
  {
    date: '2024-10-27T16:00:00',
    dayIndex: 0,
    week: 1,
    sets: [
      ['Bench Press', 3, 4, 70],
      ['Cable Fly', 4, 20, 0],
      ['Preacher curl', 3, 10, 26.67],
      ['Seat Incline Curl', 3, 10, 12],
      ['Skullcrusher', 3, 10, 13.33],
      ['Rope Pushdown', 3, 10, 30],
    ] as [string, number, number, number][],
  },
  // Day 2 Week 1 – 28 Ottobre
  {
    date: '2024-10-28T09:20:00',
    dayIndex: 1,
    week: 1,
    sets: [
      ['Pull up', 3, 8, 0],
      ['Lat pulldown', 4, 15, 25],
      ['Bent over row', 3, 25, 33.33],
      ['Lat Raise', 3, 12, 12],
      ['Shoulder press', 3, 12, 12],
      ['Hip Trust', 5, 12, 50],
    ] as [string, number, number, number][],
  },
  // Day 3 Week 1 – 30 Ottobre
  {
    date: '2024-10-30T07:00:00',
    dayIndex: 2,
    week: 1,
    sets: [
      ['Hack Squat', 1, 8, 100],
      ['Hack Squat', 3, 10, 93.33],
      ['Bulgarian Split Squat', 3, 10, 40],
      ['Seated Leg Curl', 4, 15, 45],
      ['Back Extension', 2, 30, 8],
      ['Chest Press', 4, 15, 0],
      ['Rear Delt Fly', 4, 15, 0],
    ] as [string, number, number, number][],
  },
  // Day 4 Week 1 – 2 Novembre
  {
    date: '2024-11-02T09:45:00',
    dayIndex: 3,
    week: 1,
    sets: [
      ['Bench Press', 5, 4, 75],
      ['Push up', 3, 30, 30],
      ['Dumbbell Row', 3, 10, 22],
      ['Rear Delt Fly', 3, 15, 6],
      ['Overhead Curl', 3, 20, 11.17],
      ['Rope Cable Curl', 3, 20, 20],
      ['Triceps Kickback', 3, 20, 0],
      ['Overhead Tricep Extension', 3, 20, 25],
    ] as [string, number, number, number][],
  },
  // Day 1 Week 2 – 3 Novembre
  {
    date: '2024-11-03T15:45:00',
    dayIndex: 0,
    week: 2,
    sets: [
      ['Bench Press', 3, 4, 80],
      ['Cable Fly', 4, 19, 10],
      ['Preacher curl', 4, 10, 25],
      ['Seat Incline Curl', 4, 10, 12],
      ['Skullcrusher', 4, 10, 12],
      ['Rope Pushdown', 4, 10, 27.5],
    ] as [string, number, number, number][],
  },
  // Day 2 Week 2 – 4 Novembre
  {
    date: '2024-11-04T07:10:00',
    dayIndex: 1,
    week: 2,
    sets: [
      ['Pull up', 5, 7, 0],
      ['Lat pulldown', 3, 15, 25],
      ['Bent over row', 3, 21, 32],
      ['Lat Raise', 4, 12, 12],
      ['Shoulder press', 4, 12, 12],
      ['Hip Trust', 5, 12, 42],
    ] as [string, number, number, number][],
  },
  // Day 3 Week 2 – 6 Novembre
  {
    date: '2024-11-06T07:25:00',
    dayIndex: 2,
    week: 2,
    sets: [
      ['Hack Squat', 1, 8, 100],
      ['Hack Squat', 3, 10, 90],
      ['Bulgarian Split Squat', 3, 10, 40],
      ['Seated Leg Curl', 4, 15, 45],
      ['Back Extension', 3, 30, 4],
      ['Chest Press', 4, 12.5, 67.5],
      ['Rear Delt Fly', 4, 15, 6],
    ] as [string, number, number, number][],
  },
  // Day 4 Week 2 – 7 Novembre
  {
    date: '2024-11-07T07:00:00',
    dayIndex: 3,
    week: 2,
    sets: [
      ['Bench Press', 5, 4, 83],
      ['Push up', 3, 30, 30],
      ['Dumbbell Row', 3, 10, 23.33],
      ['Rear Delt Fly', 4, 15, 6],
      ['Overhead Curl', 4, 20, 9.5],
      ['Rope Cable Curl', 4, 20, 20],
      ['Triceps Kickback', 4, 20, 10],
      ['Overhead Tricep Extension', 4, 20, 25],
    ] as [string, number, number, number][],
  },
  // Day 1 Week 3 – 9 Novembre
  {
    date: '2024-11-09T18:40:00',
    dayIndex: 0,
    week: 3,
    sets: [
      ['Bench Press', 3, 4, 85],
      ['Cable Fly', 4, 19.5, 10],
      ['Preacher curl', 5, 10, 25],
      ['Seat Incline Curl', 5, 10, 12],
      ['Skullcrusher', 5, 10, 14],
      ['Rope Pushdown', 5, 10, 27.5],
    ] as [string, number, number, number][],
  },
  // Day 2 Week 3 – 10 Novembre
  {
    date: '2024-11-10T15:15:00',
    dayIndex: 1,
    week: 3,
    sets: [
      ['Pull up', 5, 8, 0],
      ['Lat pulldown', 3, 15, 25],
      ['Bent over row', 3, 22.33, 32],
      ['Lat Raise', 5, 12, 12],
      ['Shoulder press', 5, 12, 12],
      ['Hip Trust', 5, 12, 44],
    ] as [string, number, number, number][],
  },
  // Day 3 Week 3 – 11 Novembre
  {
    date: '2024-11-11T07:10:00',
    dayIndex: 2,
    week: 3,
    sets: [
      ['Hack Squat', 1, 9, 110],
      ['Hack Squat', 3, 10, 100],
      ['Bulgarian Split Squat', 3, 10, 40],
      ['Seated Leg Curl', 4, 15, 50],
      ['Back Extension', 3, 30, 4],
      ['Chest Press', 4, 15, 58.75],
    ] as [string, number, number, number][],
  },
  // Day 4 Week 3 – 13 Novembre
  {
    date: '2024-11-13T07:00:00',
    dayIndex: 3,
    week: 3,
    sets: [
      ['Bench Press', 5, 4, 85],
      ['Push up', 3, 30, 30],
      ['Dumbbell Row', 3, 10, 24],
      ['Rear Delt Fly', 4, 15, 6],
      ['Overhead Curl', 5, 20, 9.1],
      ['Rope Cable Curl', 5, 20, 20],
      ['Triceps Kickback', 5, 20, 10],
      ['Overhead Tricep Extension', 5, 20, 0],
    ] as [string, number, number, number][],
  },
  // Day 1 Week 4 – 17 Novembre
  {
    date: '2024-11-17T06:50:00',
    dayIndex: 0,
    week: 4,
    sets: [
      ['Bench Press', 3, 4, 87.5],
      ['Cable Fly', 4, 20.5, 10],
      ['Preacher curl', 6, 10, 30],
      ['Seat Incline Curl', 6, 10, 12],
      ['Skullcrusher', 6, 10, 16],
      ['Rope Pushdown', 6, 10, 30],
      ['Incline supinated DB chest press', 3, 10, 14],
      ['Incline BD Hex Press', 3, 10, 14],
    ] as [string, number, number, number][],
  },
  // Day 2 Week 4 – 18 Novembre
  {
    date: '2024-11-18T10:10:00',
    dayIndex: 1,
    week: 4,
    sets: [
      ['Pull up', 5, 8, 0],
      ['Lat pulldown', 3, 15, 25],
      ['Bent over row', 3, 25, 29.33],
      ['Lat Raise', 6, 12, 12],
      ['Shoulder press', 6, 12, 12],
      ['Hip Trust', 5, 12, 45],
    ] as [string, number, number, number][],
  },
  // Day 3 Week 4 – 20 Novembre
  {
    date: '2024-11-20T06:40:00',
    dayIndex: 2,
    week: 4,
    sets: [
      ['Hack Squat', 1, 8, 110],
      ['Hack Squat', 3, 10, 100],
      ['Bulgarian Split Squat', 3, 10, 40],
      ['Seated Leg Curl', 4, 15, 50],
      ['Back Extension', 3, 30, 6],
      ['Chest Press', 4, 15, 62.5],
      ['Rear Delt Fly', 4, 15, 7],
    ] as [string, number, number, number][],
  },
  // Day 4 Week 4 – 21 Novembre
  {
    date: '2024-11-21T16:10:00',
    dayIndex: 3,
    week: 4,
    sets: [
      ['Bench Press', 5, 4, 87.5],
      ['Push up', 3, 30, 0],
      ['Dumbbell Row', 3, 10, 24],
      ['Overhead Curl', 5, 20, 0],
      ['Rope Cable Curl', 6, 20, 20],
      ['Overhead Tricep Extension', 6, 20, 0],
    ] as [string, number, number, number][],
  },
]

// ============================================================
// CICLO 2: Gennaio–Febbraio 2026
// ============================================================
const CYCLE2_EXERCISES: Record<string, { muscle: string; dayIndex: number }> = {
  'Bench Press': { muscle: 'Petto', dayIndex: 0 },
  'Cable Fly': { muscle: 'Petto', dayIndex: 0 },
  'Hack Squat': { muscle: 'Gambe', dayIndex: 0 },
  'Walking Lunge': { muscle: 'Gambe', dayIndex: 0 },
  'Lat raise (Cable)': { muscle: 'Spalle', dayIndex: 0 },
  'Top-down Rear fly (Cable)': { muscle: 'Spalle', dayIndex: 0 },

  'Incline Close Grip Bench Press (multipower)': { muscle: 'Petto', dayIndex: 1 },
  'Deadlift': { muscle: 'Schiena', dayIndex: 1 },
  'Seated Rower': { muscle: 'Schiena', dayIndex: 1 },
  'Preacher Curl': { muscle: 'Bicipiti', dayIndex: 1 },
  'Hammer Curl': { muscle: 'Bicipiti', dayIndex: 1 },
  'Standing Abduction': { muscle: 'Gambe', dayIndex: 1 },

  'Incline bench press (multipower)': { muscle: 'Petto', dayIndex: 2 },
  'Push up (weighted)': { muscle: 'Petto', dayIndex: 2 },
  'Incline bench lateral raise': { muscle: 'Spalle', dayIndex: 2 },
  'Rear delt fly': { muscle: 'Spalle', dayIndex: 2 },
  'Leg press': { muscle: 'Gambe', dayIndex: 2 },
  'Hip trust': { muscle: 'Glutei', dayIndex: 2 },

  'Lat Pulldown': { muscle: 'Schiena', dayIndex: 3 },
  'Bent Over Row (Barbell)': { muscle: 'Schiena', dayIndex: 3 },
  'Chest Press (Machine)': { muscle: 'Petto', dayIndex: 3 },
  'RDL': { muscle: 'Gambe', dayIndex: 3 },
  'Face Pull': { muscle: 'Spalle', dayIndex: 3 },
  'SS Skullcrusher': { muscle: 'Tricipiti', dayIndex: 3 },
  'SS Bench Press Close Grip': { muscle: 'Tricipiti', dayIndex: 3 },
}

const CYCLE2_SESSIONS = [
  // Day 1 Week 1 – 12 Gennaio 2026
  {
    date: '2026-01-12T06:45:00',
    dayIndex: 0,
    week: 1,
    sets: [
      ['Bench Press', 6, 3, 100],
      ['Cable Fly', 4, 15, 11],
      ['Hack Squat', 4, 8, 100],
      ['Walking Lunge', 3, 15, 20],
      ['Lat raise (Cable)', 4, 15, 7.5],
      ['Top-down Rear fly (Cable)', 3, 15, 7.5],
    ] as [string, number, number, number][],
  },
  // Day 2 Week 1 – 13 Gennaio
  {
    date: '2026-01-13T15:00:00',
    dayIndex: 1,
    week: 1,
    sets: [
      ['Incline Close Grip Bench Press (multipower)', 5, 5, 76],
      ['Deadlift', 8, 4, 120],
      ['Seated Rower', 5, 5, 66],
      ['Preacher Curl', 5, 10, 27.5],
      ['Hammer Curl', 4, 12.5, 19],
      ['Standing Abduction', 2, 20, 100],
    ] as [string, number, number, number][],
  },
  // Day 3 Week 1 – 15 Gennaio
  {
    date: '2026-01-15T06:15:00',
    dayIndex: 2,
    week: 1,
    sets: [
      ['Incline bench press (multipower)', 5, 5, 65],
      ['Push up (weighted)', 8, 4, 20],
      ['Incline bench lateral raise', 4, 15, 7],
      ['Rear delt fly', 4, 13.5, 6.5],
      ['Leg press', 4, 12, 235],
      ['Hip trust', 4, 10, 90],
    ] as [string, number, number, number][],
  },
  // Day 4 Week 1 – 16 Gennaio
  {
    date: '2026-01-16T16:00:00',
    dayIndex: 3,
    week: 1,
    sets: [
      ['Lat Pulldown', 5, 11.2, 58],
      ['Bent Over Row (Barbell)', 5, 8, 72],
      ['Chest Press (Machine)', 4, 10, 83.75],
      ['RDL', 4, 10, 52],
      ['Face Pull', 4, 10, 31.75],
      ['SS Skullcrusher', 4, 11, 32],
      ['SS Bench Press Close Grip', 4, 4.5, 70],
    ] as [string, number, number, number][],
  },
  // Day 1 Week 2 – 19 Gennaio
  {
    date: '2026-01-19T06:30:00',
    dayIndex: 0,
    week: 2,
    sets: [
      ['Bench Press', 6, 3.5, 90],
      ['Cable Fly', 4, 15, 12],
      ['Hack Squat', 4, 8, 102.5],
      ['Walking Lunge', 4, 15, 20],
      ['Lat raise (Cable)', 4, 15, 7.5],
      ['Top-down Rear fly (Cable)', 4, 15, 6.25],
    ] as [string, number, number, number][],
  },
  // Day 2 Week 2 – 20 Gennaio
  {
    date: '2026-01-20T07:30:00',
    dayIndex: 1,
    week: 2,
    sets: [
      ['Incline Close Grip Bench Press (multipower)', 5, 5, 72],
      ['Deadlift', 8, 4, 120],
      ['Seated Rower', 5, 5, 70],
      ['Preacher Curl', 5, 10, 27.5],
      ['Hammer Curl', 4, 17.25, 12],
      ['Standing Abduction', 2, 20, 100],
    ] as [string, number, number, number][],
  },
  // Day 3 Week 2 – 22 Gennaio
  {
    date: '2026-01-22T07:45:00',
    dayIndex: 2,
    week: 2,
    sets: [
      ['Incline bench press (multipower)', 5, 5, 66.5],
      ['Push up (weighted)', 8, 4, 20],
      ['Incline bench lateral raise', 4, 15, 8.5],
      ['Rear delt fly', 4, 13, 7],
      ['Leg press', 4, 12, 240],
      ['Hip trust', 4, 10, 90],
    ] as [string, number, number, number][],
  },
  // Day 4 Week 2 – 23 Gennaio
  {
    date: '2026-01-23T07:00:00',
    dayIndex: 3,
    week: 2,
    sets: [
      ['Lat Pulldown', 5, 11.6, 60],
      ['Bent Over Row (Barbell)', 5, 8, 69],
      ['Chest Press (Machine)', 4, 10, 85],
      ['RDL', 4, 10, 60],
      ['Face Pull', 4, 14.25, 31.5],
      ['SS Skullcrusher', 4, 11.25, 32],
      ['SS Bench Press Close Grip', 4, 5, 65],
    ] as [string, number, number, number][],
  },
  // Day 1 Week 3 – 26 Gennaio
  {
    date: '2026-01-26T06:45:00',
    dayIndex: 0,
    week: 3,
    sets: [
      ['Bench Press', 6, 3.43, 90],
      ['Cable Fly', 4, 15, 12],
      ['Hack Squat', 4, 8, 100],
      ['Walking Lunge', 4, 15, 29.5],
      ['Lat raise (Cable)', 4, 15, 8.25],
      ['Top-down Rear fly (Cable)', 4, 15, 8],
    ] as [string, number, number, number][],
  },
  // Day 2 Week 3 – 27 Gennaio
  {
    date: '2026-01-27T07:30:00',
    dayIndex: 1,
    week: 3,
    sets: [
      ['Incline Close Grip Bench Press (multipower)', 5, 5, 77],
      ['Deadlift', 8, 4, 120],
      ['Seated Rower', 5, 5, 70],
      ['Preacher Curl', 5, 10, 30],
      ['Hammer Curl', 4, 12, 20],
      ['Standing Abduction', 3, 20, 100],
    ] as [string, number, number, number][],
  },
  // Day 3 Week 3 – 29 Gennaio
  {
    date: '2026-01-29T12:00:00',
    dayIndex: 2,
    week: 3,
    sets: [
      ['Incline bench press (multipower)', 5, 5, 70],
      ['Push up (weighted)', 8, 4, 35],
      ['Incline bench lateral raise', 4, 15, 9],
      ['Rear delt fly', 4, 15, 7.5],
      ['Leg press', 4, 12, 247.5],
      ['Hip trust', 4, 10, 90],
    ] as [string, number, number, number][],
  },
  // Day 4 Week 3 – 30 Gennaio
  {
    date: '2026-01-30T07:15:00',
    dayIndex: 3,
    week: 3,
    sets: [
      ['Lat Pulldown', 5, 11.4, 60],
      ['Bent Over Row (Barbell)', 5, 8, 70],
      ['Chest Press (Machine)', 4, 10, 89.375],
      ['RDL', 4, 10, 50],
      ['Face Pull', 4, 10, 34.375],
      ['SS Skullcrusher', 4, 12, 32],
      ['SS Bench Press Close Grip', 4, 5, 70],
    ] as [string, number, number, number][],
  },
  // Day 1 Week 4 – 2 Febbraio
  {
    date: '2026-02-02T15:30:00',
    dayIndex: 0,
    week: 4,
    sets: [
      ['Bench Press', 6, 4.5, 90],
      ['Cable Fly', 4, 10, 15.5],
      ['Hack Squat', 4, 6, 110],
      ['Walking Lunge', 3, 15, 32],
      ['Lat raise (Cable)', 4, 13, 11],
      ['Top-down Rear fly (Cable)', 4, 15, 8.5],
    ] as [string, number, number, number][],
  },
  // Day 2 Week 4 – 4 Febbraio
  {
    date: '2026-02-04T06:20:00',
    dayIndex: 1,
    week: 4,
    sets: [
      ['Incline Close Grip Bench Press (multipower)', 3, 3, 80.83],
      ['Deadlift', 8, 2, 140],
      ['Seated Rower', 5, 5, 60],
      ['Preacher Curl', 5, 10, 30],
      ['Hammer Curl', 4, 12, 20],
      ['Standing Abduction', 1, 50, 120],
    ] as [string, number, number, number][],
  },
  // Day 3 Week 4 – 5 Febbraio
  {
    date: '2026-02-05T06:25:00',
    dayIndex: 2,
    week: 4,
    sets: [
      ['Incline bench press (multipower)', 3, 3, 76.67],
      ['Push up (weighted)', 8, 4, 40],
      ['Incline bench lateral raise', 4, 15, 10],
      ['Rear delt fly', 4, 15, 8.625],
      ['Leg press', 4, 12, 250],
      ['Hip trust', 4, 12, 90],
    ] as [string, number, number, number][],
  },
  // Day 4 Week 4 – 7 Febbraio
  {
    date: '2026-02-07T09:30:00',
    dayIndex: 3,
    week: 4,
    sets: [
      ['Lat Pulldown', 5, 12, 56],
      ['Bent Over Row (Barbell)', 5, 8, 50],
      ['Chest Press (Machine)', 4, 10, 90],
      ['RDL', 4, 10, 67.5],
      ['Face Pull', 4, 10, 32],
      ['SS Skullcrusher', 4, 12, 32],
      ['SS Bench Press Close Grip', 4, 5, 70],
    ] as [string, number, number, number][],
  },
  // Day 1 Week 5 – 9 Febbraio
  {
    date: '2026-02-09T06:55:00',
    dayIndex: 0,
    week: 5,
    sets: [
      ['Bench Press', 3, 3, 100],
      ['Cable Fly', 4, 10, 16],
      ['Hack Squat', 4, 6, 110],
      ['Walking Lunge', 4, 15, 32],
      ['Lat raise (Cable)', 4, 15, 11],
      ['Top-down Rear fly (Cable)', 3, 15, 10],
    ] as [string, number, number, number][],
  },
  // Day 2 Week 5 – 10 Febbraio
  {
    date: '2026-02-10T07:00:00',
    dayIndex: 1,
    week: 5,
    sets: [
      ['Incline Close Grip Bench Press (multipower)', 3, 3, 80],
      ['Deadlift', 4, 2, 150],
      ['Seated Rower', 3, 5, 50],
      ['Preacher Curl', 5, 10, 30],
    ] as [string, number, number, number][],
  },
  // Day 3 Week 5 – 12 Febbraio
  {
    date: '2026-02-12T07:20:00',
    dayIndex: 2,
    week: 5,
    sets: [
      ['Incline bench press (multipower)', 3, 3, 76.67],
      ['Push up (weighted)', 8, 4, 40],
      ['Incline bench lateral raise', 4, 15, 10],
      ['Rear delt fly', 4, 15, 10],
      ['Leg press', 4, 12, 250],
    ] as [string, number, number, number][],
  },
  // Day 4 Week 5 – 13 Febbraio
  {
    date: '2026-02-13T07:20:00',
    dayIndex: 3,
    week: 5,
    sets: [
      ['Lat Pulldown', 5, 12, 60],
      ['Bent Over Row (Barbell)', 5, 8, 50],
      ['Chest Press (Machine)', 4, 10, 90],
      ['RDL', 4, 10, 57.5],
      ['Face Pull', 4, 10, 36],
    ] as [string, number, number, number][],
  },
]

// ============================================================
// MAIN IMPORT FUNCTION
// ============================================================

async function importCycle(
  userId: string,
  name: string,
  numWeeks: number,
  startDate: string,
  dayNames: string[],
  exerciseMap: Record<string, { muscle: string; dayIndex: number }>,
  sessionData: typeof CYCLE1_SESSIONS,
) {
  console.log(`\n📦 Importing cycle: ${name}`)

  // Create cycle (inactive)
  const { data: cycle } = await supabase
    .from('cycles')
    .insert({
      user_id: userId,
      name,
      num_weeks: numWeeks,
      start_date: startDate,
      is_active: false,
      notes: 'Importato da Excel',
    })
    .select()
    .single()

  if (!cycle) throw new Error('Failed to create cycle')
  console.log(`  ✅ Cycle created: ${cycle.id}`)

  // Create training days
  const days: any[] = []
  for (let i = 0; i < dayNames.length; i++) {
    const { data: day } = await supabase
      .from('training_days')
      .insert({
        cycle_id: cycle.id,
        day_number: i + 1,
        name: dayNames[i],
        sort_order: i,
      })
      .select()
      .single()
    if (day) days.push(day)
  }
  console.log(`  ✅ ${days.length} training days created`)

  // Create planned exercises per day
  const exerciseIds: Record<string, string> = {}
  const plannedExMap: Record<string, string> = {} // exName -> planned_exercise.id

  for (const [exName, { muscle, dayIndex }] of Object.entries(exerciseMap)) {
    const exId = await ensureExercise(exName, muscle)
    exerciseIds[exName] = exId

    const day = days[dayIndex]
    if (!day) continue

    const existingOrder = Object.values(exerciseMap).filter(e => e.dayIndex === dayIndex).indexOf({ muscle, dayIndex: exerciseMap[exName].dayIndex })
    const sortOrder = Object.entries(exerciseMap)
      .filter(([, v]) => v.dayIndex === dayIndex)
      .findIndex(([k]) => k === exName)

    const { data: pe } = await supabase
      .from('planned_exercises')
      .insert({
        training_day_id: day.id,
        exercise_id: exId,
        sort_order: sortOrder,
      })
      .select()
      .single()

    if (pe) plannedExMap[exName] = pe.id
  }
  console.log(`  ✅ ${Object.keys(plannedExMap).length} planned exercises created`)

  // Create workout sessions and sets
  let sessionCount = 0
  let setCount = 0

  for (const sessionData of sessionData) {
    const day = days[sessionData.dayIndex]
    if (!day) continue

    const { data: session } = await supabase
      .from('workout_sessions')
      .insert({
        user_id: userId,
        training_day_id: day.id,
        cycle_id: cycle.id,
        week_number: sessionData.week,
        completed_at: sessionData.date,
      })
      .select()
      .single()

    if (!session) continue
    sessionCount++

    // Group sets by exercise
    const setsByEx: Record<string, [string, number, number, number][]> = {}
    sessionData.sets.forEach(s => {
      if (!setsByEx[s[0]]) setsByEx[s[0]] = []
      setsByEx[s[0]].push(s)
    })

    for (const [exName, exSets] of Object.entries(setsByEx)) {
      const peId = plannedExMap[exName]
      if (!peId) {
        console.warn(`    ⚠️  No planned exercise found for: ${exName}`)
        continue
      }

      // Each entry is (name, sets, reps, kg) — expand into individual sets
      const setsToInsert = exSets.flatMap(([, numSets, reps, kg]) =>
        Array.from({ length: numSets }, (_, i) => ({
          session_id: session.id,
          planned_exercise_id: peId,
          set_number: i + 1,
          reps,
          kg: kg === 0 ? null : kg,
          skipped: false,
        }))
      )

      await supabase.from('workout_sets').insert(setsToInsert)
      setCount += setsToInsert.length
    }
  }

  console.log(`  ✅ ${sessionCount} sessions, ${setCount} sets imported`)
  return cycle
}

async function main() {
  // Get user — we need the user_id to associate data
  // For import, pass user email as arg or hardcode
  const userEmail = process.argv[2]
  if (!userEmail) {
    console.error('Usage: npx tsx scripts/import-excel.ts <your-email@example.com>')
    process.exit(1)
  }

  console.log(`🔍 Looking up user: ${userEmail}`)
  const { data: users } = await supabase.auth.admin.listUsers()
  const user = users?.users?.find(u => u.email === userEmail)

  if (!user) {
    console.error(`❌ User not found: ${userEmail}`)
    console.error('Make sure you have registered first at the app URL')
    process.exit(1)
  }

  console.log(`✅ User found: ${user.id}`)
  await loadMuscleGroups()
  console.log(`✅ Muscle groups loaded: ${Object.keys(MUSCLE_GROUPS).join(', ')}`)

  // Import Ciclo 1: Ottobre–Novembre 2024
  await importCycle(
    user.id,
    'Scheda Ottobre–Novembre 2024',
    4,
    '2024-10-27',
    ['Day 1 — Petto/Bicipiti/Tricipiti', 'Day 2 — Schiena/Spalle/Glutei', 'Day 3 — Gambe/Petto/Spalle', 'Day 4 — Petto/Schiena/Braccia'],
    CYCLE1_EXERCISES,
    CYCLE1_SESSIONS,
  )

  // Import Ciclo 2: Gennaio–Febbraio 2026
  await importCycle(
    user.id,
    'Scheda Gennaio–Febbraio 2026',
    5,
    '2026-01-12',
    ['Day 1 — Petto/Gambe/Spalle', 'Day 2 — Petto/Schiena/Bicipiti', 'Day 3 — Petto/Spalle/Gambe', 'Day 4 — Schiena/Petto/Tricipiti'],
    CYCLE2_EXERCISES,
    CYCLE2_SESSIONS,
  )

  // Activate the most recent cycle
  const { data: latestCycle } = await supabase
    .from('cycles')
    .select('id')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(1)
    .single()

  if (latestCycle) {
    await supabase.from('cycles').update({ is_active: true }).eq('id', latestCycle.id)
    console.log('\n✅ Latest cycle set as active')
  }

  console.log('\n🎉 Import complete! Open the app to see your historical data.')
}

main().catch(console.error)
