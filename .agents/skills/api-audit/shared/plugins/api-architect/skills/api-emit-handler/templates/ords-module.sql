-- ============================================================================
-- TEMPLATE: one complete ORDS module deployment file (ORDS-01 to ORDS-07).
-- Save as database/ords/{{MODULE_NAME}}.sql. This file is the ONLY active
-- deployment file for module {{MODULE_NAME}}. Every endpoint of the module is
-- defined here, every time. Never deploy a file that carries only the changed
-- endpoints: DEFINE_MODULE replaces existing templates and DEFINE_TEMPLATE
-- replaces existing handlers.
--
-- Prefer generating this file with scripts/ords-module.mjs from the manifest.
-- Hand edits must keep the rules below; run "ords-module.mjs check" after.
--
-- ORDS module: {{MODULE_NAME}}
-- File: database/ords/{{MODULE_NAME}}.sql (the only deployment file for this module)
-- Base path: {{BASE_PATH}}
-- ORDS version prerequisite: {{ORDS_VERSION}}
-- Owner: {{OWNER_ROLE}}
-- Metadata commit policy: end-of-block (verify against the installed ORDS version)
-- Endpoint inventory (5 handlers, 2 templates):
--   GET    {{RESOURCES}}
--   POST   {{RESOURCES}}
--   GET    {{RESOURCES}}/:id
--   PATCH  {{RESOURCES}}/:id
--   DELETE {{RESOURCES}}/:id
-- Not in this file: DDL, migrations, shared security bootstrap (roles,
-- privileges, ORDS.ENABLE_SCHEMA), packages, and seed or grant changes.
-- One outer block is a packaging rule. It does not prove atomic deployment.
--
-- Rules for this file:
--   1. One outer anonymous block, terminated by one "/". No other blocks.
--   2. DEFINE_MODULE once, first. Each DEFINE_TEMPLATE once, before its
--      handlers. Group handlers by business capability.
--   3. Handler p_source strings contain their own runtime BEGIN ... END.
--      They call one domain package procedure (thin handler). Fragments in
--      templates/get-collection-paginated.sql, get-by-id.sql, and
--      write-operations.sql show each p_source.
--   4. Never bind reserved ORDS names (:q, :limit, :page, :offset,
--      :page_size, :page_offset, :fetch_offset, :fetch_size, :row_offset,
--      :row_count) in a PL/SQL handler. Use :search, :p_page, :p_limit.
--   5. At most one COMMIT, as the last statement of the outer block. Never
--      WHEN OTHERS THEN NULL. The executor stops on the first error.
--   6. Module-owned privilege association only (ORDS.SET_MODULE_PRIVILEGE).
--      The privilege and its roles live in the shared security bootstrap.
-- ============================================================================
whenever sqlerror exit failure rollback
set define off

