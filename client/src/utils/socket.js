import { io } from 'socket.io-client';

export const API_BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
const SOCKET_URL = (import.meta.env.VITE_SOCKET_URL || API_BASE_URL || undefined);

export const apiUrl = (path) => `${API_BASE_URL}${path}`;

let socketInstance = null;

export const getSocket = () => {
  if (!socketInstance) {
    socketInstance = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
    });
  }
  return socketInstance;
};
