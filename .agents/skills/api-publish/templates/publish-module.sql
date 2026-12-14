-- ============================================================================
-- publish-module.sql — api-publish run for ONE ORDS module (SQLcl/SQL*Plus).
--
-- FILE IS TRUTH (API-CONTRACT.md A20): if a live ORDS module disagrees with
-- database/ords/<module-name>.sql, the file wins. Re-publish the complete
-- file; never hand-edit the live module.
--
-- There is NO separate ORDS.DELETE_MODULE teardown step. The complete module
-- file starts with ORDS.DEFINE_MODULE, which replaces the module's existing
-- templates, and then redefines every template and handler in the same outer
-- block. A standalone teardown followed by a later or failed redefinition
-- leaves a missing or partial module (ORDS-02). ENABLE_SCHEMA, roles, and
-- privileges belong to templates/ords-schema-bootstrap.sql, run once per
-- schema and environment, never per module publish (ORDS-03, ORDS-04).
--
-- Position in the backend promotion order (workflow/release-backend.md):
--   preflight -> compatible schema expansion -> data migration
--   -> package specs -> package bodies -> invalid-object check      (schema-promote)
--   -> THIS FILE: complete module redeploy -> inventory checks       (api-publish)
--   -> HTTP smoke, denial, and contract checks                        (api-audit)
--   -> dependent clients -> (later) removal after clients migrate
--
-- Run one publish at a time per schema and module (ORDS-07). The CI job uses
-- one concurrency group per schema; never cancel a running publish.
-- ============================================================================

whenever sqlerror exit failure rollback
set define on
set verify off
set serveroutput on

-- ----------------------------------------------------------------------------
-- PARAMETERS — pass per run; never hardcode an environment's values.
-- Run as the schema that owns the module. Module definitions are scoped to
-- the connected schema, so the connection, not a literal, selects the target.
-- ----------------------------------------------------------------------------
define MODULE_NAME   = '&1'   -- actual ORDS p_module_name; file is database/ords/&MODULE_NAME..sql
define RELEASE_ID    = '&2'   -- release record id (docs/12-deployment/releases/<RELEASE-ID>.md)

-- ----------------------------------------------------------------------------
-- STEP 0 — Preconditions (fail closed). Each must already be PASS for this
-- release; record them in the release record before running this file:
--   - schema-architect/schema-promote: expansion, packages, invalid objects = 0
--   - ords-module.mjs check --file database/ords/&MODULE_NAME..sql
--       --manifest <manifest> --openapi docs/06-api-design/openapi.yaml : PASS
--   - previous complete module file retained for repair (artifact + checksum)
--   - ORDS metadata transaction behavior recorded for the installed version
--     (api-architect/api-emit-handler "Verify metadata transaction behavior")
-- ----------------------------------------------------------------------------

-- Optional database-side serialization. Requires EXECUTE on DBMS_LOCK, granted
-- by the shared security bootstrap. release_on_commit => FALSE keeps the lock
-- across the module file's COMMIT until this session releases it or ends.
-- Delete this block when CI concurrency is the only serialization in use.
variable lock_handle varchar2(128)
declare
   l_status integer;
begin
   dbms_lock.allocate_unique(lockname => 'ORDS_PUBLISH_' || upper('&MODULE_NAME'), lockhandle => :lock_handle);
   l_status := dbms_lock.request(lockhandle => :lock_handle, lockmode => dbms_lock.x_mode,
                                 timeout => 60, release_on_commit => false);
   if l_status <> 0 then
      raise_application_error(-20960, 'Another publish holds the lock for &MODULE_NAME (status ' || l_status || ').');
   end if;
end;
/

-- ----------------------------------------------------------------------------
-- STEP 1 — Snapshot the live inventory BEFORE the publish.
-- api-audit's scripts/audit-ords-drift.sql Section 5 with SNAPSHOT_LABEL set to
-- 'BEFORE-&RELEASE_ID'. It also snapshots every OTHER module so step 4 can
-- prove unrelated endpoints stayed intact.
-- ----------------------------------------------------------------------------
-- @plugins/api-architect/skills/api-audit/scripts/audit-ords-drift.sql

-- ----------------------------------------------------------------------------
-- STEP 2 — Deploy the COMPLETE module file. One outer block; it fails the
-- executor on any error (whenever sqlerror, outer handler re-raises).
-- ----------------------------------------------------------------------------
@database/ords/&MODULE_NAME..sql

-- The module file ends with "set define off"; restore substitution here.
set define on

-- ----------------------------------------------------------------------------
-- STEP 3 — Confirm the publish: run api-audit's drift audit (Sections 1-2C)
-- and the AFTER snapshot (Section 5, 'AFTER-&RELEASE_ID').
-- PASS: zero FILE_ONLY rows, zero LIVE_ONLY rows, counts equal the manifest,
-- other modules unchanged, module-owned privilege association present.
-- ----------------------------------------------------------------------------
-- @plugins/api-architect/skills/api-audit/scripts/audit-ords-drift.sql

-- ----------------------------------------------------------------------------
-- STEP 4 — Repeat steps 1-3 once in the test environment (ORDS-07): a second
-- complete publish must leave an identical inventory snapshot.
-- ----------------------------------------------------------------------------

-- ----------------------------------------------------------------------------
-- STEP 5 — HTTP checks against the published module: templates/smoke-test.http
-- (this skill) and api-architect/api-audit templates/denial-cases.http.
-- Read the status line first (A4). A legacy always-200 endpoint (L1) reports
-- its outcome in the body; know which convention each endpoint uses.
-- ----------------------------------------------------------------------------

-- Release the optional lock (also released when the session ends).
declare
   l_status integer;
begin
   l_status := dbms_lock.release(lockhandle => :lock_handle);
end;
/

-- ----------------------------------------------------------------------------
-- REPAIR — if step 2 fails or step 3 does not PASS: stop. Do not hand-edit
-- the live module. Redeploy the previous complete module file, or the
-- corrected complete file, with this same script. Record the failure, the
-- inventory snapshot, and the repair in the release record.
-- ----------------------------------------------------------------------------
