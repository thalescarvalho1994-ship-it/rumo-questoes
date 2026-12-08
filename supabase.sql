-- RUMO Questões: tabelas novas, só deste app. Não mexe em nada do RUMO.
-- Cole tudo no Supabase › SQL Editor › New query › Run (uma vez só).

-- 1) Respostas das questões (uma linha por questão; zerar = escolha vazia)
create table if not exists public.rq_respostas (
  owner uuid not null default auth.uid() references auth.users (id) on delete cascade,
  qid text not null,
  sessao text not null,
  bloco int,
  escolha int,
  certa boolean,
  erros int not null default 0,
  updated_at timestamptz not null default now(),
  primary key (owner, qid)
);

-- 2) Estado dos flashcards (um registro por cartão)
create table if not exists public.rq_cartoes (
  owner uuid not null default auth.uid() references auth.users (id) on delete cascade,
  card_id text not null,
  estado jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (owner, card_id)
);

-- 3) Histórico das revisões de flashcards (para o limite de 40 por dia)
create table if not exists public.rq_revisoes (
  owner uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null,
  card_id text not null,
  dia date not null,
  nota int not null,
  em timestamptz not null default now(),
  primary key (owner, id)
);

-- Segurança: cada pessoa só vê e mexe no que é seu
alter table public.rq_respostas enable row level security;
alter table public.rq_cartoes  enable row level security;
alter table public.rq_revisoes enable row level security;

drop policy if exists "rq: dono" on public.rq_respostas;
drop policy if exists "rq: dono" on public.rq_cartoes;
drop policy if exists "rq: dono" on public.rq_revisoes;
create policy "rq: dono" on public.rq_respostas for all to authenticated using (owner = auth.uid()) with check (owner = auth.uid());
create policy "rq: dono" on public.rq_cartoes  for all to authenticated using (owner = auth.uid()) with check (owner = auth.uid());
create policy "rq: dono" on public.rq_revisoes for all to authenticated using (owner = auth.uid()) with check (owner = auth.uid());

grant select, insert, update, delete on public.rq_respostas to authenticated;
grant select, insert, update, delete on public.rq_cartoes  to authenticated;
grant select, insert, update, delete on public.rq_revisoes to authenticated;
