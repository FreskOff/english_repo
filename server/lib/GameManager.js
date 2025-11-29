const GameState = require('./GameState');
const { rollDice } = require('./actions/dice');
const questions = require('../data/questions.json');

class GameManager {
  constructor(io) {
    this.io = io;
    this.rooms = new Map(); // roomCode -> { players: [], gameState: null, hostId: string }
  }

  generateRoomCode() {
    return Math.random().toString(36).substring(2, 7).toUpperCase();
  }

  createRoom(socket, playerName) {
    const roomCode = this.generateRoomCode();
    const player = {
      id: socket.id,
      name: playerName,
      isHost: true,
      money: 1500,
      position: 0,
      color: this.getRandomColor(),
      properties: []
    };

    this.rooms.set(roomCode, {
      code: roomCode,
      players: [player],
      gameState: null
    });

    socket.join(roomCode);
    socket.emit('roomCreated', { roomCode, player });
    console.log(`Room ${roomCode} created by ${playerName}`);
  }

  joinRoom(socket, roomCode, playerName) {
    const room = this.rooms.get(roomCode);
    if (!room) {
      socket.emit('error', { message: 'Room not found' });
      return;
    }

    if (room.gameState && room.gameState.started) {
      socket.emit('error', { message: 'Game already started' });
      return;
    }

    if (room.players.length >= 10) {
      socket.emit('error', { message: 'Room is full' });
      return;
    }

    const player = {
      id: socket.id,
      name: playerName,
      isHost: false,
      money: 1500,
      position: 0,
      color: this.getRandomColor(),
      properties: []
    };

    room.players.push(player);
    socket.join(roomCode);

    // Notify everyone in the room
    this.io.to(roomCode).emit('playerJoined', { players: room.players });
    socket.emit('roomJoined', { roomCode, player, players: room.players });
    console.log(`${playerName} joined room ${roomCode}`);
  }

  startGame(socket, roomCode) {
    const room = this.rooms.get(roomCode);
    if (!room) return;

    // Validate host
    const player = room.players.find(p => p.id === socket.id);
    if (!player || !player.isHost) return;

    room.gameState = new GameState(room.players, roomCode);
    room.gameState.log('Game Started!');

    this.io.to(roomCode).emit('gameStarted', { gameState: room.gameState });
  }

  handleAction(socket, roomCode, action) {
    const room = this.rooms.get(roomCode);
    if (!room || !room.gameState) return;

    const player = room.players.find(p => p.id === socket.id);
    if (!player) return;

    // Validate turn
    const currentPlayer = room.gameState.getCurrentPlayer();
    if (currentPlayer.id !== player.id) {
       socket.emit('error', { message: 'Not your turn!' });
       return;
    }

    this.processAction(room, player, action);
  }

  processAction(room, player, action) {
     const gs = room.gameState;

     if (action.type === 'ROLL_DICE') {
         if (gs.diceRolled) {
             // Already rolled, maybe waiting for decision
             return;
         }

         const [d1, d2] = rollDice();
         gs.dice = [d1, d2];
         gs.diceRolled = true; // Flag to prevent re-rolling
         const total = d1 + d2;
         gs.log(`${player.name} rolled ${d1} + ${d2} = ${total}`);

         // Move player
         const oldPos = player.position;
         let newPos = (oldPos + total) % 40;

         // Passed GO?
         if (newPos < oldPos) {
             player.money += 200;
             gs.log(`${player.name} passed GO! Collected $200.`);
         }

         player.position = newPos;

         // Handle Landing
         this.handleLanding(room, player, newPos);

     } else if (action.type === 'BUY_PROPERTY') {
         const tile = gs.board.find(t => t.id === player.position);
         if (tile && (tile.type === 'PROPERTY' || tile.type === 'RAILROAD' || tile.type === 'UTILITY') && !tile.ownerId) {
             if (player.money >= tile.price) {
                 player.money -= tile.price;
                 tile.ownerId = player.id;
                 player.properties.push(tile.id);
                 gs.log(`${player.name} bought ${tile.name} for $${tile.price}`);
             } else {
                 // Not enough money
             }
         }
         gs.endTurnPossible = true;

     } else if (action.type === 'END_TURN') {
         if (!gs.diceRolled) return; // Must roll first

         gs.diceRolled = false;
         gs.endTurnPossible = false;
         gs.currentQuestion = null; // Clear any question
         gs.nextTurn();

      } else if (action.type === 'ANSWER_QUESTION') {
          if (!gs.currentQuestion) return;

          const q = gs.currentQuestion;
          if (action.answerIndex === q.correctIndex) {
              gs.log(`${player.name} answered correctly!`);
              // Reward: Example - Get $50
              player.money += 50;
              gs.log(`${player.name} received $50 bonus.`);
          } else {
              gs.log(`${player.name} answered incorrectly. The answer was: ${q.options[q.correctIndex]}`);
              // Penalty: None for now, just missed opportunity
          }
          gs.currentQuestion = null;
          gs.endTurnPossible = true; // Can end turn now
      }

     this.io.to(room.code).emit('gameStateUpdate', { gameState: gs });
  }

