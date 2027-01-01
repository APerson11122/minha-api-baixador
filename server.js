const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const crypto = require("crypto");

const app = express();
const server = http.createServer(app);
const io = new Server(server);
app.use(express.static("public"));

const rooms = new Map();
function makeCode() {
  let code;
  do { code = String(crypto.randomInt(10000, 100000)); } while (rooms.has(code));
  return code;
}
function snapshot(room) {
  return {
    code: room.code,
    hostId: room.hostId,
    players: [...room.players.values()].map(p => ({
      id: p.id, name: p.name, character: p.character, score: p.score, tracking: p.tracking
    })),
    startedAt: room.startedAt
  };
}
function broadcast(room) { io.to(room.code).emit("room:update", snapshot(room)); }

io.on("connection", socket => {
  socket.on("room:create", ({name} = {}, cb) => {
    const code = makeCode();
    const room = { code, hostId: socket.id, startedAt: null, players: new Map() };
    room.players.set(socket.id, {id: socket.id, name: String(name || "Anfitrião").slice(0,18), character:"Daniela", score:0, tracking:false});
    rooms.set(code, room);
    socket.join(code);
    cb?.({ok:true, room:snapshot(room)});
    broadcast(room);
  });

  socket.on("room:join", ({code,name} = {}, cb) => {
    const room = rooms.get(String(code || "").trim());
    if (!room) return cb?.({ok:false,error:"Sala não encontrada. Confirma o código."});
    if (room.players.size >= 8) return cb?.({ok:false,error:"Sala cheia (máximo 8 jogadores)."});
    const cleanName = String(name || "Jogador").trim().slice(0,18) || "Jogador";
    room.players.set(socket.id, {id:socket.id,name:cleanName,character:"Daniela",score:0,tracking:false});
    socket.join(room.code);
    cb?.({ok:true,room:snapshot(room)});
    broadcast(room);
  });

  socket.on("player:character", ({character} = {}) => {
    for (const room of rooms.values()) {
      const p = room.players.get(socket.id);
      if (p) {
        if (["Daniela","Lara","Manon","Megan","Sophia","Yoonchae"].includes(character)) p.character = character;
        broadcast(room); break;
      }
    }
  });

  socket.on("player:tracking", ({active} = {}) => {
    for (const room of rooms.values()) {
      const p = room.players.get(socket.id);
      if (p) { p.tracking = !!active; broadcast(room); break; }
    }
  });

  socket.on("player:score", ({points} = {}) => {
    const pts = Math.max(0, Math.min(20, Math.round(Number(points) || 0)));
    for (const room of rooms.values()) {
      const p = room.players.get(socket.id);
      if (p) { p.score += pts; broadcast(room); break; }
    }
  });

  socket.on("game:start", () => {
    for (const room of rooms.values()) {
      if (room.hostId === socket.id) {
        room.startedAt = Date.now() + 3000;
        io.to(room.code).emit("game:start", {startedAt:room.startedAt});
        broadcast(room); break;
      }
    }
  });

  socket.on("disconnect", () => {
    for (const [code, room] of rooms.entries()) {
      if (room.players.delete(socket.id)) {
        if (!room.players.size) rooms.delete(code);
        else {
          if (room.hostId === socket.id) room.hostId = room.players.keys().next().value;
          broadcast(room);
        }
      }
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Dance Arena ativo na porta ${PORT}`));