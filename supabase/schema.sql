--
-- Government Opportunity Copilot (India)
-- Supabase PostgreSQL Database Schema & Security Policies
--

-- Enable UUID extension
create extension if not exists "uuid-ossp";

--
-- 1. Profiles Table
--
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  name text not null,
  age integer not null check (age > 0 and age < 120),
  gender text not null,
  state text not null,
  district text not null,
  education_level text not null,
  current_course text default 'None',
  institution_type text default 'None',
  category text not null, -- 'General', 'OBC', 'SC', 'ST', 'EWS'
  family_income numeric not null check (family_income >= 0),
  employment_status text not null,
  disability_status boolean default false not null,
  interests text[] default '{}' not null,
  career_goals text[] default '{}' not null
);

-- Enable RLS for Profiles
alter table public.profiles enable row level security;

create policy "Users can view their own profile."
  on public.profiles for select
  using ( auth.uid() = id );

create policy "Users can insert their own profile."
  on public.profiles for insert
  with check ( auth.uid() = id );

create policy "Users can update their own profile."
  on public.profiles for update
  using ( auth.uid() = id );

--
-- 2. Opportunities Table
--
create table public.opportunities (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  title text not null,
  slug text unique not null,
  short_description text not null,
  full_description text not null,
  category text not null, -- 'Scholarship', 'Government Scheme', 'Subsidy', 'Fellowship', 'Startup Grant'
  estimated_benefit_value numeric not null check (estimated_benefit_value >= 0),
  benefit_type text not null,
  deadline timestamp with time zone not null,
  application_link text not null,
  official_source_link text not null,
  required_documents text[] default '{}' not null,
  eligibility_rules jsonb not null, -- Rules dictionary: { "age": { "op": "<=", "val": 25 }, ... }
  faq jsonb default '[]'::jsonb not null,
  tags text[] default '{}' not null
);

-- Enable RLS for Opportunities (Publicly viewable)
alter table public.opportunities enable row level security;

create policy "Opportunities are viewable by everyone."
  on public.opportunities for select
  using ( true );

create policy "Only administrators can insert/modify opportunities."
  on public.opportunities for all
  using ( false ); -- Managed via admin dashboard / direct DB access

--
-- 3. User Documents Checklist
--
create table public.user_documents (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  document_type text not null,
  is_available boolean default false not null,
  file_url text,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique (user_id, document_type)
);

-- Enable RLS for User Documents
alter table public.user_documents enable row level security;

create policy "Users can view their own documents check list."
  on public.user_documents for select
  using ( auth.uid() = user_id );

create policy "Users can insert/update their own documents check list."
  on public.user_documents for all
  using ( auth.uid() = user_id )
  with check ( auth.uid() = user_id );

--
-- 4. Saved Opportunities (Bookmarks)
--
create table public.saved_opportunities (
  user_id uuid references public.profiles(id) on delete cascade not null,
  opportunity_id uuid references public.opportunities(id) on delete cascade not null,
  saved_at timestamp with time zone default timezone('utc'::text, now()) not null,
  primary key (user_id, opportunity_id)
);

-- Enable RLS for Saved Opportunities
alter table public.saved_opportunities enable row level security;

create policy "Users can view their saved opportunities."
  on public.saved_opportunities for select
  using ( auth.uid() = user_id );

create policy "Users can bookmark opportunities."
  on public.saved_opportunities for insert
  with check ( auth.uid() = user_id );

create policy "Users can remove bookmarked opportunities."
  on public.saved_opportunities for delete
  using ( auth.uid() = user_id );

--
-- 5. Indexes for Performance
--
create index idx_opportunities_slug on public.opportunities(slug);
create index idx_user_documents_user on public.user_documents(user_id);
create index idx_saved_opps_user on public.saved_opportunities(user_id);
