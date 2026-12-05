import type { Server as HttpServer } from 'node:http';
import jwt from 'jsonwebtoken';
import { Types } from 'mongoose';
import { Server, Socket } from 'socket.io';
import { env } from '../config/env.js';
import { Conversation } from '../models/Conversation.js';
import { Message } from '../models/Message.js';
import { User } from '../models/User.js';
import type { AuthenticatedUser, JwtTokenPayload } from '../types/index.js';

export interface SocketAck<T = Record<string, unknown>> {
  ok: boolean;
  error?: string;
  code?: string;
  data?: T;
}

export interface JoinConversationPayload {
  conversationId: string;
}

export interface SendMessagePayload {
  conversationId: string;
  content: string;
}

export interface TypingPayload {
  conversationId: string;
}

export interface AdminAnnouncementPayload {
  id?: string;
  title: string;
  message: string;
  severity?: 'info' | 'warning' | 'critical';
  createdAt?: string;
}

export interface MatchCelebrationPayload {
  matchId?: string;
  conversationId?: string;
  matchedUserIds: string[];
  message?: string;
  createdAt?: string;
}

export interface ClientToServerEvents {
  join_conversation: (
    payload: unknown,
    callback?: (res: SocketAck<{ conversationId: string }>) => void
  ) => void;
  leave_conversation: (payload: unknown) => void;
  send_message: (
    payload: unknown,
    callback?: (res: SocketAck<{ message: Record<string, unknown> }>) => void
  ) => void;
  typing_start: (payload: unknown) => void;
  typing_stop: (payload: unknown) => void;
}

export interface ServerToClientEvents {
  conversation_error: (payload: {
    code: string;
    message: string;
    conversationId?: string;
  }) => void;
  error: (payload: {
    code: string;
    message: string;
    conversationId?: string;
  }) => void;
  account_status_changed: (payload: {
    status: string;
    message: string;
  }) => void;
  presence_update: (payload: {
    userId: string;
    status: 'online' | 'offline';
    onlineUserIds: string[];
  }) => void;
  admin_system_announcement: (payload: AdminAnnouncementPayload) => void;
  match_celebration: (payload: MatchCelebrationPayload) => void;
  new_message: (payload: Record<string, unknown>) => void;
  typing_start: (payload: { conversationId: string; userId: string }) => void;
  typing_stop: (payload: { conversationId: string; userId: string }) => void;
}

interface SocketData {
  user: AuthenticatedUser;
}

type TypedIOServer = Server<
  ClientToServerEvents,
  ServerToClientEvents,
  Record<string, never>,
  SocketData
>;

type AuthedSocket = Socket<
  ClientToServerEvents,
  ServerToClientEvents,
  Record<string, never>,
  SocketData
>;

let ioInstance: TypedIOServer | null = null;
const onlineUsers = new Map<string, Set<string>>();

function isJwtTokenPayload(decoded: unknown): decoded is JwtTokenPayload {
  return (
    typeof decoded === 'object' &&
    decoded !== null &&
    'userId' in decoded &&
    typeof (decoded as { userId: unknown }).userId === 'string'
  );
}

function extractHandshakeToken(socket: Socket): string | null {
  const authToken = socket.handshake.auth?.token;
  if (typeof authToken === 'string' && authToken.trim().length > 0) {
    return authToken.startsWith('Bearer ')
      ? authToken.slice(7).trim()
      : authToken.trim();
  }

  const headerAuth = socket.handshake.headers.authorization;
  if (typeof headerAuth === 'string' && headerAuth.startsWith('Bearer ')) {
    const token = headerAuth.slice(7).trim();
    return token.length > 0 ? token : null;
  }

  return null;
}

function conversationRoom(conversationId: string): string {
  return `conversation:${conversationId}`;
}

function userRoom(userId: string): string {
  return `user:${userId}`;
}

function emitSocketError<T>(
  socket: AuthedSocket,
  code: string,
  message: string,
  conversationId?: string,
  callback?: (res: SocketAck<T>) => void
): void {
  const payload = { code, message, ...(conversationId ? { conversationId } : {}) };
  socket.emit('conversation_error', payload);
  socket.emit('error', payload);
  if (typeof callback === 'function') {
    callback({ ok: false, code, error: message });
  }
}

function parseConversationId(raw: unknown): string | null {
  if (typeof raw === 'string' && raw.trim().length > 0) {
    return raw.trim();
  }
  if (
    typeof raw === 'object' &&
    raw !== null &&
    'conversationId' in raw &&
    typeof (raw as { conversationId: unknown }).conversationId === 'string'
  ) {
    const id = (raw as { conversationId: string }).conversationId.trim();
    return id.length > 0 ? id : null;
  }
  return null;
}

export function getOnlineUserIds(): string[] {
  return Array.from(onlineUsers.keys());
}

export function isUserOnline(userId: string): boolean {
  const sockets = onlineUsers.get(userId);
  return Boolean(sockets && sockets.size > 0);
}

export function getIO(): TypedIOServer | null {
  return ioInstance;
}

