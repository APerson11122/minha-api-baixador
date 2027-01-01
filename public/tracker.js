(() => {
  const video=document.getElementById("camera-video"),canvas=document.getElementById("camera-canvas");
  const start=document.getElementById("camera-start"),stop=document.getElementById("camera-stop");
  if(!video||!canvas||!start||!stop)return;
  const ctx=canvas.getContext("2d");const status=document.getElementById("hand-status"),moveLabel=document.getElementById("hand-move"),scoreLabel=document.getElementById("local-score"),placeholder=document.getElementById("camera-placeholder"),state=document.getElementById("tracking-state");
  const socket=window.io?io():null;let stream=null,model=null,running=false,lastX=null,lastY=null,lastMoveAt=0,score=0,lastSent=0,rafBusy=false;
  const names={up:"Mão para cima",down:"Mão para baixo",left:"Mão para a esquerda",right:"Mão para a direita"};
  function setStatus(t){status.textContent=t;}
  function drawHand(points){ctx.strokeStyle="#ff4fa3";ctx.fillStyle="#fff";ctx.lineWidth=4;
    const links=[[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];
    links.forEach(([a,b])=>{ctx.beginPath();ctx.moveTo(points[a].x*canvas.width,points[a].y*canvas.height);ctx.lineTo(points[b].x*canvas.width,points[b].y*canvas.height);ctx.stroke();});
    points.forEach(p=>{ctx.beginPath();ctx.arc(p.x*canvas.width,p.y*canvas.height,4,0,Math.PI*2);ctx.fill();});
  }
  function onResults(results){
    if(!running)return;canvas.width=video.videoWidth||640;canvas.height=video.videoHeight||480;ctx.clearRect(0,0,canvas.width,canvas.height);
    if(results.image)ctx.save(),ctx.translate(canvas.width,0),ctx.scale(-1,1),ctx.drawImage(results.image,0,0,canvas.width,canvas.height),ctx.restore();
    const hands=results.multiHandLandmarks||[],labels=results.multiHandedness||[];
    let idx=labels.findIndex(h=>(h.label||h.classification?.[0]?.label)==="Right");
    if(idx<0&&hands.length===1)idx=0;
    if(idx<0||!hands[idx]){setStatus("Mão direita não detetada");lastX=lastY=null;moveLabel.textContent="—";return;}
    const p=hands[idx];drawHand(p);setStatus("Mão direita detetada");
    const wrist=p[0],middle=p[9],x=(wrist.x+middle.x)/2,y=(wrist.y+middle.y)/2,now=performance.now();
    if(lastX!==null&&now-lastMoveAt>180){
      const dx=x-lastX,dy=y-lastY;let direction=null;
      if(Math.abs(dx)>0.045&&Math.abs(dx)>Math.abs(dy)*1.15)direction=dx>0?"left":"right";
      else if(Math.abs(dy)>0.045)direction=dy>0?"down":"up";
      if(direction){moveLabel.textContent=names[direction];score+=10;scoreLabel.textContent=String(score);lastMoveAt=now;
        if(socket&&now-lastSent>500){socket.emit("player:score",{points:10});lastSent=now;}
      }
    }
    lastX=x;lastY=y;
  }
  async function startCamera(){
    if(running)return;
    if(!navigator.mediaDevices?.getUserMedia){setStatus("Este navegador não disponibiliza a câmara.");return;}
    start.disabled=true;setStatus("A pedir acesso à câmara…");
    try{
      stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"user",width:{ideal:640},height:{ideal:480}},audio:false});
      video.srcObject=stream;await video.play();placeholder?.classList.add("hidden");
      if(typeof Hands==="undefined")throw new Error("Não foi possível carregar o modelo de reconhecimento. Verifica a ligação à internet.");
      model=new Hands({locateFile:file=>`https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`});
      model.setOptions({maxNumHands:2,modelComplexity:1,minDetectionConfidence:.65,minTrackingConfidence:.6});
      model.onResults(onResults);running=true;stop.disabled=false;start.textContent="Câmara ativa";if(state)state.textContent="ATIVO";
      socket?.emit("player:tracking",{active:true});
      const loop=async()=>{if(!running)return;if(video.readyState>=2&&!rafBusy){rafBusy=true;try{await model.send({image:video});}catch(e){setStatus("Erro no reconhecimento. Tenta reiniciar a câmara.");}finally{rafBusy=false;}}requestAnimationFrame(loop);};loop();
    }catch(err){stream?.getTracks().forEach(t=>t.stop());stream=null;start.disabled=false;setStatus(err.name==="NotAllowedError"?"Acesso à câmara recusado. Permite a câmara nas definições do navegador.":(err.message||"Não foi possível iniciar a câmara."));}
  }
  function stopCamera(){running=false;stream?.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;ctx.clearRect(0,0,canvas.width,canvas.height);start.disabled=false;start.textContent="Ativar câmara";stop.disabled=true;setStatus("Câmara desligada");moveLabel.textContent="—";if(state)state.textContent="DESLIGADO";socket?.emit("player:tracking",{active:false});}
  start.addEventListener("click",startCamera);stop.addEventListener("click",stopCamera);window.addEventListener("pagehide",stopCamera);
})();