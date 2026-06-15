--
-- Opportunity Copilot India - Database Schema & Migration SQL Script
--

-- 1. Alter profiles table to add occupation column
alter table public.profiles add column if not exists occupation text default 'Student' not null;

-- 2. Alter opportunities table to add flat criteria columns
alter table public.opportunities add column if not exists opportunity_type text default 'scholarship' not null;
alter table public.opportunities add column if not exists description text;
alter table public.opportunities add column if not exists state text default 'All India' not null;
alter table public.opportunities add column if not exists age_min integer;
alter table public.opportunities add column if not exists age_max integer;
alter table public.opportunities add column if not exists income_limit numeric;
alter table public.opportunities add column if not exists education_requirement text;
alter table public.opportunities add column if not exists category_requirement text;
alter table public.opportunities add column if not exists benefit_amount numeric default 0;
alter table public.opportunities add column if not exists salary_amount numeric;
alter table public.opportunities add column if not exists application_deadline timestamp with time zone;
alter table public.opportunities add column if not exists status text default 'open' not null;

-- Ensure source verification columns are also present
alter table public.opportunities add column if not exists source_name text default 'National Scholarship Portal' not null;
alter table public.opportunities add column if not exists source_url text default 'https://scholarships.gov.in/' not null;
alter table public.opportunities add column if not exists source_last_verified timestamp with time zone default timezone('utc'::text, now()) not null;

-- 3. Create eligibility_rules table for structured rule indexing
create table if not exists public.eligibility_rules (
  id uuid default gen_random_uuid() primary key,
  opportunity_id uuid references public.opportunities(id) on delete cascade not null,
  field_name text not null, -- 'age', 'state', 'familyIncome', 'category', etc.
  operator text not null, -- '<', '<=', '>', '>=', '==', 'in', 'contains'
  value jsonb not null
);

-- Enable RLS for eligibility_rules
alter table public.eligibility_rules enable row level security;
create policy "Eligibility rules are viewable by everyone." on public.eligibility_rules for select using (true);

-- 4. Create whatsapp_users conversational state table
create table if not exists public.whatsapp_users (
  phone_number text primary key,
  step integer default 0 not null,
  temp_profile jsonb default '{}'::jsonb not null,
  profile_id uuid references public.profiles(id) on delete set null,
  last_message_at timestamp with time zone default timezone('utc'::text, now()) not null
);
alter table public.whatsapp_users enable row level security;

-- 5. Create user_saved_opportunities (Bookmarks) table
create table if not exists public.user_saved_opportunities (
  phone_number text not null,
  opportunity_slug text not null,
  saved_at timestamp with time zone default timezone('utc'::text, now()) not null,
  primary key (phone_number, opportunity_slug)
);
alter table public.user_saved_opportunities enable row level security;

-- 6. Create user_document_status (Documents Checklist) table
create table if not exists public.user_document_status (
  phone_number text not null,
  document_type text not null,
  is_available boolean default false not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  primary key (phone_number, document_type)
);
alter table public.user_document_status enable row level security;

-- 7. Create user_notifications (Notification Logs) table
create table if not exists public.user_notifications (
  id uuid default gen_random_uuid() primary key,
  phone_number text not null,
  notification_type text not null, -- 'deadline_reminder', 'onboarding_nudge', 'new_matches', 'expiring_opportunity'
  opportunity_slug text,
  sent_at timestamp with time zone default timezone('utc'::text, now()) not null
);
alter table public.user_notifications enable row level security;

-- 8. Create user_activity_log (Audit Logs) table
create table if not exists public.user_activity_log (
  id uuid default gen_random_uuid() primary key,
  phone_number text not null,
  activity_type text not null,
  metadata jsonb default '{}'::jsonb not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);
alter table public.user_activity_log enable row level security;

-- 9. Performance Optimization Indexes
create index if not exists idx_whatsapp_users_profile on public.whatsapp_users(profile_id);
create index if not exists idx_user_saved_opps_phone on public.user_saved_opportunities(phone_number);
create index if not exists idx_user_doc_status_phone on public.user_document_status(phone_number);
create index if not exists idx_user_notifications_phone on public.user_notifications(phone_number);
create index if not exists idx_user_notifications_type_opp on public.user_notifications(phone_number, notification_type, opportunity_slug);
create index if not exists idx_user_activity_log_phone on public.user_activity_log(phone_number);
create index if not exists idx_opportunities_deadline on public.opportunities(application_deadline);
create index if not exists idx_eligibility_rules_opp on public.eligibility_rules(opportunity_id);

-- 10. Enable Public Select Policies for Service Integration
create policy "WhatsApp users accessible by service clients." on public.whatsapp_users for all using (true) with check (true);
create policy "User saved opportunities accessible by service clients." on public.user_saved_opportunities for all using (true) with check (true);
create policy "User document status accessible by service clients." on public.user_document_status for all using (true) with check (true);
create policy "User notifications accessible by service clients." on public.user_notifications for all using (true) with check (true);
create policy "User activity log accessible by service clients." on public.user_activity_log for all using (true) with check (true);
create policy "Eligibility rules accessible by service clients." on public.eligibility_rules for all using (true) with check (true);
