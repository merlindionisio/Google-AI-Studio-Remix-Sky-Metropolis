/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import { AIGoal, CityStats, Grid, NewsItem } from "../types";

// --- Goal Generation ---

export const generateCityGoal = async (stats: CityStats, grid: Grid): Promise<AIGoal | null> => {
  // Count buildings
  const counts: Record<string, number> = {};
  grid.flat().forEach(tile => {
    counts[tile.buildingType] = (counts[tile.buildingType] || 0) + 1;
  });

  try {
    const response = await fetch("/api/goal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stats, counts })
    });

    if (response.ok) {
      const goalData = await response.json();
      return { ...goalData, completed: false };
    }
  } catch (error: any) {
    console.error("Error generating goal:", error);
  }
  return null;
};

// --- News Feed Generation ---

export const generateNewsEvent = async (stats: CityStats, recentAction: string | null): Promise<NewsItem | null> => {
  try {
    const response = await fetch("/api/news", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stats, recentAction })
    });

    if (response.ok) {
      const data = await response.json();
      return {
        id: Date.now().toString() + Math.random(),
        text: data.text,
        type: data.type,
      };
    }
  } catch (error: any) {
    console.error("Error generating news:", error);
  }
  return null;
};
