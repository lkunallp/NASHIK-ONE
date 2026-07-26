import "server-only";
import { eq, count } from "drizzle-orm";
import { BaseRepository, type PaginationOptions, type PaginatedResult } from "./base.repository";
import { users, type UserSelect, type UserInsert } from "@/db/schema";
import { db } from "@/db/connection";
import { NotFoundError } from "@/lib/utils/errors";

export class UsersRepository extends BaseRepository<UserSelect, UserInsert> {
  constructor() {
    super(db);
  }

  async findById(id: string): Promise<UserSelect | null> {
    const [user] = await this.db
      .select()
      .from(users)
      .where(eq(users.id, id))
      .limit(1);
    return user ?? null;
  }

  async findByEmail(email: string): Promise<UserSelect | null> {
    const [user] = await this.db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);
    return user ?? null;
  }

  async findAll(
    options: PaginationOptions = {}
  ): Promise<PaginatedResult<UserSelect>> {
    const { page = 1, limit = 20 } = options;
    const [rows, [{ value: total }]] = await Promise.all([
      this.db
        .select()
        .from(users)
        .limit(limit)
        .offset(this.offset(page, limit)),
      this.db.select({ value: count() }).from(users),
    ]);
    return { data: rows, total: Number(total), page, limit };
  }

  async create(data: UserInsert): Promise<UserSelect> {
    const [created] = await this.db.insert(users).values(data).returning();
    return created;
  }

  async update(
    id: string,
    data: Partial<UserInsert>
  ): Promise<UserSelect | null> {
    const [updated] = await this.db
      .update(users)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return updated ?? null;
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.db
      .delete(users)
      .where(eq(users.id, id))
      .returning({ id: users.id });
    return result.length > 0;
  }

  /** Throws NotFoundError if the user does not exist. */
  async findByIdOrThrow(id: string): Promise<UserSelect> {
    const user = await this.findById(id);
    if (!user) throw new NotFoundError("User");
    return user;
  }
}

/** Singleton instance shared across services */
export const usersRepository = new UsersRepository();
