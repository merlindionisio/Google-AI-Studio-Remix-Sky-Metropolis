/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Grid, TileData, BuildingType, CityStats, AIGoal, NewsItem } from './types';
import { GRID_SIZE, BUILDINGS, TICK_RATE_MS, INITIAL_MONEY } from './constants';
import IsoMap from './components/IsoMap';
import UIOverlay from './components/UIOverlay';
import StartScreen from './components/StartScreen';
import { generateCityGoal, generateNewsEvent, getRandomTip } from './services/geminiService';
import { soundService } from './services/SoundService';

// Initialize empty grid with island shape generation for 3D visual interest
const createInitialGrid = (): Grid => {
  const grid: Grid = [];
  for (let y = 0; y < GRID_SIZE; y++) {
    const row: TileData[] = [];
    for (let x = 0; x < GRID_SIZE; x++) {
      row.push({ 
        x, y, 
        buildingType: BuildingType.None, 
        level: 1, 
        evolutionProgress: 0 
      });
    }
    grid.push(row);
  }
  return grid;
};

function App() {
  // --- Game State ---
  const [gameStarted, setGameStarted] = useState(false);
  const [gameSpeed, setGameSpeed] = useState(1);
  const [aiEnabled, setAiEnabled] = useState(true);

  const [grid, setGrid] = useState<Grid>(createInitialGrid);
  const [stats, setStats] = useState<CityStats>({ 
    money: INITIAL_MONEY, 
    population: 0, 
    day: 1, 
    dailyChangeMoney: 0, 
    dailyChangePop: 0 
  });
  const [selectedTool, setSelectedTool] = useState<BuildingType>(BuildingType.Road);
  
  // --- AI & Advisor State ---
  const [currentGoal, setCurrentGoal] = useState<AIGoal | null>(null);
  const [isGeneratingGoal, setIsGeneratingGoal] = useState(false);
  const [newsFeed, setNewsFeed] = useState<NewsItem[]>([]);
  const [advisorTip, setAdvisorTip] = useState<string>("");
  
  // Refs for accessing state inside intervals without dependencies
  const gridRef = useRef(grid);
  const statsRef = useRef(stats);
  const goalRef = useRef(currentGoal);
  const aiEnabledRef = useRef(aiEnabled);
  const lastAiCallRef = useRef<number>(0);

  // Sync refs
  useEffect(() => { gridRef.current = grid; }, [grid]);
  useEffect(() => { statsRef.current = stats; }, [stats]);
  useEffect(() => { goalRef.current = currentGoal; }, [currentGoal]);
  useEffect(() => { aiEnabledRef.current = aiEnabled; }, [aiEnabled]);

  // --- AI Logic Wrappers ---

  const addNewsItem = useCallback((item: NewsItem) => {
    setNewsFeed(prev => [...prev.slice(-12), item]); // Keep last few
  }, []);

  const fetchNewGoal = useCallback(async () => {
    if (isGeneratingGoal || !aiEnabledRef.current) return;
    
    // Minimum 10s between any AI calls
    if (Date.now() - lastAiCallRef.current < 10000) return;

    setIsGeneratingGoal(true);
    lastAiCallRef.current = Date.now();
    
    // Short delay for visual effect
    await new Promise(r => setTimeout(r, 500));
    
    try {
      const newGoal = await generateCityGoal(statsRef.current, gridRef.current);
      if (newGoal) {
        setCurrentGoal(newGoal);
        setAdvisorTip(getRandomTip());
      }
    } catch (error) {
      console.error("Goal update error:", error);
    } finally {
      setIsGeneratingGoal(false);
    }
  }, [addNewsItem]); 

  const fetchNews = useCallback(async () => {
    if (!aiEnabledRef.current) return;
    
    // News should be rare.
    if (Math.random() > 0.05) return; 
    
    try {
      const news = await generateNewsEvent(statsRef.current, gridRef.current);
      if (news) addNewsItem(news);
    } catch (error) {
       console.error("News event error:", error);
    }
  }, [addNewsItem]);


  // --- Initial Setup ---
  useEffect(() => {
    if (!gameStarted) return;
    
    soundService.init();
    soundService.startBGM();

    addNewsItem({ id: Date.now().toString(), text: "Welcome to SkyMetropolis. Terrain generation complete.", type: 'positive' });
    setAdvisorTip(getRandomTip());
    
    if (aiEnabled) {
      fetchNewGoal();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameStarted]);


  // --- Game Loop ---
  useEffect(() => {
    if (!gameStarted) return;

    const intervalId = setInterval(() => {
      // 1. Calculate income/pop gen and evolution
      let dailyIncome = 0;
      let dailyMaintenance = 0;
      let dailyPopGrowth = 0;
      let buildingCounts: Record<string, number> = {};
      let maxPop = 0;

      const levelMultipliers = [0, 1, 4, 20, 100, 480];

      const evolvedGrid = gridRef.current.map((row, y) => row.map((tile, x) => {
        if (tile.buildingType !== BuildingType.None) {
          const config = BUILDINGS[tile.buildingType];
          const mult = levelMultipliers[tile.level] || 1;
          
          dailyIncome += config.incomeGen * mult;
          // Maintenance scales with level but less than income
          dailyMaintenance += config.maintenanceCost * (1 + (tile.level - 1) * 2); 
          dailyPopGrowth += config.popGen * (mult * 0.1); // Slow growth towards cap
          buildingCounts[tile.buildingType] = (buildingCounts[tile.buildingType] || 0) + 1;
          
          if (tile.buildingType === BuildingType.Residential) {
            maxPop += config.popGen * mult;
          }

          // Evolution logic
          if (tile.buildingType !== BuildingType.Road && tile.level < 5) {
            let speed = 2.5; // Base progress per tick
            
            // Proximity bonuses
            const hasNearby = (type: BuildingType, radius: number) => {
              for (let dy = -radius; dy <= radius; dy++) {
                for (let dx = -radius; dx <= radius; dx++) {
                  const ny = y + dy, nx = x + dx;
                  if (ny >= 0 && ny < GRID_SIZE && nx >= 0 && nx < GRID_SIZE) {
                    if (gridRef.current[ny][nx].buildingType === type) return true;
                  }
                }
              }
              return false;
            };

            if (tile.buildingType === BuildingType.Residential) {
              if (hasNearby(BuildingType.Commercial, 2)) speed += 2.5;
              if (hasNearby(BuildingType.Park, 2)) speed += 2.5;
            } else if (tile.buildingType === BuildingType.Commercial) {
              if (hasNearby(BuildingType.Residential, 3)) speed += 4;
            } else if (tile.buildingType === BuildingType.Industrial) {
              if (hasNearby(BuildingType.Road, 1)) speed += 5;
            } else if (tile.buildingType === BuildingType.Park) {
              speed += 1;
            }

            const newProgress = tile.evolutionProgress + speed;
            if (newProgress >= 100) {
              return { ...tile, level: tile.level + 1, evolutionProgress: 0 };
            }
            return { ...tile, evolutionProgress: newProgress };
          }
        }
        return tile;
      }));

      setGrid(evolvedGrid);

      // 2. Update Stats
      setStats(prev => {
        let newPop = prev.population + dailyPopGrowth;
        if (newPop > maxPop) newPop = maxPop; // limit
        if (buildingCounts[BuildingType.Residential] === 0 && prev.population > 0) newPop = Math.max(0, prev.population - 5); 

        const finalIncomeChange = dailyIncome - dailyMaintenance;
        const finalPopChange = Math.floor(newPop) - prev.population;

        const newStats = {
          money: prev.money + finalIncomeChange,
          population: Math.floor(newPop),
          day: prev.day + 1,
          dailyChangeMoney: finalIncomeChange,
          dailyChangePop: finalPopChange,
        };
        
        // 3. Check Goal Completion
        const goal = goalRef.current;
        if (aiEnabledRef.current && goal && !goal.completed) {
          let isMet = false;
          if (goal.targetType === 'money' && newStats.money >= goal.targetValue) isMet = true;
          if (goal.targetType === 'population' && newStats.population >= goal.targetValue) isMet = true;
          if (goal.targetType === 'building_count' && goal.buildingType) {
            if ((buildingCounts[goal.buildingType] || 0) >= goal.targetValue) isMet = true;
          }

          if (isMet) {
            setCurrentGoal({ ...goal, completed: true });
            soundService.playCollect();
          }
        }

        return newStats;
      });

      // 4. Trigger news
      fetchNews();

    }, TICK_RATE_MS / gameSpeed);

    return () => clearInterval(intervalId);
  }, [fetchNews, gameStarted, gameSpeed]);


  // --- Interaction Logic ---

  const handleTileClick = useCallback((x: number, y: number) => {
    if (!gameStarted) return; 

    // Sound for clicking the grid
    soundService.playClick();

    const currentGrid = gridRef.current;
    const currentStats = statsRef.current;
    const tool = selectedTool; 
    
    if (x < 0 || x >= GRID_SIZE || y < 0 || y >= GRID_SIZE) return;

    const currentTile = currentGrid[y][x];
    const buildingConfig = BUILDINGS[tool];

    // Bulldoze logic
    if (tool === BuildingType.None) {
      if (currentTile.buildingType !== BuildingType.None) {
        const demolishCost = 10;
        if (currentStats.money >= demolishCost) {
            const newGrid = currentGrid.map(row => [...row]);
            newGrid[y][x] = { ...currentTile, buildingType: BuildingType.None, level: 1, evolutionProgress: 0 };
            setGrid(newGrid);
            setStats(prev => ({ ...prev, money: prev.money - demolishCost }));
            soundService.playBulldoze();
        } else {
            soundService.playError();
            addNewsItem({id: Date.now().toString(), text: "Cannot afford demolition costs.", type: 'negative'});
        }
      }
      return;
    }

    // Placement Logic
    if (currentTile.buildingType === BuildingType.None) {
      if (currentStats.money >= buildingConfig.cost) {
        // Deduct cost
        setStats(prev => ({ ...prev, money: prev.money - buildingConfig.cost }));
        
        // Place building
        const newGrid = currentGrid.map(row => [...row]);
        newGrid[y][x] = { ...currentTile, buildingType: tool, level: 1, evolutionProgress: 0 };
        setGrid(newGrid);
        soundService.playBuild();
      } else {
        soundService.playError();
        addNewsItem({id: Date.now().toString() + Math.random(), text: `Treasury insufficient for ${buildingConfig.name}.`, type: 'negative'});
      }
    } else {
      // Tile already has something
      if (currentTile.buildingType !== tool) {
        addNewsItem({id: Date.now().toString(), text: "Tile is already occupied. Clear it first!", type: 'neutral'});
        soundService.playError();
      }
    }
  }, [selectedTool, addNewsItem, gameStarted]);

  const handleClaimReward = () => {
    if (currentGoal && currentGoal.completed) {
      setStats(prev => ({ ...prev, money: prev.money + currentGoal.reward }));
      addNewsItem({id: Date.now().toString(), text: `Goal achieved! ${currentGoal.reward} deposited to treasury.`, type: 'positive'});
      setCurrentGoal(null);
      soundService.playCollect();
      fetchNewGoal();
    }
  };

  const handleStart = (enabled: boolean) => {
    setAiEnabled(enabled);
    setGameStarted(true);
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden selection:bg-transparent selection:text-transparent bg-sky-900">
      {/* 3D Rendering Layer - Always visible now, providing background for start screen */}
      <IsoMap 
        grid={grid} 
        onTileClick={handleTileClick} 
        hoveredTool={selectedTool}
        population={stats.population}
      />
      
      {/* Start Screen Overlay */}
      {!gameStarted && (
        <StartScreen onStart={handleStart} />
      )}

      {/* UI Layer */}
      {gameStarted && (
        <UIOverlay
          stats={stats}
          selectedTool={selectedTool}
          onSelectTool={setSelectedTool}
          currentGoal={currentGoal}
          newsFeed={newsFeed}
          onClaimReward={handleClaimReward}
          isGeneratingGoal={isGeneratingGoal}
          aiEnabled={aiEnabled}
          advisorTip={advisorTip}
          gameSpeed={gameSpeed}
          onSetGameSpeed={setGameSpeed}
        />
      )}

      {/* CSS for animations and utility */}
      <style>{`
        @keyframes fade-in { from { opacity: 0; transform: translateX(-10px); } to { opacity: 1; transform: translateX(0); } }
        .animate-fade-in { animation: fade-in 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        
        .mask-image-b { -webkit-mask-image: linear-gradient(to bottom, transparent 0%, black 15%); mask-image: linear-gradient(to bottom, transparent 0%, black 15%); }
        
        /* Vertical text for toolbar label */
        .writing-mode-vertical { writing-mode: vertical-rl; text-orientation: mixed; }
        
        /* Custom scrollbar for news */
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: rgba(0,0,0,0.2); }
        ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.2); border-radius: 2px; }
        ::-webkit-scrollbar-thumb:hover { background: rgba(255,255,255,0.3); }
      `}</style>
    </div>
  );
}

export default App;