import http from 'node:http';
import type { AddressInfo } from 'node:net';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { io as createClient, Socket } from 'socket.io-client';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app } from '../../src/app.js';
import { env } from '../../src/config/env.js';
import { Conversation } from '../../src/models/Conversation.js';
import { Message } from '../../src/models/Message.js';
import { User } from '../../src/models/User.js';
import { initSocketServer, SocketAck } from '../../src/sockets/index.js';
import { registerTestDatabaseHooks } from '../setup.js';

registerTestDatabaseHooks();

let httpServer: http.Server;
let baseUrl: string;

beforeAll(async () => {
  httpServer = http.createServer(app);
  initSocketServer(httpServer);
  await new Promise<void>((resolve) => {
    httpServer.listen(0, '127.0.0.1', () => resolve());
  });
  const addr = httpServer.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

afterAll(async () => {
  await new Promise<void>((resolve, reject) => {
    httpServer.close((err) => (err ? reject(err) : resolve()));
  });
});

async function createMemberAndConnect(email: string, fullName: string) {
  const passwordHash = await bcrypt.hash('Password123!', 10);
  const user = await User.create({
    auth: {
      email,
      passwordHash,
      role: 'member',
      accountStatus: 'active',
      lastActiveAt: new Date(),
    },
    personal: { fullName },
  });

  const token = jwt.sign(
    {
      userId: user._id.toString(),
      role: user.auth.role,
      email: user.auth.email,
    },
    env.JWT_SECRET,
    { expiresIn: '1d' }
  );

  const socket: Socket = createClient(baseUrl, {
    auth: { token },
    transports: ['websocket'],
    forceNew: true,
  });

  await new Promise<void>((resolve, reject) => {
    socket.on('connect', () => resolve());
    socket.on('connect_error', (err) => reject(err));
  });

  return { user, socket };
}

describe('Socket.io Real-time Integration Tests', () => {
  it('exchanges real-time messages and typing events between Client A and Client B', async () => {
    const clientA = await createMemberAndConnect('a@vowelle.test', 'Client A');
    const clientB = await createMemberAndConnect('b@vowelle.test', 'Client B');

    try {
      const conversation = await Conversation.create({
        participants: [clientA.user._id, clientB.user._id],
        lastMessageAt: new Date(),
      });
      const conversationId = conversation._id.toString();

      const joinAckA = await new Promise<SocketAck<{ conversationId: string }>>((resolve) => {
        clientA.socket.emit('join_conversation', { conversationId }, resolve);
      });
      const joinAckB = await new Promise<SocketAck<{ conversationId: string }>>((resolve) => {
        clientB.socket.emit('join_conversation', { conversationId }, resolve);
      });

      expect(joinAckA.ok).toBe(true);
      expect(joinAckB.ok).toBe(true);

      // Typing indicator
      const typingPromise = new Promise<{ conversationId: string; userId: string }>((resolve) => {
        clientB.socket.once('typing_start', resolve);
      });
      clientA.socket.emit('typing_start', { conversationId });
      const typingEvent = await typingPromise;
      expect(typingEvent).toEqual({
        conversationId,
        userId: clientA.user._id.toString(),
      });

      // Real-time message exchange
      const newMessagePromise = new Promise<{
        _id: string;
        conversationId: string;
        senderId: string;
        content: string;
      }>((resolve) => {
        clientB.socket.once('new_message', resolve);
      });

      const sendAck = await new Promise<SocketAck<{ message: { _id: string; content: string } }>>(
        (resolve) => {
          clientA.socket.emit(
            'send_message',
            { conversationId, content: 'Namaste from Client A!' },
            resolve
          );
        }
      );

      expect(sendAck.ok).toBe(true);
      expect(sendAck.data?.message.content).toBe('Namaste from Client A!');

      const received = await newMessagePromise;
      expect(received.conversationId).toBe(conversationId);
      expect(received.senderId).toBe(clientA.user._id.toString());
      expect(received.content).toBe('Namaste from Client A!');

      const persisted = await Message.findById(received._id).lean();
      expect(persisted).not.toBeNull();
      expect(persisted?.content).toBe('Namaste from Client A!');
    } finally {
      clientA.socket.close();
      clientB.socket.close();
    }
  });

  it('rejects unauthorized Client C from joining a conversation room', async () => {
    const clientA = await createMemberAndConnect('owner-a@vowelle.test', 'Owner A');
    const clientB = await createMemberAndConnect('owner-b@vowelle.test', 'Owner B');
    const clientC = await createMemberAndConnect('intruder@vowelle.test', 'Client C');

    try {
      const conversation = await Conversation.create({
        participants: [clientA.user._id, clientB.user._id],
        lastMessageAt: new Date(),
      });
      const conversationId = conversation._id.toString();

      const errorEventPromise = new Promise<{ code: string; conversationId?: string }>(
        (resolve) => {
          clientC.socket.once('conversation_error', resolve);
        }
      );

      const joinAckC = await new Promise<SocketAck>((resolve) => {
        clientC.socket.emit('join_conversation', { conversationId }, resolve);
      });

      const errorEvent = await errorEventPromise;
      expect(joinAckC.ok).toBe(false);
      expect(joinAckC.code).toBe('FORBIDDEN_CONVERSATION');
      expect(errorEvent.code).toBe('FORBIDDEN_CONVERSATION');
      expect(errorEvent.conversationId).toBe(conversationId);
    } finally {
      clientA.socket.close();
      clientB.socket.close();
      clientC.socket.close();
    }
  });
});
