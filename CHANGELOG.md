# Changelog

## [1.15.1] - 2026-12-16

### Fixed
- **`identityProviders.applyPolicySuggestions()` now sends `suggestions_data`
  and takes it as a required third argument.** Before 1.15.1 every call to this
  method failed with HTTP 422: the server requires both `suggestion_ids` and
  `suggestions_data` with at least one entry each, and the SDK sent only the
  ids. Pass the suggestion objects returned by `suggestPolicies()` straight
  through. An empty array for either argument now throws in the client instead
  of making a request that cannot succeed.

## [1.15.0] - 2026-12-15

### Changed
- **`sources.delete()` takes a required second argument, `documents`**, and resolves to a
  `SourceDisconnectResult` instead of `void`. Pass `"delete_now"` to delete the source's
  imported documents, their chunks and their vectors immediately, or
  `"purge_after_retention"` to leave them retrievable and schedule deletion after the
  retention window (30 days by default). There is no default on either side: deleting
  content is irreversible and the content is yours, so the server refuses a disconnect
  that does not state what to do with it.
  Revocation is unchanged and stays unconditional: syncing stops, the imported ACL
  entries and the viewer relationships derived from them are deleted, and an active
  enforcement policy returns to draft.
  To migrate, `sources.delete(id)` becomes
  `sources.delete(id, "purge_after_retention")` to keep the documents, or
  `sources.delete(id, "delete_now")` to remove them. This is a compile error rather than
  a runtime surprise for TypeScript consumers.

### Added
- `SourceDocumentDisposition` and `SourceDisconnectResult` types, exported for callers
  that store the choice or the result.
- `AclEnforcementState`, `AclPreviewView` and `AclPreviewDocument`, the return types of
  `sources.setAclEnforcement()` and `sources.aclPreview()`. They were declared but never
  re-exported, so callers could not name what those two methods resolve to.

## [1.14.1] - 2026-11-17

### Fixed
- **The npm package now contains its build output.** Every release from 1.10.0 to 1.14.0 was
  published without `dist/`: `package.json` had no `files` field and the package has no
  `.npmignore`, so `npm publish` fell back to `.gitignore`, which lists `dist/`. The tarballs
  held `src/` and `tests/` only, and `import "@gateco/sdk"` failed with
  `ERR_MODULE_NOT_FOUND` on every one of them. `files` now names `dist`, `README.md`,
  `CHANGELOG.md` and `LICENSE`, and the publish workflow refuses to publish a tarball that
  does not list `dist/index.js`. No API change from 1.14.0.

## [1.14.0] - 2026-11-17

### Added
- Source connections: `aclPreview(id)` returns what a source's imported sharing would
  allow (documents, principals with access, unmatched and group entries, a sample, the
  enforcement state and its caveats) and `setAclEnforcement(id, enabled)` turns that
  sharing on or off as the retrieval policy for the source's documents, in one explicit
  step. The sync never activates it; changes in the source apply at the next sync.
- Audit events carry `actor_type` (`user` or `api_key`) and `api_key_id`, so a call made
  with a machine credential is attributed to the key in the audit log, not only in the
  retrieval record; a refused end-user token is now its own audit event,
  `subject_verification_refused`.
- Retrieval `outcome` gains a fourth value, `no_candidates`: the search returned
  nothing, so no policy was evaluated and nothing was allowed or denied. Servers
  before 2026-11-11 recorded that case as `allowed` with 0 of 0 (dry-run finding 5).
  `SecuredRetrieval.outcome` was already an open string, so older clients keep
  parsing; `SecuredRetrieval.outcome` is documented with the new value.

## [1.13.0] - 2026-10-02

