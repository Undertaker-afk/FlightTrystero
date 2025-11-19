import { useRef, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Text } from "@react-three/drei";
import { useFlightGame, type Aircraft as AircraftType } from "@/lib/stores/useFlightGame";
import { useKeyboardControls } from "@react-three/drei";

interface AircraftProps {
  aircraft: AircraftType;
}

enum Controls {
  forward = "forward",
  back = "back",
  left = "left",
  right = "right",
  shoot = "shoot",
  bomb = "bomb",
}

export default function Aircraft({ aircraft }: AircraftProps) {
  const meshRef = useRef<THREE.Group>(null);
  const { updateAircraft, localPlayerId } = useFlightGame();
  const isLocal = aircraft.id === localPlayerId;
  
  const [, getKeys] = useKeyboardControls<Controls>();
  
  useFrame((state, delta) => {
    if (!meshRef.current) return;
    
    if (isLocal) {
      // Local player controls
      const { forward, back, left, right } = getKeys();
      
      // Flight physics
      const acceleration = new THREE.Vector3(0, 0, 0);
      const pitchSpeed = 1.5;
      const rollSpeed = 2;
      const yawSpeed = 0.8;
      
      // Forward/back controls pitch
      if (forward) {
        aircraft.rotation.x = Math.max(aircraft.rotation.x - pitchSpeed * delta, -0.5);
        acceleration.z -= 20;
      }
      if (back) {
        aircraft.rotation.x = Math.min(aircraft.rotation.x + pitchSpeed * delta, 0.5);
        acceleration.z += 5;
      }
      
      // Left/right controls roll and yaw
      if (left) {
        aircraft.rotation.z = Math.min(aircraft.rotation.z + rollSpeed * delta, 1);
        aircraft.rotation.y += yawSpeed * delta;
      } else if (right) {
        aircraft.rotation.z = Math.max(aircraft.rotation.z - rollSpeed * delta, -1);
        aircraft.rotation.y -= yawSpeed * delta;
      } else {
        // Auto-level roll
        aircraft.rotation.z *= 0.95;
      }
      
      // Auto-level pitch slightly
      aircraft.rotation.x *= 0.98;
      
      // Apply acceleration based on rotation
      const rotationMatrix = new THREE.Matrix4();
      rotationMatrix.makeRotationFromEuler(aircraft.rotation);
      acceleration.applyMatrix4(rotationMatrix);
      
      // Update velocity
      aircraft.velocity.add(acceleration.multiplyScalar(delta));
      
      // Apply drag
      aircraft.velocity.multiplyScalar(0.98);
      
      // Minimum forward speed
      const forward3D = new THREE.Vector3(0, 0, -1);
      forward3D.applyEuler(aircraft.rotation);
      aircraft.velocity.add(forward3D.multiplyScalar(10 * delta));
      
      // Gravity
      aircraft.velocity.y -= 9.8 * delta;
      
      // Ground collision
      if (aircraft.position.y < 2) {
        aircraft.position.y = 2;
        aircraft.velocity.y = Math.max(0, aircraft.velocity.y);
        if (aircraft.health > 0) {
          // Crash damage
          updateAircraft(aircraft.id, { health: Math.max(0, aircraft.health - 50) });
        }
      }
      
      // Update position
      aircraft.position.add(aircraft.velocity.clone().multiplyScalar(delta));
      
      // Keep in bounds
      const maxDistance = 200;
      if (aircraft.position.length() > maxDistance) {
        aircraft.position.normalize().multiplyScalar(maxDistance);
        aircraft.velocity.multiplyScalar(0.5);
      }
      
      // Update store with cloned objects to trigger Zustand updates
      updateAircraft(aircraft.id, {
        position: new THREE.Vector3().copy(aircraft.position),
        rotation: new THREE.Euler().copy(aircraft.rotation),
        velocity: new THREE.Vector3().copy(aircraft.velocity),
      });
    }
    
    // Update mesh transform
    meshRef.current.position.copy(aircraft.position);
    meshRef.current.rotation.copy(aircraft.rotation);
  });
  
  const color = isLocal ? "#00ff00" : (aircraft.health > 0 ? "#ff0000" : "#444444");
  
  return (
    <group ref={meshRef}>
      {/* Simple aircraft representation */}
      {/* Fuselage */}
      <mesh castShadow>
        <boxGeometry args={[0.8, 0.6, 3]} />
        <meshStandardMaterial color={color} />
      </mesh>
      
      {/* Wings */}
      <mesh castShadow position={[0, 0, 0.5]}>
        <boxGeometry args={[8, 0.2, 1.5]} />
        <meshStandardMaterial color={color} />
      </mesh>
      
      {/* Tail */}
      <mesh castShadow position={[0, 0.8, 1.2]}>
        <boxGeometry args={[0.1, 1.2, 1]} />
        <meshStandardMaterial color={color} />
      </mesh>
      
      {/* Horizontal stabilizer */}
      <mesh castShadow position={[0, 0.8, 1.5]}>
        <boxGeometry args={[2, 0.1, 0.8]} />
        <meshStandardMaterial color={color} />
      </mesh>
      
      {/* Player name tag */}
      <Text
        position={[0, 2, 0]}
        fontSize={0.5}
        color="white"
        anchorX="center"
        anchorY="middle"
        outlineWidth={0.05}
        outlineColor="#000000"
      >
        {aircraft.playerName}
      </Text>
      
      {/* Health bar */}
      {aircraft.health > 0 && (
        <group position={[0, 1.5, 0]}>
          <mesh position={[0, 0, 0]}>
            <planeGeometry args={[2, 0.2]} />
            <meshBasicMaterial color="#333333" side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[-(1 - (aircraft.health / aircraft.maxHealth)), 0, 0.01]}>
            <planeGeometry args={[2 * (aircraft.health / aircraft.maxHealth), 0.15]} />
            <meshBasicMaterial 
              color={aircraft.health > 60 ? "#00ff00" : aircraft.health > 30 ? "#ffff00" : "#ff0000"} 
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      )}
    </group>
  );
}
