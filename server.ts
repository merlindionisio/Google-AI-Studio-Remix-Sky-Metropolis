/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { GoogleGenAI, Type } from "@google/genai";
import { BuildingType } from "./types.js";
import { BUILDINGS } from "./constants.js";

const app = express();
const PORT = 3000;

app.use(express.json());

// --- Gemini Setup (Lazy) ---
let aiInstance: GoogleGenAI | null = null;
const getAI = () => {
  if (!aiInstance) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is required");
    }
    aiInstance = new GoogleGenAI({ apiKey });
  }
  return aiInstance;
};

const modelId = 'gemini-3-flash-preview';

// --- Schemas ---
const goalSchema = {
  type: Type.OBJECT,
  properties: {
    description: { type: Type.STRING },
    targetType: { type: Type.STRING, enum: ['population', 'money', 'building_count'] },
    targetValue: { type: Type.INTEGER },
    buildingType: { type: Type.STRING, enum: [BuildingType.Residential, BuildingType.Commercial, BuildingType.Industrial, BuildingType.Park, BuildingType.Road] },
    reward: { type: Type.INTEGER },
  },
  required: ['description', 'targetType', 'targetValue', 'reward'],
};

const newsSchema = {
  type: Type.OBJECT,
  properties: {
    text: { type: Type.STRING },
    type: { type: Type.STRING, enum: ['positive', 'negative', 'neutral'] },
  },
  required: ['text', 'type'],
};

// --- API Routes ---

app.post("/api/goal", async (req, res) => {
  try {
    const { stats, counts } = req.body;
    const ai = getAI();

    const context = `
      Current City Stats:
      Day: ${stats.day}
      Money: $${stats.money}
      Population: ${stats.population}
      Buildings: ${JSON.stringify(counts)}
    `;
    const prompt = `You are the AI City Advisor. Generate a challenging but achievable objective for the player. Return JSON.`;

    const response = await ai.models.generateContent({
        model: modelId,
        contents: `${context}\n${prompt}`,
        config: {
            responseMimeType: "application/json",
            responseSchema: goalSchema,
            temperature: 0.7,
        }
    });

    res.json(JSON.parse(response.text!));
  } catch (error: any) {
    console.error("Error generating goal:", error);
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/news", async (req, res) => {
  try {
    const { stats, recentAction } = req.body;
    const ai = getAI();

    const context = `City Stats - Pop: ${stats.population}, Money: ${stats.money}, Day: ${stats.day}. ${recentAction ? `Recent Action: ${recentAction}` : ''}`;
    const prompt = "Generate a very short, isometric-sim-city style news headline. Can be funny, cynical, or celebratory.";

    const response = await ai.models.generateContent({
        model: modelId,
        contents: `${context}\n${prompt}`,
        config: {
            responseMimeType: "application/json",
            responseSchema: newsSchema,
            temperature: 1.1,
        }
    });

    res.json(JSON.parse(response.text!));
  } catch (error: any) {
    console.error("Error generating news:", error);
    res.status(500).json({ error: error.message });
  }
});

// --- Vite Middleware ---

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
