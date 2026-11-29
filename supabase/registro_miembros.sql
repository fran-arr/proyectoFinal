-- =====================================================================
-- Registro desde el login: cuentas de MIEMBRO y de ADMINISTRADOR
-- Ejecutar en: Supabase → SQL Editor. Se puede volver a ejecutar sin
-- problema (reemplaza la versión anterior de este script).
--
--  - Miembro:        se registra y entra de inmediato con rol "miembro".
--  - Administrador:  necesita el CÓDIGO DE ADMINISTRADOR (paso 4).
--
-- El rol lo decide SIEMPRE la base de datos, no el formulario: aunque
-- alguien manipule la petición desde el navegador, sin el código correcto
-- no obtiene una cuenta de administrador.
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- 1) Columna "pendiente" (se usa para cuentas antiguas pendientes de aprobación)
alter table public.usuarios_sistema
  add column if not exists pendiente boolean not null default false;

-- 2) Roles necesarios
insert into public.roles (nombre, descripcion)
select 'miembro', 'Miembro de la iglesia: ve inicio, calendario y su perfil'
where not exists (select 1 from public.roles where nombre = 'miembro');

insert into public.roles (nombre, descripcion)
select 'admin', 'Administrador: acceso total y gestión de usuarios'
where not exists (select 1 from public.roles where nombre = 'admin');

-- 3) Tabla privada con el código de administrador (guardado cifrado).
--    RLS activado y SIN políticas: nadie puede leerla desde la app.
create table if not exists public.configuracion_app (
  id                integer primary key default 1 check (id = 1),
  codigo_admin_hash text not null
);
alter table public.configuracion_app enable row level security;

-- 4) >>> DEFINE TU CÓDIGO DE ADMINISTRADOR <<<
--    Cambia 'CAMBIA-ESTE-CODIGO' por un código largo y difícil de adivinar,
--    SOLO aquí en el SQL Editor. No lo guardes en este archivo ni lo subas a GitHub.
--    Mientras siga siendo 'CAMBIA-ESTE-CODIGO', nadie puede crear cuentas de admin.
--    Para cambiarlo más adelante, ejecuta solo esta sentencia con el código nuevo.
insert into public.configuracion_app (id, codigo_admin_hash)
values (1, extensions.crypt('codigo', extensions.gen_salt('bf')))
on conflict (id) do update set codigo_admin_hash = excluded.codigo_admin_hash;

-- 5) Verificar el código (la app lo usa para avisar "código incorrecto")
create or replace function public.codigo_admin_valido(p_codigo text)
returns boolean
language sql stable security definer
set search_path = public, extensions
as $$
  select coalesce(p_codigo, '') <> ''
     and p_codigo <> 'codigo'
     and exists (
       select 1 from public.configuracion_app
       where id = 1 and codigo_admin_hash = extensions.crypt(p_codigo, codigo_admin_hash)
     );
$$;
revoke all on function public.codigo_admin_valido(text) from public;
grant execute on function public.codigo_admin_valido(text) to anon, authenticated;

-- 6) Al crear una cuenta desde el login se crea su persona y su usuario
--    del sistema con el rol que corresponda, ya activos.
--    Las cuentas creadas a mano en Authentication → Users no traen la marca
--    "registro_publico" y siguen el flujo de "Vincular" de siempre.
create or replace function public.registrar_cuenta()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_meta       jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_es_admin   boolean := false;
  v_persona_id public.personas.id%type;
  v_rol_id     public.roles.id%type;
begin
  if coalesce(v_meta ->> 'registro_publico', '') <> 'true' then
    return new;
  end if;

  if v_meta ->> 'tipo_cuenta' = 'admin' then
    if not public.codigo_admin_valido(v_meta ->> 'codigo_admin') then
      raise exception 'Código de administrador incorrecto';
    end if;
    v_es_admin := true;
  end if;

  -- No dejar el código guardado en los datos del usuario
  update auth.users
     set raw_user_meta_data = raw_user_meta_data - 'codigo_admin'
   where id = new.id;

  select id into v_rol_id
    from public.roles
   where nombre = case when v_es_admin then 'admin' else 'miembro' end;

  insert into public.personas (nombres, apellidos, telefono, email, etapa)
  values (
    coalesce(nullif(trim(v_meta ->> 'nombres'), ''), 'Sin nombre'),
    coalesce(nullif(trim(v_meta ->> 'apellidos'), ''), '-'),
    nullif(trim(v_meta ->> 'telefono'), ''),
    new.email,
    'miembro'
  )
  returning id into v_persona_id;

  insert into public.usuarios_sistema (auth_user_id, persona_id, rol_id, username, activo, pendiente)
  values (
    new.id,
    v_persona_id,
    v_rol_id,
    split_part(new.email, '@', 1) || '_' || substr(new.id::text, 1, 4),
    true,
    false
  );

  return new;
end;
$$;

-- Quitar la versión anterior (registro solo de miembros con aprobación)
drop trigger if exists al_registrar_miembro on auth.users;
drop function if exists public.registrar_miembro();

