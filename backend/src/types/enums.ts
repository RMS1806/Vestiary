// Prisma enums aren't supported on the sqlite connector used for local dev,
// so these fields are plain strings in the schema; these const objects keep
// the same call-site shape (GarmentCategory.TOP, etc.) the Postgres-backed
// @prisma/client enums used to give us.

export const GarmentCategory = {
  TOP: "TOP",
  BOTTOM: "BOTTOM",
  SHOES: "SHOES",
} as const;
export type GarmentCategory = (typeof GarmentCategory)[keyof typeof GarmentCategory];

export const ChatStatus = {
  ACTIVE: "ACTIVE",
  COMPLETED: "COMPLETED",
} as const;
export type ChatStatus = (typeof ChatStatus)[keyof typeof ChatStatus];

export const ChatRole = {
  USER: "USER",
  ASSISTANT: "ASSISTANT",
} as const;
export type ChatRole = (typeof ChatRole)[keyof typeof ChatRole];

export const CandidateStatus = {
  PENDING: "PENDING",
  RENDERING: "RENDERING",
  RENDERED: "RENDERED",
  FAILED: "FAILED",
} as const;
export type CandidateStatus = (typeof CandidateStatus)[keyof typeof CandidateStatus];
