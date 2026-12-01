/**
 * Source connections (Growth plan and above). Accessed as `client.sources`.
 * Document sources with permission import: gdrive, sharepoint, confluence,
 * notion (plus a stub for testing).
 */

import type { GatecoClient } from "../client.js";

export interface SourceConnectionView {
  id: string;
  name: string;
  source_type: string;
  config: Record<string, unknown>;
  delta_cursor: string | null;
  last_synced_at: string | null;
  created_at: string | null;
}

export interface AclCoverageView {
  total_entries: number;
  matched_users: number;
  unmatched_users: number;
  unmatched_user_emails: string[];
  group_entries: number;
  open_access_entries: number;
}

export interface AclEnforcementState {
  enabled: boolean;
  policy_id: string | null;
  policy_name: string | null;
  policy_status: string | null;
  since: string | null;
  /** Freshness statement, verbatim: "Changes in the source apply at the next sync." */
  applies: string;
}

export interface AclPreviewDocument {
  resource_id: string;
  title: string;
  matched_viewers: number;
  unmatched_users: number;
  group_entries: number;
  open: boolean;
}

/** What the source's sharing would allow, before or after it is enforced. */
export interface AclPreviewView {
  source_connection_id: string;
  source_name: string;
  source_type: string;
  last_synced_at: string | null;
  enforcement: AclEnforcementState;
  documents: {
    total: number;
    with_matched_viewers: number;
    open_to_all: number;
    unreachable: number;
  };
  principals: { with_access: number; active_in_org: number };
  entries: AclCoverageView;
  /** API-key retrievals in the last `days` days, and how many ran as principals the source does not share with. */
  callers: {
    days: number;
    api_key_retrievals: number;
    api_key_retrievals_by_unlisted_principals: number;
    unlisted_principals: number;
  };
  /** Domain-wide sharing maps to acl:open; principals whose email is outside the domain are counted. */
  domain_sharing: {
    domains: string[];
    documents: number;
    organization_wide_entries: number;
    principals_outside_domains: number;
  };
  sample_documents: AclPreviewDocument[];
  notes: string[];
}

export class SourceConnectionsResource {
  constructor(private readonly client: GatecoClient) {}

  async create(
    name: string,
    sourceType: string,
    config: Record<string, unknown>,
  ): Promise<SourceConnectionView> {
    return (await this.client._request("POST", "/api/source-connections", {
      json: { name, source_type: sourceType, config },
    })) as unknown as SourceConnectionView;
  }

  async list(): Promise<SourceConnectionView[]> {
    const data = (await this.client._request("GET", "/api/source-connections")) as unknown as {
      data: SourceConnectionView[];
    };
    return data.data;
  }

  async get(id: string): Promise<SourceConnectionView> {
    return (await this.client._request("GET", `/api/source-connections/${id}`)) as unknown as SourceConnectionView;
  }

  /**
   * Disconnect a source and revoke the access it imported.
   *
   * Syncing stops, and the grants the source brought in are deleted: the
   * imported ACL entries, the viewer relationships derived from them, and an
   * active enforcement policy returns to draft. The documents and their source
   * labels stay, so the source's content remains in the catalogue and is
   * governed by your other policies, which deny by default.
   */
  async delete(id: string): Promise<void> {
    await this.client._request("DELETE", `/api/source-connections/${id}`);
  }

  async test(id: string): Promise<{ ok: boolean; message: string }> {
    return (await this.client._request("POST", `/api/source-connections/${id}/test`)) as unknown as {
      ok: boolean;
      message: string;
    };
  }

  /** Coverage report: matched/unmatched principals in imported ACLs. */
  async aclCoverage(id: string): Promise<AclCoverageView> {
    return (await this.client._request(
      "GET",
      `/api/source-connections/${id}/acl-coverage`,
    )) as unknown as AclCoverageView;
  }

  /**
   * What the source's sharing would allow, before or after it is enforced:
   * documents, principals with access, unmatched and group entries, a sample,
   * the enforcement state and its caveats. No retrieval runs.
   */
  async aclPreview(id: string): Promise<AclPreviewView> {
    return (await this.client._request(
      "GET",
      `/api/source-connections/${id}/acl-preview`,
    )) as unknown as AclPreviewView;
  }

  /**
   * Turn the source's imported sharing on (`true`) or off (`false`) as the
   * retrieval policy for that source's documents. Nothing is enforced until
   * this is called with `true`; the sync never activates it. Returns the
   * preview. Changes in the source apply at the next sync.
   */
  async setAclEnforcement(id: string, enabled: boolean): Promise<AclPreviewView> {
    return (await this.client._request(
      "POST",
      `/api/source-connections/${id}/acl-enforcement`,
      { json: { enabled } },
    )) as unknown as AclPreviewView;
  }
}
