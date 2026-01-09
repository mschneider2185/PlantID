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

export const journalEntryTypes = ["environment_change", "health_issue", "treatment", "observation"] as const;
export type JournalEntryType = typeof journalEntryTypes[number];

export const journalEntries = pgTable("journal_entries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  plantId: varchar("plant_id").notNull().references(() => plantIdentifications.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull(),
  entryType: text("entry_type").notNull(),
  title: text("title"),
  notes: text("notes"),
  imageUrl: text("image_url"),
  details: jsonb("details"),
  recordedAt: timestamp("recorded_at").notNull().defaultNow(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

const environmentDetailsSchema = z.object({
  location: z.string().optional(),
  lightLevel: z.enum(["low", "medium", "bright", "direct"]).optional(),
  temperatureNotes: z.string().optional(),
  humidityNotes: z.string().optional(),
});

const healthIssueDetailsSchema = z.object({
  symptom: z.string().optional(),
  severity: z.enum(["mild", "moderate", "severe"]).optional(),
  status: z.enum(["active", "monitoring", "resolved"]).optional(),
  suspectedCause: z.string().optional(),
});

const treatmentDetailsSchema = z.object({
  treatmentType: z.string().optional(),
  productUsed: z.string().optional(),
  linkedIssueId: z.string().optional(),
  outcomeStatus: z.enum(["pending", "improved", "no_change", "worsened"]).optional(),
});

const observationDetailsSchema = z.object({
  mood: z.enum(["thriving", "stable", "struggling"]).optional(),
  tags: z.array(z.string()).optional(),
});

export const journalDetailsSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("environment_change"), ...environmentDetailsSchema.shape }),
  z.object({ type: z.literal("health_issue"), ...healthIssueDetailsSchema.shape }),
  z.object({ type: z.literal("treatment"), ...treatmentDetailsSchema.shape }),
  z.object({ type: z.literal("observation"), ...observationDetailsSchema.shape }),
]);

export const insertJournalEntrySchema = createInsertSchema(journalEntries).omit({
  id: true,
  createdAt: true,
}).extend({
  entryType: z.enum(journalEntryTypes),
  details: journalDetailsSchema.optional(),
  recordedAt: z.union([z.date(), z.string().datetime()]).optional().transform((val) => 
    val ? (typeof val === 'string' ? new Date(val) : val) : undefined
  ),
});

export type InsertJournalEntry = z.infer<typeof insertJournalEntrySchema>;
export type JournalEntry = typeof journalEntries.$inferSelect;
