import "server-only";
import { BaseService } from "./base.service";
import { complaintsRepository } from "@/server/repositories/complaints.repository";
import { validateStateTransition, type ComplaintStatus } from "./complaints.machine";
import { eventsService } from "./events.service";
import { aiService } from "./ai.service";
import type { ComplaintSelect, ComplaintInsert } from "@/db/schema";
import type {
  CreateComplaintPayload,
  ListComplaintsQuery,
} from "@/lib/validation/schemas";
import type { PaginatedResult } from "@/server/repositories/base.repository";
import { BadRequestError } from "@/lib/utils/errors";

export class ComplaintsService extends BaseService<
  ComplaintSelect,
  ComplaintInsert
> {
  constructor() {
    super(complaintsRepository, "ComplaintsService");
  }

  async list(
    query: ListComplaintsQuery
  ): Promise<PaginatedResult<ComplaintSelect>> {
    return complaintsRepository.findFiltered(query);
  }

  async getById(id: string): Promise<ComplaintSelect | null> {
    return complaintsRepository.findById(id);
  }

  async create(
    userId: string,
    payload: CreateComplaintPayload
  ): Promise<ComplaintSelect> {
    this.log.info("create complaint", { userId, isDraft: payload.isDraft });

    // 1. Create Complaint
    const complaint = await complaintsRepository.create({
      title: payload.title,
      description: payload.description,
      category: payload.category as any, // Enum
      subCategory: payload.subCategory,
      ward: payload.ward,
      address: payload.address,
      lat: payload.lat,
      lng: payload.lng,
      imageUrls: payload.imageUrls || [],
      submittedById: userId,
      status: "pending",
      isDraft: payload.isDraft ?? false,
    });

    if (!complaint.isDraft) {
      // 2. Initial Timeline Event
      await complaintsRepository.addEvent({
        complaintId: complaint.id,
        eventType: "SYSTEM_EVENT",
        visibility: "PUBLIC",
        message: "Complaint submitted and is awaiting initial review.",
        status: "pending",
        updatedById: userId,
      });

      // 3. Initiate Verification workflow
      await complaintsRepository.addVerification({
        complaintId: complaint.id,
        method: "AUTO",
        status: "pending",
      });

      // 4. Trigger AI Analysis
      const analysis = await aiService.analyzeComplaint(complaint.title, complaint.description, complaint.imageUrls || []);
      await complaintsRepository.addAiAnalysis({
        complaintId: complaint.id,
        provider: analysis.provider,
        summary: analysis.summary,
        category: analysis.category,
        subcategory: analysis.subcategory,
        priority: analysis.priority,
        severity: analysis.severity,
        department: analysis.department,
        confidence: analysis.confidence,
        processingTime: analysis.processingTime,
      });

      await complaintsRepository.addEvent({
        complaintId: complaint.id,
        eventType: "AI_EVENT",
        visibility: "STAFF",
        message: `AI categorized this as ${analysis.priority} priority for ${analysis.department}.`,
      });

      // 5. Emit Notification Hook
      await eventsService.dispatch({
        type: "COMPLAINT_CREATED",
        complaintId: complaint.id,
        userId,
      });
    }

    return complaint;
  }

  async updateStatus(
    complaintId: string,
    updatedById: string,
    newStatus: ComplaintStatus,
    reason: string,
    visibility: "PUBLIC" | "STAFF" | "ADMIN" = "PUBLIC"
  ): Promise<ComplaintSelect> {
    const existing = await complaintsRepository.findByIdOrThrow(complaintId);

    // Enforce valid state transition
    validateStateTransition(existing.status as ComplaintStatus, newStatus);

    const updated = await complaintsRepository.update(complaintId, {
      status: newStatus,
    });

    await complaintsRepository.addEvent({
      complaintId,
      eventType: "STATUS_CHANGE",
      visibility,
      message: reason,
      status: newStatus,
      updatedById,
    });

    await eventsService.dispatch({
      type: "COMPLAINT_STATUS_UPDATED",
      complaintId,
      status: newStatus,
    });

    return updated!;
  }

  async assignComplaint(
    complaintId: string,
    assignedById: string,
    operatorId: string,
    departmentId: string,
    reason: string
  ) {
    const existing = await complaintsRepository.findByIdOrThrow(complaintId);
    validateStateTransition(existing.status as ComplaintStatus, "in_progress");

    // Change status
    const updated = await complaintsRepository.update(complaintId, {
      status: "in_progress",
      assignedToId: operatorId,
    });

    // Create assignment record
    await complaintsRepository.addAssignment({
      complaintId,
      assignedById,
      operatorId,
      departmentId,
      assignmentType: "MANUAL",
      assignedReason: reason,
    });

    // Add events
    await complaintsRepository.addEvent({
      complaintId,
      eventType: "SYSTEM_EVENT",
      visibility: "STAFF",
      message: `Assigned to department operator. Reason: ${reason}`,
      updatedById: assignedById,
    });
    
    await complaintsRepository.addEvent({
      complaintId,
      eventType: "STATUS_CHANGE",
      visibility: "PUBLIC",
      status: "in_progress",
      message: "Complaint is now in progress and has been assigned to an operator.",
      updatedById: assignedById,
    });

    await eventsService.dispatch({
      type: "COMPLAINT_ASSIGNED",
      complaintId,
      operatorId,
    });

    return updated;
  }

  async resolveComplaint(
    complaintId: string,
    resolvedById: string,
    resolutionNote: string
  ) {
    const updated = await this.updateStatus(complaintId, resolvedById, "resolved", resolutionNote, "PUBLIC");
    await eventsService.dispatch({
      type: "COMPLAINT_RESOLVED",
      complaintId,
    });
    return updated;
  }

  async reopenComplaint(
    complaintId: string,
    reopenedById: string,
    reason: string
  ) {
    const existing = await complaintsRepository.findByIdOrThrow(complaintId);
    
    // Business rule: only resolved or rejected complaints can be reopened
    if (existing.status !== "resolved" && existing.status !== "rejected") {
      throw new BadRequestError("Only resolved or rejected complaints can be reopened.");
    }

    return this.updateStatus(complaintId, reopenedById, "in_progress", reason, "PUBLIC");
  }

  async addComment(
    complaintId: string,
    userId: string,
    message: string,
    isInternal: boolean = false
  ) {
    await complaintsRepository.findByIdOrThrow(complaintId);
    
    const visibility = isInternal ? "STAFF" : "PUBLIC";
    const eventType = isInternal ? "INTERNAL_NOTE" : "COMMENT";

    await complaintsRepository.addEvent({
      complaintId,
      eventType,
      visibility,
      message,
      updatedById: userId,
    });

    await eventsService.dispatch({
      type: "COMPLAINT_COMMENT_ADDED",
      complaintId,
      visibility,
    });
  }

  async softDelete(complaintId: string): Promise<void> {
    await complaintsRepository.softDelete(complaintId);
  }

  async getTimeline(complaintId: string) {
    return complaintsRepository.getTimeline(complaintId);
  }
}

export const complaintsService = new ComplaintsService();
