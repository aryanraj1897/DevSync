
import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Project from '../models/Project.js';

let io;

export const initializeSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL,
      methods: ['GET', 'POST', 'PUT', 'DELETE'],
      credentials: true,
    },
  });

  // Authenticate socket connections using JWT
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;

      if (!token) {
        return next(new Error('Authentication required.'));
      }

      const decoded = jwt.verify(
        token,
        process.env.JWT_SECRET
      );

      const user = await User.findById(decoded.id);

      if (!user) {
        return next(new Error('User not found.'));
      }

      socket.userId = user._id.toString();
      socket.userName = user.name;

      next();
    } catch (error) {
      next(new Error('Invalid or expired token.'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`User connected: ${socket.userName}`);

    // Join a project room after verifying membership
    socket.on('joinProject', async (projectId) => {
      try {
        const project = await Project.findOne({
          _id: projectId,
          members: socket.userId,
        });

        if (!project) {
          socket.emit('socketError', {
            message: 'Project not found or access denied.',
          });
          return;
        }

        socket.join(`project:${projectId}`);

        socket.emit('joinedProject', {
          projectId,
          message: 'Successfully joined project room.',
        });

        console.log(
          `${socket.userName} joined project: ${project.name}`
        );
      } catch (error) {
        socket.emit('socketError', {
          message: 'Unable to join project room.',
        });
      }
    });

    socket.on('disconnect', () => {
      console.log(`User disconnected: ${socket.userName}`);
    });
  });

  console.log('Socket.IO initialized successfully!');

  return io;
};

export const getIO = () => {
  if (!io) {
    throw new Error('Socket.IO has not been initialized.');
  }

  return io;
};
