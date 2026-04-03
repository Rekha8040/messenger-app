# 💬 ChatWave — Real-Time Chat Application

A real-time chat application built with **Node.js**, **Express**, and **Socket.io**, featuring multiple rooms, typing indicators, and message history.

## 🚀 Features

- **Real-Time Messaging** — WebSocket-powered instant messaging via Socket.io
- **Multiple Rooms** — Join any named room (General, Tech, Random, Gaming, or custom)
- **Typing Indicators** — See when others are typing in real time
- **Message History** — Last 50 messages persisted in memory per room
- **Online Users Sidebar** — See who's in the room live
- **System Messages** — Join/leave notifications
- **Responsive UI** — Works on desktop and mobile

## 🛠 Tech Stack

| Layer | Tech |
|-------|------|
| Runtime | Node.js |
| Framework | Express.js |
| WebSockets | Socket.io |
| Frontend | Vanilla HTML/CSS/JS |

## 📁 Project Structure

```
realtime-chat/
├── backend/
│   ├── .env.example
│   ├── package.json
│   └── server.js
└── frontend/
    └── index.html
```

## ⚙️ Setup & Run

### Prerequisites
- Node.js v18+

### Backend

```bash
cd backend
cp .env.example .env
npm install
npm run dev    # Starts on http://localhost:4000
```

### Frontend

Open `frontend/index.html` in your browser, or serve with:

```bash
npx serve frontend
```

> Open multiple tabs to chat with yourself and test real-time features!

## 📡 Socket Events

### Client → Server
| Event | Payload | Description |
|-------|---------|-------------|
| `join_room` | `{ username, room }` | Join a chat room |
| `send_message` | `{ message }` | Send a message to the room |
| `typing` | `{ isTyping }` | Broadcast typing status |

### Server → Client
| Event | Payload | Description |
|-------|---------|-------------|
| `room_history` | `{ room, messages }` | Last 50 messages on join |
| `receive_message` | `{ username, message, time }` | New message |
| `system_message` | `{ message, time }` | Join/leave notifications |
| `room_users` | `{ room, users }` | Updated user list |
| `user_typing` | `{ username, isTyping }` | Typing indicator |

## 🌐 REST Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Server health check |
| GET | `/api/rooms` | List active rooms and member counts |
