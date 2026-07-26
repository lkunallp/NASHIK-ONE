import "server-only";
import { BaseService } from "./base.service";
import { emergencyRepository } from "@/server/repositories/emergency.repository";
import type {
  EmergencyContactSelect,
  EmergencyContactInsert,
} from "@/db/schema";

/**
 * EmergencyService
 *
 * Provides emergency contact data for the emergency hub page.
 * These records are largely static — managed by admins via the admin panel.
 */
export class EmergencyService extends BaseService<
  EmergencyContactSelect,
  EmergencyContactInsert
> {
  constructor() {
    super(emergencyRepository, "EmergencyService");
  }

  async getAllActive() {
    this.log.debug("getAllActive");
    return emergencyRepository.findAll({ page: 1, limit: 50 });
  }

  async getByCategory(
    category: EmergencyContactSelect["category"]
  ): Promise<EmergencyContactSelect[]> {
    this.log.debug("getByCategory", { category });
    return emergencyRepository.findByCategory(category);
  }

  async getNational(): Promise<EmergencyContactSelect[]> {
    this.log.debug("getNational");
    return emergencyRepository.findNational();
  }
}

export const emergencyService = new EmergencyService();
