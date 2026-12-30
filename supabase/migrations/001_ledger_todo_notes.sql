-- 1순위: Vault 가계부 (Ledger)
create table if not exists public.ledger_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  type text not null check (type in ('income', 'expense')),
  entry_date date not null,
  category text not null,
  memo text not null,
  amount bigint not null check (amount > 0),
  created_at timestamptz not null default now()
);

create index if not exists ledger_entries_user_date_idx
  on public.ledger_entries (user_id, entry_date desc);

alter table public.ledger_entries enable row level security;

create policy "Users can view own ledger_entries"
  on public.ledger_entries for select
  to authenticated
  using ( (select auth.uid()) = user_id );

create policy "Users can insert own ledger_entries"
  on public.ledger_entries for insert
  to authenticated
  with check ( (select auth.uid()) = user_id );

create policy "Users can update own ledger_entries"
  on public.ledger_entries for update
  to authenticated
  using ( (select auth.uid()) = user_id )
  with check ( (select auth.uid()) = user_id );

create policy "Users can delete own ledger_entries"
  on public.ledger_entries for delete
  to authenticated
  using ( (select auth.uid()) = user_id );

-- 3순위-A: 공개 ToDo 목록 (읽기 공개, 쓰기/수정/삭제는 본인 로그인 시에만)
create table if not exists public.todo_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  status text not null default 'todo' check (status in ('todo', 'doing', 'done')),
  title text not null,
  category text not null default 'General',
  due text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists todo_items_sort_idx
  on public.todo_items (sort_order asc, created_at desc);

alter table public.todo_items enable row level security;

create policy "Anyone can view todo_items"
  on public.todo_items for select
  to anon, authenticated
  using ( true );

create policy "Users can insert own todo_items"
  on public.todo_items for insert
  to authenticated
  with check ( (select auth.uid()) = user_id );

create policy "Users can update own todo_items"
  on public.todo_items for update
  to authenticated
  using ( (select auth.uid()) = user_id )
  with check ( (select auth.uid()) = user_id );

create policy "Users can delete own todo_items"
  on public.todo_items for delete
  to authenticated
  using ( (select auth.uid()) = user_id );

-- 3순위-B: Vault 비공개 메모 & Job Search
create table if not exists public.vault_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  tab text not null check (tab in ('memo', 'jobsearch')),
  title text not null,
  tags text[] not null default '{}',
  content text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists vault_notes_user_tab_idx
  on public.vault_notes (user_id, tab, updated_at desc);

alter table public.vault_notes enable row level security;

create policy "Users can view own vault_notes"
  on public.vault_notes for select
  to authenticated
  using ( (select auth.uid()) = user_id );

create policy "Users can insert own vault_notes"
  on public.vault_notes for insert
  to authenticated
  with check ( (select auth.uid()) = user_id );

create policy "Users can update own vault_notes"
  on public.vault_notes for update
  to authenticated
  using ( (select auth.uid()) = user_id )
  with check ( (select auth.uid()) = user_id );

create policy "Users can delete own vault_notes"
  on public.vault_notes for delete
  to authenticated
  using ( (select auth.uid()) = user_id );
