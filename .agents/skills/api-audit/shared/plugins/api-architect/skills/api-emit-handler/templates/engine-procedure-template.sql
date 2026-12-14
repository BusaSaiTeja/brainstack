-- ============================================================================
-- TEMPLATE: backing procedure for a create/replace/update write endpoint
--
-- Section order matters and is the point of this template — it encodes
-- API-CONTRACT.md's rule order directly:
--   1. Tracing           (A18 — instrument every entry point)
--   2. Resolve identity  (A8/A9 — from the credential, before anything else
--                          that might need to know who's calling)
--   3. Savepoint         (DB-05 — after authorization, because a shared
--                          session helper can commit its own session touch)
--   4. Idempotency claim (A10/DB-09 — POST-create and other retryable
--                          commands; skip for PUT/DELETE)
--   5. Structural validation — parse + type/shape check, before any DML
--   6. Business-rule validation — before any DML (A19)
--   7. Concurrency check (A11/DB-07 — PUT/PATCH/DELETE: version predicate or
--                          scoped row lock; stable lock order)
--   8. DML, mandatory audit, and the receipt outcome — one transaction
--   9. Response — real HTTP status via :status_code (A4), problem+json body
--      on any error path (A5)
--
-- TRANSACTION OWNER (DB-05, plsql-conventions P8). This procedure does NOT
-- commit. The ORDS handler call that invokes it owns the transaction. Record
-- the selected policy in the module's design (MD.060 section 3):
--   a) ORDS commits a handler that completes and rolls back one that raises.
--      Verify this on the installed ORDS version before relying on it
--      (NOT RUN without a database).
--   b) The handler p_source commits explicitly after this call. One COMMIT,
--      in the handler source only — never here and never in a helper.
-- Either way, a refused or failed request rolls back to the savepoint below,
-- so a handled error that returns normally cannot leave partial DML behind.
--
-- The commented-out LEGACY block at the bottom shows the always-200 /
-- embedded-result-code alternative (API-CONTRACT.md L1) — for reference
-- when migrating an existing endpoint off that pattern, not as a template
-- for new code.
--
-- Wrapped below in a minimal package body shell so the file is a complete,
-- syntactically valid compilation unit on its own — merge just the
-- procedure body into your real engine package if you already have one.
-- Package DDL is deployed by its own package file, never by the ORDS module
-- file (ORDS-04).
-- ============================================================================

