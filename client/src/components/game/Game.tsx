import { Canvas } from "@react-three/fiber";
import { KeyboardControls } from "@react-three/drei";
import { useEffect, useState, useCallback } from "react";
import { useFlightGame } from "@/lib/stores/useFlightGame";
import { useMultiplayer, type PeerData, type ShootEvent, type BombEvent } from "@/lib/stores/useMultiplayer";
import Aircraft from "./Aircraft";
import Bullets from "./Bullets";
import Bombs from "./Bombs";
import Bases from "./Bases";
import Environment from "./Environment";
import GameCamera from "./GameCamera";
import HUD from "../HUD";
import Joystick from "../Joystick";
import * as THREE from "three";

enum Controls {
  forward = "forward",
  back = "back",
  left = "left",
  right = "right",
  shoot = "shoot",
  bomb = "bomb",
}

export default function Game() {
  const { 
    aircraft, 
    localPlayerId, 
    addAircraft, 
    removeAircraft, 
    updateAircraft, 
    addBullet,
    addBomb,
    getLocalAircraft 
  } = useFlightGame();
  
  const { 
    setPositionCallback, 
    setShootCallback, 
    setBombCallback,
    broadcastPosition,
    broadcastShoot,
    broadcastBomb,
    peers
  } = useMultiplayer();
  
  const [joystickMove, setJoystickMove] = useState({ forward: 0, turn: 0 });
  const [lastShot, setLastShot] = useState(0);
  const [lastBomb, setLastBomb] = useState(0);
  
  // Set up multiplayer callbacks
  useEffect(() => {
    // Handle position updates from peers
    setPositionCallback((data: PeerData, peerId: string) => {
      console.log(`[Game] Received position update from ${peerId}:`, data);
      const existingAircraft = aircraft.get(peerId);
      
      if (!existingAircraft) {
        // New peer joined
        console.log(`[Game] Adding new aircraft for peer ${peerId}`);
        addAircraft(peerId, {
          id: peerId,
          position: new THREE.Vector3(...data.position),
          rotation: new THREE.Euler(...data.rotation),
          velocity: new THREE.Vector3(...data.velocity),
          health: data.health,
          maxHealth: 100,
          ammo: data.ammo,
          bombs: data.bombs,
          kills: data.kills,
          playerName: data.name,
          isLocal: false,
        });
      } else {
        // Update existing peer with new instances to trigger Zustand update
        updateAircraft(peerId, {
          position: new THREE.Vector3(...data.position),
          rotation: new THREE.Euler(...data.rotation),
          velocity: new THREE.Vector3(...data.velocity),
          health: data.health,
          ammo: data.ammo,
          bombs: data.bombs,
          kills: data.kills,
        });
      }
    });
    
    // Handle shoot events from peers
    setShootCallback((data: ShootEvent, peerId: string) => {
      console.log(`[Game] Received shoot event from ${peerId}:`, data);
      addBullet({
        id: data.bulletId,
        position: new THREE.Vector3(...data.position),
        direction: new THREE.Vector3(...data.direction),
        speed: 100,
        ownerId: data.shooterId,
        createdAt: Date.now(),
      });
    });
    
    // Handle bomb events from peers
    setBombCallback((data: BombEvent, peerId: string) => {
      console.log(`[Game] Received bomb event from ${peerId}:`, data);
      addBomb({
        id: data.bombId,
        position: new THREE.Vector3(...data.position),
        velocity: new THREE.Vector3(...data.velocity),
        ownerId: data.bomberId,
        createdAt: Date.now(),
      });
    });
  }, [setPositionCallback, setShootCallback, setBombCallback, aircraft, addAircraft, updateAircraft, addBullet, addBomb]);
  
  // Remove aircraft when peers leave
  useEffect(() => {
    const currentPeerIds = new Set(peers);
    const aircraftIds = new Set(aircraft.keys());
    
    aircraftIds.forEach((id) => {
      if (id !== localPlayerId && !currentPeerIds.has(id)) {
        console.log(`Removing aircraft for peer ${id}`);
        removeAircraft(id);
      }
    });
  }, [peers, localPlayerId, aircraft, removeAircraft]);
  
  // Broadcast position periodically
  useEffect(() => {
    const interval = setInterval(() => {
      const localAircraft = getLocalAircraft();
      if (localAircraft && localPlayerId) {
        const data: PeerData = {
          id: localPlayerId,
          name: localAircraft.playerName,
          position: [localAircraft.position.x, localAircraft.position.y, localAircraft.position.z],
          rotation: [localAircraft.rotation.x, localAircraft.rotation.y, localAircraft.rotation.z],
          velocity: [localAircraft.velocity.x, localAircraft.velocity.y, localAircraft.velocity.z],
          health: localAircraft.health,
          ammo: localAircraft.ammo,
          bombs: localAircraft.bombs,
          kills: localAircraft.kills,
        };
        broadcastPosition(data);
      }
    }, 100); // Broadcast 10 times per second
    
    return () => clearInterval(interval);
  }, [localPlayerId, getLocalAircraft, broadcastPosition]);
  
  const handleShoot = useCallback(() => {
    const now = Date.now();
    if (now - lastShot < 200) return; // Fire rate limit
    
    const localAircraft = getLocalAircraft();
    if (!localAircraft || localAircraft.ammo <= 0 || localAircraft.health <= 0) return;
    
    // Get forward direction
    const forward = new THREE.Vector3(0, 0, -1);
    forward.applyEuler(localAircraft.rotation);
    forward.normalize();
    
    const bulletId = `bullet-${localPlayerId}-${now}`;
    const bulletPos = localAircraft.position.clone().add(forward.clone().multiplyScalar(3));
    
    // Add bullet locally
    addBullet({
      id: bulletId,
      position: bulletPos,
      direction: forward,
      speed: 100,
      ownerId: localPlayerId!,
      createdAt: now,
    });
    
    // Broadcast shoot event
    const shootEvent: ShootEvent = {
      bulletId,
      position: [bulletPos.x, bulletPos.y, bulletPos.z],
      direction: [forward.x, forward.y, forward.z],
      shooterId: localPlayerId!,
    };
    broadcastShoot(shootEvent);
    
    // Update ammo
    updateAircraft(localPlayerId!, { ammo: localAircraft.ammo - 1 });
    setLastShot(now);
  }, [lastShot, localPlayerId, getLocalAircraft, addBullet, updateAircraft, broadcastShoot]);
  
  const handleBomb = useCallback(() => {
    const now = Date.now();
    if (now - lastBomb < 1000) return; // Bomb cooldown
    
    const localAircraft = getLocalAircraft();
    if (!localAircraft || localAircraft.bombs <= 0 || localAircraft.health <= 0) return;
    
    const bombId = `bomb-${localPlayerId}-${now}`;
    const bombPos = localAircraft.position.clone();
    const bombVel = localAircraft.velocity.clone();
    
    // Add bomb locally
    addBomb({
      id: bombId,
      position: bombPos,
      velocity: bombVel,
      ownerId: localPlayerId!,
      createdAt: now,
    });
    
    // Broadcast bomb event
    const bombEvent: BombEvent = {
      bombId,
      position: [bombPos.x, bombPos.y, bombPos.z],
      velocity: [bombVel.x, bombVel.y, bombVel.z],
      bomberId: localPlayerId!,
    };
    broadcastBomb(bombEvent);
    
    // Update bombs
    updateAircraft(localPlayerId!, { bombs: localAircraft.bombs - 1 });
    setLastBomb(now);
  }, [lastBomb, localPlayerId, getLocalAircraft, addBomb, updateAircraft, broadcastBomb]);
  
  const keyMap = [
    { name: Controls.forward, keys: ["KeyW", "ArrowUp"] },
    { name: Controls.back, keys: ["KeyS", "ArrowDown"] },
    { name: Controls.left, keys: ["KeyA", "ArrowLeft"] },
    { name: Controls.right, keys: ["KeyD", "ArrowRight"] },
    { name: Controls.shoot, keys: ["Space"] },
    { name: Controls.bomb, keys: ["KeyB"] },
  ];
  
  // Handle keyboard shooting
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        e.preventDefault();
        handleShoot();
      } else if (e.code === "KeyB") {
        e.preventDefault();
        handleBomb();
      }
    };
    
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleShoot, handleBomb]);
  
  return (
    <>
      <KeyboardControls map={keyMap}>
        <Canvas
          shadows
          camera={{ position: [0, 5, 10], fov: 75 }}
          gl={{ antialias: true }}
        >
          <Environment />
          
          {/* Render all aircraft */}
          {Array.from(aircraft.values()).map((a) => (
            <Aircraft key={a.id} aircraft={a} />
          ))}
          
          <Bullets />
          <Bombs />
          <Bases />
          <GameCamera />
        </Canvas>
      </KeyboardControls>
      
      <HUD />
      <Joystick
        onMove={(forward, turn) => setJoystickMove({ forward, turn })}
        onFire={handleShoot}
        onBomb={handleBomb}
      />
    </>
  );
}
