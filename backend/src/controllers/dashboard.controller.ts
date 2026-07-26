import { Response, NextFunction } from "express";
import { AuthRequest } from "@/middlewares/auth.middleware";
import { db } from "@/db/connection";
import { complaints, complaintUpdates } from "@/db/schema";
import { eq, sql } from "drizzle-orm";

export class DashboardController {
  static async getStats(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user.id;

      const [totalRes] = await db
        .select({ count: sql<number>`count(*)` })
        .from(complaints)
        .where(eq(complaints.submittedById, userId));

      const [resolvedRes] = await db
        .select({ count: sql<number>`count(*)` })
        .from(complaints)
        .where(sql`${complaints.submittedById} = ${userId} AND ${complaints.status} = 'resolved'`);

      const [pendingRes] = await db
        .select({ count: sql<number>`count(*)` })
        .from(complaints)
        .where(sql`${complaints.submittedById} = ${userId} AND ${complaints.status} = 'pending'`);

      const recentActivity = await db
        .select({
          action: complaintUpdates.message,
          id: complaintUpdates.complaintId,
          time: complaintUpdates.createdAt,
        })
        .from(complaintUpdates)
        .innerJoin(complaints, eq(complaintUpdates.complaintId, complaints.id))
        .where(eq(complaints.submittedById, userId))
        .orderBy(sql`${complaintUpdates.createdAt} DESC`)
        .limit(5);

      const chartData = [
        { month: "Jan", complaints: 2 },
        { month: "Feb", complaints: 1 },
        { month: "Mar", complaints: 4 },
        { month: "Apr", complaints: 1 },
        { month: "May", complaints: 2 },
        { month: "Jun", complaints: 5 },
      ];

      res.json({
        stats: {
          totalComplaints: Number(totalRes?.count || 0),
          resolved: Number(resolvedRes?.count || 0),
          pending: Number(pendingRes?.count || 0),
          avgResolutionTime: "2.4 Days",
        },
        recentActivity: recentActivity.map(a => ({
          ...a,
          time: new Date(a.time).toLocaleDateString(),
        })),
        chartData,
      });
    } catch (error) {
      next(error);
    }
  }

  static async getProfile(req: AuthRequest, res: Response) {
    res.json(req.user);
  }

  static async getNotifications(req: AuthRequest, res: Response) {
    res.json({
      notifications: [
        {
          id: "n1",
          title: "Welcome to Nashik One",
          message: "Your profile has been loaded via Express.",
          read: false,
          time: "Just now",
        },
      ]
    });
  }
}
