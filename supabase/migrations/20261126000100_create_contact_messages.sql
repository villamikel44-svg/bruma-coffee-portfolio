create table if not exists public.contact_messages (
  id bigint generated always as identity primary key,
  name text not null check (char_length(name) between 2 and 80),
  email text not null check (char_length(email) between 3 and 254),
  message text not null check (char_length(message) between 10 and 2000),
  created_at timestamptz not null default now()
);

alter table public.contact_messages enable row level security;
alter table public.contact_messages force row level security;

revoke all on table public.contact_messages from public, anon, authenticated;
revoke all on sequence public.contact_messages_id_seq from public, anon, authenticated;
grant insert on table public.contact_messages to service_role;
grant usage, select on sequence public.contact_messages_id_seq to service_role;

-- Visitors submit through the Edge Function, which verifies Turnstile before using its server-only service key.
-- No browser role can read, insert, update, or delete contact messages directly.
