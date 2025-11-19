import * as THREE from "three";
import { Text } from "@react-three/drei";
import { useFlightGame } from "@/lib/stores/useFlightGame";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";

export default function Bases() {
  const { bases, turrets, aircraft, localPlayerId, addBullet } = useFlightGame();
  
  useFrame(() => {
    const now = Date.now();
    const fireRate = 1500; // Fire every 1.5 seconds
    const range = 40;
    
    // Turret AI - shoot at nearby aircraft
    turrets.forEach((turret) => {
      if (turret.isDestroyed || now - turret.lastFired < fireRate) return;
      
      // Find nearest aircraft in range
      let nearestTarget: any = null;
      let nearestDistance = range;
      
      aircraft.forEach((target) => {
        if (target.health <= 0) return;
        const distance = turret.position.distanceTo(target.position);
        if (distance < nearestDistance) {
          nearestDistance = distance;
          nearestTarget = target;
        }
      });
      
      if (nearestTarget) {
        // Calculate direction to target
        const direction = new THREE.Vector3()
          .subVectors(nearestTarget.position, turret.position)
          .normalize();
        
        // Fire bullet
        const bulletId = `turret-bullet-${turret.id}-${now}`;
        addBullet({
          id: bulletId,
          position: turret.position.clone().add(new THREE.Vector3(0, 1, 0)),
          direction: direction,
          speed: 80,
          ownerId: turret.id,
          createdAt: now,
        });
        
        // Update last fired time
        turret.lastFired = now;
      }
    });
  });
  
  return (
    <group>
      {/* Render bases */}
      {Array.from(bases.values()).map((base) => (
        <group key={base.id} position={base.position}>
          {/* Base structure */}
          <mesh castShadow receiveShadow>
            <boxGeometry args={[12, 4, 12]} />
            <meshStandardMaterial 
              color={base.isDestroyed ? "#333333" : "#666666"}
              roughness={0.8}
            />
          </mesh>
          
          {/* Base roof */}
          <mesh castShadow position={[0, 2.5, 0]}>
            <coneGeometry args={[8, 2, 4]} />
            <meshStandardMaterial 
              color={base.isDestroyed ? "#222222" : "#444444"}
            />
          </mesh>
          
          {/* Health bar */}
          {!base.isDestroyed && (
            <group position={[0, 5, 0]}>
              <mesh position={[0, 0, 0]}>
                <planeGeometry args={[10, 0.5]} />
                <meshBasicMaterial color="#333333" side={THREE.DoubleSide} />
              </mesh>
              <mesh position={[-(5 - 5 * (base.health / base.maxHealth)), 0, 0.01]}>
                <planeGeometry args={[10 * (base.health / base.maxHealth), 0.4]} />
                <meshBasicMaterial 
                  color={base.health > 100 ? "#00ff00" : "#ff0000"} 
                  side={THREE.DoubleSide}
                />
              </mesh>
            </group>
          )}
          
          <Text
            position={[0, 6, 0]}
            fontSize={1}
            color="white"
            anchorX="center"
            anchorY="middle"
            outlineWidth={0.1}
            outlineColor="#000000"
          >
            {base.isDestroyed ? "DESTROYED" : "BASE"}
          </Text>
        </group>
      ))}
      
      {/* Render turrets */}
      {Array.from(turrets.values()).map((turret) => {
        const base = bases.get(turret.baseId);
        if (!base || base.isDestroyed) return null;
        
        return (
          <group key={turret.id} position={turret.position}>
            {/* Turret base */}
            <mesh castShadow>
              <cylinderGeometry args={[1, 1.5, 2, 8]} />
              <meshStandardMaterial 
                color={turret.isDestroyed ? "#222222" : "#888888"}
              />
            </mesh>
            
            {/* Turret barrel */}
            {!turret.isDestroyed && (
              <mesh castShadow position={[0, 1.5, 0]} rotation={[Math.PI / 2, 0, turret.rotation]}>
                <cylinderGeometry args={[0.3, 0.3, 2, 8]} />
                <meshStandardMaterial color="#555555" />
              </mesh>
            )}
          </group>
        );
      })}
    </group>
  );
}
