/**
 * Identity providers resource -- CRUD + sync.
 */

import type { GatecoClient } from "../client.js";
import type { Page } from "../pagination.js";
import { parsePage, listAll } from "../pagination.js";
import type { IdentityProvider } from "../types/identity-providers.js";
import { parseIdentityProvider } from "../types/identity-providers.js";

/** Options for creating an identity provider. */
export interface CreateIdentityProviderOptions {
  name: string;
  type: string;
  config?: Record<string, unknown>;
  syncConfig?: Record<string, unknown>;
}

/** Options for updating an identity provider. */
export interface UpdateIdentityProviderOptions {
  name?: string;
  config?: Record<string, unknown>;
  syncConfig?: Record<string, unknown>;
}

/** Namespace for identity provider endpoints. Accessed as `client.identityProviders`. */
export class IdentityProvidersResource {
  constructor(private readonly client: GatecoClient) {}

  // ------------------------------------------------------------------
  // List
  // ------------------------------------------------------------------

  /** Fetch a single page of identity providers. */
  async list(page = 1, perPage = 20): Promise<Page<IdentityProvider>> {
    const raw = await this.client._request("GET", "/api/identity-providers", {
      params: { page, per_page: perPage },
    });
    return parsePage(raw, page, perPage, parseIdentityProvider);
  }

  /** Return an async generator that lazily paginates through all identity providers. */
  listAll(perPage = 100): AsyncGenerator<IdentityProvider, void, undefined> {
    return listAll(
      async (page, pp) =>
        (await this.client._request("GET", "/api/identity-providers", {
          params: { page, per_page: pp },
        })) ?? {},
      parseIdentityProvider,
      perPage,
    );
  }

  // ------------------------------------------------------------------
  // CRUD
  // ------------------------------------------------------------------

  /** Get a single identity provider by ID. */
  async get(idpId: string): Promise<IdentityProvider> {
    const data = await this.client._request("GET", `/api/identity-providers/${idpId}`);
    return parseIdentityProvider(data as Record<string, unknown>);
  }

  /** Create a new identity provider. */
  async create(options: CreateIdentityProviderOptions): Promise<IdentityProvider> {
    const body: Record<string, unknown> = {
      name: options.name,
      type: options.type,
    };
    if (options.config !== undefined) body["config"] = options.config;
    if (options.syncConfig !== undefined) body["sync_config"] = options.syncConfig;

    const data = await this.client._request("POST", "/api/identity-providers", { json: body });
    return parseIdentityProvider(data as Record<string, unknown>);
  }

  /** Update an existing identity provider. */
  async update(
    idpId: string,
    options: UpdateIdentityProviderOptions = {},
  ): Promise<IdentityProvider> {
    const body: Record<string, unknown> = {};
    if (options.name !== undefined) body["name"] = options.name;
    if (options.config !== undefined) body["config"] = options.config;
    if (options.syncConfig !== undefined) body["sync_config"] = options.syncConfig;

    const data = await this.client._request("PATCH", `/api/identity-providers/${idpId}`, {
      json: body,
    });
    return parseIdentityProvider(data as Record<string, unknown>);
  }

  /** Delete an identity provider. */
  async delete(idpId: string): Promise<void> {
    await this.client._request("DELETE", `/api/identity-providers/${idpId}`);
  }

  // ------------------------------------------------------------------
  // Actions
  // ------------------------------------------------------------------

  /** Trigger a sync for an identity provider. */
  async sync(idpId: string): Promise<Record<string, unknown>> {
    const data = await this.client._request(
      "POST",
      `/api/identity-providers/${idpId}/sync`,
    );
    return (data as Record<string, unknown>) ?? {};
  }

  // ------------------------------------------------------------------
  // SCIM token management
  // ------------------------------------------------------------------

  /**
   * Generate a SCIM bearer token for an identity provider (Enterprise only).
   *
   * The plaintext token is returned exactly once in the response and is never
   * retrievable again. Store it securely immediately after generation.
   * Generating a new token automatically revokes any existing token for this IDP.
   */
  async generateScimToken(idpId: string): Promise<Record<string, unknown>> {
    const data = await this.client._request(
      "POST",
      `/api/identity-providers/${idpId}/scim-token`,
    );
    return (data as Record<string, unknown>) ?? {};
  }

  /** Revoke the current SCIM token for an identity provider. */
  async revokeScimToken(idpId: string): Promise<void> {
    await this.client._request(
      "DELETE",
      `/api/identity-providers/${idpId}/scim-token`,
    );
  }

  // ------------------------------------------------------------------
  // Policy suggestions
  // ------------------------------------------------------------------

  /**
   * Generate conservative policy suggestions from synced IDP principal data (Growth+ only).
   *
   * Analyzes groups and departments in synced principals to suggest RBAC/ABAC starting
   * policies. Returns suggestions with confidence scores and explanations.
   */
  async suggestPolicies(idpId: string): Promise<Record<string, unknown>[]> {
    const raw = await this.client._request(
      "POST",
      `/api/identity-providers/${idpId}/suggest-policies`,
    );
    const items = (raw as Record<string, unknown>)["suggestions"];
    return Array.isArray(items) ? (items as Record<string, unknown>[]) : [];
  }

  /**
   * Apply accepted policy suggestions as draft policies (Growth+ only).
   *
   * Before 1.15.1 this method sent only `suggestion_ids` and every call failed
   * with HTTP 422: the server requires `suggestions_data` too, both with
   * `min_length=1`. Suggestions are not persisted between `suggestPolicies` and
   * this call, so the server needs the bodies, not just the ids.
   *
   * @param suggestionIds   List of suggestion IDs to apply. Only accepted suggestions
   *                        create policies; rejected IDs are ignored.
   * @param suggestionsData The suggestion objects from `suggestPolicies`, passed
   *                        straight through. Required and must be non-empty.
   */
  async applyPolicySuggestions(
    idpId: string,
    suggestionIds: string[],
    suggestionsData: Record<string, unknown>[],
  ): Promise<Record<string, unknown>> {
    if (suggestionIds.length === 0) {
      throw new Error("suggestionIds must not be empty");
    }
    if (suggestionsData.length === 0) {
      throw new Error("suggestionsData must not be empty");
    }
    const data = await this.client._request(
      "POST",
      `/api/identity-providers/${idpId}/apply-policy-suggestions`,
      { json: { suggestion_ids: suggestionIds, suggestions_data: suggestionsData } },
    );
    return (data as Record<string, unknown>) ?? {};
  }
}
