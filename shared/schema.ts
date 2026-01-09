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
  description: text("description"),
  healthAssessment: text("health_assessment"),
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

export const plantUpdateSchema = z.object({
  commonName: z.string().min(1, "Common name is required").optional(),
  scientificName: z.string().min(1, "Scientific name is required").optional(),
}).refine(
  (data) => data.commonName || data.scientificName,
  { message: "At least one field must be provided" }
);

export type PlantUpdate = z.infer<typeof plantUpdateSchema>;

export const activityTypes = ["watering", "fertilizing", "repotting", "pruning", "pest_treatment"] as const;
export type ActivityType = typeof activityTypes[number];

export const careActivities = pgTable("care_activities", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  plantId: varchar("plant_id").notNull().references(() => plantIdentifications.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull(),
  activityType: text("activity_type").notNull(),
  notes: text("notes"),
  details: jsonb("details"),
  performedAt: timestamp("performed_at").notNull().defaultNow(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertCareActivitySchema = createInsertSchema(careActivities).omit({
  id: true,
  createdAt: true,
}).extend({
  activityType: z.enum(activityTypes),
  performedAt: z.union([z.date(), z.string().datetime()]).optional().transform((val) => 
    val ? (typeof val === 'string' ? new Date(val) : val) : undefined
  ),
});

export type InsertCareActivity = z.infer<typeof insertCareActivitySchema>;
export type CareActivity = typeof careActivities.$inferSelect;

export const growthEntries = pgTable("growth_entries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  plantId: varchar("plant_id").notNull().references(() => plantIdentifications.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull(),
  imageUrl: text("image_url"),
  heightCm: text("height_cm"),
  spreadCm: text("spread_cm"),
  leafCount: text("leaf_count"),
  notes: text("notes"),
  recordedAt: timestamp("recorded_at").notNull().defaultNow(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertGrowthEntrySchema = createInsertSchema(growthEntries).omit({
  id: true,
  createdAt: true,
}).extend({
  recordedAt: z.union([z.date(), z.string().datetime()]).optional().transform((val) => 
    val ? (typeof val === 'string' ? new Date(val) : val) : undefined
  ),
});

export type InsertGrowthEntry = z.infer<typeof insertGrowthEntrySchema>;
export type GrowthEntry = typeof growthEntries.$inferSelect;
