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
  do {
    code = crypto.randomInt(10000, 100000).toString();
  } while (rooms.has(code));
  return code;
}

function publicRoom(room) {
  return {
    code: room.code,
    hostId: room.hostId,
    players: [...room.players.values()].map(({ id, name, character, score }) => ({
      id, name, character, score
    })),
    song: room.song,
    startedAt: room.startedAt
  };
}

function emitRoom(room) {
  io.to(room.code).emit("room:update", publicRoom(room));
}

io.on("connection", (socket) => {
  socket.on("room:create", ({ name } = {}, callback) => {
    const code = makeCode();
    const cleanName = String(name || "Anfitrião").trim().slice(0, 18) || "Anfitrião";
    const room = {
      code,
      hostId: socket.id,
      players: new Map(),
      song: "pinky-up",
      startedAt: null
    };
    room.players.set(socket.id, {
      id: socket.id, name: cleanName, character: "Daniela", score: 0
    });
    rooms.set(code, room);
    socket.join(code);
    callback?.({ ok: true, room: publicRoom(room) });
    emitRoom(room);
  });

  socket.on("room:join", ({ code, name } = {}, callback) => {
    const room = rooms.get(String(code || "").trim());
    if (!room) return callback?.({ ok: false, error: "Sala não encontrada. Confirma o código." });
    if (room.startedAt) return callback?.({ ok: false, error: "Esta partida já começou." });
    if (room.players.size >= 8) return callback?.({ ok: false, error: "A sala está cheia (máximo 8 jogadores)." });

    const cleanName = String(name || "Jogador").trim().slice(0, 18) || "Jogador";
    room.players.set(socket.id, {
      id: socket.id, name: cleanName, character: "Lara", score: 0
    });
    socket.join(room.code);
    callback?.({ ok: true, room: publicRoom(room) });
    emitRoom(room);
  });

  socket.on("player:character", ({ character } = {}) => {
    for (const room of rooms.values()) {
      const player = room.players.get(socket.id);
      if (player) {
        const allowed = ["Daniela", "Lara", "Manon", "Megan", "Sophia", "Yoonchae"];
        if (allowed.includes(character)) player.character = character;
        emitRoom(room);
        break;
      }
    }
  });

  socket.on("game:start", () => {
    for (const room of rooms.values()) {
      if (room.hostId === socket.id) {
        room.startedAt = Date.now() + 3000;
        io.to(room.code).emit("game:start", { startedAt: room.startedAt });
        emitRoom(room);
        break;
      }
    }
  });

  socket.on("player:score", ({ points } = {}) => {
    const safePoints = Math.max(0, Math.min(100, Number(points) || 0));
    for (const room of rooms.values()) {
      const player = room.players.get(socket.id);
      if (player && room.startedAt) {
        player.score += safePoints;
        emitRoom(room);
        break;
      }
    }
  });

  socket.on("disconnect", () => {
    for (const [code, room] of rooms.entries()) {
      if (room.players.delete(socket.id)) {
        if (room.players.size === 0) rooms.delete(code);
        else {
          if (room.hostId === socket.id) room.hostId = room.players.keys().next().value;
          emitRoom(room);
        }
      }
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Dance Arena ativo na porta ${PORT}`));