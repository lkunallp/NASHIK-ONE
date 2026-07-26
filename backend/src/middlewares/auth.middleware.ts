import { Request, Response, NextFunction } from "express";
import { createClient } from "@supabase/supabase-js";
import { usersRepository } from "@/server/repositories/users.repository";
import { UnauthorizedError } from "@/lib/utils/errors";

export interface AuthRequest extends Request {
  user?: any;
}

export const requireAuth = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      throw new UnauthorizedError("Missing or invalid Bearer token");
    }

    const token = authHeader.split(" ")[1];

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    );

    const { data, error } = await supabase.auth.getUser(token);

    if (error || !data.user) {
      throw new UnauthorizedError("Invalid or expired token");
    }

    const user = await usersRepository.findById(data.user.id);
    if (!user) {
      throw new UnauthorizedError("User profile not found");
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
};
