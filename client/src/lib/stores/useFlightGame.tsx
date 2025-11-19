import { create } from "zustand";
import * as THREE from "three";

export interface Aircraft {
  id: string;
  position: [number, number, number];
  rotation: [number, number, number];
  velocity: [number, number, number];
  health: number;
  maxHealth: number;
  ammo: number;
  bombs: number;
  kills: number;
  playerName: string;
  isLocal: boolean;
}

export interface Bullet {
  id: string;
  position: [number, number, number];
  direction: [number, number, number];
  speed: number;
  ownerId: string;
  createdAt: number;
}

export interface Bomb {
  id: string;
  position: [number, number, number];
  velocity: [number, number, number];
  ownerId: string;
  createdAt: number;
}

export interface Base {
  id: string;
  position: [number, number, number];
  health: number;
  maxHealth: number;
  isDestroyed: boolean;
}

export interface Turret {
  id: string;
  baseId: string;
  position: [number, number, number];
  rotation: number;
  health: number;
  isDestroyed: boolean;
  lastFired: number;
}

export type GamePhase = "lobby" | "playing" | "gameOver";

interface FlightGameState {
  phase: GamePhase;
  localPlayerId: string | null;
  playerName: string;
  roomId: string | null;
  
  aircraft: Map<string, Aircraft>;
  bullets: Map<string, Bullet>;
  bombs: Map<string, Bomb>;
  bases: Map<string, Base>;
  turrets: Map<string, Turret>;
  
  // Actions
  setPhase: (phase: GamePhase) => void;
  setLocalPlayerId: (id: string) => void;
  setPlayerName: (name: string) => void;
  setRoomId: (id: string | null) => void;
  
  // Aircraft management
  addAircraft: (id: string, aircraft: Aircraft) => void;
  updateAircraft: (id: string, updates: Partial<Aircraft>) => void;
  removeAircraft: (id: string) => void;
  getLocalAircraft: () => Aircraft | undefined;
  
  // Bullet management
  addBullet: (bullet: Bullet) => void;
  removeBullet: (id: string) => void;
  clearOldBullets: (maxAge: number) => void;
  
  // Bomb management
  addBomb: (bomb: Bomb) => void;
  removeBomb: (id: string) => void;
  
  // Base and turret management
  initializeBases: () => void;
  damageBase: (id: string, damage: number) => void;
  damageTurret: (id: string, damage: number) => void;
  
  // Combat
  damageAircraft: (id: string, damage: number) => void;
  incrementKills: (id: string) => void;
  
  // Reset
  reset: () => void;
}

const createDefaultAircraft = (id: string, playerName: string, isLocal: boolean): Aircraft => ({
  id,
  position: [
    (Math.random() - 0.5) * 100,
    20 + Math.random() * 10,
    (Math.random() - 0.5) * 100
  ],
  rotation: [0, Math.random() * Math.PI * 2, 0],
  velocity: [0, 0, 0],
  health: 100,
  maxHealth: 100,
  ammo: 100,
  bombs: 10,
  kills: 0,
  playerName,
  isLocal,
});

