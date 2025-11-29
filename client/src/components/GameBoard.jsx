import React from 'react';
import { motion } from 'framer-motion';

export default function GameBoard({ board, players }) {
  // Render the board as a square grid
  // Bottom: 0-10 (Right to Left in code? Standard is Bottom Right is GO (0), then Left to 10 (Jail))
  // Left: 11-19 (Bottom to Top)
  // Top: 20-30 (Left to Right)
  // Right: 31-39 (Top to Bottom)

  // Actually standard Monopoly is:
  // GO is Bottom Right. (Index 0)
  // Bottom Row: 10, 9, 8... 1, 0 (Left to Right visually is 10->0? No, 0->10 is Right to Left)
  // Left Row: 11 -> 19 (Bottom to Top)
  // Top Row: 20 -> 30 (Left to Right)
  // Right Row: 31 -> 39 (Top to Bottom)

  const renderTile = (id) => {
    const tile = board.find(t => t.id === id);
    if (!tile) return null;

    // Find players on this tile
    const playersOnTile = players.filter(p => p.position === id);

    let bgColor = 'bg-white text-black';
    if (tile.group) {
        // Map group names to tailwind colors approximately
        const groupColors = {
            'brown': 'bg-yellow-900 text-white',
            'lightblue': 'bg-sky-300',
            'pink': 'bg-pink-400',
            'orange': 'bg-orange-500',
            'red': 'bg-red-600 text-white',
            'yellow': 'bg-yellow-400',
            'green': 'bg-green-600 text-white',
            'darkblue': 'bg-blue-900 text-white'
        };
        bgColor = groupColors[tile.group] || 'bg-white';
    }

    // Special tiles
    if (id === 0) bgColor = 'bg-gray-200'; // GO
    if (id === 10) bgColor = 'bg-orange-200'; // Jail
    if (id === 20) bgColor = 'bg-gray-200'; // Free Parking
    if (id === 30) bgColor = 'bg-red-200'; // Go to Jail

    return (
      <div key={id} className={`relative flex flex-col justify-between border border-gray-400 text-[0.6rem] sm:text-xs text-center p-1 overflow-hidden h-full w-full ${bgColor} ${tile.type === 'PROPERTY' ? '' : 'justify-center items-center'}`}>

        {/* Header Color Strip for Properties */}
        {tile.type === 'PROPERTY' && (
           <div className="w-full h-[20%] absolute top-0 left-0 brightness-110" style={{backgroundColor: 'inherit'}}></div>
        )}

        <div className={`z-10 w-full ${tile.type === 'PROPERTY' ? 'mt-4' : ''}`}>
             <div className="font-bold leading-tight">{tile.name}</div>
             {tile.price && <div>${tile.price}</div>}
        </div>

        {/* Players */}
        <div className="absolute inset-0 flex flex-wrap items-center justify-center gap-1 pointer-events-none z-20">
          {playersOnTile.map(p => (
            <motion.div
              layoutId={`player-${p.id}`}
              key={p.id}
              className="w-3 h-3 sm:w-4 sm:h-4 rounded-full shadow-lg border-2 border-white"
              style={{ backgroundColor: p.color }}
              initial={false}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
            />
          ))}
        </div>
      </div>
    );
  };

  // Helper arrays for rows
  const bottomRow = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0];
  const leftRow = [19, 18, 17, 16, 15, 14, 13, 12, 11];
  const topRow = [20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30];
  const rightRow = [31, 32, 33, 34, 35, 36, 37, 38, 39];

  return (
    <div className="aspect-square w-full max-w-[90vh] mx-auto bg-green-100 border-4 border-black grid grid-cols-11 grid-rows-11 shadow-2xl">
      {/* Top Row (Index 20-30) */}
      {topRow.map((id, index) => (
         <div key={id} className={`col-start-${index + 1} row-start-1`}>
            {renderTile(id)}
         </div>
      ))}

      {/* Right Row (Index 31-39) */}
      {rightRow.map((id, index) => (
         <div key={id} className={`col-start-11 row-start-${index + 2}`}>
            {renderTile(id)}
         </div>
      ))}

      {/* Bottom Row (Index 0-10, reversed visually 10..0) */}
      {/*
         bottomRow is [10, ..., 0]
         We want index 0 (Space 10) at col 1, row 11.
         We want index 10 (Space 0) at col 11, row 11.
      */}
      {bottomRow.map((id, index) => (
         <div key={id} className={`col-start-${index + 1} row-start-11`}>
            {renderTile(id)}
         </div>
      ))}

      {/* Left Row (Index 19-11) */}
      {/*
         leftRow is [19, ..., 11]
         We want Space 19 at col 1, row 2
         Space 11 at col 1, row 10
      */}
      {leftRow.map((id, index) => (
         <div key={id} className={`col-start-1 row-start-${index + 2}`}>
            {renderTile(id)}
         </div>
      ))}

      {/* Center of the Board */}
      <div className="col-start-2 col-end-11 row-start-2 row-end-11 bg-green-50 flex items-center justify-center p-4 relative">
          <div className="absolute transform -rotate-45 text-6xl md:text-8xl opacity-10 font-black tracking-widest text-green-900 pointer-events-none select-none">
            GRAMMAR
          </div>
          {/* This area will be used for controls via absolute positioning overlay in the parent, or children here */}
          <div id="center-controls" className="w-full h-full relative z-30">
             {/* Controls injected here */}
          </div>
      </div>
    </div>
  );
}
