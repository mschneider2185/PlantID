import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export * from "./models/auth";

export const plantIdentifications = pgTable("plant_identifications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id"),
  commonName: text("common_name").notNull(),
  scientificName: text("scientific_name").notNull(),
  difficulty: text("difficulty").notNull(),
  imageUrl: text("image_url").notNull(),
  care: jsonb("care").notNull(),
  soil: jsonb("soil").notNull(),
  companions: jsonb("companions").notNull(),
  avoid: jsonb("avoid").notNull(),
  identifiedAt: timestamp("identified_at").notNull().defaultNow(),
});

export const insertPlantIdentificationSchema = createInsertSchema(plantIdentifications).omit({
  id: true,
  userId: true,
  identifiedAt: true,
});

export type InsertPlantIdentification = z.infer<typeof insertPlantIdentificationSchema>;
export type PlantIdentification = typeof plantIdentifications.$inferSelect;

export const plantAnalysisRequestSchema = z.object({
  imageBase64: z.string(),
});

export type PlantAnalysisRequest = z.infer<typeof plantAnalysisRequestSchema>;
