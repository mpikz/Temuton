-- Tahap 4: video, izin, subtitle, dan catatan admin.
-- Semua akses lewat server (service role); klien anon tidak mendapat apa pun.

create type public.status_video as enum ('draf', 'diproses', 'siap', 'terbit', 'diturunkan');

create table public.admin (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create table public.video (
  id uuid primary key default gen_random_uuid(),
  jenis text not null check (jenis in ('film', 'serial')),
  tmdb_id integer not null check (tmdb_id > 0),
  musim integer,
  episode integer,
  judul text not null,
  status public.status_video not null default 'draf',
  siap_putar boolean not null default false,
  kesalahan text,
  dibuat timestamptz not null default now(),
  constraint video_episode check (
    (jenis = 'film' and musim is null and episode is null)
    or (jenis = 'serial' and musim is not null and episode is not null and musim > 0 and episode > 0)
  ),
  constraint video_unik unique nulls not distinct (jenis, tmdb_id, musim, episode)
);

create table public.izin (
  id uuid primary key default gen_random_uuid(),
  video_id uuid not null references public.video (id) on delete restrict,
  pemegang_hak text not null check (length(trim(pemegang_hak)) > 0),
  nomor_dokumen text not null check (length(trim(nomor_dokumen)) > 0),
  wilayah text[] not null check (cardinality(wilayah) > 0),
  mulai date not null,
  berakhir date not null,
  bukti_path text not null check (length(trim(bukti_path)) > 0),
  dicabut timestamptz,
  dibuat timestamptz not null default now(),
  check (berakhir >= mulai)
);
create index on public.izin (video_id);

create table public.subtitle (
  id uuid primary key default gen_random_uuid(),
  video_id uuid not null references public.video (id) on delete cascade,
  bahasa text not null check (bahasa ~ '^[a-z]{2,3}$'),
  label text not null,
  unique (video_id, bahasa)
);

create table public.catatan_admin (
  id bigint generated always as identity primary key,
  waktu timestamptz not null default now(),
  admin_id uuid,
  email text,
  aksi text not null,
  video_id uuid,
  rincian jsonb not null default '{}'
);

-- Izin aktif: tidak dicabut, hari ini (WIB) dalam masa berlaku, dan mencakup Indonesia.
create function public.izin_aktif(p_video uuid) returns boolean
language sql stable set search_path = public as $$
  select exists (
    select 1 from izin i
    where i.video_id = p_video
      and i.dicabut is null
      and (now() at time zone 'Asia/Jakarta')::date between i.mulai and i.berakhir
      and i.wilayah && array['ID', 'DUNIA']
  )
$$;

-- Tidak ada jalan menuju "terbit" tanpa video siap dan izin aktif (yang wajib berbukti).
create function public.jaga_terbit() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.status = 'terbit' and not (new.siap_putar and izin_aktif(new.id)) then
    raise exception 'Video hanya bisa terbit bila sudah siap dan punya izin aktif berbukti.'
      using errcode = 'check_violation';
  end if;
  return new;
end $$;

create trigger video_jaga_terbit before insert or update on public.video
  for each row execute function public.jaga_terbit();

-- Izin yang diubah atau dicabut langsung menurunkan video yang kehilangan dasar terbitnya.
create function public.sesudah_izin_berubah() returns trigger
language plpgsql set search_path = public as $$
begin
  with turun as (
    update video set status = 'diturunkan'
    where id = old.video_id and status = 'terbit' and not izin_aktif(id)
    returning id
  )
  insert into catatan_admin (aksi, video_id) select 'turun-otomatis', id from turun;
  return null;
end $$;

create trigger izin_berubah after update or delete on public.izin
  for each row execute function public.sesudah_izin_berubah();

create function public.turunkan_kedaluwarsa() returns integer
language plpgsql set search_path = public as $$
declare jumlah integer;
begin
  with turun as (
    update video set status = 'diturunkan'
    where status = 'terbit' and not izin_aktif(id)
    returning id
  )
  insert into catatan_admin (aksi, video_id) select 'turun-otomatis', id from turun;
  get diagnostics jumlah = row_count;
  return jumlah;
end $$;

-- Sumber kebenaran pemutaran: berakhirnya izin berlaku seketika, tanpa menunggu jadwal.
create view public.video_tayang with (security_invoker = true) as
  select * from public.video where status = 'terbit' and siap_putar and public.izin_aktif(id);

create function public.catatan_tetap() returns trigger language plpgsql as $$
begin
  raise exception 'Catatan admin tidak boleh diubah atau dihapus.';
end $$;

create trigger catatan_tetap before update or delete on public.catatan_admin
  for each row execute function public.catatan_tetap();

alter table public.admin enable row level security;
alter table public.video enable row level security;
alter table public.izin enable row level security;
alter table public.subtitle enable row level security;
alter table public.catatan_admin enable row level security;

revoke all on public.admin, public.video, public.izin, public.subtitle, public.catatan_admin, public.video_tayang
  from anon, authenticated;
grant all on public.admin, public.video, public.izin, public.subtitle, public.catatan_admin to service_role;
grant select on public.video_tayang to service_role;
revoke execute on function public.turunkan_kedaluwarsa() from public, anon, authenticated;
grant execute on function public.turunkan_kedaluwarsa() to service_role;

-- Bukti izin disimpan privat.
insert into storage.buckets (id, name, public) values ('bukti-izin', 'bukti-izin', false)
on conflict (id) do update set public = false;

-- Jadwal penurunan otomatis (perlu ekstensi pg_cron; dilewati bila tidak tersedia).
do $$
begin
  create extension if not exists pg_cron;
  perform cron.schedule('turunkan-kedaluwarsa', '*/5 * * * *', 'select public.turunkan_kedaluwarsa()');
exception when others then
  raise notice 'pg_cron tidak tersedia: %', sqlerrm;
end $$;
