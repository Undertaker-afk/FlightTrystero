import { create } from "zustand";
import { joinRoom, selfId, type Room } from "trystero/nostr";
import * as THREE from "three";

export interface PeerData {
  id: string;
  name: string;
  position: [number, number, number];
  rotation: [number, number, number];
  velocity: [number, number, number];
  health: number;
  ammo: number;
  bombs: number;
  kills: number;
}

export interface ShootEvent {
  bulletId: string;
  position: [number, number, number];
  direction: [number, number, number];
  shooterId: string;
}

export interface BombEvent {
  bombId: string;
  position: [number, number, number];
  velocity: [number, number, number];
  bomberId: string;
}

export interface HitEvent {
  targetId: string;
  damage: number;
  shooterId: string;
}

interface MultiplayerState {
  room: Room | null;
  peers: Set<string>;
  isConnected: boolean;
  
  // Action senders and receivers
  sendPosition: ((data: any, peerId?: string) => Promise<any>) | null;
  sendShoot: ((data: any, peerId?: string) => Promise<any>) | null;
  sendBomb: ((data: any, peerId?: string) => Promise<any>) | null;
  sendHit: ((data: any, peerId?: string) => Promise<any>) | null;
  
  // Callbacks for received events
  onPositionUpdate: ((data: PeerData, peerId: string) => void) | null;
  onShootEvent: ((data: ShootEvent, peerId: string) => void) | null;
  onBombEvent: ((data: BombEvent, peerId: string) => void) | null;
  onHitEvent: ((data: HitEvent, peerId: string) => void) | null;
  
  // Actions
  connect: (roomId: string, playerName: string) => Promise<void>;
  disconnect: () => void;
  setPositionCallback: (callback: (data: PeerData, peerId: string) => void) => void;
  setShootCallback: (callback: (data: ShootEvent, peerId: string) => void) => void;
  setBombCallback: (callback: (data: BombEvent, peerId: string) => void) => void;
  setHitCallback: (callback: (data: HitEvent, peerId: string) => void) => void;
  
  broadcastPosition: (data: PeerData) => void;
  broadcastShoot: (data: ShootEvent) => void;
  broadcastBomb: (data: BombEvent) => void;
  broadcastHit: (data: HitEvent) => void;
}

export const useMultiplayer = create<MultiplayerState>((set, get) => ({
  room: null,
  peers: new Set(),
  isConnected: false,
  
  sendPosition: null,
  sendShoot: null,
  sendBomb: null,
  sendHit: null,
  
  onPositionUpdate: null,
  onShootEvent: null,
  onBombEvent: null,
  onHitEvent: null,
  
  connect: async (roomId: string, playerName: string) => {
    console.log(`[Multiplayer] Connecting to room: ${roomId}`);
    console.log(`[Multiplayer] Self ID: ${selfId}`);
    
    // Configure Trystero with Nostr relay
    const config = {
      appId: "flight-dogfight-3d",
      relayUrls: ["wss://nos.lol"],
    };
    
    const room = joinRoom(config, roomId);
    
    console.log("[Multiplayer] Room created, setting up actions...");
    
    // Create actions for different events
    const [sendPosition, getPosition] = room.makeAction("position");
    const [sendShoot, getShoot] = room.makeAction("shoot");
    const [sendBomb, getBomb] = room.makeAction("bomb");
    const [sendHit, getHit] = room.makeAction("hit");
    
    // Set up peer join/leave handlers
    room.onPeerJoin((peerId) => {
      console.log(`[Multiplayer] Peer joined: ${peerId}`);
      set((state) => {
        const newPeers = new Set(state.peers);
        newPeers.add(peerId);
        return { peers: newPeers };
      });
    });
    
    room.onPeerLeave((peerId) => {
      console.log(`[Multiplayer] Peer left: ${peerId}`);
      set((state) => {
        const newPeers = new Set(state.peers);
        newPeers.delete(peerId);
        return { peers: newPeers };
      });
    });
    
    // Set up receivers
    getPosition((data, peerId) => {
      console.log(`[Multiplayer] Received position from ${peerId}:`, data);
      const { onPositionUpdate } = get();
      if (onPositionUpdate && data) {
        onPositionUpdate(data as unknown as PeerData, peerId);
      }
    });
    
    getShoot((data, peerId) => {
      console.log(`[Multiplayer] Received shoot from ${peerId}:`, data);
      const { onShootEvent } = get();
      if (onShootEvent && data) {
        onShootEvent(data as unknown as ShootEvent, peerId);
      }
    });
    
    getBomb((data, peerId) => {
      console.log(`[Multiplayer] Received bomb from ${peerId}:`, data);
      const { onBombEvent } = get();
      if (onBombEvent && data) {
        onBombEvent(data as unknown as BombEvent, peerId);
      }
    });
    
    getHit((data, peerId) => {
      console.log(`[Multiplayer] Received hit from ${peerId}:`, data);
      const { onHitEvent } = get();
      if (onHitEvent && data) {
        onHitEvent(data as unknown as HitEvent, peerId);
      }
    });
    
    set({
      room,
      isConnected: true,
      sendPosition,
      sendShoot,
      sendBomb,
      sendHit,
    });
    
    console.log("[Multiplayer] Connected successfully!");
  },
  
  disconnect: () => {
    const { room } = get();
    if (room) {
      room.leave();
      console.log("[Multiplayer] Disconnected from room");
    }
    set({
      room: null,
      peers: new Set(),
      isConnected: false,
      sendPosition: null,
      sendShoot: null,
      sendBomb: null,
      sendHit: null,
    });
  },
  
  setPositionCallback: (callback) => set({ onPositionUpdate: callback }),
  setShootCallback: (callback) => set({ onShootEvent: callback }),
  setBombCallback: (callback) => set({ onBombEvent: callback }),
  setHitCallback: (callback) => set({ onHitEvent: callback }),
  
  broadcastPosition: (data) => {
    const { sendPosition } = get();
    if (sendPosition) {
      sendPosition(data).catch((err) => 
        console.error("[Multiplayer] Error broadcasting position:", err)
      );
    }
  },
  
  broadcastShoot: (data) => {
    const { sendShoot } = get();
    if (sendShoot) {
      sendShoot(data).catch((err) => 
        console.error("[Multiplayer] Error broadcasting shoot:", err)
      );
    }
  },
  
  broadcastBomb: (data) => {
    const { sendBomb } = get();
    if (sendBomb) {
      sendBomb(data).catch((err) => 
        console.error("[Multiplayer] Error broadcasting bomb:", err)
      );
    }
  },
  
  broadcastHit: (data) => {
    const { sendHit } = get();
    if (sendHit) {
      sendHit(data).catch((err) => 
        console.error("[Multiplayer] Error broadcasting hit:", err)
      );
    }
  },
}));

export { selfId };
