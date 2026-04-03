const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

// --- In-memory state ---
const rooms = new Map();      // roomName -> Set of socket IDs
const users = new Map();      // socketId -> { username, room }
const roomMessages = new Map(); // roomName -> [{username, message, time}]

const MAX_HISTORY = 50;

// --- REST endpoints ---
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Chat server is running' });
});

app.get('/api/rooms', (req, res) => {
  const roomList = [];
  rooms.forEach((members, name) => {
    roomList.push({ name, memberCount: members.size });
  });
  res.json({ rooms: roomList });
});

// --- Helpers ---
function getRoomUsers(room) {
  const members = rooms.get(room) || new Set();
  return [...members].map((id) => users.get(id)?.username).filter(Boolean);
}

function addMessage(room, data) {
  if (!roomMessages.has(room)) roomMessages.set(room, []);
  const msgs = roomMessages.get(room);
  msgs.push(data);
  if (msgs.length > MAX_HISTORY) msgs.shift();
}

// --- Socket.io ---
io.on('connection', (socket) => {
  console.log(`🔌 Socket connected: ${socket.id}`);

  // Join a room
  socket.on('join_room', ({ username, room }) => {
    // Leave any previous room
    const prev = users.get(socket.id);
    if (prev) {
      socket.leave(prev.room);
      const prevMembers = rooms.get(prev.room);
      if (prevMembers) prevMembers.delete(socket.id);

      const leaveMsg = { system: true, message: `${prev.username} left the room`, time: new Date().toISOString() };
      addMessage(prev.room, leaveMsg);
      io.to(prev.room).emit('system_message', leaveMsg);
      io.to(prev.room).emit('room_users', { room: prev.room, users: getRoomUsers(prev.room) });
    }

    // Join new room
    socket.join(room);
    users.set(socket.id, { username, room });

    if (!rooms.has(room)) rooms.set(room, new Set());
    rooms.get(room).add(socket.id);

    // Send room history to the joining user
    const history = roomMessages.get(room) || [];
    socket.emit('room_history', { room, messages: history });

    // Announce join
    const joinMsg = { system: true, message: `${username} joined the room`, time: new Date().toISOString() };
    addMessage(room, joinMsg);
    io.to(room).emit('system_message', joinMsg);

    // Update user list for everyone in room
    io.to(room).emit('room_users', { room, users: getRoomUsers(room) });

    console.log(`👤 ${username} joined room: ${room}`);
  });

  // Send a message
  socket.on('send_message', ({ message }) => {
    const user = users.get(socket.id);
    if (!user) return;

    const payload = {
      username: user.username,
      message: message.trim(),
      time: new Date().toISOString(),
      socketId: socket.id,
    };

    addMessage(user.room, payload);
    io.to(user.room).emit('receive_message', payload);
  });

  // Typing indicator
  socket.on('typing', ({ isTyping }) => {
    const user = users.get(socket.id);
    if (!user) return;
    socket.to(user.room).emit('user_typing', { username: user.username, isTyping });
  });

  // Disconnect
  socket.on('disconnect', () => {
    const user = users.get(socket.id);
    if (user) {
      const { username, room } = user;
      const members = rooms.get(room);
      if (members) {
        members.delete(socket.id);
        if (members.size === 0) rooms.delete(room);
      }
      users.delete(socket.id);

      const leaveMsg = { system: true, message: `${username} disconnected`, time: new Date().toISOString() };
      addMessage(room, leaveMsg);
      io.to(room).emit('system_message', leaveMsg);
      io.to(room).emit('room_users', { room, users: getRoomUsers(room) });

      console.log(`❌ ${username} disconnected`);
    }
  });
});

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => {
  console.log(`🚀 Chat server running on http://localhost:${PORT}`);
});
