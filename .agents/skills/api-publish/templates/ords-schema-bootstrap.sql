-- ============================================================================
-- ords-schema-bootstrap.sql — shared ORDS security bootstrap for ONE schema.
--
-- Owns what module files must not carry (ORDS-03, ORDS-04): REST enablement
-- of the schema, shared roles, and shared privileges. Run it once per schema
-- and environment, and again only when the shared security contract changes.
-- One owner (the schema's technical-owner role) maintains this file. Module
-- files only associate an existing privilege with their own module through
-- ORDS.SET_MODULE_PRIVILEGE.
--
-- Not in this file: module/template/handler definitions (database/ords/
-- <module-name>.sql), DDL, packages, grants on business objects, and seeds.
--
-- [Likely] The procedure names below match the ORDS PL/SQL package reference.
-- Verify each signature against the installed ORDS version before first use.
-- ============================================================================

whenever sqlerror exit failure rollback
set define on
set verify off

define SCHEMA_ALIAS = '&1'   -- URL mapping pattern for THIS environment; never a literal in source control
define PRIVILEGE    = '&2'   -- shared privilege name, e.g. <app>.api.access
define ROLE_NAME    = '&3'   -- shared role mapped to the privilege

declare
  l_roles pls_integer;
begin
  ords.enable_schema(
    p_enabled             => true,
    p_url_mapping_type    => 'BASE_PATH',
    p_url_mapping_pattern => '&SCHEMA_ALIAS',
    p_auto_rest_auth      => false);

  select count(*) into l_roles from user_ords_roles where name = '&ROLE_NAME';
  if l_roles = 0 then
    ords.create_role(p_role_name => '&ROLE_NAME');
  end if;

  ords.define_privilege(
    p_privilege_name => '&PRIVILEGE',
    p_roles          => owa_util.ident_arr(1 => '&ROLE_NAME'),
    p_label          => '&PRIVILEGE',
    p_description    => 'Shared privilege; modules associate it with ORDS.SET_MODULE_PRIVILEGE.');

  commit;
exception
  when others then
    rollback;
    raise;
end;
/

-- Re-running: the role is guarded by a dictionary check (USER_ORDS_ROLES), not
-- by a blanket WHEN OTHERS handler. DEFINE_PRIVILEGE replaces the privilege
-- definition, so this file is the only place that defines it.
