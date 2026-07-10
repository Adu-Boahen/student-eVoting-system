-- Supabase schema for school voting system
-- Run this in your Supabase project's SQL editor.

-- 1. Create sections table
create table sections (
  id uuid default gen_random_uuid() primary key,
  section_name text not null
);

-- 2. Create candidates table
create table candidates (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  class text not null,
  photo_url text,
  section_id uuid references sections(id) on delete cascade
);

-- 3. Create students table ('0001' to '1000')
create table students (
  id text primary key,
  has_voted boolean default false
);

-- 4. Create votes table
create table votes (
  id uuid default gen_random_uuid() primary key,
  student_id text references students(id) on delete cascade,
  candidate_id uuid references candidates(id) on delete cascade,
  section_id uuid references sections(id) on delete cascade,
  timestamp timestamptz default now()
);

-- 5. Seed student IDs (0001 to 1000)
insert into students (id, has_voted)
select lpad(i::text, 4, '0') as id, false as has_voted
from generate_series(1, 1000) as i;

-- 6. Enable Row Level Security (RLS) on votes table (optional but recommended)
alter table votes enable row level security;

create policy "Allow students to cast votes"
  on votes for insert
  with check (
    not exists (
      select 1 from students where id = student_id and has_voted = true
    )
  );
