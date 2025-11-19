import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useFlightGame } from "@/lib/stores/useFlightGame";
import { useAudio } from "@/lib/stores/useAudio";

export default function Bombs() {
  const { bombs, removeBomb, bases, turrets, damageBase, damageTurret, aircraft, damageAircraft, incrementKills } = useFlightGame();
  const { playHit } = useAudio();
  
  useFrame((state, delta) => {
    const gravity = 20;
    const blastRadius = 15;
    
    bombs.forEach((bomb, bombId) => {
      // Apply gravity
      bomb.velocity.y -= gravity * delta;
      
      // Update position
      bomb.position.add(bomb.velocity.clone().multiplyScalar(delta));
      
      // Check ground collision
      if (bomb.position.y <= 0) {
        // Explosion!
        playHit();
        
        // Damage everything in blast radius
        bases.forEach((base, baseId) => {
          const distance = new THREE.Vector2(bomb.position.x, bomb.position.z)
            .distanceTo(new THREE.Vector2(base.position.x, base.position.z));
          if (distance < blastRadius && !base.isDestroyed) {
            const damage = Math.max(0, 50 * (1 - distance / blastRadius));
            damageBase(baseId, damage);
          }
        });
        
        turrets.forEach((turret, turretId) => {
          const distance = new THREE.Vector2(bomb.position.x, bomb.position.z)
            .distanceTo(new THREE.Vector2(turret.position.x, turret.position.z));
          if (distance < blastRadius && !turret.isDestroyed) {
            const damage = Math.max(0, 50 * (1 - distance / blastRadius));
            damageTurret(turretId, damage);
          }
        });
        
        aircraft.forEach((target, targetId) => {
          if (target.health <= 0) return;
          const distance = bomb.position.distanceTo(target.position);
          if (distance < blastRadius) {
            const damage = Math.max(0, 40 * (1 - distance / blastRadius));
            damageAircraft(targetId, damage);
            
            // Award kill if target destroyed
            if (target.health - damage <= 0 && targetId !== bomb.ownerId) {
              incrementKills(bomb.ownerId);
            }
          }
        });
        
        removeBomb(bombId);
      }
      
      // Remove if out of bounds
      if (bomb.position.y < -50 || bomb.position.length() > 300) {
        removeBomb(bombId);
      }
    });
  });
  
  return (
    <group>
      {Array.from(bombs.values()).map((bomb) => (
        <mesh key={bomb.id} position={bomb.position} castShadow>
          <sphereGeometry args={[0.5, 8, 8]} />
          <meshStandardMaterial color="#ff6600" />
        </mesh>
      ))}
    </group>
  );
}
