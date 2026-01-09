import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import multer from "multer";
import OpenAI from "openai";
import { plantAnalysisRequestSchema, insertPlantIdentificationSchema } from "@shared/schema";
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

      const userId = req.user.claims.sub;
      const plantIdentification = await storage.createPlantIdentification({
        commonName: plantData.commonName,
        scientificName: plantData.scientificName,
        difficulty: plantData.difficulty,
        imageUrl: imageDataUrl,
        care: plantData.care,
        soil: plantData.soil,
        companions: plantData.companions,
        avoid: plantData.avoid,
      }, userId);

      res.json(plantIdentification);
    } catch (error) {
      console.error("Error analyzing plant:", error);
      res.status(500).json({ error: "Failed to analyze plant image" });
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

  const httpServer = createServer(app);

  return httpServer;
}
