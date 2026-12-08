
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");
const app = express();
const server = http.createServer(app);
const io = new Server(server);
app.get("/", (req, res) => res.sendFile(path.join(__dirname, "index.html")));
app.get(["/game.js", "/style.css", "/rounds.json"], (req, res) => res.sendFile(path.join(__dirname, req.path.slice(1))));

const rooms = new Map();
const makeCode = () => String(Math.floor(100000 + Math.random()*900000));
function publicState(room) {
  return {
    code: room.code, round: room.round, started: room.started,
    players: [...room.players.values()].map(p => ({id:p.id, name:p.name, online:true})),
    discoveries: room.discoveries, solved: room.solved,
    activity: room.activity.slice(-12), startedAt: room.startedAt
  };
}
function log(room, message) {
  room.activity.push({message, at: Date.now()});
  if(room.activity.length > 30) room.activity.shift();
}
io.on("connection", socket => {
  socket.on("createRoom", ({name}, cb) => {
    let code; do { code=makeCode(); } while(rooms.has(code));
    const room={code, round:1, started:false, players:new Map(), discoveries:[], solved:[], activity:[], startedAt:null};
    room.players.set(socket.id,{id:socket.id,name:(name||"Player 1").slice(0,20)});
    rooms.set(code,room); socket.join(code);
    cb({ok:true,code,state:publicState(room)});
    io.to(code).emit("state",publicState(room));
  });
  socket.on("joinRoom", ({code,name}, cb) => {
    const room=rooms.get(String(code||"").trim());
    if(!room) return cb({ok:false,error:"Room code not found. Check the code and try again."});
    if(room.players.size>=2 && !room.players.has(socket.id)) return cb({ok:false,error:"This room already has two players."});
    room.players.set(socket.id,{id:socket.id,name:(name||"Player 2").slice(0,20)});
    socket.join(room.code); log(room, `${name||"A player"} joined the room.`);
    cb({ok:true,code:room.code,state:publicState(room)});
    io.to(room.code).emit("state",publicState(room));
  });
  socket.on("startGame", () => {
    const room=[...rooms.values()].find(r=>r.players.has(socket.id));
    if(!room || room.players.size!==2) return;
    room.started=true; room.startedAt=Date.now(); log(room,"The escape challenge has begun.");
    io.to(room.code).emit("state",publicState(room));
  });
  socket.on("discover", ({text}) => {
    const room=[...rooms.values()].find(r=>r.players.has(socket.id));
    if(!room || !room.started) return;
    const item={text:String(text).slice(0,160),by:room.players.get(socket.id).name,round:room.round};
    if(!room.discoveries.some(x=>x.text===item.text && x.round===item.round)) room.discoveries.push(item);
    log(room,`${item.by} discovered: ${item.text}`);
    io.to(room.code).emit("state",publicState(room));
  });
  socket.on("solve", ({answer}) => {
    const room=[...rooms.values()].find(r=>r.players.has(socket.id));
    if(!room || !room.started) return;
    io.to(room.code).emit("answerAttempt",{by:room.players.get(socket.id).name,answer:String(answer).slice(0,80)});
  });
  socket.on("advance", ({round}) => {
    const room=[...rooms.values()].find(r=>r.players.has(socket.id));
    if(!room || !room.started || room.round!==round) return;
    room.solved.push(round);
    if(room.round<25) room.round++;
    log(room, room.round===25 && room.solved.includes(25) ? "The final escape is complete!" : `Both players advanced to Round ${room.round}.`);
    io.to(room.code).emit("state",publicState(room));
  });
  socket.on("chat", ({message}) => {
    const room=[...rooms.values()].find(r=>r.players.has(socket.id));
    if(!room || !message || !message.trim()) return;
    const item={name:room.players.get(socket.id).name,message:String(message).slice(0,300),at:Date.now()};
    io.to(room.code).emit("chat",item);
    log(room,`${item.name}: ${item.message}`);
    io.to(room.code).emit("state",publicState(room));
  });
  socket.on("disconnect", () => {
    for(const room of rooms.values()) if(room.players.has(socket.id)) {
      const p=room.players.get(socket.id); room.players.delete(socket.id);
      log(room,`${p.name} disconnected. The room is waiting for them or a replacement player.`);
      io.to(room.code).emit("state",publicState(room));
    }
  });
});
const PORT=process.env.PORT||3000;
server.listen(PORT,()=>console.log(`The 25 Locks running on http://localhost:${PORT}`));
