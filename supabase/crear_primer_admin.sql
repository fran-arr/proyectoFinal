  -- =====================================================================
  -- Crear (o promover) al PRIMER ADMINISTRADOR
  -- Se ejecuta UNA vez en: Supabase → SQL Editor
  --
  -- Antes:
  --   1. Crea la cuenta: puede ser con "Crear cuenta" en el login de la app,
  --      o en Authentication → Users → Add user (marca "Auto Confirm User").
  --   2. Cambia el correo de abajo por el tuyo y ejecuta todo el script.
  --
  -- Sirve en ambos casos:
  --   - La cuenta ya tiene fila en usuarios_sistema (p. ej. se registró como
  --     miembro pendiente) → se cambia a admin, activa y aprobada.
  --   - La cuenta no tiene fila → se crea su persona y su usuario como admin.
  -- =====================================================================

  do $$
  declare
    v_email      text := 'admin@iglesia.com';   -- <-- CAMBIAR
    v_auth_id    uuid;
    v_rol_admin  public.roles.id%type;
    v_persona_id public.personas.id%type;
  begin
    select id into v_auth_id from auth.users where lower(email) = lower(v_email);
    if v_auth_id is null then
      raise exception 'No existe una cuenta con el correo %. Créala primero.', v_email;
    end if;

    -- Rol admin (se crea si no existe)
    select id into v_rol_admin from public.roles where nombre = 'admin';
    if v_rol_admin is null then
      insert into public.roles (nombre, descripcion)
      values ('admin', 'Administrador: acceso total y gestión de usuarios')
      returning id into v_rol_admin;
    end if;

    if exists (select 1 from public.usuarios_sistema where auth_user_id = v_auth_id) then
      update public.usuarios_sistema
        set rol_id = v_rol_admin, activo = true, pendiente = false
      where auth_user_id = v_auth_id;
    else
      insert into public.personas (nombres, apellidos, email, etapa)
      values ('Administrador', '-', v_email, 'miembro')
      returning id into v_persona_id;

      insert into public.usuarios_sistema (auth_user_id, persona_id, rol_id, username, activo, pendiente)
      values (v_auth_id, v_persona_id, v_rol_admin, split_part(v_email, '@', 1), true, false);
    end if;

    raise notice 'Listo: % ahora es administrador.', v_email;
  end;
  $$;

  -- Comprobar quiénes son admin:
  -- select u.username, a.email, u.activo
  -- from public.usuarios_sistema u
  -- join public.roles r on r.id = u.rol_id
  -- join auth.users a on a.id = u.auth_user_id
  -- where r.nombre = 'admin';
