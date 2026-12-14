/**
 * @gateco/sdk -- TypeScript SDK for the Gateco API.
 *
 * @example
 * ```ts
 * import { GatecoClient } from "@gateco/sdk";
 *
 * const client = new GatecoClient({ baseUrl: "https://api.gateco.ai" });
 * await client.login("user@example.com", "secret");
 *
 * const page = await client.connectors.list();
 * console.log(page.items);
 *
 * client.close();
 * ```
 */

// Client
export { GatecoClient } from "./client.js";
export type { GatecoClientOptions, InternalRequestOptions } from "./client.js";

// Errors
export {
  GatecoError,
  AuthenticationError,
  AuthorizationError,
  NotFoundError,
  ConflictError,
  EntitlementError,
  RateLimitError,
  ValidationError,
  LlmCreditExhaustedError,
  LlmKeyNotConfiguredError,
  errorFromResponse,
} from "./errors.js";

// Auth
export { TokenManager } from "./auth.js";

// Transport
export { Transport } from "./transport.js";
export type { TransportOptions, RequestOptions } from "./transport.js";

// Pagination
export type { Page } from "./pagination.js";
export { parsePage, listAll, collectAll } from "./pagination.js";
export type { FetchFn } from "./pagination.js";

// Resources
export {
  AuthResource,
  ConnectorsResource,
  IngestionResource,
  IngestionJobsResource,
  SourceConnectionsResource,
  RetrievalsResource,
  PoliciesResource,
  IdentityProvidersResource,
  PrincipalsResource,
  GroupsResource,
  DataCatalogResource,
  PipelinesResource,
  BillingResource,
  AuditResource,
  SimulatorResource,
  DashboardResource,
  RetroactiveResource,
  AnswersResource,
  OnboardingResource,
  ApiKeysResource,
  RelationshipsResource,
  UsersResource,
} from "./resources/index.js";
export type {
  OrgSettings,
  UpdateOrgSettingsRequest,
  ListRelationshipsParams,
  ListPrincipalsOptions,
  ListGroupsOptions,
  IngestDocumentOptions,
  ChunkingOverride,
  EmbeddingOverride,
  ExecuteRetrievalOptions,
  ListRetrievalsFilters,
  CreatePolicyOptions,
  UpdatePolicyOptions,
  CreateIdentityProviderOptions,
  UpdateIdentityProviderOptions,
  UpdateGatedResourceOptions,
  CreatePipelineOptions,
  UpdatePipelineOptions,
  AuditListFilters,
  AuditExportFilters,
  RunSimulationOptions,
  RetroactiveRegisterOptions,
  ExecuteAnswerOptions,
  CreateApiKeyParams,
} from "./resources/index.js";

// Types
export type {
  Organization,
  User,
  LoginRequest,
  SignupRequest,
  TokenResponse,
  ConnectorType,
  ConnectorStatus,
  Connector,
  CreateConnectorRequest,
  TestConnectorResponse,
  SearchConfig,
  IngestionConfig,
  BindingEntry,
  BindResult,
  CoverageDetail,
  IngestDocumentRequest,
  IngestDocumentResponse,
  BatchIngestRequest,
  BatchIngestResponse,
  DenialReason,
  PolicyTrace,
  RetrievalOutcome,
  ExecuteRetrievalRequest,
  SecuredRetrieval,
  PolicyType,
  PolicyStatus,
  PolicyEffect,
  PolicyCondition,
  PolicyRule,
  Policy,
  CreatePolicyRequest,
  PaginationMeta,
  IdentityProviderType,
  IdentityProviderStatus,
  SyncConfig,
  IdentityProvider,
  CreateIdentityProviderRequest,
  PrincipalAttributes,
  Principal,
  PrincipalGroup,
  DataCatalogFilters,
  ResourceChunk,
  GatedResource,
  GatedResourceDetail,
  EnvelopeConfig,
  Pipeline,
  PipelineRun,
  CreatePipelineRequest,
  PlanLimits,
  PlanFeatures,
  Plan,
  UsageMetric,
  Usage,
  Invoice,
  Subscription,
  CheckoutRequest,
  CheckoutResponse,
  AuditEventType,
  AuditEvent,
  AuditExportRequest,
  SimulationRequest,
  SimulationResult,
  DashboardSparklines,
  DashboardStats,
  RetroactiveRegisterRequest,
  RetroactiveRegisterResponse,
  Citation,
  AnswerResponse,
  ExecuteAnswerRequest,
  OnboardingStep,
  OnboardingStatus,
  ApiKey,
  CreateApiKeyResponse,
} from "./types/index.js";

// 1.15.0: the disconnect choice. A caller that stores the choice, or reads the result of
// a disconnect, needs these at the package entry; they were reachable only from
// ./resources/index.js before.
export type {
  SourceConnectionView,
  AclCoverageView,
  SourceDocumentDisposition,
  SourceDisconnectResult,
  AclEnforcementState,
  AclPreviewView,
  AclPreviewDocument,
} from "./resources/index.js";

// 1.13.0: label vocabularies (compile-time unions; the server already 422s anything else)
export type { Classification, Sensitivity } from "./types/labels.js";
export { CLASSIFICATIONS, SENSITIVITIES } from "./types/labels.js";
