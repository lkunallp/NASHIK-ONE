import "server-only";
import { BaseService } from "./base.service";
import { placesRepository } from "@/server/repositories/places.repository";
import type { PlaceSelect, PlaceInsert } from "@/db/schema";
import type { PaginationOptions, PaginatedResult } from "@/server/repositories/base.repository";

/**
 * PlacesService
 *
 * Tourism attractions and civic amenity discovery.
 * Sprint 3 will add geolocation search and AI-powered recommendations.
 */
export class PlacesService extends BaseService<PlaceSelect, PlaceInsert> {
  constructor() {
    super(placesRepository, "PlacesService");
  }

  async listByCategory(
    category: PlaceSelect["category"],
    options?: PaginationOptions
  ): Promise<PaginatedResult<PlaceSelect>> {
    this.log.debug("listByCategory", { category });
    return placesRepository.findByCategory(category, options);
  }

  async getFeatured(): Promise<PlaceSelect[]> {
    this.log.debug("getFeatured");
    return placesRepository.findFeatured();
  }

  async getById(id: string): Promise<PlaceSelect | null> {
    return placesRepository.findById(id);
  }
}

export const placesService = new PlacesService();