### Added
- `Classification` and `Sensitivity` union types and the `CLASSIFICATIONS` /
  `SENSITIVITIES` constants. The `classification` / `sensitivity` fields of
  `IngestDocumentRequest`, `IngestDocumentOptions`, `IngestFileOptions`,
  `IngestFilesOptions`, `DataCatalogFilters`, `UpdateGatedResourceOptions`,
  `UpdateResourceMetadataOptions` and the retroactive-registration options are typed with
  them. **Compile-time only**: a non-vocabulary string was already refused by the server
  with 422, so nothing changes at runtime; code that passed an arbitrary `string` variable
  now needs a cast or the union type (cold run 2026-09-25, findings #10, #12, #13).
  Response types (`GatedResource`, `IngestDocumentResponse`) keep `string`.

### Changed
- Version aligned with the Python SDK (1.13.0). The Python-only changes in this release
  (stored-session fallback, CLI config verbs) have no TypeScript counterpart by design:
  there is no session file for TypeScript.

## [1.12.0] - 2026-09-18

### Added
- `endUserToken` on `client.retrievals.execute`, `client.retrievals.filter` and
  `client.answers.execute`: the end user's own identity token, sent as `X-End-User-Token`.
  Gateco verifies it against the issuing identity provider's JWKS and refuses the request
  (`403 SUBJECT_MISMATCH`) if it names a different principal than `principalId`. Required
  when the organization's `subject_verification` is `"verified_token"`.
- `SecuredRetrieval.subject_verified` and `actor_type` / `actor_name` / `actor_id` /
  `api_key_id`: who asserted the subject on each retrieval record, and whether it was verified.
- `InternalRequestOptions.headers` for per-call headers (internal).

## [1.11.1] - 2026-09-04

### Fixed
- `parseSecuredRetrieval` now derives `granted_count` / `denied_count` / `total_results` from
  `allowed_chunks` / `denied_chunks` / `results` (the fields the API actually reports). They
  previously always read 0 because the API does not send those aggregates (0cc-b).

## [1.11.0] - 2026-09-04

### Added
- `client.connectors.setEmbeddingProfile(connectorId, { provider, model, dimensions, baseUrl })`:
  declare the query-embedding profile for a connector pointed at an existing (not
  Gateco-ingested) corpus, so server-side text-query embedding matches its vector space.
  Write-once; `openai_compatible` requires `baseUrl` and `model`.

## [1.10.1] - 2026-09-03

### Fixed
- `GatecoClient` now reads `GATECO_API_KEY` from `process.env` when no `apiKey` option is given,
  mirroring the existing `GATECO_BASE_URL` handling. Before this the env var was ignored by the
  SDK (only the Python CLI/MCP read it), so a client constructed with just the env var set sent no
  credential. An explicit `apiKey` still takes precedence.

## [1.10.0] - 2026-09-01

### Added
- `client.ingest.file(connectorId, blob, filename, options)` and
  `client.ingest.files(connectorId, uploads, options)`: multipart uploads over native
  `fetch` (`Blob`/`File`, Node 18+ and browsers). The TypeScript SDK could not reach
  `/api/v1/ingest/file` or `/files` before.
- `GatecoClientOptions.accessToken` / `refreshToken`, matching the Python client.
- `client.dataCatalog.updateMetadata(resourceId, metadata)` for
  `PATCH /api/v1/resources/{id}/metadata`.
- `IngestionJobsResource` and `SourceConnectionsResource` are exported from the package root.

## [1.9.1] - 2026-09-01

### Added
- `FilterResult` now declares three fields the execute endpoint has always returned:
  `chunk_id`, `matched_policy_id`, and `metadata_resolution_mode_used`. They were
  reachable only as untyped extras before. `matched_policy_id` is populated by servers
  from 2026-09-01: earlier servers always returned `null` for it.

## [1.9.0] - 2026-09-01

### Changed (breaking for two call patterns; see below)
- **Default base URL is now `https://api.gateco.ai`**, overridable with the `GATECO_BASE_URL`
  environment variable. It used to be `http://localhost:8000`, which made every documented
  snippet fail for anyone outside the repository. Local development sets
  `GATECO_BASE_URL=http://localhost:8000`.
- **`apiKeys.create()` now requires `scopes`** (`create({ name, scopes })`). Calling it without scopes returns HTTP 422 from the
  server. Scopes: `ingest`, `relationships`, `retrieve`, `principals`. Existing stored keys were
  migrated to `ingest` + `relationships`, exactly their previous reach; `retrieve` is always an
  explicit opt-in.

### Added
- API keys work on the retrieval path. A key with the `retrieve` scope can call
  `retrievals.execute` / `filter`, `answers.execute`, `principals.resolve` / `list` / `get` and
  `connectors.list` (minimal shape). This is the machine credential a RAG service or MCP host
  should use; `login()` is for the console and account management. Keys are available on every
  plan (limit: Free 2 / Team 10 / Growth 25 / Enterprise unlimited).
- Local principals: `principals.create()` / `update()` / `delete()` manage users in the org's built-in
  local directory without an identity provider (Free 10 / Team 100 / Growth+ unlimited).
  `Principal.identity_provider_type` is `"local"` for these.
- `users.getMe()` returns an `auth` block (`kind`, `key_id`, `key_name`, `scopes`) describing how
  the call authenticated.
- MCP: the authentication error now says a key needs the `retrieve` scope, and a scope-missing 403
  is reported as such. `server.json` describes the required scope. MCP works on every plan.

### Fixed
- A 401 from a JWT-only endpoint when an API key was supplied now reads
  `AUTH_JWT_REQUIRED: This endpoint requires a user session; API keys are not accepted here`
  instead of `Missing authentication token`.
- API key `last_used_at` is persisted on read-only calls (it stayed `Never` after real use).
- Rotating a key preserves its scopes.

## [1.8.0] - 2026-07-31

### Added
- Async ingestion jobs (Team plan and above): `client.ingest.jobs` (`enqueue/get/list/cancel/waitFor`).
- Resource tombstones: `client.ingest.deleteResource()` removes an ingested resource's vectors,
  registry chunks, and gated resource.
- Source connections (Growth plan and above): `client.sources` for Google Drive, SharePoint,
  Confluence and Notion, with `aclCoverage()`, plus `PlanFeatures.async_ingestion` and
  `PlanFeatures.source_connectors`.

(This entry and 1.7.0 were missing from this changelog at release time and were added on
2026-09-01; the Python changelog carried them.)

## [1.7.0] - 2026-07-31

### Added
- `chunking` override on ingest document/batch (`characters`, `tokens`, `recursive`, `markdown`).
- `embedding` override on ingest document/batch (`openai`, `openai_compatible`, `cohere`, `voyage`);
  requests never carry API keys.

[1.6.0] - 2026-07-31

### Added
- `PlanLimits.ingested_documents` and `PlanFeatures.batch_ingestion` typed fields, matching the new
  backend plan catalog keys (monthly ingested-document limits: free 100 / team 10k / growth 100k /
  enterprise unlimited).
- Docs: `client.ingest.batch()` requires the `batch_ingestion` feature (Team plan and above);
  free-plan orgs receive `EntitlementError` with `reason="feature_not_in_plan"`.

### Changed
- Server-side (no client code change needed): all ingestion endpoints now accept `X-API-Key`
  authentication in addition to JWT, batch ingestion coalesces embedding calls (large batches are
  significantly faster), and re-ingesting a document that produces fewer chunks now prunes the stale
  chunks from both the registry and the vector DB.

## [1.5.1] - 2026-07-28

No functional changes. Released to verify the switch to Trusted Publishing (OIDC) — this version was
published with no stored npm token. Identical in behaviour to 1.5.0.

## [1.5.0] - 2026-07-28

### Added
- `EntitlementError.reason` — distinguishes the two conditions that share a 403 `ENTITLEMENT_REQUIRED`:
  `"feature_not_in_plan"` (the plan does not grant the feature) and `"resource_limit_reached"` (the plan
  grants it, but the org's quota is full). Both carry `upgradeTo`, so previously they were
  indistinguishable without parsing the message string.
- `EntitlementError.isLimit` / `EntitlementError.isFeatureGate` getters, plus the
  `EntitlementError.REASON_FEATURE` / `REASON_LIMIT` constants. When `reason` is absent (older backend),
  both report a feature gate, preserving pre-1.5.0 behaviour.

### Requires
- Backend with `error.reason` on entitlement responses (2026-07-28 or later). Against older backends the
  SDK degrades gracefully: `reason` is `undefined` and `isFeatureGate` is `true`.

## [1.4.0] - 2026-05-26

### Added
- `UsersResource` and `RelationshipsResource` now exported from the root `@gateco/sdk` entry point (were accessible via sub-paths only)
- `OrgSettings`, `UpdateOrgSettingsRequest`, and `ListRelationshipsParams` types re-exported from root entry point

## [1.3.0] - 2026-05-26

### Added
- `OrgSettings` gains five new optional fields: `llm_fallback_credits_used`, `llm_fallback_credits_limit`, `llm_key_uses`, `llm_key_query_cap`, `llm_fallback_available`
- `UpdateOrgSettingsRequest` gains `clear_llm_api_key?: boolean` and `llm_key_query_cap?: number | null`
- `LlmCreditExhaustedError` — raised when the org's 100 paid-tier fallback synthesis credits are exhausted
- `LlmKeyNotConfiguredError` — raised when answer synthesis is attempted on the free tier without a configured API key; both exported from top-level `@gateco/sdk`
- `AnswerResponse.cap_reached?: boolean` — set when the latest response has hit the admin-configured query cap

### Fixed
- `errorFromResponse()` now correctly parses FastAPI's `{"detail": {"code": "...", "message": "..."}}` error envelope; previously all backend error codes were lost and `code` was always `UNKNOWN_ERROR`

## [1.2.0] - 2026-05-25

### Added
- `client.users` namespace: `getMe()`, `updateMe(name)` — read and update the authenticated user profile
- `client.principals.resolve()` — find an active principal by email or provider_subject
- `client.billing.getSubscription()` — fetch current subscription including `billing_period` and renewal date
- `client.billing.createPortal()` — create a Stripe billing portal session
- `client.dashboard.getStats({ sparklines: true })` — optional sparklines parameter for time-series KPI arrays
- `client.simulator.runBatchPreview()` — evaluate one search against up to 5 principals (Growth+)
- `scripts/check-contract.ts` — CI contract checker: walks OpenAPI spec and asserts SDK coverage

### Fixed
- **Critical:** `client.auth.login()` now correctly unwraps the `{user, tokens}` response envelope; previously `client._token` was never set so all post-login requests failed with 401
- **Critical:** `IdentityProviderType` values corrected to match backend: `"azure_entra_id"`, `"aws_iam"`, `"gcp"` (were `"azure_ad"`, `"google"`, `"custom"` — none existed on the backend)
- `client.connectors.updateSearchConfig()` and `updateIngestionConfig()` now wrap body in `{search_config:...}` / `{ingestion_config:...}` (previously sent bare body, causing 422)

## [1.1.0] - 2026-04-29

### Added
- REBAC relationships resource (`client.relationships.create()`, `.list()`, `.delete()`)
- `Relationship` and `CreateRelationshipRequest` types exported from the package

## [1.0.0] - 2026-04-29

### Added
- API key management (`client.apiKeys.create()`, `.list()`, `.delete()`, `.rotate()`)
- Onboarding status and dismissal (`client.onboarding.status()`, `.dismiss()`)

### Changed
- Initial stable release
