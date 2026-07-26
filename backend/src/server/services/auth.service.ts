import "server-only";
import { createClient } from "@/lib/supabase/server";
import { usersRepository } from "@/server/repositories/users.repository";
import { createLogger } from "@/lib/utils/logger";
import { ConflictError, UnauthorizedError } from "@/lib/utils/errors";
import type { RegisterPayload, LoginPayload } from "@/lib/validation/schemas";
import type { UserSelect } from "@/db/schema";

const log = createLogger("AuthService");

/**
 * AuthService
 *
 * Handles identity lifecycle using Supabase Auth.
 * Creates/retrieves the `nashik_users` profile after Supabase Auth operations.
 *
 * Sprint 3 will add email verification, OTP login, and OAuth.
 */
export class AuthService {
  /**
   * Registers a new user via Supabase Auth and creates a profile row.
   * Throws ConflictError if the email is already taken.
   */
  async register(
    payload: RegisterPayload
  ): Promise<{ user: UserSelect }> {
    log.info("register attempt", { email: payload.email });

    const supabase = await createClient();

    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
    const { data, error } = await supabase.auth.signUp({
      email: payload.email,
      password: payload.password,
      options: {
        data: { name: payload.name },
        emailRedirectTo: `${siteUrl}/auth/callback?next=/dashboard`,
      },
    });

    if (error) {
      log.warn("signUp error", { message: error.message });
      if (error.message.toLowerCase().includes("already registered")) {
        throw new ConflictError("An account with this email already exists.");
      }
      throw new Error(error.message);
    }

    if (!data.user) {
      throw new Error("Registration failed. Please try again.");
    }

    const profile = await usersRepository.create({
      id: data.user.id,
      name: payload.name,
      email: payload.email,
      phone: payload.phone,
      ward: payload.ward,
      role: "citizen",
    });

    log.info("user registered", { userId: profile.id });
    return { user: profile };
  }

  /**
   * Signs in an existing user with email + password.
   * Throws UnauthorizedError on invalid credentials.
   */
  async login(payload: LoginPayload): Promise<{ user: UserSelect }> {
    log.info("login attempt", { email: payload.email });

    const supabase = await createClient();

    const { data, error } = await supabase.auth.signInWithPassword({
      email: payload.email,
      password: payload.password,
    });

    if (error || !data.user) {
      log.warn("login failed", { email: payload.email });
      throw new UnauthorizedError("Invalid email or password.");
    }

    const profile = await usersRepository.findById(data.user.id);
    if (!profile) {
      throw new UnauthorizedError("User profile not found.");
    }

    log.info("login success", { userId: profile.id });
    return { user: profile };
  }

  /**
   * Signs out the current user by invalidating the Supabase session.
   */
  async logout(): Promise<void> {
    log.info("logout");
    const supabase = await createClient();
    await supabase.auth.signOut();
  }

  /**
   * Sends a password reset email.
   */
  async forgotPassword(email: string): Promise<void> {
    log.info("forgot password attempt", { email });
    const supabase = await createClient();
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${siteUrl}/auth/callback?next=/reset-password`,
    });
    if (error) {
      log.warn("forgot password error", { message: error.message });
      throw new Error(error.message);
    }
  }

  /**
   * Resets the user's password using an active session.
   */
  async resetPassword(password: string): Promise<void> {
    log.info("reset password attempt");
    const supabase = await createClient();
    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      log.warn("reset password error", { message: error.message });
      throw new Error(error.message);
    }
  }
}

export const authService = new AuthService();
