const socket=io();const byId=id=>document.getElementById(id);let currentRoom=null;
if(byId("device-label"))byId("device-label").textContent=/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)?"DISPOSITIVO MÓVEL":"MODO COMPUTADOR";
if(byId("create-room"))byId("create-room").addEventListener("click",()=>socket.emit("room:create",{name:"Anfitrião"},result=>{
 if(!result?.ok)return byId("status").textContent="Não foi possível criar a sala.";
 currentRoom=result.room;byId("room-empty").classList.add("hidden");byId("room-details").classList.remove("hidden");byId("room-code").textContent=result.room.code;byId("status").textContent="Sala criada! À espera dos jogadores.";renderPlayers(result.room.players);
}));
function renderPlayers(players){const list=byId("player-list");list.replaceChildren();players.forEach(p=>{const row=document.createElement("div");row.className="player";const n=document.createElement("span");n.textContent=p.name;const info=document.createElement("span");info.textContent=p.character+(p.tracking?" · câmara ligada":"");row.append(n,info);list.append(row);});}
socket.on("room:update",room=>{if(currentRoom&&room.code===currentRoom.code){currentRoom=room;renderPlayers(room.players);}});
if(byId("start-game"))byId("start-game").addEventListener("click",()=>socket.emit("game:start"));
socket.on("game:start",()=>{const s=byId("status");if(s)s.textContent="Partida iniciada! Segue a coreografia no vídeo.";});
if(byId("characters"))byId("characters").addEventListener("click",e=>{const b=e.target.closest("[data-character]");if(!b)return;document.querySelectorAll(".character").forEach(x=>x.classList.remove("selected"));b.classList.add("selected");socket.emit("player:character",{character:b.dataset.character});});