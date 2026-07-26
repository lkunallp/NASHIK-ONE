import "server-only";
import { BaseService } from "./base.service";
import { usersRepository } from "@/server/repositories/users.repository";
import type { UserSelect, UserInsert } from "@/db/schema";
import type { UpdateProfilePayload } from "@/lib/validation/schemas";

/**
 * UsersService
 *
 * Manages citizen profile operations.
 * Sprint 3 will add avatar upload, ward change validation, and notification preferences.
 */
export class UsersService extends BaseService<UserSelect, UserInsert> {
  constructor() {
    super(usersRepository, "UsersService");
  }

  /**
   * Returns the profile for a given user ID, or null.
   */
  async getProfile(userId: string): Promise<UserSelect | null> {
    this.log.debug("getProfile", { userId });
    return usersRepository.findById(userId);
  }

  /**
   * Updates allowed profile fields for the given user.
   * Returns the updated profile or null if user not found.
   */
  async updateProfile(
    userId: string,
    payload: UpdateProfilePayload
  ): Promise<UserSelect | null> {
    this.log.info("updateProfile", { userId });
    return usersRepository.update(userId, {
      name: payload.name,
      phone: payload.phone,
      bio: payload.bio,
      ward: payload.ward,
      language: payload.language,
    });
  }
}

export const usersService = new UsersService();
