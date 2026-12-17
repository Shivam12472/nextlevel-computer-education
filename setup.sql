-- NEXT LEVEL COMPUTER EDUCATION: run this once in Supabase > SQL Editor.
-- Replaces the old schema.sql / policies.sql.
create table if not exists public.admins (user_id uuid primary key references auth.users(id) on delete cascade);
create table if not exists public.site_content (id int primary key check (id = 1), data jsonb not null);
create table if not exists public.students (enrollment_no text primary key, data jsonb not null);
create table if not exists public.certificates (cert_no text primary key, data jsonb not null);
create table if not exists public.enquiries (ref text primary key, data jsonb not null, created_at timestamptz default now());

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.admins a where a.user_id = auth.uid()) $$;

alter table public.admins enable row level security;
alter table public.site_content enable row level security;
alter table public.students enable row level security;
alter table public.certificates enable row level security;
alter table public.enquiries enable row level security;

create policy "public read content" on public.site_content for select using (true);
create policy "admin content" on public.site_content for all using (public.is_admin()) with check (public.is_admin());
create policy "admin students" on public.students for all using (public.is_admin()) with check (public.is_admin());
create policy "student own record" on public.students for select to authenticated
  using (lower(data->>'email') = lower(auth.jwt()->>'email'));
create policy "admin certificates" on public.certificates for all using (public.is_admin()) with check (public.is_admin());
create policy "student own certificates" on public.certificates for select to authenticated
  using (data->>'status' = 'Valid' and exists (select 1 from public.students s where s.enrollment_no = certificates.data->>'enrollmentNo'
                 and lower(s.data->>'email') = lower(auth.jwt()->>'email')));
create policy "public send enquiry" on public.enquiries for insert
  with check (data->>'status' = 'New' and length(data::text) < 4000);
create policy "admin enquiries" on public.enquiries for all using (public.is_admin()) with check (public.is_admin());

-- Public lookups return only safe fields for an exact match
create or replace function public.verify_certificate(p_no text) returns jsonb
language sql stable security definer set search_path = ''
as $$ select jsonb_build_object('certNo', c.data->>'certNo', 'studentName', c.data->>'studentName',
  'courseName', c.data->>'courseName', 'issueDate', c.data->>'issueDate', 'status', c.data->>'status')
  from public.certificates c where upper(c.cert_no) = upper(trim(p_no)) $$;

create or replace function public.get_result(p_enroll text, p_dob text) returns jsonb
language sql stable security definer set search_path = ''
as $$ select jsonb_build_object('name', s.data->>'name', 'enrollmentNo', s.enrollment_no,
  'courseName', s.data->>'courseName', 'marks', s.data->'marks', 'guardianName', s.data->>'guardianName',
  'motherName', s.data->>'motherName', 'dob', s.data->>'dob', 'rollNo', s.data->>'rollNo', 'session', s.data->>'session', 'duration', s.data->>'duration')
  from public.students s
  where upper(s.enrollment_no) = upper(trim(p_enroll)) and s.data->>'dob' = p_dob and p_dob <> '' $$;

grant execute on function public.is_admin(), public.verify_certificate(text), public.get_result(text, text) to anon, authenticated;

-- AFTER creating your admin user in Authentication > Users, run (with your email):
-- insert into public.admins select id from auth.users where email = 'YOUR_EMAIL';

-- Signature image: admins only (issued certificates carry their own copy)
create table if not exists public.signatures (id int primary key check (id = 1), data jsonb not null);
alter table public.signatures enable row level security;
create policy "admin signature" on public.signatures for all using (public.is_admin()) with check (public.is_admin());

-- A certificate can be Valid only for an eligible student
create or replace function public.check_certificate() returns trigger
language plpgsql security definer set search_path = '' as $$
declare s jsonb; min_att numeric; got numeric; total numeric; failed int;
begin
  if new.data->>'status' is distinct from 'Valid' then return new; end if;
  select data into s from public.students where enrollment_no = new.data->>'enrollmentNo';
  if s is null then raise exception 'Student not enrolled'; end if;
  if s->>'courseStatus' is distinct from 'Completed' or s->>'courseName' is distinct from new.data->>'courseName' then
    raise exception 'Course not completed'; end if;
  select coalesce((data->'settings'->>'minAttendance')::numeric, 75) into min_att from public.site_content where id = 1;
  if coalesce((s->>'attendancePct')::numeric, 0) < coalesce(min_att, 75) then raise exception 'Attendance too low'; end if;
  select sum((m->>'got')::numeric), sum((m->>'max')::numeric),
         count(*) filter (where (m->>'got')::numeric < coalesce((m->>'min')::numeric, ceil((m->>'max')::numeric * 0.4)))
    into got, total, failed from jsonb_array_elements(coalesce(s->'marks', '[]'::jsonb)) m;
  if total is null or total <= 0 or failed > 0 or got / total < 0.4 then raise exception 'Examination not passed'; end if;
  if coalesce((s->>'feePaid')::numeric, 0) < coalesce((s->>'feeTotal')::numeric, 0) then raise exception 'Fee pending'; end if;
  return new;
end $$;
drop trigger if exists certificate_eligibility on public.certificates;
create trigger certificate_eligibility before insert or update on public.certificates
  for each row execute function public.check_certificate();
