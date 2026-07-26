import "server-only";
import { eq, count } from "drizzle-orm";
import {
  BaseRepository,
  type PaginationOptions,
  type PaginatedResult,
} from "./base.repository";
import {
  emergencyContacts,
  type EmergencyContactSelect,
  type EmergencyContactInsert,
} from "@/db/schema";
import { db } from "@/db/connection";
import { NotFoundError } from "@/lib/utils/errors";

export class EmergencyRepository extends BaseRepository<
  EmergencyContactSelect,
  EmergencyContactInsert
> {
  constructor() {
    super(db);
  }

  async findById(id: string): Promise<EmergencyContactSelect | null> {
    const [row] = await this.db
      .select()
      .from(emergencyContacts)
      .where(eq(emergencyContacts.id, id))
      .limit(1);
    return row ?? null;
  }

  async findByIdOrThrow(id: string): Promise<EmergencyContactSelect> {
    const row = await this.findById(id);
    if (!row) throw new NotFoundError("Emergency contact");
    return row;
  }

  async findAll(
    options: PaginationOptions = {}
  ): Promise<PaginatedResult<EmergencyContactSelect>> {
    const { page = 1, limit = 50 } = options;
    const [rows, [{ value: total }]] = await Promise.all([
      this.db
        .select()
        .from(emergencyContacts)
        .where(eq(emergencyContacts.isActive, true))
        .orderBy(emergencyContacts.displayOrder)
        .limit(limit)
        .offset(this.offset(page, limit)),
      this.db
        .select({ value: count() })
        .from(emergencyContacts)
        .where(eq(emergencyContacts.isActive, true)),
    ]);
    return { data: rows, total: Number(total), page, limit };
  }

  async findByCategory(
    category: EmergencyContactSelect["category"]
  ): Promise<EmergencyContactSelect[]> {
    return this.db
      .select()
      .from(emergencyContacts)
      .where(eq(emergencyContacts.category, category))
      .orderBy(emergencyContacts.displayOrder);
  }

  async findNational(): Promise<EmergencyContactSelect[]> {
    return this.db
      .select()
      .from(emergencyContacts)
      .where(eq(emergencyContacts.isNational, true))
      .orderBy(emergencyContacts.displayOrder);
  }

  async create(
    data: EmergencyContactInsert
  ): Promise<EmergencyContactSelect> {
    const [created] = await this.db
      .insert(emergencyContacts)
      .values(data)
      .returning();
    return created;
  }

  async update(
    id: string,
    data: Partial<EmergencyContactInsert>
  ): Promise<EmergencyContactSelect | null> {
    const [updated] = await this.db
      .update(emergencyContacts)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(emergencyContacts.id, id))
      .returning();
    return updated ?? null;
  }

  async delete(id: string): Promise<boolean> {
    const [updated] = await this.db
      .update(emergencyContacts)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(emergencyContacts.id, id))
      .returning({ id: emergencyContacts.id });
    return !!updated;
  }
}

export const emergencyRepository = new EmergencyRepository();