create or replace package body {{APP_PKG}} as

   procedure {{CREATE_PROC}} (
      p_body             in  blob,
      p_idempotency_key  in  varchar2 default null,
      p_token            in  varchar2 default null,
      p_status_code      out number,
      p_forward_location out varchar2,
      p_body_text        out clob
   ) is
      c_operation     constant varchar2(64) := '{{RESOURCES_PLURAL}}.create';
      l_identity      varchar2(128);
      l_payload       clob;
      l_fingerprint   varchar2(64);
      l_stored_fp     varchar2(64);
      l_{{ID_FIELD}}  number;
      l_now           timestamp with time zone := systimestamp;
      l_correlation   varchar2(64) := rawtohex(sys_guid());
      l_savepoint_set boolean := false;

      procedure refuse(p_status in number, p_title in varchar2, p_detail in varchar2) is
      begin
         if l_savepoint_set then
            rollback to savepoint before_{{CREATE_PROC}};
         end if;
         p_status_code := p_status;
         p_body_text   := {{APP_PKG}}_problem.build(
                             p_title    => p_title,
                             p_status   => p_status,
                             p_detail   => p_detail,
                             p_instance => '/{{RESOURCES_PLURAL}}');
      end refuse;
   begin

   ------------------------------------------------------------------------
   -- 1. TRACING (A18) — every entry point sets module/action before doing
   --    anything else, so a pooled session can be attributed to the
   --    specific endpoint that's currently using it.
   ------------------------------------------------------------------------
      dbms_application_info.set_module(
         module_name => '{{PACKAGE_NAME_UPPER}}',
         action_name => '{{CREATE_PROC_UPPER}}'
      );

   ------------------------------------------------------------------------
   -- 2. IDENTITY (A8/A9) — resolved from the validated bearer credential,
   --    NEVER from a field in the request payload. A user-identifying field
   --    the client sends (created_by, user_id, acting_as, ...) is at most a
   --    hint to cross-check; the value actually written always comes from
   --    l_identity below. Check application/record scope here too (DB-03).
   ------------------------------------------------------------------------
      l_identity := {{APP_PKG}}_auth.resolve_identity(p_token);
      if l_identity is null then
         refuse(401, 'Unauthenticated', 'Missing, invalid, or expired credential.');
         return;
      end if;
      -- if not {{APP_PKG}}_auth.can_create(l_identity) then
      --    refuse(403, 'Forbidden', 'This identity cannot create {{RESOURCE_LABEL}}.');
      --    return;
      -- end if;

   ------------------------------------------------------------------------
   -- 3. SAVEPOINT — after authorization (shared session code can commit its
   --    own touch), before the first business write.
   ------------------------------------------------------------------------
      savepoint before_{{CREATE_PROC}};
      l_savepoint_set := true;

   ------------------------------------------------------------------------
   -- 4. IDEMPOTENCY RECEIPT (A10, DB-09). Claim the key first. The receipt
   --    table has a unique key on (actor, operation, idempotency_key), so a
   --    concurrent duplicate waits on the uncommitted claim and then gets
   --    DUP_VAL_ON_INDEX. The claim, the business rows, and the stored
   --    outcome commit or roll back together; a failed request leaves no
   --    receipt and can be retried.
   --
   --    Receipt table (schema-architect/schema-emit owns its DDL; document it
   --    in MD.070 section 8): actor, operation, idempotency_key,
   --    request_fingerprint (SHA-256 of the canonical body), status_code,
   --    forward_location, response_body (CLOB), created_at, expires_at.
   --    Retention and purge are a recorded decision, not a default.
   ------------------------------------------------------------------------
      l_payload := to_clob(p_body);   -- character set conversion: verify for non-ASCII bodies
      l_fingerprint := rawtohex(dbms_crypto.hash(p_body, dbms_crypto.hash_sh256));
      if p_idempotency_key is not null then
         if length(p_idempotency_key) > 200 then
            refuse(400, 'Invalid Idempotency-Key', 'Idempotency-Key exceeds 200 characters.');
            return;
         end if;
         begin
            insert into {{IDEMPOTENCY_TABLE}} (actor, operation, idempotency_key,
                                               request_fingerprint, created_at, expires_at)
            values (l_identity, c_operation, p_idempotency_key,
                    l_fingerprint, l_now, l_now + interval '{{RECEIPT_RETENTION_HOURS}}' hour);
         exception
            when dup_val_on_index then
               select request_fingerprint, status_code, forward_location, response_body
                 into l_stored_fp, p_status_code, p_forward_location, p_body_text
                 from {{IDEMPOTENCY_TABLE}}
                where actor = l_identity
                  and operation = c_operation
                  and idempotency_key = p_idempotency_key;
               if l_stored_fp <> l_fingerprint then
                  refuse(422, 'Idempotency-Key reused', 'This key was used with a different request body.');
               end if;
               rollback to savepoint before_{{CREATE_PROC}};  -- replay writes nothing
               return;   -- same request: return the stored outcome unchanged
         end;
      end if;

   ------------------------------------------------------------------------
   -- 5. STRUCTURAL VALIDATION — parse + type/shape check, before any DML.
   --    Bound the body size first (DB-04, SEC-06).
   ------------------------------------------------------------------------
      if dbms_lob.getlength(p_body) > {{MAX_BODY_BYTES}} then
         refuse(413, 'Payload too large', 'The request body exceeds the documented limit.');
         return;
      end if;
      begin
         apex_json.parse(l_payload);
      exception
         when others then
            refuse(400, 'Malformed request body', 'Request body is not valid JSON.');
            return;
      end;

   ------------------------------------------------------------------------
   -- 6. BUSINESS-RULE VALIDATION — still before any DML (A19). Well-formed
   --    JSON that violates a business rule is 422, not 400 (A4) — that
   --    distinction is the point of separating this step from step 5.
   ------------------------------------------------------------------------
      -- if {{UNIQUENESS_OR_OTHER_CHECK}} then
      --    refuse(422, '{{REJECTION_TITLE}}', '{{REJECTION_DETAIL}}');
      --    return;
      -- end if;

      -- Guard clause (A22) for an invariant that should never fail if the
      -- caller is well-behaved, as opposed to an expected user-input
      -- rejection above:
      -- if {{INVARIANT_CHECK}} then
      --    raise_application_error(-20999, '{{INVARIANT_MESSAGE}}');
      -- end if;

   ------------------------------------------------------------------------
   -- 7. CONCURRENCY — create has no prior version. For PUT/PATCH/DELETE use
   --    a version predicate and check SQL%ROWCOUNT, or lock the contested
   --    parent rows with SELECT ... FOR UPDATE in one stable order (DB-07,
   --    DB-08). A version check alone does not protect a cross-row quantity.
   ------------------------------------------------------------------------

   ------------------------------------------------------------------------
   -- 8. DML + MANDATORY AUDIT + RECEIPT OUTCOME — one transaction, no COMMIT
   --    here. Mandatory audit never uses an autonomous transaction (DB-05).
   ------------------------------------------------------------------------
      insert into {{TABLE_NAME}} (
         {{ID_FIELD}}, created_by, creation_date, last_updated_by, last_update_date
         -- , ... other columns from the payload (audit column names follow
         -- the selected schema contract; these are the Nalsoft profile names)
      ) values (
         {{ID_SEQUENCE}}.nextval, l_identity, l_now, l_identity, l_now
         -- , ... other values, read via apex_json.get_* (p_path => '...')
      ) returning {{ID_FIELD}} into l_{{ID_FIELD}};

      -- {{AUDIT_PKG}}.record_p(p_actor => l_identity, p_action => c_operation,
      --                        p_subject_id => l_{{ID_FIELD}}, p_correlation => l_correlation);

   ------------------------------------------------------------------------
   -- 9. RESPONSE — real HTTP status via :status_code (A4); Location via the
   --    ORDS implicit :forward_location bind, wired through
   --    p_forward_location. Store the same outcome on the receipt.
   ------------------------------------------------------------------------
      p_status_code      := 201;
      p_forward_location := '{{RESOURCES_PLURAL}}/' || l_{{ID_FIELD}};
      apex_json.initialize_clob_output;
      apex_json.open_object;
      apex_json.write('{{ID_FIELD}}', l_{{ID_FIELD}});
      apex_json.close_object;
      p_body_text := apex_json.get_clob_output;
      apex_json.free_output;

      if p_idempotency_key is not null then
         update {{IDEMPOTENCY_TABLE}}
            set status_code      = p_status_code,
                forward_location = p_forward_location,
                response_body    = p_body_text
          where actor = l_identity
            and operation = c_operation
            and idempotency_key = p_idempotency_key;
      end if;

   exception
      when others then
         -- Never return SQLERRM, a stack, or schema details to the client.
         -- Log the redacted detail with the correlation id (P7), then answer
         -- with a fixed public message.
         if l_savepoint_set then
            rollback to savepoint before_{{CREATE_PROC}};
         end if;
         {{LOG_PKG}}.error_p(p_context     => '{{CREATE_PROC}}',
                             p_correlation => l_correlation,
                             p_message     => sqlerrm,
                             p_backtrace   => dbms_utility.format_error_backtrace);
         p_status_code := 500;
         p_body_text   := {{APP_PKG}}_problem.build(
                              p_title    => 'Internal server error',
                              p_status   => 500,
                              p_detail   => 'Unexpected failure. Quote correlation id ' || l_correlation || '.',
                              p_instance => '/{{RESOURCES_PLURAL}}'
                           );
   end {{CREATE_PROC}};

