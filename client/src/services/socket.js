
import { io } from 'socket.io-client';

const SOCKET_URL = 'http://localhost:5000';

let socket;

export const connectSocket = () => {
  const token = localStorage.getItem('devsync_token');

  if (!token) {
    console.error('Socket connection failed: No authentication token.');
    return null;
  }

  if (socket?.connected) {
    return socket;
  }

  if (socket) {
    socket.auth = { token };
    socket.connect();
    return socket;
  }

  socket = io(SOCKET_URL, {
    auth: {
      token,
    },
    withCredentials: true,
    autoConnect: true,
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 1000,
  });

  socket.on('connect', () => {
    console.log('DevSync Socket Connected:', socket.id);
  });

  socket.on('connect_error', (error) => {
    console.error('Socket Connection Error:', error.message);
  });

  socket.on('disconnect', (reason) => {
    console.log('Socket Disconnected:', reason);
  });

  return socket;
};

export const getSocket = () => socket;

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};
