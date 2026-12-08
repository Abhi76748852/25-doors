# The 25 Locks — Cooperative Online Escape Room

## Run locally
1. Install Node.js 18 or newer.
2. Extract this folder.
3. Open a terminal in this folder.
4. Run `npm install`
5. Run `npm start`
6. Open http://localhost:3000 in two browser windows/devices on the same network.

## Put it online
Deploy this Node.js project to a host that supports persistent WebSocket connections (for example Render, Railway, or a VPS). Set the start command to `npm start`. Share the deployed URL and six-digit room code with your friend.

## Current prototype scope
- Real Socket.IO room creation and joining with a six-digit code.
- Two-player room limit and shared live room state.
- Shared discoveries, activity feed, and in-game text chat.
- 25 themed room briefs and cooperative puzzle concepts.
- Mobile-responsive interface.

## Important prototype limitations
This is a playable multiplayer foundation, not the finished 25-room commercial game. Puzzle answers are not yet validated by a server-side puzzle engine; the team advances after confirming together. The room visuals are stylized 2D interface art rather than fully navigable 3D environments. Voice chat, robust reconnect/resume, persistent accounts, and anti-cheat validation are not implemented yet. Rooms are held in server memory and reset when the server restarts.
