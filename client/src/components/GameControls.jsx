export default function GameControls({ gameState, player, onAction }) {
  if (!gameState) return null;

  const isMyTurn = gameState.players[gameState.turnIndex].id === player.id;
  const currentTile = gameState.board[player.position];
  const canBuy = isMyTurn &&
                 gameState.diceRolled &&
                 !currentTile.ownerId &&
                 ['PROPERTY', 'RAILROAD', 'UTILITY'].includes(currentTile.type) &&
                 player.money >= currentTile.price;

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center p-4 pointer-events-auto">
      {/* Question Modal */}
      {gameState.currentQuestion && (
         <div className="absolute inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
             <div className="bg-white text-black p-6 rounded-xl max-w-md w-full shadow-2xl">
                 <h2 className="text-xl font-bold mb-2 text-purple-600">{gameState.currentQuestion.topic}</h2>
                 <p className="text-lg mb-4">{gameState.currentQuestion.question}</p>
                 <div className="space-y-2">
                     {gameState.currentQuestion.options.map((opt, i) => (
                         <button
                           key={i}
                           onClick={() => isMyTurn && onAction({ type: 'ANSWER_QUESTION', answerIndex: i })}
                           disabled={!isMyTurn}
                           className="w-full text-left p-3 rounded bg-gray-100 hover:bg-purple-100 border border-gray-300 transition"
                         >
                             {opt}
                         </button>
                     ))}
                 </div>
                 {!isMyTurn && <p className="mt-4 text-center text-gray-500 italic">Waiting for player to answer...</p>}
             </div>
         </div>
      )}

      {/* Logs Overlay */}
      <div className="absolute top-0 w-full h-32 overflow-y-auto text-xs text-gray-400 bg-black/50 p-2 pointer-events-auto">
        {gameState.logs.slice(0, 10).map((log, i) => (
          <div key={i}>{log}</div>
        ))}
      </div>

      <div className="mt-auto mb-4 flex flex-col items-center gap-2">
        {isMyTurn ? (
          <>
            <div className="text-xl font-bold text-white mb-2 animate-bounce">
              It's your turn!
            </div>

            {!gameState.diceRolled && !gameState.currentQuestion && (
               <button
                 onClick={() => onAction({ type: 'ROLL_DICE' })}
                 className="px-8 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-bold shadow-lg transform transition hover:scale-105"
               >
                 Roll Dice
               </button>
            )}

            {gameState.diceRolled && !gameState.currentQuestion && (
              <div className="flex gap-4">
                 {canBuy && (
                   <button
                     onClick={() => onAction({ type: 'BUY_PROPERTY' })}
                     className="px-6 py-2 bg-green-600 hover:bg-green-500 text-white rounded-lg font-bold shadow-lg"
                   >
                     Buy for ${currentTile.price}
                   </button>
                 )}

                 {gameState.endTurnPossible && (
                   <button
                     onClick={() => onAction({ type: 'END_TURN' })}
                     className="px-6 py-2 bg-red-600 hover:bg-red-500 text-white rounded-lg font-bold shadow-lg"
                   >
                     End Turn
                   </button>
                 )}
              </div>
            )}
          </>
        ) : (
           <div className="text-white bg-black/50 px-4 py-2 rounded-full">
             Waiting for {gameState.players[gameState.turnIndex].name}...
           </div>
        )}
      </div>
    </div>
  );
}
