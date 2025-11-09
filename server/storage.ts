import { type PlantIdentification, type InsertPlantIdentification } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  createPlantIdentification(plant: InsertPlantIdentification): Promise<PlantIdentification>;
  getAllPlantIdentifications(): Promise<PlantIdentification[]>;
  getPlantIdentification(id: string): Promise<PlantIdentification | undefined>;
}

export class MemStorage implements IStorage {
  private plants: Map<string, PlantIdentification>;

  constructor() {
    this.plants = new Map();
  }

  async createPlantIdentification(insertPlant: InsertPlantIdentification): Promise<PlantIdentification> {
    const id = randomUUID();
    const plant: PlantIdentification = {
      ...insertPlant,
      id,
      identifiedAt: new Date(),
    };
    this.plants.set(id, plant);
    return plant;
  }

  async getAllPlantIdentifications(): Promise<PlantIdentification[]> {
    return Array.from(this.plants.values()).sort(
      (a, b) => b.identifiedAt.getTime() - a.identifiedAt.getTime()
    );
  }

  async getPlantIdentification(id: string): Promise<PlantIdentification | undefined> {
    return this.plants.get(id);
  }
}

export const storage = new MemStorage();
