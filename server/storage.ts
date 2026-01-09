import { type PlantIdentification, type InsertPlantIdentification, plantIdentifications, users, type User, type UpsertUser } from "@shared/schema";
import { db } from "./db";
import { eq, desc, and } from "drizzle-orm";

export interface IStorage {
  createPlantIdentification(plant: InsertPlantIdentification, userId: string): Promise<PlantIdentification>;
  getPlantIdentificationsByUser(userId: string): Promise<PlantIdentification[]>;
  getPlantIdentificationByIdAndUser(id: string, userId: string): Promise<PlantIdentification | undefined>;
  updatePlantIdentification(id: string, userId: string, data: Partial<InsertPlantIdentification>): Promise<PlantIdentification | undefined>;
  deletePlantIdentification(id: string, userId: string): Promise<boolean>;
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

  async updatePlantIdentification(id: string, userId: string, data: Partial<InsertPlantIdentification>): Promise<PlantIdentification | undefined> {
    if (!userId) {
      return undefined;
    }
    const [plant] = await db.update(plantIdentifications)
      .set(data)
      .where(and(
        eq(plantIdentifications.id, id),
        eq(plantIdentifications.userId, userId)
      ))
      .returning();
    return plant;
  }

  async deletePlantIdentification(id: string, userId: string): Promise<boolean> {
    if (!userId) {
      return false;
    }
    const result = await db.delete(plantIdentifications)
      .where(and(
        eq(plantIdentifications.id, id),
        eq(plantIdentifications.userId, userId)
      ))
      .returning({ id: plantIdentifications.id });
    return result.length > 0;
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
