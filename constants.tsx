/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import { BuildingConfig, BuildingType } from './types';

// Map Settings
export const GRID_SIZE = 15;

// Game Settings
export const TICK_RATE_MS = 2000; // Game loop updates every 2 seconds
export const INITIAL_MONEY = 100000;

export const BUILDINGS: Record<BuildingType, BuildingConfig> = {
  [BuildingType.None]: {
    type: BuildingType.None,
    cost: 0,
    name: 'Bulldoze',
    description: 'Clear land plot ($50)',
    color: '#ef4444',
    popGen: 0,
    incomeGen: 0,
    maintenanceCost: 0,
  },
  [BuildingType.Road]: {
    type: BuildingType.Road,
    cost: 1000,
    name: 'Road',
    description: 'Maintained transit ($150/d)',
    color: '#334155',
    popGen: 0,
    incomeGen: 0,
    maintenanceCost: 150,
  },
  [BuildingType.Residential]: {
    type: BuildingType.Residential,
    cost: 2500,
    name: 'Zone: Res',
    description: 'Housing (Up to 120k citizens). Pays Income Tax.',
    color: '#10b981',
    popGen: 250,
    incomeGen: 5,
    maintenanceCost: 100,
  },
  [BuildingType.Commercial]: {
    type: BuildingType.Commercial,
    cost: 5000,
    name: 'Zone: Com',
    description: 'Commerce ($50-$30k). Pays Sales Tax.',
    color: '#3b82f6',
    popGen: 0,
    incomeGen: 50,
    maintenanceCost: 300,
  },
  [BuildingType.Industrial]: {
    type: BuildingType.Industrial,
    cost: 8000,
    name: 'Zone: Ind',
    description: 'Tech Hubs & Mega Corps. Pays Land Tax.',
    color: '#f59e0b',
    popGen: 0,
    incomeGen: 200,
    maintenanceCost: 800,
  },
  [BuildingType.Park]: {
    type: BuildingType.Park,
    cost: 1500,
    name: 'Park',
    description: 'City Beautification. Maint: $500/d',
    color: '#84cc16',
    popGen: 50,
    incomeGen: 0,
    maintenanceCost: 500,
  },
};
