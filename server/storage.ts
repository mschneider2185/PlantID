import { type PlantIdentification, type InsertPlantIdentification, plantIdentifications, users, type User, type UpsertUser } from "@shared/schema";
import { db } from "./db";
import { eq, desc, and } from "drizzle-orm";

export interface IStorage {
  createPlantIdentification(plant: InsertPlantIdentification, userId: string): Promise<PlantIdentification>;
  getPlantIdentificationsByUser(userId: string): Promise<PlantIdentification[]>;
  getPlantIdentificationByIdAndUser(id: string, userId: string): Promise<PlantIdentification | undefined>;
  updateUser(id: string, data: Partial<UpsertUser>): Promise<User>;
}

class DatabaseStorage implements IStorage {
  async createPlantIdentification(insertPlant: InsertPlantIdentification, userId: string): Promise<PlantIdentification> {
    if (!userId) {
      throw new Error("User ID is required to create plant identification");
    }
    const [plant] = await db.insert(plantIdentifications)
      .values({ ...insertPlant, userId })
      .returning();
    return plant;
  }

  async getPlantIdentificationsByUser(userId: string): Promise<PlantIdentification[]> {
    if (!userId) {
      return [];
    }
    return db.select().from(plantIdentifications)
      .where(eq(plantIdentifications.userId, userId))
      .orderBy(desc(plantIdentifications.identifiedAt));
  }

  async getPlantIdentificationByIdAndUser(id: string, userId: string): Promise<PlantIdentification | undefined> {
    if (!userId) {
      return undefined;
    }
    const [plant] = await db.select().from(plantIdentifications)
      .where(and(
        eq(plantIdentifications.id, id), 
        eq(plantIdentifications.userId, userId)
      ));
    return plant;
  }

  async updateUser(id: string, data: Partial<UpsertUser>): Promise<User> {
    const [user] = await db.update(users)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return user;
  }
}

export const storage = new DatabaseStorage();
