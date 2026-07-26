import "server-only";
import { createLogger } from "@/lib/utils/logger";

const log = createLogger("EventsService");

type NotificationEvent =
  | { type: "COMPLAINT_CREATED"; complaintId: string; userId: string }
  | { type: "COMPLAINT_ASSIGNED"; complaintId: string; operatorId: string }
  | { type: "COMPLAINT_STATUS_UPDATED"; complaintId: string; status: string }
  | { type: "COMPLAINT_RESOLVED"; complaintId: string }
  | { type: "COMPLAINT_COMMENT_ADDED"; complaintId: string; visibility: string };

/**
 * EventsService
 * 
 * Centralized event bus for the backend. Handlers can subscribe to events here
 * (e.g., NotificationService listening to send SMS/Emails).
 * This abstracts away direct notification calls from business logic.
 */
export class EventsService {
  /**
   * Dispatches a domain event.
   * Currently acts as a stub/logger until NotificationService is fully integrated.
   */
  async dispatch(event: NotificationEvent): Promise<void> {
    log.info(`Event Emitted: ${event.type}`, event);
    
    // Future integration point:
    // await notificationProviders.handle(event);
  }
}

export const eventsService = new EventsService();
