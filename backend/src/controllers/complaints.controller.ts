import { Response, NextFunction } from "express";
import { AuthRequest } from "@/middlewares/auth.middleware";
import { complaintsService } from "@/server/services/complaints.service";
import { complaintSchema } from "@/lib/validation/schemas";

export class ComplaintsController {
  static async list(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const page = parseInt(req.query.page as string || "1", 10);
      const limit = parseInt(req.query.limit as string || "20", 10);
      const status = req.query.status as any;

      const query: any = { page, limit, status };
      
      if (req.user.role === "citizen") {
        query.userId = req.user.id;
      }

      const result = await complaintsService.list(query);
      res.json(result);
    } catch (error) {
      next(error);
    }
  }

  static async create(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      // Re-use the Zod schema used in the service/app originally
      const payload = complaintSchema.parse(req.body);
      
      const complaint = await complaintsService.create(req.user.id, {
        title: payload.title,
        description: payload.description,
        category: payload.category as any,
        subCategory: payload.subCategory,
        ward: payload.ward,
        address: payload.address,
        lat: payload.lat,
        lng: payload.lng,
        imageUrls: payload.imageUrls || [],
        isDraft: payload.isDraft ?? false,
      });

      res.status(201).json(complaint);
    } catch (error) {
      next(error);
    }
  }

  static async getById(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const id = req.params.id;
      const complaint = await complaintsService.getById(id);
      
      if (!complaint) {
        return res.status(404).json({ error: "Complaint not found" });
      }

      if (req.user.role === "citizen" && complaint.submittedById !== req.user.id) {
        return res.status(403).json({ error: "Forbidden" });
      }

      const timeline = await complaintsService.getTimeline(id);
      res.json({ complaint, timeline });
    } catch (error) {
      next(error);
    }
  }
}
