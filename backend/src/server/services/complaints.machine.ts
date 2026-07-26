import { BadRequestError } from "@/lib/utils/errors";

export type ComplaintStatus = "pending" | "in_progress" | "resolved" | "rejected" | "closed";

const STATE_TRANSITIONS: Record<ComplaintStatus, Set<ComplaintStatus>> = {
  pending: new Set(["in_progress", "resolved", "rejected", "closed"]),
  in_progress: new Set(["resolved", "rejected", "pending"]),
  resolved: new Set(["closed", "in_progress"]), // can reopen to in_progress
  rejected: new Set(["closed", "pending"]), // can reopen to pending
  closed: new Set([]), // terminal state
};

/**
 * Validates if a transition from `currentStatus` to `newStatus` is allowed.
 * Throws BadRequestError if invalid.
 */
export function validateStateTransition(currentStatus: ComplaintStatus, newStatus: ComplaintStatus): void {
  if (currentStatus === newStatus) {
    throw new BadRequestError(`Complaint is already in '${newStatus}' status.`);
  }

  const allowedTransitions = STATE_TRANSITIONS[currentStatus];
  if (!allowedTransitions || !allowedTransitions.has(newStatus)) {
    throw new BadRequestError(
      `Invalid transition from '${currentStatus}' to '${newStatus}'.`
    );
  }
}
