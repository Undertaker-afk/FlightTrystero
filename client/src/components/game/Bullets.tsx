import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useFlightGame } from "@/lib/stores/useFlightGame";
import { useAudio } from "@/lib/stores/useAudio";

export default function Bullets() {
  const { bullets, removeBullet, clearOldBullets, aircraft, damageAircraft, incrementKills, localPlayerId, bases, turrets, damageBase, damageTurret } = useFlightGame();
  const { playHit } = useAudio();
  
  useFrame((state, delta) => {
    const maxAge = 3000; // 3 seconds
    
    // Clear old bullets
    clearOldBullets(maxAge);
    
    // Update bullet positions and check collisions
    bullets.forEach((bullet, bulletId) => {
      // Move bullet using its configured speed
      const movement = bullet.direction.clone().multiplyScalar(bullet.speed * delta);
      bullet.position.add(movement);
      
      // Check collision with aircraft (only if bullet is from an aircraft, not a turret)
      if (!bullet.ownerId.startsWith('turret-')) {
        aircraft.forEach((target, targetId) => {
          if (targetId === bullet.ownerId || target.health <= 0) return;
          
          const distance = bullet.position.distanceTo(target.position);
          if (distance < 3) {
            // Hit!
            damageAircraft(targetId, 10);
            playHit();
            removeBullet(bulletId);
            
            // Award kill if target destroyed
            if (target.health - 10 <= 0) {
              incrementKills(bullet.ownerId);
            }
          }
        });
      } else {
        // Turret bullets hit all aircraft
        aircraft.forEach((target, targetId) => {
          if (target.health <= 0) return;
          
          const distance = bullet.position.distanceTo(target.position);
          if (distance < 3) {
            // Hit!
            damageAircraft(targetId, 10);
            playHit();
            removeBullet(bulletId);
          }
        });
      }
      
      // Check collision with bases
      bases.forEach((base, baseId) => {
        if (base.isDestroyed) return;
        const distance = bullet.position.distanceTo(base.position);
        if (distance < 8) {
          damageBase(baseId, 5);
          removeBullet(bulletId);
        }
      });
      
      // Check collision with turrets
      turrets.forEach((turret, turretId) => {
        if (turret.isDestroyed) return;
        const distance = bullet.position.distanceTo(turret.position);
        if (distance < 2) {
          damageTurret(turretId, 10);
          removeBullet(bulletId);
        }
      });
      
      // Remove if out of bounds
      if (bullet.position.length() > 300) {
        removeBullet(bulletId);
      }
    });
  });
  
  return (
    <group>
      {Array.from(bullets.values()).map((bullet) => (
        <mesh key={bullet.id} position={bullet.position}>
          <sphereGeometry args={[0.3, 8, 8]} />
          <meshBasicMaterial color="#ffff00" />
        </mesh>
      ))}
    </group>
  );
}