export const useFlightGame = create<FlightGameState>((set, get) => ({
  phase: "lobby",
  localPlayerId: null,
  playerName: "",
  roomId: null,
  
  aircraft: new Map(),
  bullets: new Map(),
  bombs: new Map(),
  bases: new Map(),
  turrets: new Map(),
  
  setPhase: (phase) => set({ phase }),
  setLocalPlayerId: (id) => set({ localPlayerId: id }),
  setPlayerName: (name) => set({ playerName: name }),
  setRoomId: (id) => set({ roomId: id }),
  
  addAircraft: (id, aircraft) => set((state) => {
    const newAircraft = new Map(state.aircraft);
    newAircraft.set(id, aircraft);
    return { aircraft: newAircraft };
  }),
  
  updateAircraft: (id, updates) => set((state) => {
    const aircraft = state.aircraft.get(id);
    if (!aircraft) return {};
    
    const newAircraft = new Map(state.aircraft);
    newAircraft.set(id, { ...aircraft, ...updates });
    return { aircraft: newAircraft };
  }),
  
  removeAircraft: (id) => set((state) => {
    const newAircraft = new Map(state.aircraft);
    newAircraft.delete(id);
    return { aircraft: newAircraft };
  }),
  
  getLocalAircraft: () => {
    const { localPlayerId, aircraft } = get();
    if (!localPlayerId) return undefined;
    return aircraft.get(localPlayerId);
  },
  
  addBullet: (bullet) => set((state) => {
    const newBullets = new Map(state.bullets);
    newBullets.set(bullet.id, bullet);
    return { bullets: newBullets };
  }),
  
  removeBullet: (id) => set((state) => {
    const newBullets = new Map(state.bullets);
    newBullets.delete(id);
    return { bullets: newBullets };
  }),
  
  clearOldBullets: (maxAge) => set((state) => {
    const now = Date.now();
    const newBullets = new Map(state.bullets);
    newBullets.forEach((bullet, id) => {
      if (now - bullet.createdAt > maxAge) {
        newBullets.delete(id);
      }
    });
    return { bullets: newBullets };
  }),
  
  addBomb: (bomb) => set((state) => {
    const newBombs = new Map(state.bombs);
    newBombs.set(bomb.id, bomb);
    return { bombs: newBombs };
  }),
  
  removeBomb: (id) => set((state) => {
    const newBombs = new Map(state.bombs);
    newBombs.delete(id);
    return { bombs: newBombs };
  }),
  
  initializeBases: () => set(() => {
    const bases = new Map<string, Base>();
    const turrets = new Map<string, Turret>();
    
    // Create 4 bases at corners of the map
    const basePositions: [number, number, number][] = [
      [-80, 0, -80],
      [80, 0, -80],
      [-80, 0, 80],
      [80, 0, 80],
    ];
    
    basePositions.forEach((pos, idx) => {
      const baseId = `base-${idx}`;
      bases.set(baseId, {
        id: baseId,
        position: pos,
        health: 200,
        maxHealth: 200,
        isDestroyed: false,
      });
      
      // Add 2 turrets per base
      for (let i = 0; i < 2; i++) {
        const angle = (i / 2) * Math.PI * 2;
        const turretPos: [number, number, number] = [
          pos[0] + Math.cos(angle) * 10,
          2,
          pos[2] + Math.sin(angle) * 10
        ];
        
        const turretId = `turret-${baseId}-${i}`;
        turrets.set(turretId, {
          id: turretId,
          baseId,
          position: turretPos,
          rotation: 0,
          health: 50,
          isDestroyed: false,
          lastFired: 0,
        });
      }
    });
    
    return { bases, turrets };
  }),
  
  damageBase: (id, damage) => set((state) => {
    const base = state.bases.get(id);
    if (!base || base.isDestroyed) return {};
    
    const newBases = new Map(state.bases);
    const newHealth = Math.max(0, base.health - damage);
    newBases.set(id, {
      ...base,
      health: newHealth,
      isDestroyed: newHealth <= 0,
    });
    return { bases: newBases };
  }),
  
  damageTurret: (id, damage) => set((state) => {
    const turret = state.turrets.get(id);
    if (!turret || turret.isDestroyed) return {};
    
    const newTurrets = new Map(state.turrets);
    const newHealth = Math.max(0, turret.health - damage);
    newTurrets.set(id, {
      ...turret,
      health: newHealth,
      isDestroyed: newHealth <= 0,
    });
    return { turrets: newTurrets };
  }),
  
  damageAircraft: (id, damage) => set((state) => {
    const aircraft = state.aircraft.get(id);
    if (!aircraft) return {};
    
    const newAircraft = new Map(state.aircraft);
    const newHealth = Math.max(0, aircraft.health - damage);
    newAircraft.set(id, { ...aircraft, health: newHealth });
    return { aircraft: newAircraft };
  }),
  
  incrementKills: (id) => set((state) => {
    const aircraft = state.aircraft.get(id);
    if (!aircraft) return {};
    
    const newAircraft = new Map(state.aircraft);
    newAircraft.set(id, { ...aircraft, kills: aircraft.kills + 1 });
    return { aircraft: newAircraft };
  }),
  
  reset: () => set({
    phase: "lobby",
    localPlayerId: null,
    roomId: null,
    aircraft: new Map(),
    bullets: new Map(),
    bombs: new Map(),
    bases: new Map(),
    turrets: new Map(),
  }),
}));
