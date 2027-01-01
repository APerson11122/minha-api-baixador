const express=require("express"),http=require("http"),crypto=require("crypto");
const {Server}=require("socket.io");
const app=express(),server=http.createServer(app),io=new Server(server);
app.use(express.static("public"));
const rooms=new Map();
const MEMBERS=["Daniela","Lara","Manon","Megan","Sophia","Yoonchae"];
const DEFAULT={title:"PINKY UP",url:"https://www.youtube.com/watch?v=f58F9krquUc",videoId:"f58F9krquUc",mirror:true,members:MEMBERS};
function code(){let c;do{c=String(crypto.randomInt(10000,100000))}while(rooms.has(c));return c}
function snap(r){return {code:r.code,hostId:r.hostId,startedAt:r.startedAt,phase:r.phase,players:[...r.players.values()],choreographies:r.choreographies,selectedChoreo:r.selectedChoreo}}
function update(r){io.to(r.code).emit("room:update",snap(r))}
function videoId(url){try{const u=new URL(url);if(u.hostname.includes("youtu.be"))return u.pathname.slice(1).split("/")[0];if(u.hostname.includes("youtube.com"))return u.searchParams.get("v")||u.pathname.split("/").filter(Boolean).pop();}catch{}return null}
function cleanMembers(a){return [...new Set((Array.isArray(a)?a:[]).map(x=>String(x).trim()).filter(x=>x.length>0&&x.length<30))].slice(0,12)}
io.on("connection",s=>{
 s.on("room:create",({name}={},cb)=>{const c=code(),r={code:c,hostId:s.id,players:new Map(),phase:"lobby",startedAt:null,choreographies:[{...DEFAULT,id:"default"}],selectedChoreo:"default"};r.players.set(s.id,{id:s.id,name:String(name||"Anfitrião").slice(0,18),host:true,wantsToPlay:true,character:"Daniela",score:0,tracking:false});rooms.set(c,r);s.join(c);cb?.({ok:true,room:snap(r)});update(r)});
 s.on("room:join",({code:c,name}={},cb)=>{const r=rooms.get(String(c||"").trim());if(!r)return cb?.({ok:false,error:"Sala não encontrada."});if(r.phase!=="lobby")return cb?.({ok:false,error:"A partida já começou."});if(r.players.size>=8)return cb?.({ok:false,error:"Sala cheia (máximo 8 jogadores)."});r.players.set(s.id,{id:s.id,name:String(name||"Jogador").trim().slice(0,18)||"Jogador",host:false,wantsToPlay:false,character:"",score:0,tracking:false});s.join(r.code);cb?.({ok:true,room:snap(r)});update(r)});
 function find(){for(const r of rooms.values())if(r.players.has(s.id))return r;return null}
 s.on("player:ready",({wantsToPlay}={})=>{const r=find();if(!r||r.phase!=="lobby")return;const p=r.players.get(s.id);if(!p.host)p.wantsToPlay=!!wantsToPlay;update(r)});
 s.on("player:character",({character}={})=>{const r=find();if(!r)return;const p=r.players.get(s.id);if(p) {const c=r.choreographies.find(x=>x.id===r.selectedChoreo);if(c?.members.includes(character))p.character=character;update(r)}});
 s.on("choreo:add",({url,title,mirror,members}={},cb)=>{const r=find();if(!r||r.hostId!==s.id)return cb?.({ok:false,error:"Só o anfitrião pode adicionar coreografias."});const id=videoId(String(url||""));if(!id)return cb?.({ok:false,error:"Link do YouTube inválido ou não suportado."});const roster=cleanMembers(members);const ch={id:crypto.randomBytes(5).toString("hex"),title:String(title||"Nova coreografia").slice(0,60),url:String(url),videoId:id,mirror:!!mirror,members:roster.length?roster:["Jogador 1"]};r.choreographies.push(ch);r.selectedChoreo=ch.id;for(const p of r.players.values())p.character=ch.members[0];cb?.({ok:true,choreo:ch});update(r)});
 s.on("choreo:select",({id}={})=>{const r=find();if(!r||r.hostId!==s.id||r.phase!=="lobby")return;const ch=r.choreographies.find(x=>x.id===id);if(!ch)return;r.selectedChoreo=id;for(const p of r.players.values())if(!ch.members.includes(p.character))p.character=ch.members[0];update(r)});
 s.on("game:start",(_,cb)=>{const r=find();if(!r||r.hostId!==s.id)return cb?.({ok:false,error:"Só o anfitrião pode começar."});if(r.phase!=="lobby")return cb?.({ok:false,error:"A partida já foi iniciada."});const active=[...r.players.values()].filter(p=>p.wantsToPlay);if(!active.length)return cb?.({ok:false,error:"É necessário pelo menos um jogador que queira jogar."});r.phase="countdown";r.startedAt=Date.now()+3500;io.to(r.code).emit("game:countdown",{startedAt:r.startedAt,videoId:r.choreographies.find(x=>x.id===r.selectedChoreo).videoId});update(r);cb?.({ok:true})});
 s.on("player:tracking",({active}={})=>{const r=find(),p=r?.players.get(s.id);if(p){p.tracking=!!active;update(r)}});
 s.on("player:score",({points}={})=>{const r=find(),p=r?.players.get(s.id);if(p&&r.phase==="playing") {p.score+=Math.max(0,Math.min(20,Math.round(Number(points)||0)));update(r)}});
 s.on("game:playing",()=>{const r=find();if(r&&r.hostId===s.id&&r.phase==="countdown"){r.phase="playing";io.to(r.code).emit("game:playing");update(r)}});
 s.on("disconnect",()=>{const r=find();if(!r)return;r.players.delete(s.id);if(!r.players.size)rooms.delete(r.code);else{if(r.hostId===s.id){const next=r.players.keys().next().value;r.hostId=next;r.players.get(next).host=true}update(r)}});
});
server.listen(process.env.PORT||3000,()=>console.log("Dance Arena v2 online"));