import React, { useState } from "react";
import { Copy, Check, ExternalLink } from "lucide-react";

export default function SupabaseHelp() {
  const [copied, setCopied] = useState(false);

  const sqlCode = `-- 1. Create sections table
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

-- 6. Enable Row Level Security (RLS) on votes table (Optional but secure)
alter table votes enable row level security;

create policy "Allow students to cast votes" 
  on votes for insert 
  with check (
    not exists (
      select 1 from students where id = student_id and has_voted = true
    )
  );
`;

  const handleCopy = () => {
    navigator.clipboard.writeText(sqlCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-[24px] p-6 text-slate-300 text-xs max-w-full overflow-hidden">
      <div className="flex items-center justify-between mb-4">
        <h4 className="font-semibold text-white flex items-center gap-1.5 font-sans text-sm">
          <span>Supabase SQL Setup Script</span>
        </h4>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 text-white px-3 py-1.5 rounded-xl text-[11px] font-semibold transition"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? "Copied!" : "Copy SQL"}
        </button>
      </div>
      <p className="text-slate-400 text-xs mb-4 leading-relaxed">
        To use your own Supabase backend, open your Supabase project's{" "}
        <strong className="text-white">SQL Editor</strong>, paste the script below, and click{" "}
        <strong className="text-white">Run</strong>. Ensure that you also populate the environment variables or insert your project secrets in the Configuration panel.
      </p>
      <div className="relative">
        <pre className="bg-slate-950 p-4 rounded-lg overflow-x-auto text-[11px] font-mono leading-relaxed text-emerald-400 max-h-[300px]">
          <code>{sqlCode}</code>
        </pre>
      </div>
    </div>
  );
}
