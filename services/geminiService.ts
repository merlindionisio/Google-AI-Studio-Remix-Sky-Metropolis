/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import { AIGoal, BuildingType, CityStats, Grid, NewsItem } from "../types";

// --- Local Advisory Logic ---

const ADVISOR_TIPS = [
  "Building roads is the backbone of your city. Without them, traffic can't flow!",
  "Parks increase citizen happiness and provide a small population boost.",
  "Keep your treasury positive. Demolition costs money too!",
  "Residential areas need jobs. Balance houses with shops and factories.",
  "Industrial areas generate the most income but aren't very pretty.",
  "Shops (Commercial) provide a steady income stream for your treasury.",
  "The City Advisor provides rewards for reaching specific milestones.",
  "You can click and drag to orbit the city and see it from different angles.",
  "Your population is capped by the number of residential buildings you have.",
  "People will leave your city if there are no places for them to live!",
  "💡 Trick: Group industrial buildings together away from houses to maximize efficiency.",
  "💡 Trick: Use parks as 'buffer zones' between factories and residences.",
  "💡 Trick: Long straight roads are cheaper than complex intersections.",
  "Guide: Focus on Residential growth first to unlock more tax revenue from Shops.",
  "Guide: Factories are expensive to build but pay for themselves in just 10 days.",
  "Guide: Building too many parks early can drain your cash before you have an income.",
  "Tricks: Click the 'Bulldoze' tool to remove mistakes. It costs $5 but saves space!",
  "Tricks: The News Feed at the bottom right can alert you to citizen needs.",
  "Guide: Buildings evolve up to 5 levels! Residential needs shops and parks to grow.",
  "Guide: Commercial zones level up faster when they have plenty of nearby residents.",
  "Guide: Industrial zones grow rapidly when connected to efficient road networks.",
  "Guide: Higher level buildings generate significantly more income and population.",
  "💡 Trick: A level 5 Skyscraper provides 15x the population of a simple cottage!"
];

const GOAL_TEMPLATES = [
  {
    description: "Our citizens are asking for basic infrastructure. Let's pave the way!",
    targetType: "building_count",
    buildingType: BuildingType.Road,
    targetValue: 10,
    reward: 250
  },
  {
    description: "The settlers are arriving in droves! We need more rooftops for our workers.",
    targetType: "building_count",
    buildingType: BuildingType.Residential,
    targetValue: 8,
    reward: 600
  },
  {
    description: "A local tech startup wants to move in. We need high-end commercial spaces.",
    targetType: "building_count",
    buildingType: BuildingType.Commercial,
    targetValue: 5,
    reward: 800
  },
  {
    description: "Our industrial output is lagging. Build more factories to boost the local economy.",
    targetType: "building_count",
    buildingType: BuildingType.Industrial,
    targetValue: 4,
    reward: 1200
  },
  {
    description: "City beautification is a priority for the mayor. Let's build some green spaces.",
    targetType: "building_count",
    buildingType: BuildingType.Park,
    targetValue: 3,
    reward: 500
  },
  {
    description: "Reach a population milestone of 250 to receive a metropolitan state grant.",
    targetType: "population",
    targetValue: 250,
    reward: 2000
  },
  {
    description: "Save up $10,000 for upcoming infrastructure and technology upgrades.",
    targetType: "money",
    targetValue: 10000,
    reward: 1000
  },
  {
    description: "Metropolitan Expansion: Establish a grid of 20 road segments.",
    targetType: "building_count",
    buildingType: BuildingType.Road,
    targetValue: 20,
    reward: 500
  },
  {
    description: "Urban Jungle: We need a bustling city with at least 15 residential buildings.",
    targetType: "building_count",
    buildingType: BuildingType.Residential,
    targetValue: 15,
    reward: 1000
  }
];

const NEWS_TEMPLATES: Record<string, string[]> = {
  positive: [
    "New park becomes favorite spot for squirrel watching.",
    "City treasury reports unexpected surplus after efficient road design.",
    "Population reaches new height; citizens celebrate with parade.",
    "Local commercial district booming; coffee shop stocks reach all-time high.",
    "Residential zoning leads to influx of talented architects.",
    "New factory introduces 'Cloud-Soft' manufacturing process.",
    "Local shop reports 5-star reviews for its 'Digital Donuts'."
  ],
  neutral: [
    "Weather report: Clear skies over the metropolis today.",
    "Local cat stuck in tree; firefighters on the scene.",
    "City council debates the color of new road markings.",
    "Architectural digest features our city's unique isometric layout.",
    "Commuter reports 'smooth ride' on the latest highway stretch.",
    "Cloud formations today look suspiciously like cubes.",
    "Bird migration patterns suggest a beautiful season ahead."
  ],
  negative: [
    "Industrial smog causing minor complaints in residential areas.",
    "Pothole reported on main street; repair crews dispatched.",
    "Citizens complain about lack of affordable housing.",
    "Commercial district reports minor shortage of high-quality donuts.",
    "Industrial district noises heard during late hours.",
    "Treasury watch: Economy experts advise cautious spending.",
    "Traffic jam reported at central junction; city needs more roads."
  ]
};

export const getRandomTip = () => ADVISOR_TIPS[Math.floor(Math.random() * ADVISOR_TIPS.length)];

export const generateCityGoal = async (stats: CityStats, grid: Grid): Promise<AIGoal | null> => {
  const counts: Record<string, number> = {};
  grid.flat().forEach(tile => {
    if (tile.buildingType !== BuildingType.None) {
        counts[tile.buildingType] = (counts[tile.buildingType] || 0) + 1;
    }
  });

  // Intelligent filtering
  let eligibleGoals = [...GOAL_TEMPLATES];

  const resCount = counts[BuildingType.Residential] || 0;
  const comCount = counts[BuildingType.Commercial] || 0;
  const indCount = counts[BuildingType.Industrial] || 0;

  if (resCount < 3) {
      eligibleGoals = eligibleGoals.filter(g => g.buildingType === BuildingType.Residential);
  } else if (counts[BuildingType.Road] < 5) {
      eligibleGoals = eligibleGoals.filter(g => g.buildingType === BuildingType.Road);
  } else if (stats.money < 500) {
      eligibleGoals = eligibleGoals.filter(g => g.targetType !== 'money');
  } else if (comCount < 2 && resCount > 5) {
      eligibleGoals = eligibleGoals.filter(g => g.buildingType === BuildingType.Commercial);
  }

  const randomGoal = eligibleGoals[Math.floor(Math.random() * eligibleGoals.length)];
  
  await new Promise(resolve => setTimeout(resolve, 600));

  return {
    ...randomGoal,
    completed: false
  } as AIGoal;
};

export const generateNewsEvent = async (stats: CityStats, grid: Grid): Promise<NewsItem | null> => {
  let type: 'positive' | 'negative' | 'neutral' = 'neutral';
  
  const pop = stats.population;
  const money = stats.money;

  if (pop > 100 && Math.random() > 0.5) type = 'positive';
  else if (money < 300) type = 'negative';
  else if (Math.random() > 0.8) type = 'negative';
  else if (Math.random() > 0.6) type = 'positive';

  const pool = NEWS_TEMPLATES[type];
  const text = pool[Math.floor(Math.random() * pool.length)];

  await new Promise(resolve => setTimeout(resolve, 400));

  return {
    id: Date.now().toString() + Math.random(),
    text,
    type
  };
};
