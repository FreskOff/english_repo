import React, { useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import GameBoard from './components/GameBoard';
import GameControls from './components/GameControls';

const socket = io('http://localhost:3001');

export default function App() {
  const [gameState, setGameState] = useState('landing'); // landing, lobby, game
  const [gameData, setGameData] = useState(null); // The actual game state object from server
  const [roomCode, setRoomCode] = useState('');
  const [playerName, setPlayerName] = useState('');
  const [players, setPlayers] = useState([]);
  const [isHost, setIsHost] = useState(false);
  const [error, setError] = useState('');
  const [myPlayerId, setMyPlayerId] = useState('');

  useEffect(() => {
    socket.on('connect', () => {
      setMyPlayerId(socket.id);
    });

    socket.on('roomCreated', ({ roomCode, player }) => {
      setRoomCode(roomCode);
      setPlayers([player]);
      setIsHost(true);
      setGameState('lobby');
    });

    socket.on('roomJoined', ({ roomCode, player, players }) => {
      setRoomCode(roomCode);
      setPlayers(players);
      setIsHost(false);
      setGameState('lobby');
    });

    socket.on('playerJoined', ({ players }) => {
      setPlayers(players);
    });

    socket.on('error', ({ message }) => {
      setError(message);
    });

    return () => {
      socket.off('roomCreated');
      socket.off('roomJoined');
      socket.off('playerJoined');
      socket.off('error');
      socket.off('gameStarted');
    };
  }, []);

  useEffect(() => {
    socket.on('gameStarted', ({ gameState: initialGameState }) => {
      setGameState('game');
      setGameData(initialGameState);
    });

    socket.on('gameStateUpdate', ({ gameState: newGameState }) => {
      setGameData(newGameState);
    });
  }, []);

  const createRoom = () => {
    if (!playerName) return setError('Enter name');
    socket.emit('createRoom', { playerName });
  };

  const joinRoom = () => {
    if (!playerName || !roomCode) return setError('Enter name and code');
    socket.emit('joinRoom', { roomCode, playerName });
  };

  const startGame = () => {
    socket.emit('startGame', { roomCode });
  };

  const handleGameAction = (action) => {
    socket.emit('gameAction', { roomCode, action });
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white font-sans flex items-center justify-center">
      {gameState === 'landing' && (
        <div className="w-full max-w-md p-8 bg-gray-800 rounded-xl shadow-2xl space-y-6">
          <h1 className="text-4xl font-bold text-center bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
            Grammar Monopoly
          </h1>

          <div className="space-y-4">
            <input
              type="text"
              placeholder="Your Name"
              className="w-full px-4 py-3 bg-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
            />

            <div className="flex gap-4">
              <button
                onClick={createRoom}
                className="flex-1 py-3 bg-blue-600 hover:bg-blue-500 rounded-lg font-bold transition-all transform hover:scale-105"
              >
                Create Lobby
              </button>
            </div>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-600"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-gray-800 text-gray-400">Or Join</span>
              </div>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Room Code"
                className="flex-1 px-4 py-3 bg-gray-700 rounded-lg outline-none uppercase"
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
              />
              <button
                onClick={joinRoom}
                className="px-6 py-3 bg-purple-600 hover:bg-purple-500 rounded-lg font-bold transition-all"
              >
                Join
              </button>
            </div>
            {error && <p className="text-red-400 text-center">{error}</p>}
          </div>
        </div>
      )}

      {gameState === 'lobby' && (
        <div className="w-full max-w-2xl p-8 bg-gray-800 rounded-xl shadow-2xl">
          <div className="flex justify-between items-center mb-8">
            <h2 className="text-3xl font-bold">Lobby</h2>
            <div className="bg-gray-700 px-4 py-2 rounded-lg">
              Code: <span className="font-mono font-bold text-yellow-400 tracking-wider">{roomCode}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-8">
            {players.map((p) => (
              <div key={p.id} className="flex items-center gap-3 bg-gray-700 p-3 rounded-lg border-l-4" style={{ borderColor: p.color }}>
                <div className="w-8 h-8 rounded-full flex items-center justify-center font-bold" style={{ backgroundColor: p.color }}>
                  {p.name[0]}
                </div>
                <span className="font-medium">{p.name} {p.isHost && '👑'}</span>
              </div>
            ))}
          </div>

          {isHost ? (
            <button
              onClick={startGame}
              className="w-full py-4 bg-green-600 hover:bg-green-500 rounded-lg font-bold text-xl shadow-lg transition-all transform hover:scale-105"
            >
              Start Game
            </button>
          ) : (
            <p className="text-center text-gray-400 animate-pulse">Waiting for host to start...</p>
          )}
        </div>
      )}

      {gameState === 'game' && gameData && (
        <div className="w-full h-screen bg-gray-900 flex flex-col relative overflow-hidden">
             {/* HUD Top Bar */}
             <div className="flex bg-gray-800 p-2 shadow-md gap-4 overflow-x-auto z-50">
                {gameData.players.map(p => (
                   <div key={p.id} className={`flex-shrink-0 flex items-center gap-2 px-3 py-1 rounded-full ${gameData.turnIndex === gameData.players.findIndex(pl => pl.id === p.id) ? 'bg-yellow-600 ring-2 ring-yellow-400' : 'bg-gray-700'}`}>
                      <div className="w-4 h-4 rounded-full" style={{backgroundColor: p.color}}></div>
                      <span className="font-bold">{p.name}</span>
                      <span className="text-green-400">${p.money}</span>
                   </div>
                ))}
             </div>

             <div className="flex-1 relative flex items-center justify-center p-4">
                 <div className="relative w-full h-full max-w-4xl flex items-center justify-center">
                     <GameBoard board={gameData.board} players={gameData.players} />

                     {/* Center Controls Overlay - positioned relative to the board in GameBoard,
                         but since we want it strictly over the center hole, we can inject it via portal or pass as children.
                         However, for simplicity, I'll overlay it absolutely here, assuming the board is centered.
                         Actually, GameBoard has a slot for it. But let's overlay for now or pass props.
                         Let's just position it absolute in the center of the screen.
                     */}
                 </div>

                 {/* The Controls Component overlaying the center */}
                 <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                     {/* Constrain to the inner square of the board roughly */}
                     <div className="w-[60%] h-[60%] relative pointer-events-auto">
                        <GameControls
                           gameState={gameData}
                           player={gameData.players.find(p => p.id === myPlayerId) || {}}
                           onAction={handleGameAction}
                        />
                     </div>
                 </div>
             </div>
        </div>
      )}
    </div>
  );
}
