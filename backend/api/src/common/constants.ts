export const CATEGORIES = ['coffee', 'drinks', 'food', 'sports', 'culture'] as const;
/** Two kinds of console account: an admin (everything, everywhere) and staff (only their area, only the parts an admin allows). */
export const STAFF_ROLES = ['staff', 'admin'] as const;
/** The parts of the console an admin can switch on or off for each staff member. */
export const STAFF_AREAS = ['reports', 'verification', 'users', 'content'] as const;
/** The single things staff may do inside those parts. Each is its own switch, so an admin can let someone read reports but not decide them. */
export const STAFF_ACTIONS = ['resolve_reports', 'decide_appeals', 'hide_messages', 'warn_users', 'suspend_users', 'decide_verification', 'decide_attendance', 'remove_content', 'require_reverification', 'set_place_limit', 'set_time_limit'] as const;
/** What an admin can switch on or off for each staff member: the parts of the console, then the actions inside them. */
export const STAFF_PERMISSIONS = [...STAFF_AREAS, ...STAFF_ACTIONS] as const;
export type StaffPermission = (typeof STAFF_PERMISSIONS)[number];
export const REPORT_CATEGORIES = [
  'harassment',
  'fraud',
  'inappropriate_content',
  'underage',
  'physical_safety',
  'spam',
  'financial_solicitation',
  'immediate_danger',
  'host_no_show', // a member says the host never came: only members of that plan can send it (see reliability.controller.ts)
] as const;
/** Reports that are looked at first and, for immediate danger, tell the on-duty staff at once. */
export const URGENT_CATEGORIES: string[] = ['immediate_danger', 'physical_safety'];
export const REPORT_TARGETS = ['user', 'activity', 'trip', 'message'] as const;
export type Role = 'user' | 'guest' | (typeof STAFF_ROLES)[number];

/** How many times the dates of one trip can be changed through date polls. After that its dates stay as they are. */
export const MAX_DATE_CHANGES = 5;

/** A person can ask for a review of a decision about them for this many days; after that the decision is confirmed as it is. */
export const REVIEW_WINDOW_DAYS = 7;
