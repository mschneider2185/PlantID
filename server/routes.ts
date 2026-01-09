import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import multer from "multer";
import OpenAI from "openai";
import { plantAnalysisRequestSchema, insertPlantIdentificationSchema, plantUpdateSchema, insertCareActivitySchema, insertGrowthEntrySchema, insertJournalEntrySchema } from "@shared/schema";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";

const upload = multer({ storage: multer.memoryStorage() });
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function registerRoutes(app: Express): Promise<Server> {
  await setupAuth(app);
  registerAuthRoutes(app);
  app.post("/api/analyze-plant", isAuthenticated, upload.single("image"), async (req: any, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No image file provided" });
      }

      const base64Image = req.file.buffer.toString("base64");
      const imageDataUrl = `data:${req.file.mimetype};base64,${base64Image}`;

      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: `Analyze this plant image and provide detailed information in the following JSON format:
{
  "commonName": "Common plant name",
  "scientificName": "Scientific name (genus species)",
  "description": "A detailed 2-3 sentence paragraph describing the plant's appearance, origin, growth habits, and any notable characteristics. Include information about leaf size, color, texture, and what makes this plant special for home or garden.",
  "healthAssessment": "A 1-2 sentence assessment of the plant's current health based on visible signs in the photo. Note leaf color, signs of stress, pests, disease, or overall vigor. Be encouraging but honest about any concerns.",
  "difficulty": "easy" | "moderate" | "challenging",
  "care": {
    "watering": "Description of watering needs",
    "sunlight": "Description of light requirements",
    "temperature": "Temperature range in °F and °C",
    "humidity": "Humidity percentage or description"
  },
  "soil": {
    "type": "Description of ideal soil type",
    "ph": "pH range (e.g., 5.5-7.0)",
    "components": ["List", "of", "soil", "components"]
  },
  "companions": [
    {"name": "Companion plant 1"},
    {"name": "Companion plant 2"}
  ],
  "avoid": [
    {"name": "Plant to avoid 1"},
    {"name": "Plant to avoid 2"}
  ]
}

Provide accurate, helpful information for plant care. If you cannot identify the plant with confidence, make your best educated guess based on visible characteristics.`,
              },
              {
                type: "image_url",
                image_url: {
                  url: imageDataUrl,
                },
              },
            ],
          },
        ],
        max_tokens: 1500,
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        return res.status(500).json({ error: "Failed to get response from AI" });
      }

      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        return res.status(500).json({ error: "Failed to parse AI response" });
      }

      const plantData = JSON.parse(jsonMatch[0]);

      // Return analysis without saving - user must confirm before adding to collection
      res.json({
        commonName: plantData.commonName,
        scientificName: plantData.scientificName,
        description: plantData.description || null,
        healthAssessment: plantData.healthAssessment || null,
        difficulty: plantData.difficulty,
        imageUrl: imageDataUrl,
        care: plantData.care,
        soil: plantData.soil,
        companions: plantData.companions,
        avoid: plantData.avoid,
      });
    } catch (error) {
      console.error("Error analyzing plant:", error);
      res.status(500).json({ error: "Failed to analyze plant image" });
    }
  });

  // Save verified plant to collection
  app.post("/api/plants", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const parsed = insertPlantIdentificationSchema.safeParse(req.body);
      
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid plant data", details: parsed.error.errors });
      }
      
      const plantIdentification = await storage.createPlantIdentification(parsed.data, userId);
      res.json(plantIdentification);
    } catch (error) {
      console.error("Error saving plant:", error);
      res.status(500).json({ error: "Failed to save plant to collection" });
    }
  });

  // Lookup plant by name (for manual entry)
  app.post("/api/lookup-plant", isAuthenticated, async (req: any, res) => {
    try {
      const { plantName } = req.body;
      
      if (!plantName || plantName.trim().length === 0) {
        return res.status(400).json({ error: "Plant name is required" });
      }

      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          {
            role: "user",
            content: `Provide detailed care information for the plant "${plantName}" in the following JSON format:
{
  "commonName": "Common plant name",
  "scientificName": "Scientific name (genus species)",
  "description": "A detailed 2-3 sentence paragraph describing the plant's appearance, origin, growth habits, and any notable characteristics. Include information about leaf size, color, texture, and what makes this plant special for home or garden.",
  "difficulty": "easy" | "moderate" | "challenging",
  "care": {
    "watering": "Description of watering needs",
    "sunlight": "Description of light requirements",
    "temperature": "Temperature range in °F and °C",
    "humidity": "Humidity percentage or description"
  },
  "soil": {
    "type": "Description of ideal soil type",
    "ph": "pH range (e.g., 5.5-7.0)",
    "components": ["List", "of", "soil", "components"]
  },
  "companions": [
    {"name": "Companion plant 1"},
    {"name": "Companion plant 2"}
  ],
  "avoid": [
    {"name": "Plant to avoid 1"},
    {"name": "Plant to avoid 2"}
  ]
}

If the plant name is not recognized, make your best guess for a plant with a similar name. Provide accurate, helpful information for plant care.`,
          },
        ],
        max_tokens: 1500,
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        return res.status(500).json({ error: "Failed to get response from AI" });
      }

      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        return res.status(500).json({ error: "Failed to parse AI response" });
      }

      const plantData = JSON.parse(jsonMatch[0]);
      res.json(plantData);
    } catch (error) {
      console.error("Error looking up plant:", error);
      res.status(500).json({ error: "Failed to lookup plant information" });
    }
  });

  app.get("/api/plants", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const plants = await storage.getPlantIdentificationsByUser(userId);
      res.json(plants);
    } catch (error) {
      console.error("Error fetching plants:", error);
      res.status(500).json({ error: "Failed to fetch plant identifications" });
    }
  });
  
  app.patch("/api/auth/user", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { firstName, lastName } = req.body;
      const user = await storage.updateUser(userId, { firstName, lastName });
      res.json(user);
    } catch (error) {
      console.error("Error updating user:", error);
      res.status(500).json({ message: "Failed to update user" });
    }
  });

  app.get("/api/plants/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const plant = await storage.getPlantIdentificationByIdAndUser(req.params.id, userId);
      if (!plant) {
        return res.status(404).json({ error: "Plant not found" });
      }
      res.json(plant);
    } catch (error) {
      console.error("Error fetching plant:", error);
      res.status(500).json({ error: "Failed to fetch plant" });
    }
  });

  app.patch("/api/plants/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const parsed = plantUpdateSchema.safeParse(req.body);
      
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid update data", details: parsed.error.errors });
      }
      
      const plant = await storage.updatePlantIdentification(req.params.id, userId, parsed.data);
      if (!plant) {
        return res.status(404).json({ error: "Plant not found" });
      }
      res.json(plant);
    } catch (error) {
      console.error("Error updating plant:", error);
      res.status(500).json({ error: "Failed to update plant" });
    }
  });

  app.delete("/api/plants/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const deleted = await storage.deletePlantIdentification(req.params.id, userId);
      if (!deleted) {
        return res.status(404).json({ error: "Plant not found" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting plant:", error);
      res.status(500).json({ error: "Failed to delete plant" });
    }
  });

  app.get("/api/plants/:id/care-activities", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const plantId = req.params.id;
      const plant = await storage.getPlantIdentificationByIdAndUser(plantId, userId);
      if (!plant) {
        return res.status(404).json({ error: "Plant not found" });
      }
      const activities = await storage.getCareActivitiesByPlant(plantId, userId);
      res.json(activities);
    } catch (error) {
      console.error("Error fetching care activities:", error);
      res.status(500).json({ error: "Failed to fetch care activities" });
    }
  });

  app.post("/api/plants/:id/care-activities", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const plantId = req.params.id;
      const plant = await storage.getPlantIdentificationByIdAndUser(plantId, userId);
      if (!plant) {
        return res.status(404).json({ error: "Plant not found" });
      }
      const parsed = insertCareActivitySchema.safeParse({
        ...req.body,
        plantId,
        userId,
      });
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid activity data", details: parsed.error.errors });
      }
      const activity = await storage.createCareActivity(parsed.data);
      res.json(activity);
    } catch (error) {
      console.error("Error creating care activity:", error);
      res.status(500).json({ error: "Failed to create care activity" });
    }
  });

  app.delete("/api/care-activities/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const deleted = await storage.deleteCareActivity(req.params.id, userId);
      if (!deleted) {
        return res.status(404).json({ error: "Activity not found" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting care activity:", error);
      res.status(500).json({ error: "Failed to delete care activity" });
    }
  });

  app.get("/api/plants/:id/growth-entries", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const plantId = req.params.id;
      const plant = await storage.getPlantIdentificationByIdAndUser(plantId, userId);
      if (!plant) {
        return res.status(404).json({ error: "Plant not found" });
      }
      const entries = await storage.getGrowthEntriesByPlant(plantId, userId);
      res.json(entries);
    } catch (error) {
      console.error("Error fetching growth entries:", error);
      res.status(500).json({ error: "Failed to fetch growth entries" });
    }
  });

  app.post("/api/plants/:id/growth-entries", isAuthenticated, upload.single("image"), async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const plantId = req.params.id;
      const plant = await storage.getPlantIdentificationByIdAndUser(plantId, userId);
      if (!plant) {
        return res.status(404).json({ error: "Plant not found" });
      }

      let imageUrl: string | undefined;
      if (req.file) {
        const base64Image = req.file.buffer.toString("base64");
        imageUrl = `data:${req.file.mimetype};base64,${base64Image}`;
      }

      const parsed = insertGrowthEntrySchema.safeParse({
        ...req.body,
        plantId,
        userId,
        imageUrl,
      });
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid growth entry data", details: parsed.error.errors });
      }
      const entry = await storage.createGrowthEntry(parsed.data);
      res.json(entry);
    } catch (error) {
      console.error("Error creating growth entry:", error);
      res.status(500).json({ error: "Failed to create growth entry" });
    }
  });

  app.delete("/api/growth-entries/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const deleted = await storage.deleteGrowthEntry(req.params.id, userId);
      if (!deleted) {
        return res.status(404).json({ error: "Growth entry not found" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting growth entry:", error);
      res.status(500).json({ error: "Failed to delete growth entry" });
    }
  });

  app.get("/api/plants/:id/journal", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const plantId = req.params.id;
      const entryType = req.query.type as string | undefined;
      const plant = await storage.getPlantIdentificationByIdAndUser(plantId, userId);
      if (!plant) {
        return res.status(404).json({ error: "Plant not found" });
      }
      const entries = await storage.getJournalEntriesByPlant(plantId, userId, entryType);
      res.json(entries);
    } catch (error) {
      console.error("Error fetching journal entries:", error);
      res.status(500).json({ error: "Failed to fetch journal entries" });
    }
  });

  app.post("/api/plants/:id/journal", isAuthenticated, upload.single("image"), async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const plantId = req.params.id;
      const plant = await storage.getPlantIdentificationByIdAndUser(plantId, userId);
      if (!plant) {
        return res.status(404).json({ error: "Plant not found" });
      }

      let imageUrl: string | undefined;
      if (req.file) {
        const base64Image = req.file.buffer.toString("base64");
        imageUrl = `data:${req.file.mimetype};base64,${base64Image}`;
      }

      let details;
      if (req.body.details) {
        try {
          details = typeof req.body.details === 'string' ? JSON.parse(req.body.details) : req.body.details;
        } catch {
          details = undefined;
        }
      }

      const parsed = insertJournalEntrySchema.safeParse({
        ...req.body,
        plantId,
        userId,
        imageUrl,
        details,
      });
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid journal entry data", details: parsed.error.errors });
      }
      const entry = await storage.createJournalEntry(parsed.data);
      res.json(entry);
    } catch (error) {
      console.error("Error creating journal entry:", error);
      res.status(500).json({ error: "Failed to create journal entry" });
    }
  });

  app.delete("/api/journal/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const deleted = await storage.deleteJournalEntry(req.params.id, userId);
      if (!deleted) {
        return res.status(404).json({ error: "Journal entry not found" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting journal entry:", error);
      res.status(500).json({ error: "Failed to delete journal entry" });
    }
  });

  app.get("/api/dashboard/stats", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const plants = await storage.getPlantIdentificationsByUser(userId);
      const activities = await storage.getCareActivitiesByUser(userId);
      
      const now = new Date();
      const plantStats = plants.map(plant => {
        const plantActivities = activities
          .filter(a => a.plantId === plant.id)
          .sort((a, b) => new Date(b.performedAt).getTime() - new Date(a.performedAt).getTime());
        
        const lastWatering = plantActivities.find(a => a.activityType === 'watering');
        const lastFertilizing = plantActivities.find(a => a.activityType === 'fertilizing');
        const lastRepotting = plantActivities.find(a => a.activityType === 'repotting');
        
        const daysSinceWatering = lastWatering 
          ? Math.floor((now.getTime() - new Date(lastWatering.performedAt).getTime()) / (1000 * 60 * 60 * 24))
          : null;
        const daysSinceFertilizing = lastFertilizing
          ? Math.floor((now.getTime() - new Date(lastFertilizing.performedAt).getTime()) / (1000 * 60 * 60 * 24))
          : null;
        
        const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        const recentActivities = plantActivities.filter(a => new Date(a.performedAt) > thirtyDaysAgo);
        
        return {
          id: plant.id,
          commonName: plant.commonName,
          scientificName: plant.scientificName,
          imageUrl: plant.imageUrl,
          difficulty: plant.difficulty,
          daysSinceWatering,
          daysSinceFertilizing,
          lastRepottingDate: lastRepotting ? lastRepotting.performedAt : null,
          activitiesThisMonth: recentActivities.length,
          totalActivities: plantActivities.length,
        };
      });
      
      const totalWaterings = activities.filter(a => a.activityType === 'watering').length;
      const totalFertilizings = activities.filter(a => a.activityType === 'fertilizing').length;
      const plantsNeedingWater = plantStats.filter(p => p.daysSinceWatering === null || p.daysSinceWatering >= 7).length;
      
      res.json({
        plants: plantStats,
        summary: {
          totalPlants: plants.length,
          totalActivities: activities.length,
          totalWaterings,
          totalFertilizings,
          plantsNeedingWater,
        }
      });
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
      res.status(500).json({ error: "Failed to fetch dashboard stats" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
