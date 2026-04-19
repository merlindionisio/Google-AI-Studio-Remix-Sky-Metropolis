/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, { useEffect, useRef } from 'react';
import { BuildingType, CityStats, AIGoal, NewsItem } from '../types';
import { BUILDINGS } from '../constants';
import { soundService } from '../services/SoundService';

import { formatMoney, formatPopulation } from '../lib/utils';

interface UIOverlayProps {
  stats: CityStats;
  selectedTool: BuildingType;
  onSelectTool: (type: BuildingType) => void;
  currentGoal: AIGoal | null;
  newsFeed: NewsItem[];
  onClaimReward: () => void;
  isGeneratingGoal: boolean;
  aiEnabled: boolean;
  advisorTip: string;
  gameSpeed: number;
  onSetGameSpeed: (speed: number) => void;
}

const tools = [
  BuildingType.None, // Bulldoze
  BuildingType.Road,
  BuildingType.Residential,
  BuildingType.Commercial,
  BuildingType.Industrial,
  BuildingType.Park,
];

const ToolButton: React.FC<{
  type: BuildingType;
  isSelected: boolean;
  onClick: () => void;
  money: number;
}> = ({ type, isSelected, onClick, money }) => {
  const config = BUILDINGS[type];
  const canAfford = money >= config.cost;
  const isBulldoze = type === BuildingType.None;
  
  return (
    <button
      onClick={() => {
        soundService.playClick();
        onClick();
      }}
      disabled={!isBulldoze && !canAfford}
      className={`
        relative flex flex-col items-center justify-center rounded-xl border-2 transition-all shadow-xl backdrop-blur-md flex-shrink-0
        w-14 h-14 md:w-16 md:h-16
        ${isSelected ? 'border-cyan-400 bg-cyan-950/40 scale-110 z-10 shadow-cyan-500/20' : 'border-slate-800 bg-slate-900/60 hover:bg-slate-800 hover:border-slate-700'}
        ${!isBulldoze && !canAfford ? 'opacity-40 grayscale cursor-not-allowed' : 'cursor-pointer'}
      `}
      title={config.description}
    >
      <div className="w-6 h-6 md:w-7 md:h-7 rounded-lg mb-0.5 md:mb-1 border border-black/20 shadow-inner flex items-center justify-center overflow-hidden" 
           style={{ backgroundColor: isBulldoze ? '#ef4444' : config.color }}>
        {isBulldoze && <span className="text-white font-bold text-xs md:text-sm">✕</span>}
        {type === BuildingType.Road && <div className="w-full h-1 md:h-1.5 bg-slate-300/40 transform -rotate-45"></div>}
      </div>
      <span className="text-[7px] md:text-[9px] font-bold text-slate-100 uppercase tracking-wider drop-shadow-md leading-none">{config.name}</span>
      {config.cost > 0 && (
        <span className={`text-[7px] md:text-[9px] font-mono leading-none mt-0.5 ${canAfford ? 'text-emerald-400' : 'text-rose-400 font-bold'}`}>${config.cost}</span>
      )}
      {isSelected && <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 bg-cyan-400 rounded-full shadow-[0_0_5px_#22d3ee]"></div>}
    </button>
  );
};

const UIOverlay: React.FC<UIOverlayProps> = ({
  stats,
  selectedTool,
  onSelectTool,
  currentGoal,
  newsFeed,
  onClaimReward,
  isGeneratingGoal,
  aiEnabled,
  advisorTip,
  gameSpeed,
  onSetGameSpeed
}) => {
  const newsRef = useRef<HTMLDivElement>(null);

  // Auto-scroll news
  useEffect(() => {
    if (newsRef.current) {
      newsRef.current.scrollTop = newsRef.current.scrollHeight;
    }
  }, [newsFeed]);

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-2 md:p-4 font-sans z-10">
      
      {/* Top Bar: Stats & Goal */}
      <div className="flex flex-col md:flex-row md:justify-between md:items-start pointer-events-none gap-2 w-full max-w-full">
        
        {/* Stats */}
        <div className="bg-slate-950/80 text-white p-2 md:p-3 rounded-2xl border border-slate-700/50 shadow-2xl backdrop-blur-xl flex gap-3 md:gap-6 items-center justify-between md:justify-start w-full md:w-auto pointer-events-auto">
          <div className="flex flex-col">
            <span className="text-[8px] md:text-[10px] text-slate-400 uppercase font-bold tracking-widest">Treasury</span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-lg md:text-2xl font-black text-emerald-400 font-mono drop-shadow-md">{formatMoney(stats.money)}</span>
              <span className={`text-[10px] font-bold ${stats.dailyChangeMoney >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                {stats.dailyChangeMoney >= 0 ? '+' : ''}{formatMoney(stats.dailyChangeMoney)}/d
              </span>
            </div>
          </div>
          <div className="w-px h-6 md:h-8 bg-slate-800"></div>
          <div className="flex flex-col">
            <span className="text-[8px] md:text-[10px] text-slate-400 uppercase font-bold tracking-widest">Citizens</span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-base md:text-xl font-bold text-cyan-300 font-mono drop-shadow-md">{formatPopulation(stats.population)}</span>
              <span className={`text-[10px] font-bold ${stats.dailyChangePop >= 0 ? 'text-cyan-500' : 'text-rose-500'}`}>
                {stats.dailyChangePop >= 0 ? '+' : ''}{formatPopulation(stats.dailyChangePop)}/d
              </span>
            </div>
          </div>
          <div className="w-px h-6 md:h-8 bg-slate-800"></div>
          <div className="flex flex-col items-center gap-1">
             <span className="text-[8px] md:text-[10px] text-slate-400 uppercase font-bold tracking-widest">Speed</span>
             <div className="flex gap-1">
                {[1, 3, 5].map(s => (
                  <button 
                    key={s} 
                    onClick={() => onSetGameSpeed(s)}
                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold border transition-all ${gameSpeed === s ? 'bg-cyan-500 border-cyan-400 text-slate-950 shadow-[0_0_8px_rgba(34,211,238,0.5)]' : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-100'}`}
                  >
                    {s}x
                  </button>
                ))}
             </div>
          </div>
          <div className="w-px h-6 md:h-8 bg-slate-800"></div>
          <div className="flex flex-col items-end min-w-[32px]">
             <span className="text-[8px] md:text-[10px] text-slate-400 uppercase font-bold tracking-widest">Day</span>
             <span className="text-base md:text-lg font-bold text-slate-100 font-mono">{stats.day}</span>
          </div>
        </div>

        {/* AI Goal Panel */}
        <div className={`w-full md:w-80 bg-slate-950/80 text-white rounded-2xl border border-slate-700/50 shadow-2xl backdrop-blur-xl overflow-hidden transition-all pointer-events-auto ${!aiEnabled ? 'opacity-80 grayscale-[0.5]' : ''}`}>
          <div className="bg-slate-900/50 px-3 md:px-4 py-1.5 md:py-2 flex justify-between items-center border-b border-slate-800">
            <span className="font-bold uppercase text-[10px] md:text-xs tracking-widest flex items-center gap-2">
              {aiEnabled ? (
                <>
                  <span className={`w-2 h-2 rounded-full ${isGeneratingGoal ? 'bg-amber-400 animate-ping' : 'bg-cyan-400 animate-pulse-glow'}`} style={{ boxShadow: '0 0 8px currentColor' }}></span>
                  City Advisor
                </>
              ) : (
                <>
                  <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                  Sandbox Mode
                </>
              )}
            </span>
            {isGeneratingGoal && aiEnabled && <span className="text-[10px] animate-pulse text-amber-300 font-mono italic">Calculating...</span>}
          </div>
          
          <div className="p-3 md:p-4">
            {aiEnabled ? (
              currentGoal ? (
                <>
                  <p className="text-xs md:text-sm font-medium text-slate-200 mb-2 md:mb-3 leading-tight italic">"{currentGoal.description}"</p>
                  
                  <div className="flex justify-between items-center mt-1 md:mt-2 bg-slate-900/60 p-1.5 md:p-2 rounded-xl border border-slate-800/50">
                    <div className="text-[10px] md:text-xs text-slate-400">
                      Objective: <span className="font-mono font-bold text-slate-100">
                        {currentGoal.targetType === 'building_count' ? BUILDINGS[currentGoal.buildingType!].name : 
                         currentGoal.targetType === 'money' ? '$' : 'Pop.'} {currentGoal.targetValue}
                      </span>
                    </div>
                    <div className="text-[10px] md:text-xs text-amber-300 font-bold font-mono bg-amber-950/30 px-2 py-0.5 rounded border border-amber-800/30">
                      +${currentGoal.reward}
                    </div>
                  </div>
  
                  {currentGoal.completed && (
                    <button
                      onClick={onClaimReward}
                      className="mt-2 md:mt-3 w-full bg-gradient-to-r from-emerald-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 text-white font-bold py-1.5 md:py-2 px-4 rounded-lg shadow-lg transition-all animate-bounce text-xs md:text-sm uppercase tracking-widest border border-white/10"
                    >
                      Collect Reward
                    </button>
                  )}

                  {advisorTip && !currentGoal.completed && (
                    <div className="mt-3 pt-3 border-t border-slate-800/50">
                      <div className="text-[9px] uppercase tracking-tighter text-slate-500 font-bold mb-1">Advisor Tip</div>
                      <p className="text-[10px] md:text-[11px] text-slate-400 leading-tight italic">{advisorTip}</p>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-xs md:text-sm text-slate-500 py-2 italic flex items-center gap-2">
                  <div className="w-3 h-3 border-2 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin"></div>
                  Generating objective...
                </div>
              )
            ) : (
              <div className="text-xs md:text-sm text-slate-400/70 py-1">
                 <p className="mb-1">Creative freedom enabled.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Bar: Tools & News */}
      <div className="flex flex-col-reverse md:flex-row md:justify-between md:items-end pointer-events-none mt-auto gap-2 w-full max-w-full">
        
        {/* Toolbar - Reversed on Mobile so it appears below News (in DOM order is News -> Toolbar with col-reverse, but visually we want Toolbar bottom, News Top on mobile. 
            Actually, visually we want:
            Mobile: 
            [News Feed]
            [Toolbar]
            
            Desktop:
            [Toolbar] ... [News Feed]
            
            If container is flex-col-reverse:
            1. Child (Toolbar) -> Bottom
            2. Child (News) -> Top
            
            If container is md:flex-row:
            1. Child (Toolbar) -> Left
            2. Child (News) -> Right
            
            This works perfectly.
        */}
        
        <div className="flex gap-1 md:gap-2 bg-slate-950/80 p-1.5 md:p-2 rounded-2xl border border-slate-700/50 backdrop-blur-xl shadow-2xl w-full md:w-auto overflow-x-auto no-scrollbar justify-start md:justify-start pointer-events-auto">
          <div className="flex gap-1 md:gap-2 min-w-max px-1">
            {tools.map((type) => (
              <ToolButton
                key={type}
                type={type}
                isSelected={selectedTool === type}
                onClick={() => onSelectTool(type)}
                money={stats.money}
              />
            ))}
          </div>
          <div className="text-[8px] text-slate-500 uppercase writing-mode-vertical flex items-center justify-center font-bold tracking-[0.2em] border-l border-slate-800 pl-2 ml-1 select-none">Architect</div>
        </div>

        {/* News Feed */}
        <div className="w-full md:w-80 h-32 md:h-48 bg-slate-950/90 text-white rounded-2xl border border-slate-700/50 backdrop-blur-xl shadow-2xl flex flex-col overflow-hidden pointer-events-auto relative">
          <div className="bg-slate-900/80 px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-slate-400 border-b border-slate-800 flex justify-between items-center">
            <span>Metropolis Log</span>
            <div className="flex gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-slate-700"></span>
              <span className={`w-1.5 h-1.5 rounded-full ${aiEnabled ? 'bg-emerald-500 animate-pulse' : 'bg-slate-700'}`}></span>
            </div>
          </div>
          
          {/* Scanline effect */}
          <div className="absolute inset-0 pointer-events-none bg-[linear-gradient(to_bottom,rgba(255,255,255,0)_50%,rgba(0,0,0,0.05)_50%)] bg-[length:100%_4px] opacity-20 z-20"></div>
          
          <div ref={newsRef} className="flex-1 overflow-y-auto p-3 md:p-4 space-y-3 text-[10px] md:text-xs font-mono scroll-smooth z-10">
            {newsFeed.length === 0 && <div className="text-slate-600 italic text-center mt-10">Awaiting transmission...</div>}
            {newsFeed.map((news) => (
              <div key={news.id} className={`
                border-l-2 pl-3 py-1.5 transition-all animate-fade-in leading-relaxed relative rounded-r-lg
                ${news.type === 'positive' ? 'border-emerald-500 text-emerald-100 bg-emerald-500/5' : ''}
                ${news.type === 'negative' ? 'border-rose-500 text-rose-100 bg-rose-500/5' : ''}
                ${news.type === 'neutral' ? 'border-cyan-500 text-cyan-100 bg-cyan-500/5' : ''}
              `}>
                <span className="opacity-40 text-[7px] absolute top-1 right-2">{new Date(Number(news.id.split('.')[0])).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                {news.text}
              </div>
            ))}
          </div>
        </div>

      </div>
      
      {/* Credits */}
      <div className="absolute bottom-1 right-2 md:right-4 text-[8px] md:text-[9px] text-white/30 font-mono text-right pointer-events-auto hover:text-white/60 transition-colors">
        <a href="https://x.com/ammaar" target="_blank" rel="noreferrer">Created by @ammaar</a>
      </div>
    </div>
  );
};

export default UIOverlay;