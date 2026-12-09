import { describe, it, expect } from "vitest";
import {
  GatecoError,
  AuthenticationError,
  AuthorizationError,
  NotFoundError,
  ConflictError,
  EntitlementError,
  RateLimitError,
  ValidationError,
  errorFromResponse,
} from "../src/errors.js";

describe("GatecoError", () => {
  it("creates a base error with defaults", () => {
    const err = new GatecoError();
    expect(err.message).toBe("An unexpected error occurred");
    expect(err.code).toBe("UNKNOWN_ERROR");
    expect(err.statusCode).toBe(500);
    expect(err.name).toBe("GatecoError");
    expect(err).toBeInstanceOf(Error);
  });

  it("creates a base error with custom values", () => {
    const err = new GatecoError("Something broke", { code: "CUSTOM", statusCode: 503 });
    expect(err.message).toBe("Something broke");
    expect(err.code).toBe("CUSTOM");
    expect(err.statusCode).toBe(503);
  });
});

describe("AuthenticationError", () => {
  it("defaults to 401 status", () => {
    const err = new AuthenticationError();
    expect(err.statusCode).toBe(401);
    expect(err.code).toBe("AUTH_INVALID_CREDENTIALS");
    expect(err.name).toBe("AuthenticationError");
    expect(err).toBeInstanceOf(GatecoError);
  });
});

describe("AuthorizationError", () => {
  it("defaults to 403 status", () => {
    const err = new AuthorizationError();
    expect(err.statusCode).toBe(403);
    expect(err.code).toBe("AUTH_PERMISSION_DENIED");
  });
});

describe("NotFoundError", () => {
  it("defaults to 404 status", () => {
    const err = new NotFoundError();
    expect(err.statusCode).toBe(404);
  });
});

describe("ConflictError", () => {
  it("defaults to 409 status", () => {
    const err = new ConflictError();
    expect(err.statusCode).toBe(409);
  });
});

describe("EntitlementError", () => {
  it("stores upgradeTo", () => {
    const err = new EntitlementError("Upgrade needed", { upgradeTo: "pro" });
    expect(err.statusCode).toBe(403);
    expect(err.upgradeTo).toBe("pro");
    expect(err.code).toBe("ENTITLEMENT_REQUIRED");
  });

  // A quota-exhausted 403 carries ENTITLEMENT_REQUIRED *and* upgradeTo, exactly
  // like a missing feature. Without `reason`, a caller would tell the user to
  // upgrade when deleting a resource would fix it.
  it("distinguishes a resource limit from a feature gate", () => {
    const limit = errorFromResponse(403, {
      error: {
        code: "ENTITLEMENT_REQUIRED",
        message: "Plan limit reached: 10/10 connectors",
        upgrade_to: "enterprise",
        reason: "resource_limit_reached",
      },
    }) as EntitlementError;
    expect(limit.reason).toBe("resource_limit_reached");
    expect(limit.isLimit).toBe(true);
    expect(limit.isFeatureGate).toBe(false);

    const feature = errorFromResponse(403, {
      error: {
        code: "ENTITLEMENT_REQUIRED",
        message: "Feature 'siem_export' is not available on the growth plan",
        upgrade_to: "enterprise",
        reason: "feature_not_in_plan",
      },
    }) as EntitlementError;
    expect(feature.isLimit).toBe(false);
    expect(feature.isFeatureGate).toBe(true);
  });

  it("treats a missing reason as a feature gate (older servers)", () => {
    const err = errorFromResponse(403, {
      error: {
        code: "ENTITLEMENT_REQUIRED",
        message: "legacy server",
        upgrade_to: "growth",
      },
    }) as EntitlementError;
    expect(err.reason).toBeUndefined();
    expect(err.isLimit).toBe(false);
    expect(err.isFeatureGate).toBe(true);
  });
});

describe("RateLimitError", () => {
  it("stores retryAfter", () => {
    const err = new RateLimitError("Slow down", { retryAfter: 30 });
    expect(err.statusCode).toBe(429);
    expect(err.retryAfter).toBe(30);
  });
});

describe("ValidationError", () => {
  it("defaults to 422 status", () => {
    const err = new ValidationError();
    expect(err.statusCode).toBe(422);
  });
});

