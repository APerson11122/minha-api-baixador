const socket=io();let joined=false,room=null;const $=id=>document.getElementById(id);
$("join-btn").onclick=()=>socket.emit("room:join",{code:$("code-input").value.trim(),name:$("name").value.trim()||"Jogador"},r=>{if(!r.ok){$("join-status").textContent=r.error;return}joined=true;room=r.room;$("join").classList.add("hidden");$("member").classList.remove("hidden");$("room-code").textContent=r.room.code;$("hello").textContent="Olá, "+($("name").value.trim()||"Jogador")+"!";render(r.room)});
function render(r){room=r;const c=r.choreographies.find(x=>x.id===r.selectedChoreo);$("character").replaceChildren();(c?.members||[]).forEach(m=>{const o=document.createElement("option");o.value=m;o.textContent=m;$("character").append(o)});if(c&&c.members.length)$("character").value=c.members[0];}
socket.on("room:update",r=>{if(joined&&r.code===room.code)render(r)});
$("yes").onclick=()=>{socket.emit("player:ready",{wantsToPlay:true});$("choice").textContent="Escolheste jogar."};
$("no").onclick=()=>{socket.emit("player:ready",{wantsToPlay:false});$("choice").textContent="Vais assistir."};
$("character").onchange=()=>socket.emit("player:character",{character:$("character").value});
socket.on("game:countdown",()=>{$("choice").textContent="A partida vai começar!";});
