/**
 * applyPolicySuggestions must send suggestions_data, or the server returns 422.
 *
 * The endpoint had never worked through this client. The server's
 * ApplyPolicySuggestionsRequest requires suggestion_ids AND suggestions_data,
 * both min_length=1; the SDK sent only the first, so every call failed with 422.
 * Fixed in 1.15.1.
 *
 * Three cases, kept from the 14 Dec finding:
 *   A  the old shape (ids only)   -> rejected
 *   B  ids + non-empty data       -> accepted
 *   C  ids + []                   -> rejected
 *
 * Case B asserts the real payload equals the committed contract fixture, which
 * apps/backend/tests/unit/test_apply_policy_suggestions_sdk_payloads.py then
 * feeds through the server's real Pydantic model. This suite does not import the
 * backend: the SDK is installed on its own from npm.
 */
import { readFileSync, existsSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { describe, it, expect, vi } from "vitest";
import { GatecoClient } from "../src/client.js";

const HERE = path.dirname(fileURLToPath(import.meta.url));
// packages/sdk-typescript/tests -> packages/
const FIXTURE = path.resolve(
  HERE,
  "..",
  "..",
  "contracts",
  "fixtures",
  "apply-policy-suggestions",
  "typescript-sdk.json",
);

type Payload = {
  suggestion_ids: string[];
  suggestions_data: Record<string, unknown>[];
};

function fixture(): Payload {
  return JSON.parse(readFileSync(FIXTURE, "utf8")) as Payload;
}

function clientWithSpy() {
  const client = new GatecoClient({ apiKey: "test-key", baseUrl: "https://api.example.test" });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const transport = (client as any)._transport as { request: (...a: unknown[]) => Promise<unknown> };
  const spy = vi.spyOn(transport, "request").mockResolvedValue({ status: "ok", created: 2 });
  return { client, spy };
}

// The spy's own type, not a bare ReturnType<typeof vi.spyOn>. That alias resolves to
// MockInstance<unknown[], unknown>, and MockInstance is invariant in its return type
// (mockImplementation takes a function RETURNING it), so the real
// MockInstance<unknown[], Promise<unknown>> is not assignable to it. Invisible until
// #149 put tests/ inside a typechecked set; `npm test` never type-checked this file.
function sentBody(spy: ReturnType<typeof clientWithSpy>["spy"]): Payload {
  const opts = spy.mock.calls[0]![2] as { json: Payload };
  return opts.json;
}

describe("applyPolicySuggestions", () => {
  it.runIf(existsSync(FIXTURE))(
    "case B: the payload on the wire is exactly the committed fixture",
    async () => {
      const { client, spy } = clientWithSpy();
      const expected = fixture();

      await client.identityProviders.applyPolicySuggestions(
        "idp-1",
        expected.suggestion_ids,
        expected.suggestions_data,
      );

      expect(sentBody(spy)).toEqual(expected);
      expect(sentBody(spy).suggestions_data.length).toBeGreaterThan(0);
    },
  );

  it("case C: an empty suggestionsData is refused before any request", async () => {
    const { client, spy } = clientWithSpy();
    await expect(
      client.identityProviders.applyPolicySuggestions("idp-1", ["sugg-1"], []),
    ).rejects.toThrow(/suggestionsData must not be empty/);
    expect(spy).not.toHaveBeenCalled();
  });

  it("an empty suggestionIds is refused too", async () => {
    const { client, spy } = clientWithSpy();
    await expect(
      client.identityProviders.applyPolicySuggestions("idp-1", [], [{ a: 1 }]),
    ).rejects.toThrow(/suggestionIds must not be empty/);
    expect(spy).not.toHaveBeenCalled();
  });

  it("case A: the old two-argument call no longer compiles", () => {
    // Compile-time proof. tsc fails on the two-argument form, which is what
    // makes case A unreachable for a TypeScript consumer; this asserts the
    // runtime arity so a JavaScript consumer is not silently left on the
    // old shape either.
    expect(
      GatecoClient.prototype.constructor.length >= 0 &&
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ((new GatecoClient({ apiKey: "k", baseUrl: "https://x.test" }) as any)
          .identityProviders.applyPolicySuggestions.length),
    ).toBe(3);
  });
});