describe("errorFromResponse", () => {
  it("maps 401 to AuthenticationError", () => {
    const err = errorFromResponse(401, null);
    expect(err).toBeInstanceOf(AuthenticationError);
    expect(err.statusCode).toBe(401);
  });

  it("maps 404 to NotFoundError", () => {
    const err = errorFromResponse(404, null);
    expect(err).toBeInstanceOf(NotFoundError);
  });

  it("maps 409 to ConflictError", () => {
    const err = errorFromResponse(409, null);
    expect(err).toBeInstanceOf(ConflictError);
  });

  it("maps 422 to ValidationError", () => {
    const err = errorFromResponse(422, null);
    expect(err).toBeInstanceOf(ValidationError);
  });

  it("maps 429 to RateLimitError with retryAfter", () => {
    const err = errorFromResponse(429, null, 60);
    expect(err).toBeInstanceOf(RateLimitError);
    expect((err as RateLimitError).retryAfter).toBe(60);
  });

  it("prefers code-based mapping over status-based", () => {
    const body = {
      error: {
        code: "ENTITLEMENT_REQUIRED",
        message: "Pro plan required",
        upgrade_to: "pro",
      },
    };
    const err = errorFromResponse(403, body);
    expect(err).toBeInstanceOf(EntitlementError);
    expect((err as EntitlementError).upgradeTo).toBe("pro");
    expect(err.message).toBe("Pro plan required");
  });

  it("maps AUTH_PERMISSION_DENIED to AuthorizationError", () => {
    const body = {
      error: {
        code: "AUTH_PERMISSION_DENIED",
        message: "Forbidden",
      },
    };
    const err = errorFromResponse(403, body);
    expect(err).toBeInstanceOf(AuthorizationError);
  });

  it("falls back to GatecoError for unknown status", () => {
    const err = errorFromResponse(502, null);
    expect(err).toBeInstanceOf(GatecoError);
    expect(err.statusCode).toBe(502);
  });

  it("extracts message from error body", () => {
    const body = {
      error: {
        code: "RESOURCE_NOT_FOUND",
        message: "Connector abc not found",
      },
    };
    const err = errorFromResponse(404, body);
    expect(err).toBeInstanceOf(NotFoundError);
    expect(err.message).toBe("Connector abc not found");
  });
});

describe("every 403 is an AuthorizationError", () => {
  /**
   * STATUS_TO_ERROR had no 403 entry before 2026-12-09, so any 403 whose code
   * was absent from CODE_TO_ERROR arrived as a bare GatecoError:
   * API_KEY_SCOPE_MISSING, PRINCIPAL_NOT_ACTIVE and the SUBJECT_* family all
   * did. `catch (e) { if (e instanceof AuthorizationError) }` written to mean
   * "denied" silently missed every one of them, and a consumer is right to
   * expect it to cover every denial.
   */
  const unmappedForbiddenCodes = [
    "API_KEY_SCOPE_MISSING",
    "PRINCIPAL_NOT_ACTIVE",
    "SUBJECT_TOKEN_REQUIRED",
    "SUBJECT_MISMATCH",
    "SOME_CODE_WE_HAVE_NOT_INVENTED_YET",
  ];

  for (const code of unmappedForbiddenCodes) {
    it(`maps an unmapped 403 (${code}) to AuthorizationError`, () => {
      const err = errorFromResponse(403, { error: { code, message: "denied" } });
      expect(err).toBeInstanceOf(AuthorizationError);
      expect(err.code).toBe(code);
      expect(err.statusCode).toBe(403);
    });
  }

  it("still resolves EntitlementError by code, not by status", () => {
    // EntitlementError is also a 403. Code lookup takes precedence, so the new
    // status entry must not flatten it: isLimit and upgradeTo are what tell a
    // customer whether to delete a resource or to upgrade.
    const err = errorFromResponse(403, {
      error: {
        code: "ENTITLEMENT_REQUIRED",
        message: "nope",
        upgrade_to: "team",
        reason: "feature_not_in_plan",
      },
    });
    expect(err).toBeInstanceOf(EntitlementError);
    expect((err as EntitlementError).upgradeTo).toBe("team");
    expect((err as EntitlementError).isFeatureGate).toBe(true);
  });

  it("leaves 401 as AuthenticationError", () => {
    // The control: if 403 had been added by widening something shared, a 401
    // would have moved too, and "your credentials are wrong" would read as
    // "you lack permission".
    const err = errorFromResponse(401, { error: { code: "ANYTHING", message: "x" } });
    expect(err).toBeInstanceOf(AuthenticationError);
    expect(err).not.toBeInstanceOf(AuthorizationError);
  });
});