drop trigger if exists al_registrar_cuenta on auth.users;
create trigger al_registrar_cuenta
  after insert on auth.users
  for each row execute function public.registrar_cuenta();

-- 6b) Reparar cuentas "huérfanas": existen en Authentication → Users pero no
--     tienen persona ni usuario del sistema (p. ej. se registraron antes de
--     ejecutar este script). La app la llama al iniciar sesión: si la cuenta
--     vino del registro del login, se le crea el perfil en ese momento.
--     Si eligió Administrador y el código guardado no es válido, queda como miembro.
create or replace function public.completar_mi_perfil()
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid        uuid := auth.uid();
  v_email      text;
  v_meta       jsonb;
  v_es_admin   boolean := false;
  v_persona_id public.personas.id%type;
  v_rol_id     public.roles.id%type;
begin
  if v_uid is null then
    return false;
  end if;

  if exists (select 1 from public.usuarios_sistema where auth_user_id = v_uid) then
    return true;
  end if;

  select email, coalesce(raw_user_meta_data, '{}'::jsonb)
    into v_email, v_meta
    from auth.users where id = v_uid;

  -- Las cuentas creadas a mano siguen necesitando "Vincular" en Usuarios y Roles
  if coalesce(v_meta ->> 'registro_publico', '') <> 'true' then
    return false;
  end if;

  v_es_admin := v_meta ->> 'tipo_cuenta' = 'admin'
                and public.codigo_admin_valido(v_meta ->> 'codigo_admin');

  update auth.users
     set raw_user_meta_data = raw_user_meta_data - 'codigo_admin'
   where id = v_uid;

  select id into v_rol_id
    from public.roles
   where nombre = case when v_es_admin then 'admin' else 'miembro' end;

  insert into public.personas (nombres, apellidos, telefono, email, etapa)
  values (
    coalesce(nullif(trim(v_meta ->> 'nombres'), ''), 'Sin nombre'),
    coalesce(nullif(trim(v_meta ->> 'apellidos'), ''), '-'),
    nullif(trim(v_meta ->> 'telefono'), ''),
    v_email,
    'miembro'
  )
  returning id into v_persona_id;

  insert into public.usuarios_sistema (auth_user_id, persona_id, rol_id, username, activo, pendiente)
  values (
    v_uid,
    v_persona_id,
    v_rol_id,
    split_part(v_email, '@', 1) || '_' || substr(v_uid::text, 1, 4),
    true,
    false
  );

  return true;
end;
$$;
revoke all on function public.completar_mi_perfil() from public;
grant execute on function public.completar_mi_perfil() to authenticated;

-- 7) Funciones de ayuda para las políticas RLS
--    es_usuario_activo(): tiene cuenta activa (cualquier rol)
--    es_equipo():         activo y con rol distinto de "miembro" (admin, pastor, líder...)
create or replace function public.es_usuario_activo()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from usuarios_sistema u
    where u.auth_user_id = auth.uid() and u.activo and not u.pendiente
  );
$$;

create or replace function public.es_equipo()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from usuarios_sistema u
    join roles r on r.id = u.rol_id
    where u.auth_user_id = auth.uid()
      and u.activo and not u.pendiente
      and r.nombre <> 'miembro'
  );
$$;

-- =====================================================================
-- PASO SIGUIENTE (IMPORTANTE, revisar antes de ejecutar)
-- La app ya oculta los módulos a los miembros, pero la protección real
-- son las políticas RLS: sin ellas, un miembro con sesión podría leer
-- personas o seguimientos llamando a la API directamente.
--
-- a) Mira tus políticas actuales:
--      select tablename, policyname, cmd, qual
--      from pg_policies where schemaname = 'public' order by tablename;
--
-- b) Las políticas de lectura de datos sensibles deben usar es_equipo().
--    Ejemplo para personas (reemplaza "nombre_de_tu_politica"):
--
--      drop policy if exists "nombre_de_tu_politica" on public.personas;
--      create policy "equipo_lee_personas" on public.personas
--        for select to authenticated
--        using (
--          public.es_equipo()
--          or id = (select persona_id from public.usuarios_sistema
--                   where auth_user_id = auth.uid())   -- cada uno ve su ficha
--        );
--
--    Haz lo mismo (solo es_equipo()) en: seguimientos, familias,
--    persona_familia, grupos, grupo_miembros y asistencias.
--
-- c) Reuniones (calendario) pueden verlas todos los usuarios activos:
--      create policy "activos_leen_reuniones" on public.reuniones
--        for select to authenticated using (public.es_usuario_activo());
--    y crear/editar solo el equipo:
--      create policy "equipo_escribe_reuniones" on public.reuniones
--        for insert to authenticated with check (public.es_equipo());
--
-- d) Verifica que un usuario NO pueda modificar su propia fila de
--    usuarios_sistema (rol_id, activo, pendiente). Solo el admin debe
--    poder hacer UPDATE en esa tabla.
-- =====================================================================
