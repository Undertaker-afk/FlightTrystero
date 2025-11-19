import { useFrame, useThree } from "@react-three/fiber";
import { useFlightGame } from "@/lib/stores/useFlightGame";
import * as THREE from "three";
import { useRef } from "react";

export default function GameCamera() {
  const { camera } = useThree();
  const { getLocalAircraft } = useFlightGame();
  const targetPosition = useRef(new THREE.Vector3());
  const targetLookAt = useRef(new THREE.Vector3());
  
  useFrame(() => {
    const aircraft = getLocalAircraft();
    if (!aircraft) return;
    
    // Camera follows behind and above the aircraft
    const offset = new THREE.Vector3(0, 8, 15);
    offset.applyEuler(aircraft.rotation);
    
    const desiredPosition = aircraft.position.clone().add(offset);
    
    // Smooth camera movement
    targetPosition.current.lerp(desiredPosition, 0.1);
    camera.position.copy(targetPosition.current);
    
    // Look at aircraft with smooth interpolation
    const lookAtPos = aircraft.position.clone();
    targetLookAt.current.lerp(lookAtPos, 0.1);
    camera.lookAt(targetLookAt.current);
  });
  
  return null;
}
