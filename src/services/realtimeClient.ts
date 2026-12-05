import { io, Socket } from 'socket.io-client';
import { authService } from '@/services/authService';
import { queryClient } from '@/services/queryClient';

export type SyncEventHandler = (event: string, payload: unknown) => void;

class RealtimeSyncClient {
  private socket: Socket | null = null;
  private listeners = new Set<SyncEventHandler>();
  private connected = false;
  private hasConnectedOnce = false;

  connect(): void {
    if (this.socket) return;

    this.socket = io('/', {
      path: '/socket.io',
      withCredentials: true,
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      auth: (cb) => {
        cb({ token: authService.getAuthToken() || '' });
      },
    });

    this.socket.on('connect', () => {
      this.connected = true;
      // On reconnect (offline -> online), invalidate all cached queries to pull missed updates
      if (this.hasConnectedOnce) {
        void queryClient.invalidateQueries({ queryKey: ['catalog'] });
        void queryClient.invalidateQueries({ queryKey: ['offers'] });
        void queryClient.invalidateQueries({ queryKey: ['bookings'] });
        void queryClient.invalidateQueries({ queryKey: ['notifications'] });
        void queryClient.invalidateQueries({ queryKey: ['audit-logs'] });
        this.notify('socket:reconnected', {});
      }
      this.hasConnectedOnce = true;
      this.notify('socket:connected', {});
    });

    this.socket.on('disconnect', () => {
      this.connected = false;
      this.notify('socket:disconnected', {});
    });

    const events = [
      'movie:created',
      'movie:updated',
      'movie:deleted',
      'theatre:created',
      'theatre:updated',
      'show:created',
      'show:updated',
      'show:cancelled',
      'seat:availability_changed',
      'offer:updated',
      'streaming:updated',
    ] as const;

    for (const evt of events) {
      this.socket.on(evt, (payload: Record<string, unknown>) => {
        void queryClient.invalidateQueries({ queryKey: ['catalog'] });
        if (evt === 'offer:updated') {
          void queryClient.invalidateQueries({ queryKey: ['offers'] });
        }
        if (evt === 'show:cancelled' || evt === 'seat:availability_changed') {
          void queryClient.invalidateQueries({ queryKey: ['bookings'] });
          void queryClient.invalidateQueries({ queryKey: ['notifications'] });
          if (payload?.showId) {
            void queryClient.invalidateQueries({ queryKey: ['show', payload.showId] });
          }
        }
        void queryClient.invalidateQueries({ queryKey: ['audit-logs'] });
        this.notify(evt, payload);
      });
    }
  }

  isConnected(): boolean {
    return this.connected;
  }

  reconnectWithAuth(): void {
    if (!this.socket) {
      this.connect();
      return;
    }
    this.socket.disconnect();
    this.socket.connect();
  }

  joinShowRoom(showId: string): void {
    if (!showId || !this.socket) return;
    this.socket.emit('room:join_show', showId);
  }

  leaveShowRoom(showId: string): void {
    if (!showId || !this.socket) return;
    this.socket.emit('room:leave_show', showId);
  }

  subscribe(handler: SyncEventHandler): () => void {
    this.listeners.add(handler);
    return () => {
      this.listeners.delete(handler);
    };
  }

  private notify(event: string, payload: unknown): void {
    for (const fn of this.listeners) {
      try {
        fn(event, payload);
      } catch {
        // Non-fatal subscriber error
      }
    }
  }
}

export const realtimeClient = new RealtimeSyncClient();