  handleLanding(room, player, pos) {
      const gs = room.gameState;
      const tile = gs.board.find(t => t.id === pos);

      gs.endTurnPossible = true; // Default can end turn unless forced otherwise

      if (!tile) return;

      if (tile.type === 'PROPERTY' || tile.type === 'RAILROAD' || tile.type === 'UTILITY') {
          if (tile.ownerId && tile.ownerId !== player.id) {
              // Pay Rent
              // Simplified rent calculation for MVP
              let rent = 0;
              if (tile.rent && tile.rent.length > 0) rent = tile.rent[0]; // Base rent
              if (tile.type === 'RAILROAD') rent = 25; // Simple
              if (tile.type === 'UTILITY') rent = 10 * (gs.dice[0] + gs.dice[1]); // Simple rule

              // Check if owner owns all color group? (Skip for MVP for now or add later)

              if (player.money >= rent) {
                  player.money -= rent;
                  const owner = room.players.find(p => p.id === tile.ownerId);
                  if (owner) {
                      owner.money += rent;
                      gs.log(`${player.name} paid $${rent} rent to ${owner.name} for ${tile.name}`);
                  }
              } else {
                  // Bankrupt logic (Skip for MVP - just go negative)
                  player.money -= rent;
                  const owner = room.players.find(p => p.id === tile.ownerId);
                  if (owner) owner.money += rent;
                  gs.log(`${player.name} could not afford rent! Balance is negative.`);
              }
          } else if (!tile.ownerId) {
             // Offer to buy logic is handled by UI checking state, but we can set a flag
             gs.log(`${player.name} landed on ${tile.name}. Available for $${tile.price}`);
             gs.endTurnPossible = false; // Must decide to buy or skip
          }
      } else if (tile.type === 'GOTOJAIL') {
          player.position = 10; // Jail
          gs.log(`${player.name} went to Jail!`);
          // Jail logic later
      } else if (tile.type === 'CHANCE' || tile.type === 'COMMUNITY') {
          // Trigger Grammar Question
          const qIndex = Math.floor(Math.random() * questions.length);
          gs.currentQuestion = questions[qIndex];
          gs.log(`${player.name} drew a card! Solve this to get a reward.`);
          gs.endTurnPossible = false; // Must answer
      }
  }

  handleDisconnect(socket) {
    // Basic disconnect handling
    for (const [code, room] of this.rooms) {
      const index = room.players.findIndex(p => p.id === socket.id);
      if (index !== -1) {
        const player = room.players[index];
        room.players.splice(index, 1);
        this.io.to(code).emit('playerLeft', { players: room.players });

        if (room.players.length === 0) {
          this.rooms.delete(code);
        }
        break;
      }
    }
  }

  getRandomColor() {
    const colors = [
      '#ef4444', '#f97316', '#f59e0b', '#84cc16', '#10b981',
      '#06b6d4', '#3b82f6', '#6366f1', '#8b5cf6', '#d946ef'
    ];
    return colors[Math.floor(Math.random() * colors.length)];
  }
}

module.exports = GameManager;
