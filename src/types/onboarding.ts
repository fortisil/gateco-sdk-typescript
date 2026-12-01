/**
 * Types for onboarding endpoints.
 */

/** A single step in the onboarding wizard. */
export interface OnboardingStep {
  step_id: string;
  status: "not_started" | "in_progress" | "completed";
  evidence_count?: number;
  blocking_reason?: string;
  cta_target?: string;
}

/** Full onboarding status returned by GET /api/onboarding/status. */
export interface OnboardingStatus {
  completed_count: number;
  total_count: number;
  dismissed: boolean;
  steps: OnboardingStep[];
}

/**
 * What POST /api/onboarding/starter-policy returns.
 *
 * `activated` is always false. It is in the payload, rather than left
 * implicit, so a caller reading only the response can see that the policy it
 * just created is not yet enforcing anything.
 */
export interface StarterPolicy {
  policy_id: string;
  /** Lifecycle status of the created policy. Always `"draft"`. */
  status: string;
  connector_id: string;
  connector_name: string;
  /** The principal group the policy allows. */
  group: string;
  /** Always false: a starter policy is never activated by its creation. */
  activated: boolean;
}
