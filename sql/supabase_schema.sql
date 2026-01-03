-- Enable RLS
alter table auth.users enable row level security;

-- 0. Cleanup (Safe drops for re-runnability)
-- We drop child tables first to avoid dependency errors
drop table if exists public.transactions cascade;
drop table if exists public.installments cascade;
drop table if exists public.recurring_items cascade;
drop table if exists public.categories cascade;
-- We do NOT drop public.users to avoid losing data or permission errors if it exists.
-- We only create it if it doesn't exist.


-- 1. Create public.users table (if not exists)
create table if not exists public.users (
  id uuid not null primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  avatar_url text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.users enable row level security;

-- Policy might fail if exists, so we drop it first just in case (optional, but safe)
drop policy if exists "Users can view their own profile" on public.users;
create policy "Users can view their own profile" on public.users
  for select using (auth.uid() = id);

-- Function to handle new user signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.users (id, email, full_name, avatar_url)
  values (new.id, new.email, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'avatar_url');
  return new;
end;
$$ language plpgsql security definer;

-- Trigger for new user signup
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();


-- 2. Create Categories table
create table public.categories (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.users(id) on delete cascade, -- null means global category
  name text not null,
  type text not null check (type in ('income', 'expense')),
  icon text, -- Lucide icon name
  created_at timestamptz default now()
);

alter table public.categories enable row level security;

create policy "Users can view global and their own categories" on public.categories
  for select using (user_id is null or user_id = auth.uid());
  
create policy "Users can insert their own categories" on public.categories
  for insert with check (user_id = auth.uid());

-- Insert default categories (Korean)
insert into public.categories (name, type, icon) values
  ('월급', 'income', 'Wallet'),
  ('용돈', 'income', 'Coins'),
  ('기타 수입', 'income', 'PiggyBank'),
  ('식비', 'expense', 'Utensils'),
  ('교통비', 'expense', 'Bus'),
  ('쇼핑', 'expense', 'ShoppingBag'),
  ('주거/통신', 'expense', 'Home'),
  ('문화생활', 'expense', 'Film'),
  ('기타 지출', 'expense', 'MoreHorizontal');


-- 3. Create Recurring Items table (Fixed Income/Expense)
create table public.recurring_items (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.users(id) on delete cascade not null,
  type text not null check (type in ('income', 'expense')),
  amount integer not null,
  category_id uuid references public.categories(id),
  description text,
  day_of_month integer not null check (day_of_month between 1 and 31),
  active boolean default true,
  created_at timestamptz default now()
);

alter table public.recurring_items enable row level security;

create policy "Users can crud their own recurring items" on public.recurring_items
  for all using (user_id = auth.uid());


-- 4. Create Installments table
create table public.installments (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.users(id) on delete cascade not null,
  total_amount integer not null,
  term_months integer not null check (term_months > 1),
  start_date date not null default current_date,
  category_id uuid references public.categories(id),
  description text,
  created_at timestamptz default now()
);

alter table public.installments enable row level security;

create policy "Users can crud their own installments" on public.installments
  for all using (user_id = auth.uid());


-- 5. Create Transactions table
create table public.transactions (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.users(id) on delete cascade not null,
  amount integer not null,
  type text not null check (type in ('income', 'expense')),
  category_id uuid references public.categories(id),
  date date not null default current_date,
  description text,
  recurring_id uuid references public.recurring_items(id),
  installment_id uuid references public.installments(id),
  installment_current_month integer, -- e.g. 1 (1st month), 2 (2nd month)...
  created_at timestamptz default now()
);

alter table public.transactions enable row level security;

create policy "Users can crud their own transactions" on public.transactions
  for all using (user_id = auth.uid());
