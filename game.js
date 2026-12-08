const socket=io();let myName="",myCode="",isHost=false,state=null,rounds=[];
const $=id=>document.getElementById(id);
fetch("/rounds.json").then(r=>r.json()).then(x=>rounds=x);
socket.on("connect",()=>{$("connection").textContent="● CONNECTED";$("connection").style.color="#79d4d0"});
socket.on("disconnect",()=>{$("connection").textContent="● RECONNECTING";$("connection").style.color="#ff9a8c"});
function enterRoom(result){myCode=result.code;state=result.state;$("entry").classList.add("hidden");$("game").classList.remove("hidden");$("codeLabel").textContent=myCode;render();}
$("createBtn").onclick=()=>{myName=$("playerName").value.trim()||"Player 1";socket.emit("createRoom",{name:myName},r=>r.ok? (isHost=true,enterRoom(r)) : $("entryError").textContent=r.error)};
$("joinBtn").onclick=()=>{myName=$("playerName").value.trim()||"Player 2";socket.emit("joinRoom",{name:myName,code:$("roomCode").value},r=>r.ok?enterRoom(r):$("entryError").textContent=r.error)};
$("copyCode").onclick=()=>navigator.clipboard?.writeText(myCode).then(()=>$("copyCode").textContent="COPIED");
$("startBtn").onclick=()=>socket.emit("startGame");
socket.on("state",s=>{if(s.code===myCode){state=s;render()}});
function render(){
 if(!state)return;
 $("p1name").textContent=state.players[0]?.name||"Waiting…";$("p2name").textContent=state.players[1]?.name||"Waiting…";
 $("p1status").textContent=state.players[0]?"●":"○";$("p2status").textContent=state.players[1]?"●":"○";
 $("startBtn").disabled=state.players.length!==2;$("waiting").classList.toggle("hidden",state.started);$("playArea").classList.toggle("hidden",!state.started);
 $("roundNo").textContent=String(state.round).padStart(2,"0");
 const r=rounds[state.round-1];if(r){$("roomTitle").textContent=r.title;$("objective").textContent=r.objective;$("brief").textContent=r.brief}
 $("discoveries").innerHTML=state.discoveries.filter(d=>d.round===state.round).map(d=>`<p class="discovery">✦ ${esc(d.text)} <small>— ${esc(d.by)}</small></p>`).join("")||'<p class="muted">No discoveries yet. Investigate the room together.</p>';
 $("activity").innerHTML=state.activity.slice(-8).reverse().map(a=>`<div class="activity-item">${esc(a.message)}</div>`).join("");
 $("advanceBtn").textContent=state.round===25?"COMPLETE THE ESCAPE →":"WE SOLVED IT — UNLOCK NEXT ROOM →";
}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
document.querySelectorAll(".clue").forEach(b=>b.onclick=()=>socket.emit("discover",{text:b.dataset.clue}));
$("submitAnswer").onclick=()=>{let a=$("answer").value.trim();if(!a)return;socket.emit("solve",{answer:a});$("answer").value="";$("activity").insertAdjacentHTML("afterbegin",`<div class="activity-item">You submitted an answer. Discuss it with your partner.</div>`)};
socket.on("answerAttempt",a=>{$("activity").insertAdjacentHTML("afterbegin",`<div class="activity-item">${esc(a.by)} submitted a solution for the team to discuss.</div>`)});
$("advanceBtn").onclick=()=>{if(confirm("Have both players agreed that this room is solved?"))socket.emit("advance",{round:state.round})};
function sendChat(){const m=$("chatInput").value.trim();if(!m)return;socket.emit("chat",{message:m});$("chatInput").value=""}
$("sendChat").onclick=sendChat;$("chatInput").addEventListener("keydown",e=>{if(e.key==="Enter")sendChat()});
socket.on("chat",m=>{$("chatLog").insertAdjacentHTML("beforeend",`<p><b>${esc(m.name)}:</b> ${esc(m.message)}</p>`);$("chatLog").scrollTop=$("chatLog").scrollHeight});
