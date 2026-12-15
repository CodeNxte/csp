/** User activity-feed types. */

import type { ISODateString } from "./common";

export type UserActionType =
  | "login"
  | "test_completed"
  | "resume_updated"
  | "interview_completed"
  | "voice_practiced"
  | "challenge_completed"
  | (string & {});

export interface UserActivityEntry {
  id: number;
  actionType: UserActionType;
  metadata?: Record<string, unknown>;
  createdAt: ISODateString;
  [key: string]: unknown;
}
