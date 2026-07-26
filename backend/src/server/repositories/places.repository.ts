import "server-only";
import { eq, and, count, sql } from "drizzle-orm";
import {
  BaseRepository,
  type PaginationOptions,
  type PaginatedResult,
} from "./base.repository";
import { places, type PlaceSelect, type PlaceInsert } from "@/db/schema";
import { db } from "@/db/connection";
import { NotFoundError } from "@/lib/utils/errors";

export class PlacesRepository extends BaseRepository<PlaceSelect, PlaceInsert> {
  constructor() {
    super(db);
  }

  async findById(id: string): Promise<PlaceSelect | null> {
    const [row] = await this.db
      .select()
      .from(places)
      .where(eq(places.id, id))
      .limit(1);
    return row ?? null;
  }

  async findByIdOrThrow(id: string): Promise<PlaceSelect> {
    const row = await this.findById(id);
    if (!row) throw new NotFoundError("Place");
    return row;
  }

  async findAll(
    options: PaginationOptions = {}
  ): Promise<PaginatedResult<PlaceSelect>> {
    const { page = 1, limit = 20 } = options;
    const [rows, [{ value: total }]] = await Promise.all([
      this.db
        .select()
        .from(places)
        .where(eq(places.isActive, true))
        .orderBy(sql`${places.isFeatured} desc, ${places.name} asc`)
        .limit(limit)
        .offset(this.offset(page, limit)),
      this.db
        .select({ value: count() })
        .from(places)
        .where(eq(places.isActive, true)),
    ]);
    return { data: rows, total: Number(total), page, limit };
  }

  async findByCategory(
    category: PlaceSelect["category"],
    options: PaginationOptions = {}
  ): Promise<PaginatedResult<PlaceSelect>> {
    const { page = 1, limit = 20 } = options;
    const where = and(
      eq(places.category, category),
      eq(places.isActive, true)
    );
    const [rows, [{ value: total }]] = await Promise.all([
      this.db
        .select()
        .from(places)
        .where(where)
        .orderBy(sql`${places.rating} desc nulls last`)
        .limit(limit)
        .offset(this.offset(page, limit)),
      this.db.select({ value: count() }).from(places).where(where),
    ]);
    return { data: rows, total: Number(total), page, limit };
  }

  async findFeatured(): Promise<PlaceSelect[]> {
    return this.db
      .select()
      .from(places)
      .where(and(eq(places.isFeatured, true), eq(places.isActive, true)))
      .orderBy(sql`${places.rating} desc nulls last`)
      .limit(10);
  }

  async create(data: PlaceInsert): Promise<PlaceSelect> {
    const [created] = await this.db.insert(places).values(data).returning();
    return created;
  }

  async update(
    id: string,
    data: Partial<PlaceInsert>
  ): Promise<PlaceSelect | null> {
    const [updated] = await this.db
      .update(places)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(places.id, id))
      .returning();
    return updated ?? null;
  }

  async delete(id: string): Promise<boolean> {
    // Soft delete — set isActive = false
    const [updated] = await this.db
      .update(places)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(places.id, id))
      .returning({ id: places.id });
    return !!updated;
  }
}

export const placesRepository = new PlacesRepository();
