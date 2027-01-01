const socket = io();
const byId = (id) => document.getElementById(id);
let currentRoom = null;

const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || window.innerWidth < 700;
byId("device-label").textContent = isMobile ? "DISPOSITIVO MÓVEL" : "MODO COMPUTADOR";

byId("create-room").addEventListener("click", () => {
  socket.emit("room:create", { name: "Anfitrião" }, (result) => {
    if (!result?.ok) return byId("status").textContent = "Não foi possível criar a sala.";
    currentRoom = result.room;
    byId("room-empty").classList.add("hidden");
    byId("room-details").classList.remove("hidden");
    byId("room-code").textContent = result.room.code;
    byId("status").textContent = "Sala criada! À espera dos jogadores.";
    renderPlayers(result.room.players);
  });
});

function renderPlayers(players) {
  byId("player-list").innerHTML = "";
  players.forEach((player) => {
    const row = document.createElement("div");
    row.className = "player";
    const name = document.createElement("span");
    name.textContent = player.name;
    const character = document.createElement("span");
    character.textContent = player.character;
    row.append(name, character);
    byId("player-list").append(row);
  });
}

socket.on("room:update", (room) => {
  if (!currentRoom || room.code !== currentRoom.code) return;
  currentRoom = room;
  renderPlayers(room.players);
});

byId("start-game").addEventListener("click", () => {
  socket.emit("game:start");
  byId("status").textContent = "Partida a começar! Reproduz o vídeo quando estiveres pronto.";
});

socket.on("game:start", ({ startedAt }) => {
  const wait = Math.max(0, startedAt - Date.now());
  byId("status").textContent = "Preparados… a partida começa em 3 segundos!";
  setTimeout(() => byId("status").textContent = "DANÇA! Segue a coreografia no vídeo.", wait);
});

byId("characters").addEventListener("click", (event) => {
  const button = event.target.closest("[data-character]");
  if (!button) return;
  document.querySelectorAll(".character").forEach((item) => item.classList.remove("selected"));
  button.classList.add("selected");
  socket.emit("player:character", { character: button.dataset.character });
});