export function disconnectBannedUser(userId: string): void {
  if (!ioInstance) {
    return;
  }

  const socketIds = onlineUsers.get(userId);
  if (socketIds) {
    for (const socketId of Array.from(socketIds)) {
      const targetSocket = ioInstance.sockets.sockets.get(socketId);
      if (targetSocket) {
        targetSocket.emit('account_status_changed', {
          status: 'banned',
          message: 'Your account has been suspended or banned.',
        });
        targetSocket.disconnect(true);
      }
    }
    onlineUsers.delete(userId);
  }

  ioInstance.in(userRoom(userId)).disconnectSockets(true);
  ioInstance.emit('presence_update', {
    userId,
    status: 'offline',
    onlineUserIds: getOnlineUserIds(),
  });
}

export function emitAdminAnnouncement(payload: AdminAnnouncementPayload): void {
  if (!ioInstance) {
    return;
  }

  ioInstance.emit('admin_system_announcement', {
    ...payload,
    createdAt: payload.createdAt ?? new Date().toISOString(),
  });
}

export function emitMatchCelebration(
  userIds: string[],
  payload: MatchCelebrationPayload
): void {
  if (!ioInstance || userIds.length === 0) {
    return;
  }

  const enriched = {
    ...payload,
    createdAt: payload.createdAt ?? new Date().toISOString(),
  };

  let emitter = ioInstance.to(userRoom(userIds[0]));
  for (let i = 1; i < userIds.length; i += 1) {
    emitter = emitter.to(userRoom(userIds[i]));
  }
  emitter.emit('match_celebration', enriched);
}