begin
  ords.define_module(
    p_module_name    => '{{MODULE_NAME}}',
    p_base_path      => '{{BASE_PATH}}',
    p_items_per_page => 0,
    p_status         => 'PUBLISHED',
    p_comments       => '{{MODULE_COMMENTS}}');

  -- Capability: {{CAPABILITY_LABEL}}
  ords.define_template(
    p_module_name => '{{MODULE_NAME}}',
    p_pattern     => '{{RESOURCES}}',
    p_comments    => '{{RESOURCE_LABEL}} collection');
  ords.define_handler(
    p_module_name    => '{{MODULE_NAME}}',
    p_pattern        => '{{RESOURCES}}',
    p_method         => 'GET',
    p_source_type    => ords.source_type_plsql,
    p_comments       => 'List {{RESOURCE_LABEL}}',
    p_source         => 'declare l_tok varchar2(2000); begin l_tok := {{HTTP_PKG}}.bearer_token_f; {{API_PKG}}.{{LIST_PROC}}(p_page => :p_page, p_limit => :p_limit, p_search => :search, p_token => l_tok, p_status_code => :status_code, p_body_text => :body_text); end;');
  ords.define_handler(
    p_module_name    => '{{MODULE_NAME}}',
    p_pattern        => '{{RESOURCES}}',
    p_method         => 'POST',
    p_source_type    => ords.source_type_plsql,
    p_comments       => 'Create {{RESOURCE_LABEL}}',
    p_source         => 'declare l_tok varchar2(2000); begin l_tok := {{HTTP_PKG}}.bearer_token_f; {{API_PKG}}.{{CREATE_PROC}}(p_body => :body, p_idempotency_key => :idempotency_key, p_token => l_tok, p_status_code => :status_code, p_forward_location => :forward_location, p_body_text => :body_text); end;');
  ords.define_parameter(
    p_module_name        => '{{MODULE_NAME}}',
    p_pattern            => '{{RESOURCES}}',
    p_method             => 'POST',
    p_name               => 'Idempotency-Key',
    p_bind_variable_name => 'idempotency_key',
    p_source_type        => 'HEADER',
    p_param_type         => 'STRING',
    p_access_method      => 'IN',
    p_comments           => 'Client retry key (api-contract A10)');

  ords.define_template(
    p_module_name => '{{MODULE_NAME}}',
    p_pattern     => '{{RESOURCES}}/:id',
    p_comments    => '{{RESOURCE_LABEL}} item');
  ords.define_handler(
    p_module_name    => '{{MODULE_NAME}}',
    p_pattern        => '{{RESOURCES}}/:id',
    p_method         => 'GET',
    p_source_type    => ords.source_type_plsql,
    p_comments       => 'Read one {{RESOURCE_LABEL}}',
    p_source         => 'declare l_tok varchar2(2000); begin l_tok := {{HTTP_PKG}}.bearer_token_f; {{API_PKG}}.{{GET_PROC}}(p_id => :id, p_token => l_tok, p_status_code => :status_code, p_body_text => :body_text); end;');
  ords.define_handler(
    p_module_name    => '{{MODULE_NAME}}',
    p_pattern        => '{{RESOURCES}}/:id',
    p_method         => 'PATCH',
    p_source_type    => ords.source_type_plsql,
    p_comments       => 'Update {{RESOURCE_LABEL}}',
    p_source         => 'declare l_tok varchar2(2000); begin l_tok := {{HTTP_PKG}}.bearer_token_f; {{API_PKG}}.{{PATCH_PROC}}(p_id => :id, p_body => :body, p_if_match => :if_match, p_token => l_tok, p_status_code => :status_code, p_body_text => :body_text); end;');
  ords.define_parameter(
    p_module_name        => '{{MODULE_NAME}}',
    p_pattern            => '{{RESOURCES}}/:id',
    p_method             => 'PATCH',
    p_name               => 'If-Match',
    p_bind_variable_name => 'if_match',
    p_source_type        => 'HEADER',
    p_param_type         => 'STRING',
    p_access_method      => 'IN',
    p_comments           => 'Expected version (api-contract A11)');
  ords.define_handler(
    p_module_name    => '{{MODULE_NAME}}',
    p_pattern        => '{{RESOURCES}}/:id',
    p_method         => 'DELETE',
    p_source_type    => ords.source_type_plsql,
    p_comments       => 'Delete {{RESOURCE_LABEL}}',
    p_source         => 'declare l_tok varchar2(2000); begin l_tok := {{HTTP_PKG}}.bearer_token_f; {{API_PKG}}.{{DELETE_PROC}}(p_id => :id, p_if_match => :if_match, p_token => l_tok, p_status_code => :status_code, p_body_text => :body_text); end;');
  ords.define_parameter(
    p_module_name        => '{{MODULE_NAME}}',
    p_pattern            => '{{RESOURCES}}/:id',
    p_method             => 'DELETE',
    p_name               => 'If-Match',
    p_bind_variable_name => 'if_match',
    p_source_type        => 'HEADER',
    p_param_type         => 'STRING',
    p_access_method      => 'IN',
    p_comments           => 'Expected version (api-contract A11)');

  -- Module-owned association only. Remove when the module has no privilege.
  ords.set_module_privilege(
    p_module_name    => '{{MODULE_NAME}}',
    p_privilege_name => '{{MODULE_PRIVILEGE}}');

  commit;
exception
  when others then
    rollback;
    raise;
end;
/
