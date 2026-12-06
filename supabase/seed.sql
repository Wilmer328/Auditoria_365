-- =============================================================================
-- AutoAudit 365 · Seed SOLO PARA DESARROLLO LOCAL
-- Crea tres usuarios de prueba y la auditoría de demostración.
-- No ejecutar en producción: las contraseñas son públicas.
--
--   admin@autoaudit.local     / Admin12345     (Administrador)
--   auditor@autoaudit.local   / Auditor12345   (Auditor)
--   consulta@autoaudit.local  / Consulta12345  (Consulta)
-- =============================================================================

do $$
declare
  u record;
  v_aud uuid;
begin
  for u in
    select * from (values
      ('00000000-0000-4000-a000-000000000001'::uuid, 'admin@autoaudit.local',    'Admin12345',    'Administrador Demo', 'admin'),
      ('00000000-0000-4000-a000-000000000002'::uuid, 'auditor@autoaudit.local',  'Auditor12345',  'Auditor Demo',       'auditor'),
      ('00000000-0000-4000-a000-000000000003'::uuid, 'consulta@autoaudit.local', 'Consulta12345', 'Usuario Consulta',   'consulta')
    ) as t(id, email, pass, nombre, rol)
  loop
    insert into auth.users (
      id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change, email_change_token_new
    ) values (
      u.id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', u.email,
      extensions.crypt(u.pass, extensions.gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}', jsonb_build_object('nombre', u.nombre), now(), now(),
      '', '', '', ''
    );
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), u.id, u.id::text,
            jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
            'email', now(), now(), now());
    update public.perfiles set rol = u.rol::public.rol_usuario where id = u.id;
  end loop;

  v_aud := public.crear_auditoria_demo('00000000-0000-4000-a000-000000000001');

  insert into public.auditoria_miembros (auditoria_id, usuario_id, rol_en_auditoria) values
    (v_aud, '00000000-0000-4000-a000-000000000002', 'auditor'),
    (v_aud, '00000000-0000-4000-a000-000000000003', 'lector');
end $$;
