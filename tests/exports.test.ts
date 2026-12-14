import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it, expect } from "vitest";

const SRC = join(dirname(fileURLToPath(import.meta.url)), "..", "src");

// This test closes Gap #6: verify that all previously-missing types and
// resources are now importable from the root SDK entry point.
import {
  // Resources added in 1.4.0
  UsersResource,
  RelationshipsResource,
  // Directory resource
  GroupsResource,
  // LLM credit errors
  LlmCreditExhaustedError,
  LlmKeyNotConfiguredError,
  // 1.13.0 label vocabularies
  CLASSIFICATIONS,
  SENSITIVITIES,
} from "../src/index.js";

// Type-only imports — these must not be undefined at runtime for classes, and must compile
// cleanly for types. Checked by `npm run typecheck:tests` (tsconfig.test.json), NOT by
// `tsc --noEmit`: the build config excludes `tests`, so this block was unchecked from the day
// it was written until 2026-12-14. Dropping a name from src/index.ts is the negative control.
import type {
  OrgSettings,
  UpdateOrgSettingsRequest,
  ListRelationshipsParams,
  ListPrincipalsOptions,
  ListGroupsOptions,
  PrincipalGroup,
  Classification,
  Sensitivity,
} from "../src/index.js";

describe("SDK root export completeness (Gap #6)", () => {
  // A type-only import in this file proves nothing: tsconfig.json excludes
  // `tests`, so `npm run typecheck` and `npm run build` never read it, and the
  // header comment above claiming otherwise is wrong. A missing type export
  // therefore cannot fail anything here at type level. So this reads the
  // barrels as text instead, which is checkable at runtime.
  //
  // What it caught (14 Dec 2026): #128 added SourceDocumentDisposition and
  // SourceDisconnectResult, the type of the now-required `documents` argument
  // and the shape delete() returns, and re-exported neither, so a consumer
  // could not name either one. AclEnforcementState, AclPreviewView and
  // AclPreviewDocument had never been exported at all.
  it("every type sourceConnections declares is re-exported from the resources barrel", () => {
    const declared = [
      ...readFileSync(join(SRC, "resources", "sourceConnections.ts"), "utf8").matchAll(
        /^export (?:type|interface) (\w+)/gm,
      ),
    ].map((m) => m[1]);
    expect(declared.length).toBeGreaterThan(4);

    const barrel = readFileSync(join(SRC, "resources", "index.ts"), "utf8");
    const block = /export type \{([^}]*)\} from "\.\/sourceConnections\.js";/.exec(barrel);
    expect(block, "resources/index.ts re-exports no types from sourceConnections.js").not.toBeNull();
    const reExported = (block as RegExpExecArray)[1]
      .split(",")
      .map((n) => n.trim())
      .filter(Boolean);

    const missing = declared.filter((name) => !reExported.includes(name));
    expect(missing, `declared in sourceConnections.ts but not re-exported: ${missing.join(", ")}`)
      .toEqual([]);
  });

  // src/index.ts names each type it re-exports rather than re-exporting the
  // whole barrel, so a type can sit in resources/index.ts and still be
  // unreachable for a consumer who imports from "@gateco/sdk". That is exactly
  // what the first version of this fix did, and the assertion above passed
  // over it, so the real check is against the root.
  it("every type sourceConnections declares is reachable from the package root", () => {
    const declared = [
      ...readFileSync(join(SRC, "resources", "sourceConnections.ts"), "utf8").matchAll(
        /^export (?:type|interface) (\w+)/gm,
      ),
    ].map((m) => m[1]);

    const root = readFileSync(join(SRC, "index.ts"), "utf8");
    const blocks = [
      ...root.matchAll(/export type \{([^}]*)\} from "\.\/resources\/index\.js";/g),
    ];
    expect(blocks.length, 'src/index.ts re-exports no types from "./resources/index.js"')
      .toBeGreaterThan(0);
    const rootNames = blocks
      .flatMap((b) => b[1].split(","))
      .map((n) => n.trim())
      .filter(Boolean);

    const missing = declared.filter((name) => !rootNames.includes(name));
    expect(missing, `declared in sourceConnections.ts but not named in src/index.ts: ${missing.join(", ")}`)
      .toEqual([]);
  });

  it("UsersResource is exported as a constructor", () => {
    expect(typeof UsersResource).toBe("function");
  });

  it("RelationshipsResource is exported as a constructor", () => {
    expect(typeof RelationshipsResource).toBe("function");
  });

  it("LlmCreditExhaustedError is exported and is an Error subclass", () => {
    expect(typeof LlmCreditExhaustedError).toBe("function");
    const err = new LlmCreditExhaustedError();
    expect(err).toBeInstanceOf(Error);
  });

  it("LlmKeyNotConfiguredError is exported and is an Error subclass", () => {
    expect(typeof LlmKeyNotConfiguredError).toBe("function");
    const err = new LlmKeyNotConfiguredError();
    expect(err).toBeInstanceOf(Error);
  });

  it("OrgSettings type is structurally valid", () => {
    // Compile-time check: if OrgSettings is not exported, tsc fails.
    // Runtime check: construct a conformant object and assert no TS error.
    const settings: OrgSettings = {
      name: "Test Org",
      plan: "free",
    } as OrgSettings;
    expect(settings).toBeTruthy();
  });

  it("UpdateOrgSettingsRequest type is structurally valid", () => {
    const req: UpdateOrgSettingsRequest = {} as UpdateOrgSettingsRequest;
    expect(req).toBeDefined();
  });

  it("ListRelationshipsParams type is structurally valid", () => {
    const params: ListRelationshipsParams = {} as ListRelationshipsParams;
    expect(params).toBeDefined();
  });

  it("GroupsResource is exported as a constructor", () => {
    expect(typeof GroupsResource).toBe("function");
  });

  it("ListPrincipalsOptions type is structurally valid", () => {
    const opts: ListPrincipalsOptions = { status: "all", group: "eng" };
    expect(opts).toBeDefined();
  });

  it("ListGroupsOptions and PrincipalGroup types are structurally valid", () => {
    const opts: ListGroupsOptions = { search: "eng" };
    const group: PrincipalGroup = { id: "g1", member_count: 0 };
    expect(opts).toBeDefined();
    expect(group.member_count).toBe(0);
  });

  it("1.13.0: label vocabularies are exported and match the server enums", () => {
    expect([...CLASSIFICATIONS]).toEqual(["public", "internal", "confidential", "restricted"]);
    expect([...SENSITIVITIES]).toEqual(["low", "medium", "high", "critical"]);
    const c: Classification = "internal";
    const s: Sensitivity = "high";
    expect([c, s]).toEqual(["internal", "high"]);
  });
});
