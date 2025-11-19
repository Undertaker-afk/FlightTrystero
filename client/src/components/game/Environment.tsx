import * as THREE from "three";
import { useTexture } from "@react-three/drei";

export default function Environment() {
  const grassTexture = useTexture("/textures/grass.png");
  
  // Configure texture tiling
  grassTexture.wrapS = grassTexture.wrapT = THREE.RepeatWrapping;
  grassTexture.repeat.set(50, 50);
  
  return (
    <group>
      {/* Ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow position={[0, 0, 0]}>
        <planeGeometry args={[500, 500]} />
        <meshStandardMaterial map={grassTexture} />
      </mesh>
      
      {/* Sky sphere */}
      <mesh>
        <sphereGeometry args={[400, 32, 32]} />
        <meshBasicMaterial color="#87CEEB" side={THREE.BackSide} />
      </mesh>
      
      {/* Lighting */}
      <ambientLight intensity={0.6} />
      <directionalLight
        position={[50, 100, 50]}
        intensity={1}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-far={500}
        shadow-camera-left={-100}
        shadow-camera-right={100}
        shadow-camera-top={100}
        shadow-camera-bottom={-100}
      />
      
      {/* Sun */}
      <mesh position={[100, 150, -100]}>
        <sphereGeometry args={[20, 32, 32]} />
        <meshBasicMaterial color="#FFFF00" />
      </mesh>
    </group>
  );
}