export function initSocketServer(httpServer: HttpServer): TypedIOServer {
  const allowedOrigins = env.CORS_ORIGIN.split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);

  const io: TypedIOServer = new Server<
    ClientToServerEvents,
    ServerToClientEvents,
    Record<string, never>,
    SocketData
  >(httpServer, {
    cors: {
      origin: allowedOrigins.length > 0 ? allowedOrigins : '*',
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const token = extractHandshakeToken(socket);
      if (!token) {
        next(new Error('UNAUTHORIZED: Missing authentication token'));
        return;
      }

      let decoded: unknown;
      try {
        decoded = jwt.verify(token, env.JWT_SECRET);
      } catch {
        next(new Error('INVALID_TOKEN: Invalid or expired authentication token'));
        return;
      }

      if (!isJwtTokenPayload(decoded)) {
        next(new Error('INVALID_TOKEN: Malformed authentication token payload'));
        return;
      }

      const user = await User.findById(decoded.userId)
        .select('auth.email auth.role auth.accountStatus')
        .lean();

      if (!user) {
        next(new Error('USER_NOT_FOUND: Authenticated user no longer exists'));
        return;
      }

      const { accountStatus, role, email } = user.auth;
      if (accountStatus === 'banned' || accountStatus === 'suspended') {
        next(new Error(`FORBIDDEN: Account is ${accountStatus}`));
        return;
      }

      (socket as AuthedSocket).data.user = {
        userId: user._id.toString(),
        role,
        email,
        accountStatus,
      };

      next();
    } catch (error) {
      next(
        error instanceof Error
          ? error
          : new Error('INTERNAL_ERROR: Socket authentication failed')
      );
    }
  });

  io.on('connection', (rawSocket) => {
    const socket = rawSocket as AuthedSocket;
    const { userId } = socket.data.user;

    void socket.join(userRoom(userId));

    let userSockets = onlineUsers.get(userId);
    const wasOffline = !userSockets || userSockets.size === 0;
    if (!userSockets) {
      userSockets = new Set<string>();
      onlineUsers.set(userId, userSockets);
    }
    userSockets.add(socket.id);

    if (wasOffline) {
      io.emit('presence_update', {
        userId,
        status: 'online',
        onlineUserIds: getOnlineUserIds(),
      });
    }

    socket.on(
      'join_conversation',
      async (
        payload: unknown,
        callback?: (res: SocketAck<{ conversationId: string }>) => void
      ) => {
        try {
          const conversationId = parseConversationId(payload);
          if (!conversationId || !Types.ObjectId.isValid(conversationId)) {
            emitSocketError(
              socket,
              'INVALID_CONVERSATION_ID',
              'Valid conversationId is required',
              conversationId ?? undefined,
              callback
            );
            return;
          }

          const conversation = await Conversation.findById(conversationId)
            .select('participants')
            .lean();

          if (!conversation) {
            emitSocketError(
              socket,
              'CONVERSATION_NOT_FOUND',
              'Conversation not found',
              conversationId,
              callback
            );
            return;
          }

          const isParticipant = conversation.participants.some(
            (participantId) => participantId.toString() === userId
          );

          if (!isParticipant) {
            emitSocketError(
              socket,
              'FORBIDDEN_CONVERSATION',
              'You are not a participant in this conversation',
              conversationId,
              callback
            );
            return;
          }

          await socket.join(conversationRoom(conversationId));

          if (typeof callback === 'function') {
            callback({ ok: true, data: { conversationId } });
          }
        } catch (error) {
          const message =
            error instanceof Error ? error.message : 'Failed to join conversation';
          emitSocketError(socket, 'JOIN_FAILED', message, undefined, callback);
        }
      }
    );

    socket.on('leave_conversation', async (payload: unknown) => {
      const conversationId = parseConversationId(payload);
      if (conversationId) {
        await socket.leave(conversationRoom(conversationId));
      }
    });

    socket.on(
      'send_message',
      async (
        payload: unknown,
        callback?: (res: SocketAck<{ message: Record<string, unknown> }>) => void
      ) => {
        try {
          if (typeof payload !== 'object' || payload === null) {
            emitSocketError(
              socket,
              'INVALID_PAYLOAD',
              'Message payload must be an object',
              undefined,
              callback
            );
            return;
          }

          const rawPayload = payload as Partial<SendMessagePayload>;
          const conversationId =
            typeof rawPayload.conversationId === 'string'
              ? rawPayload.conversationId.trim()
              : '';
          const content =
            typeof rawPayload.content === 'string'
              ? rawPayload.content.trim()
              : '';

          if (!conversationId || !Types.ObjectId.isValid(conversationId)) {
            emitSocketError(
              socket,
              'INVALID_CONVERSATION_ID',
              'Valid conversationId is required',
              conversationId || undefined,
              callback
            );
            return;
          }

          if (!content) {
            emitSocketError(
              socket,
              'EMPTY_MESSAGE',
              'Message content cannot be empty',
              conversationId,
              callback
            );
            return;
          }

          const conversation = await Conversation.findById(conversationId);
          if (!conversation) {
            emitSocketError(
              socket,
              'CONVERSATION_NOT_FOUND',
              'Conversation not found',
              conversationId,
              callback
            );
            return;
          }

          const isParticipant = conversation.participants.some(
            (participantId) => participantId.toString() === userId
          );

          if (!isParticipant) {
            emitSocketError(
              socket,
              'FORBIDDEN_CONVERSATION',
              'You are not a participant in this conversation',
              conversationId,
              callback
            );
            return;
          }

          const messageDoc = await Message.create({
            conversationId: new Types.ObjectId(conversationId),
            senderId: new Types.ObjectId(userId),
            content,
            readBy: [new Types.ObjectId(userId)],
          });

          conversation.lastMessageAt = messageDoc.createdAt;
          conversation.lastMessageText = content;

          const otherParticipantIds: string[] = [];
          for (const participantId of conversation.participants) {
            const pid = participantId.toString();
            if (pid !== userId) {
              otherParticipantIds.push(pid);
              const currentUnread = conversation.unreadCounts.get(pid) ?? 0;
              conversation.unreadCounts.set(pid, currentUnread + 1);
            }
          }

          await conversation.save();

          const serializedMessage: Record<string, unknown> = {
            _id: messageDoc._id.toString(),
            conversationId: messageDoc.conversationId.toString(),
            senderId: messageDoc.senderId.toString(),
            content: messageDoc.content,
            readBy: messageDoc.readBy.map((id) => id.toString()),
            createdAt: messageDoc.createdAt.toISOString(),
            updatedAt: messageDoc.updatedAt.toISOString(),
          };

          let target = io.to(conversationRoom(conversationId));
          for (const otherId of otherParticipantIds) {
            target = target.to(userRoom(otherId));
          }
          target.emit('new_message', serializedMessage);

          if (typeof callback === 'function') {
            callback({ ok: true, data: { message: serializedMessage } });
          }
        } catch (error) {
          const message =
            error instanceof Error ? error.message : 'Failed to send message';
          emitSocketError(socket, 'SEND_MESSAGE_FAILED', message, undefined, callback);
        }
      }
    );

    socket.on('typing_start', (payload: unknown) => {
      const conversationId = parseConversationId(payload);
      if (!conversationId || !Types.ObjectId.isValid(conversationId)) {
        return;
      }

      if (!socket.rooms.has(conversationRoom(conversationId))) {
        return;
      }

      socket.to(conversationRoom(conversationId)).emit('typing_start', {
        conversationId,
        userId,
      });
    });

    socket.on('typing_stop', (payload: unknown) => {
      const conversationId = parseConversationId(payload);
      if (!conversationId || !Types.ObjectId.isValid(conversationId)) {
        return;
      }

      if (!socket.rooms.has(conversationRoom(conversationId))) {
        return;
      }

      socket.to(conversationRoom(conversationId)).emit('typing_stop', {
        conversationId,
        userId,
      });
    });

    socket.on('disconnect', () => {
      const sockets = onlineUsers.get(userId);
      if (!sockets) {
        return;
      }

      sockets.delete(socket.id);
      if (sockets.size === 0) {
        onlineUsers.delete(userId);
        io.emit('presence_update', {
          userId,
          status: 'offline',
          onlineUserIds: getOnlineUserIds(),
        });
      }
    });
  });

  ioInstance = io;
  return io;
}
