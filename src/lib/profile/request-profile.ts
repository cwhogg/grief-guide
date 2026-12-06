import type {
  CheckInFrequency,
  GriefStage,
  KnowledgeStatus,
  Profile,
  UserRole,
} from "@/lib/supabase/types";
import { US_STATES } from "@/lib/profile/us-states";

const GRIEF_STAGES: readonly GriefStage[] = ["anticipating", "immediate", "navigating"];
const KNOWLEDGE_STATUSES: readonly KnowledgeStatus[] = ["yes", "no", "unknown"];
const USER_ROLES: readonly UserRole[] = [
  "executor",
  "co_executor",
  "family_helper",
  "spouse",
  "only_child",
  "other",
];
const CHECK_IN_FREQUENCIES: readonly CheckInFrequency[] = ["daily", "weekly", "as_needed"];
const MAX_NAME_LENGTH = 60;
const MAX_SIBLINGS = 20;

function oneOf<T extends string>(allowed: readonly T[], value: unknown): T | null {
  return typeof value === "string" && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : null;
}

export function parseGriefStage(value: unknown): GriefStage | null {
  return oneOf(GRIEF_STAGES, value);
}

export function parseKnowledgeStatus(value: unknown): KnowledgeStatus {
  return oneOf(KNOWLEDGE_STATUSES, value) ?? "unknown";
}

// Names are pasted into the model's system prompt. Keep only name-like
// characters (letters, spaces, apostrophes, hyphens, full stops) and cap the
// length. This removes tag, heading and line-break syntax and limits how much
// text can be smuggled in; it does not make a name trustworthy.
function cleanName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const cleaned = value
    .replace(/[^\p{L}\p{M}\s'.-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  // Cut by character, not by UTF-16 unit, so a name is never split mid-letter.
  const capped = Array.from(cleaned).slice(0, MAX_NAME_LENGTH).join("").trim();
  return capped.length > 0 ? capped : null;
}

function booleanOrNull(value: unknown): boolean | null {
  return typeof value === "boolean" ? value : null;
}

function siblingCount(value: unknown): number | null {
  return typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= MAX_SIBLINGS
    ? value
    : null;
}

// What the chat assumes when the browser sends no usable profile:
// nothing about the parent, the state or the stage.
export function neutralProfile(): Profile {
  const now = new Date().toISOString();
  return {
    id: "demo-user-123",
    email: "demo@griefguide.app",
    full_name: null,
    avatar_url: null,
    onboarding_completed: true,
    user_role: null,
    state: null,
    deceased_name: null,
    deceased_had_spouse: null,
    knows_will_status: "unknown",
    knows_trust_status: "unknown",
    knows_property_status: "unknown",
    knows_accounts_status: "unknown",
    knows_insurance_status: "unknown",
    has_surviving_parent: null,
    number_of_siblings: null,
    check_in_frequency: null,
    grief_stage: null,
    created_at: now,
    updated_at: now,
  };
}

// Builds a trusted Profile from the `profile` field of a chat request body.
// Anything missing or invalid falls back to the neutral value.
export function profileFromRequest(input: unknown): Profile {
  const base = neutralProfile();
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    return base;
  }
  const raw = input as Record<string, unknown>;

  return {
    ...base,
    full_name: cleanName(raw.full_name),
    user_role: oneOf(USER_ROLES, raw.user_role),
    state: oneOf(US_STATES, raw.state),
    deceased_name: cleanName(raw.deceased_name),
    deceased_had_spouse: booleanOrNull(raw.deceased_had_spouse),
    knows_will_status: parseKnowledgeStatus(raw.knows_will_status),
    knows_trust_status: parseKnowledgeStatus(raw.knows_trust_status),
    knows_property_status: parseKnowledgeStatus(raw.knows_property_status),
    knows_accounts_status: parseKnowledgeStatus(raw.knows_accounts_status),
    knows_insurance_status: parseKnowledgeStatus(raw.knows_insurance_status),
    has_surviving_parent: booleanOrNull(raw.has_surviving_parent),
    number_of_siblings: siblingCount(raw.number_of_siblings),
    check_in_frequency: oneOf(CHECK_IN_FREQUENCIES, raw.check_in_frequency),
    grief_stage: parseGriefStage(raw.grief_stage),
  };
}