end {{APP_PKG}};
/

-- ============================================================================
-- {{LOG_PKG}}.error_p is the one place an autonomous transaction is allowed:
-- a diagnostic log row that must survive the rollback above. It never holds
-- business audit, credentials, raw tokens, or request bodies (SEC-12).
-- dbms_crypto needs an EXECUTE grant to the package owner; grants belong to
-- the shared security bootstrap, not to this file or the ORDS module file.
-- ============================================================================

-- ============================================================================
-- GET-collection procedures (list endpoints) follow the same section order
-- minus steps 3, 4, and 8 (query instead of DML), and return the body as a
-- CLOB out-parameter built with dbms_lob.writeappend or
-- JSON_ARRAYAGG ... RETURNING CLOB (plsql-conventions P13). An out-CLOB
-- needs no manual chunking; chunk only when writing through htp.prn/htp.p.
-- ============================================================================

-- ============================================================================
-- LEGACY — always-200 with an embedded result-code field (API-CONTRACT.md
-- L1). Shown for recognition/migration reference only; do not use this
-- shape for new procedures.
--
--   apex_json.open_object;
--   apex_json.write('response_code', 201);      -- "real" result hidden in
--                                                 -- the body; HTTP status
--                                                 -- line stays 200 always
--   apex_json.write('response_message', 'Success');
--   apex_json.close_object;
--   htp.p(apex_json.get_clob_output);
--
-- Migrating an endpoint off this shape means: start returning a real
-- :status_code, switch the error body to problem+json (A5), and treat this
-- as a per-endpoint, opt-in change communicated to that endpoint's specific
-- callers — never a global flip across every endpoint in one pass (L1).
-- ============================================================================
