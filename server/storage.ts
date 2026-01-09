import { type PlantIdentification, type InsertPlantIdentification, plantIdentifications, users, type User, type UpsertUser, type CareActivity, type InsertCareActivity, careActivities, type GrowthEntry, type InsertGrowthEntry, growthEntries, type JournalEntry, type InsertJournalEntry, journalEntries } from "@shared/schema";
import { db } from "./db";
import { eq, desc, and } from "drizzle-orm";

export interface IStorage {
  createPlantIdentification(plant: InsertPlantIdentification, userId: string): Promise<PlantIdentification>;
  getPlantIdentificationsByUser(userId: string): Promise<PlantIdentification[]>;
  getPlantIdentificationByIdAndUser(id: string, userId: string): Promise<PlantIdentification | undefined>;
  updatePlantIdentification(id: string, userId: string, data: Partial<InsertPlantIdentification>): Promise<PlantIdentification | undefined>;
  deletePlantIdentification(id: string, userId: string): Promise<boolean>;
  updateUser(id: string, data: Partial<UpsertUser>): Promise<User>;
  createCareActivity(activity: InsertCareActivity): Promise<CareActivity>;
  getCareActivitiesByPlant(plantId: string, userId: string): Promise<CareActivity[]>;
  getCareActivitiesByUser(userId: string): Promise<CareActivity[]>;
  deleteCareActivity(id: string, userId: string): Promise<boolean>;
  createGrowthEntry(entry: InsertGrowthEntry): Promise<GrowthEntry>;
  getGrowthEntriesByPlant(plantId: string, userId: string): Promise<GrowthEntry[]>;
  deleteGrowthEntry(id: string, userId: string): Promise<boolean>;
  createJournalEntry(entry: InsertJournalEntry): Promise<JournalEntry>;
  getJournalEntriesByPlant(plantId: string, userId: string, entryType?: string): Promise<JournalEntry[]>;
  deleteJournalEntry(id: string, userId: string): Promise<boolean>;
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

  async createCareActivity(activity: InsertCareActivity): Promise<CareActivity> {
    const [created] = await db.insert(careActivities)
      .values({
        ...activity,
        performedAt: activity.performedAt || new Date(),
      })
      .returning();
    return created;
  }

  async getCareActivitiesByPlant(plantId: string, userId: string): Promise<CareActivity[]> {
    if (!userId || !plantId) {
      return [];
    }
    return db.select().from(careActivities)
      .where(and(
        eq(careActivities.plantId, plantId),
        eq(careActivities.userId, userId)
      ))
      .orderBy(desc(careActivities.performedAt));
  }

  async deleteCareActivity(id: string, userId: string): Promise<boolean> {
    if (!userId) {
      return false;
    }
    const result = await db.delete(careActivities)
      .where(and(
        eq(careActivities.id, id),
        eq(careActivities.userId, userId)
      ))
      .returning({ id: careActivities.id });
    return result.length > 0;
  }

  async getCareActivitiesByUser(userId: string): Promise<CareActivity[]> {
    if (!userId) {
      return [];
    }
    return db.select().from(careActivities)
      .where(eq(careActivities.userId, userId))
      .orderBy(desc(careActivities.performedAt));
  }

  async createGrowthEntry(entry: InsertGrowthEntry): Promise<GrowthEntry> {
    const [created] = await db.insert(growthEntries)
      .values({
        ...entry,
        recordedAt: entry.recordedAt || new Date(),
      })
      .returning();
    return created;
  }

  async getGrowthEntriesByPlant(plantId: string, userId: string): Promise<GrowthEntry[]> {
    if (!userId || !plantId) {
      return [];
    }
    return db.select().from(growthEntries)
      .where(and(
        eq(growthEntries.plantId, plantId),
        eq(growthEntries.userId, userId)
      ))
      .orderBy(desc(growthEntries.recordedAt));
  }

  async deleteGrowthEntry(id: string, userId: string): Promise<boolean> {
    if (!userId) {
      return false;
    }
    const result = await db.delete(growthEntries)
      .where(and(
        eq(growthEntries.id, id),
        eq(growthEntries.userId, userId)
      ))
      .returning({ id: growthEntries.id });
    return result.length > 0;
  }

  async createJournalEntry(entry: InsertJournalEntry): Promise<JournalEntry> {
    const [created] = await db.insert(journalEntries)
      .values({
        ...entry,
        recordedAt: entry.recordedAt || new Date(),
      })
      .returning();
    return created;
  }

  async getJournalEntriesByPlant(plantId: string, userId: string, entryType?: string): Promise<JournalEntry[]> {
    if (!userId || !plantId) {
      return [];
    }
    const conditions = [
      eq(journalEntries.plantId, plantId),
      eq(journalEntries.userId, userId)
    ];
    if (entryType) {
      conditions.push(eq(journalEntries.entryType, entryType));
    }
    return db.select().from(journalEntries)
      .where(and(...conditions))
      .orderBy(desc(journalEntries.recordedAt));
  }

  async deleteJournalEntry(id: string, userId: string): Promise<boolean> {
    if (!userId) {
      return false;
    }
    const result = await db.delete(journalEntries)
      .where(and(
        eq(journalEntries.id, id),
        eq(journalEntries.userId, userId)
      ))
      .returning({ id: journalEntries.id });
    return result.length > 0;
  }
}

export const storage = new DatabaseStorage();
