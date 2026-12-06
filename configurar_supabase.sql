-- Execute este script no SQL Editor do projeto Animal Planet no Supabase.
-- As tabelas guardam os dados separados por usuário autenticado.

create table if not exists public.animais (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users(id) on delete cascade,
    nome text not null,
    especie text not null,
    raca text,
    data_nascimento date,
    tutor text not null,
    telefone text,
    observacoes text,
    created_at timestamptz not null default now()
);

create table if not exists public.agendamentos (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users(id) on delete cascade,
    animal_id uuid not null references public.animais(id) on delete cascade,
    data date not null,
    horario time not null,
    motivo text not null,
    status text not null default 'Agendado',
    created_at timestamptz not null default now()
);

create table if not exists public.atendimentos (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users(id) on delete cascade,
    animal_id uuid not null references public.animais(id) on delete cascade,
    data date not null,
    descricao text not null,
    diagnostico text,
    tratamento text,
    created_at timestamptz not null default now()
);

create index if not exists animais_user_id_idx on public.animais(user_id);
create index if not exists agendamentos_user_data_idx on public.agendamentos(user_id, data);
create index if not exists atendimentos_user_data_idx on public.atendimentos(user_id, data desc);

alter table public.animais enable row level security;
alter table public.agendamentos enable row level security;
alter table public.atendimentos enable row level security;

drop policy if exists "Usuário gerencia seus animais" on public.animais;
create policy "Usuário gerencia seus animais" on public.animais
for all to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "Usuário gerencia seus agendamentos" on public.agendamentos;
create policy "Usuário gerencia seus agendamentos" on public.agendamentos
for all to authenticated
using (auth.uid() = user_id)
with check (
    auth.uid() = user_id
    and exists (
        select 1 from public.animais
        where animais.id = agendamentos.animal_id
          and animais.user_id = auth.uid()
    )
);

drop policy if exists "Usuário gerencia seus atendimentos" on public.atendimentos;
create policy "Usuário gerencia seus atendimentos" on public.atendimentos
for all to authenticated
using (auth.uid() = user_id)
with check (
    auth.uid() = user_id
    and exists (
        select 1 from public.animais
        where animais.id = atendimentos.animal_id
          and animais.user_id = auth.uid()
    )
);


-- Atualiza o cache da API do Supabase após criar/alterar as tabelas.
notify pgrst, 'reload schema';
