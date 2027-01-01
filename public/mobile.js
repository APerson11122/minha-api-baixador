const socket = io();
const byId = (id) => document.getElementById(id);
let joined = false;

byId("join-room").addEventListener("click", () => {
  const code = byId("room-input").value.trim();
  const name = byId("player-name").value.trim() || "Jogador";
  if (!/^\d{5}$/.test(code)) {
    byId("mobile-status").textContent = "O código deve ter 5 números.";
    return;
  }
  socket.emit("room:join", { code, name }, (result) => {
    if (!result?.ok) {
      byId("mobile-status").textContent = result?.error || "Não foi possível entrar.";
      return;
    }
    joined = true;
    byId("mobile-status").textContent = "Ligação estabelecida!";
    byId("joined-code").textContent = result.room.code;
    byId("joined-name").textContent = name;
    byId("controller").classList.remove("hidden");
    document.querySelector(".mobile-panel").classList.add("hidden");
  });
});

byId("mobile-character").addEventListener("change", (event) => {
  if (joined) socket.emit("player:character", { character: event.target.value });
});

socket.on("game:start", () => {
  if (joined) {
    const note = document.querySelector(".controller-note strong");
    note.textContent = "A partida começou!";
  }
});