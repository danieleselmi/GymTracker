-- ============================================================
-- SCHEMA GYM TRACKER
-- ============================================================

-- Gruppi muscolari
create table if not exists muscle_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  color text not null default '#6366f1'
);

insert into muscle_groups (name, color) values
  ('Petto', '#ef4444'),
  ('Schiena', '#3b82f6'),
  ('Spalle', '#f59e0b'),
  ('Bicipiti', '#10b981'),
  ('Tricipiti', '#8b5cf6'),
  ('Gambe', '#f97316'),
  ('Glutei', '#ec4899'),
  ('Core', '#6366f1'),
  ('Cardio', '#14b8a6')
on conflict (name) do nothing;

-- Esercizi (catalogo globale)
create table if not exists exercises (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  muscle_group_id uuid references muscle_groups(id),
  equipment text,
  notes text,
  created_at timestamptz default now()
);

create unique index if not exists exercises_name_idx on exercises (lower(name));

-- Cicli di allenamento (mesocicli)
create table if not exists cycles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  name text not null,
  start_date date,
  num_weeks integer not null default 4,
  is_active boolean default false,
  notes text,
  created_at timestamptz default now()
);

-- Giorni di allenamento (dentro un ciclo)
create table if not exists training_days (
  id uuid primary key default gen_random_uuid(),
  cycle_id uuid references cycles(id) on delete cascade not null,
  day_number integer not null,
  name text not null default '',
  sort_order integer not null default 0
);

-- Esercizi pianificati per giorno (il template)
create table if not exists planned_exercises (
  id uuid primary key default gen_random_uuid(),
  training_day_id uuid references training_days(id) on delete cascade not null,
  exercise_id uuid references exercises(id) not null,
  sort_order integer not null default 0,
  notes text,
  is_superset boolean default false,
  superset_group integer
);

-- Target per esercizio per settimana (permette overload progressivo)
create table if not exists weekly_targets (
  id uuid primary key default gen_random_uuid(),
  planned_exercise_id uuid references planned_exercises(id) on delete cascade not null,
  week_number integer not null,
  target_sets integer,
  target_reps numeric,
  target_kg numeric,
  unique(planned_exercise_id, week_number)
);

-- Sessioni di allenamento effettive
create table if not exists workout_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  training_day_id uuid references training_days(id) not null,
  cycle_id uuid references cycles(id) not null,
  week_number integer not null,
  completed_at timestamptz default now(),
  notes text
);

-- Serie effettive per sessione
create table if not exists workout_sets (
  id uuid primary key default gen_random_uuid(),
  session_id uuid references workout_sessions(id) on delete cascade not null,
  planned_exercise_id uuid references planned_exercises(id) not null,
  set_number integer not null,
  reps numeric,
  kg numeric,
  skipped boolean default false,
  notes text
);

-- Link di condivisione per il PT
create table if not exists share_links (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  cycle_id uuid references cycles(id) on delete cascade,
  token text unique not null default encode(gen_random_bytes(16), 'hex'),
  label text not null default 'Personal Trainer',
  can_comment boolean default true,
  created_at timestamptz default now(),
  expires_at timestamptz
);

-- Commenti del PT
create table if not exists pt_comments (
  id uuid primary key default gen_random_uuid(),
  share_link_id uuid references share_links(id) on delete cascade not null,
  session_id uuid references workout_sessions(id) on delete set null,
  planned_exercise_id uuid references planned_exercises(id) on delete set null,
  comment text not null,
  author_name text not null default 'PT',
  created_at timestamptz default now()
);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

alter table cycles enable row level security;
alter table training_days enable row level security;
alter table planned_exercises enable row level security;
alter table weekly_targets enable row level security;
alter table workout_sessions enable row level security;
alter table workout_sets enable row level security;
alter table share_links enable row level security;
alter table pt_comments enable row level security;

-- Cycles: solo il proprietario
create policy "cycles_owner" on cycles for all using (auth.uid() = user_id);

-- Training days: tramite ciclo del proprietario
create policy "training_days_owner" on training_days for all
  using (exists (select 1 from cycles where cycles.id = cycle_id and cycles.user_id = auth.uid()));

-- Planned exercises: tramite giorno -> ciclo del proprietario
create policy "planned_exercises_owner" on planned_exercises for all
  using (exists (
    select 1 from training_days
    join cycles on cycles.id = training_days.cycle_id
    where training_days.id = training_day_id and cycles.user_id = auth.uid()
  ));

-- Weekly targets: tramite planned_exercise -> giorno -> ciclo del proprietario
create policy "weekly_targets_owner" on weekly_targets for all
  using (exists (
    select 1 from planned_exercises
    join training_days on training_days.id = planned_exercises.training_day_id
    join cycles on cycles.id = training_days.cycle_id
    where planned_exercises.id = planned_exercise_id and cycles.user_id = auth.uid()
  ));

-- Workout sessions: solo il proprietario
create policy "sessions_owner" on workout_sessions for all using (auth.uid() = user_id);

-- Workout sets: tramite sessione del proprietario
create policy "sets_owner" on workout_sets for all
  using (exists (select 1 from workout_sessions where workout_sessions.id = session_id and workout_sessions.user_id = auth.uid()));

-- Share links: solo il proprietario
create policy "share_links_owner" on share_links for all using (auth.uid() = user_id);

-- Share links: visibile pubblicamente tramite token (per il PT)
create policy "share_links_public_read" on share_links for select using (true);

-- PT comments: inseribile chiunque abbia il token (gestito lato app), leggibile dal proprietario o tramite share link
create policy "pt_comments_insert" on pt_comments for insert with check (true);
create policy "pt_comments_select" on pt_comments for select using (true);

-- Muscle groups e exercises: leggibili da tutti
alter table muscle_groups enable row level security;
alter table exercises enable row level security;
create policy "muscle_groups_read" on muscle_groups for select using (true);
create policy "exercises_read" on exercises for select using (true);
create policy "exercises_insert" on exercises for insert with check (auth.uid() is not null);
create policy "exercises_update" on exercises for update using (auth.uid() is not null);
