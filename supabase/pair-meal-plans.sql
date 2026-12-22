create table public.paper_meal_plans (
 id uuid primary key default gen_random_uuid(),
 title text not null check(length(trim(title)) between 1 and 220),
 location text not null default '' check(length(location)<=500),
 details text not null default '' check(length(details)<=4500),
 plan_date date, plan_time time, minutes integer not null check(minutes between 15 and 720),
 created_at timestamptz not null default now(),
 constraint has_date check(plan_time is null or plan_date is not null)
);
create unique index meal_plan_unique on public.paper_meal_plans (lower(title),location,plan_date,plan_time) nulls not distinct;
alter table public.paper_meal_plans enable row level security;
revoke all on public.paper_meal_plans from public,anon,authenticated;
grant select,delete on public.paper_meal_plans to authenticated;
grant insert(title,location,details,plan_date,plan_time,minutes) on public.paper_meal_plans to authenticated;
create policy meal_plan_read on public.paper_meal_plans for select to authenticated using ((select public.paper_pair_access()));
create policy meal_plan_save on public.paper_meal_plans for insert to authenticated with check ((select public.paper_pair_access()));
create policy meal_plan_remove on public.paper_meal_plans for delete to authenticated using ((select public.paper_pair_access()));
