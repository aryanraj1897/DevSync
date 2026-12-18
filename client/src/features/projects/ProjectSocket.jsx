
import { useEffect } from 'react';
import { connectSocket } from '../../services/socket';

function ProjectSocket({ projectId }) {
  useEffect(() => {
    if (!projectId) return;

    const socket = connectSocket();

    if (!socket) return;

    const joinRoom = () => {
      socket.emit('joinProject', projectId);
    };

    if (socket.connected) {
      joinRoom();
    } else {
      socket.once('connect', joinRoom);
    }

    socket.on('joinedProject', (data) => {
      console.log('Project Room:', data.message);
    });

    socket.on('socketError', (data) => {
      console.error('Project Socket Error:', data.message);
    });

    return () => {
      socket.off('joinedProject');
      socket.off('socketError');
      socket.off('connect', joinRoom);
    };
  }, [projectId]);

  return null;
}

export default ProjectSocket;
