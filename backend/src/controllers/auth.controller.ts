import { Request, Response, NextFunction } from "express";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { usersRepository } from "@/server/repositories/users.repository";
import { createAdminClient } from "@/lib/supabase/admin";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
});

export class AuthController {
  static async login(req: Request, res: Response, next: NextFunction) {
    try {
      const payload = loginSchema.parse(req.body);

      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        { auth: { persistSession: false, autoRefreshToken: false } }
      );

      const { data, error } = await supabase.auth.signInWithPassword({
        email: payload.email,
        password: payload.password,
      });

      if (error || !data.session) {
        return res.status(401).json({ error: error?.message || "Login failed" });
      }

      const user = await usersRepository.findById(data.user.id);

      res.json({
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
        user,
      });
    } catch (error) {
      next(error);
    }
  }

  static async register(req: Request, res: Response, next: NextFunction) {
    try {
      const payload = registerSchema.parse(req.body);
      const supabaseAdmin = createAdminClient();
      
      const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
        email: payload.email,
        password: payload.password,
        email_confirm: true,
      });

      if (authError || !authData.user) {
        return res.status(400).json({ error: authError?.message || "Registration failed" });
      }

      const user = await usersRepository.create({
        id: authData.user.id,
        email: payload.email,
        fullName: payload.name,
        role: "citizen",
      });

      const supabaseClient = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        { auth: { persistSession: false, autoRefreshToken: false } }
      );
      
      const { data: signInData, error: signInError } = await supabaseClient.auth.signInWithPassword({
        email: payload.email,
        password: payload.password,
      });
      
      if (signInError || !signInData.session) {
        return res.status(500).json({ error: "Registered, but failed to log in." });
      }

      res.json({
        access_token: signInData.session.access_token,
        refresh_token: signInData.session.refresh_token,
        user,
      });
    } catch (error) {
      next(error);
    }
  }

  static async refresh(req: Request, res: Response, next: NextFunction) {
    try {
      const { refresh_token } = req.body;
      if (!refresh_token) {
        return res.status(400).json({ error: "refresh_token is required" });
      }

      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        { auth: { persistSession: false, autoRefreshToken: false } }
      );

      const { data, error } = await supabase.auth.refreshSession({ refresh_token });

      if (error || !data.session) {
        return res.status(401).json({ error: error?.message || "Failed to refresh token" });
      }

      res.json({
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
      });
    } catch (error) {
      next(error);
    }
  }
}
