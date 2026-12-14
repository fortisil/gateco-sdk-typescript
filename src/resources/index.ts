/**
 * Re-exports all resource namespaces.
 */

export { AuthResource } from "./auth.js";
export { ConnectorsResource } from "./connectors.js";
export { IngestionResource } from "./ingestion.js";
export type { IngestDocumentOptions, ChunkingOverride, EmbeddingOverride } from "./ingestion.js";
export { RetrievalsResource } from "./retrievals.js";
export type { ExecuteRetrievalOptions, FilterRetrievalOptions, ListRetrievalsFilters } from "./retrievals.js";
export { PoliciesResource } from "./policies.js";
export type { CreatePolicyOptions, UpdatePolicyOptions } from "./policies.js";
export { IdentityProvidersResource } from "./identity-providers.js";
export type {
  CreateIdentityProviderOptions,
  UpdateIdentityProviderOptions,
} from "./identity-providers.js";
export { PrincipalsResource } from "./principals.js";
export { GroupsResource } from "./groups.js";
export { DataCatalogResource } from "./data-catalog.js";
export type { UpdateGatedResourceOptions } from "./data-catalog.js";
export { PipelinesResource } from "./pipelines.js";
export type { CreatePipelineOptions, UpdatePipelineOptions } from "./pipelines.js";
export { BillingResource } from "./billing.js";
export { AuditResource } from "./audit.js";
export type { AuditListFilters, AuditExportFilters } from "./audit.js";
export { SimulatorResource } from "./simulator.js";
export type { RunSimulationOptions } from "./simulator.js";
export { DashboardResource } from "./dashboard.js";
export { RetroactiveResource } from "./retroactive.js";
export type { RetroactiveRegisterOptions } from "./retroactive.js";
export { AnswersResource } from "./answers.js";
export type { ExecuteAnswerOptions } from "./answers.js";
export { OnboardingResource } from "./onboarding.js";
export { ApiKeysResource } from "./api-keys.js";
export type { CreateApiKeyParams } from "./api-keys.js";
export { RelationshipsResource } from "./relationships.js";
export type { ListRelationshipsParams } from "./relationships.js";
export type { ListPrincipalsOptions } from "./principals.js";
export type { ListGroupsOptions } from "./groups.js";
export { UsersResource } from "./users.js";
export type { OrgSettings, UpdateOrgSettingsRequest } from "./users.js";
export type { RunPreviewOptions, RunBatchPreviewOptions } from "./simulator.js";
export { IngestionJobsResource } from "./ingestionJobs.js";
export type { IngestionJobView } from "./ingestionJobs.js";
export { SourceConnectionsResource } from "./sourceConnections.js";
export type {
  SourceConnectionView,
  AclCoverageView,
  SourceDocumentDisposition,
  SourceDisconnectResult,
  AclEnforcementState,
  AclPreviewView,
  AclPreviewDocument,
} from "./sourceConnections.js";
