import { useEffect, useRef, useState } from "react";
import nipplejs, { JoystickManager } from "nipplejs";
import { useIsMobile } from "@/hooks/use-is-mobile";

interface JoystickProps {
  onMove: (forward: number, turn: number) => void;
  onFire: () => void;
  onBomb: () => void;
}

export default function Joystick({ onMove, onFire, onBomb }: JoystickProps) {
  const isMobile = useIsMobile();
  const joystickRef = useRef<HTMLDivElement>(null);
  const managerRef = useRef<JoystickManager | null>(null);
  
  useEffect(() => {
    if (!isMobile || !joystickRef.current) return;
    
    // Create joystick
    const manager = nipplejs.create({
      zone: joystickRef.current,
      mode: 'static',
      position: { left: '25%', bottom: '20%' },
      color: 'cyan',
      size: 120,
    });
    
    managerRef.current = manager;
    
    manager.on('move', (evt, data) => {
      const forward = Math.cos(data.angle.radian) * (data.force / 2);
      const turn = Math.sin(data.angle.radian) * (data.force / 2);
      onMove(forward, -turn);
    });
    
    manager.on('end', () => {
      onMove(0, 0);
    });
    
    return () => {
      manager.destroy();
    };
  }, [isMobile, onMove]);
  
  if (!isMobile) return null;
  
  return (
    <div className="fixed inset-0 pointer-events-none">
      {/* Joystick container */}
      <div
        ref={joystickRef}
        className="absolute w-full h-full pointer-events-auto"
      />
      
      {/* Fire button */}
      <button
        className="absolute bottom-[20%] right-[15%] w-20 h-20 rounded-full bg-red-500/70 backdrop-blur-sm border-4 border-white/50 flex items-center justify-center text-white font-bold text-lg shadow-lg active:scale-95 transition-transform pointer-events-auto"
        onTouchStart={(e) => {
          e.preventDefault();
          onFire();
        }}
        onMouseDown={(e) => {
          e.preventDefault();
          onFire();
        }}
      >
        FIRE
      </button>
      
      {/* Bomb button */}
      <button
        className="absolute bottom-[20%] right-[35%] w-16 h-16 rounded-full bg-orange-500/70 backdrop-blur-sm border-4 border-white/50 flex items-center justify-center text-white font-bold text-sm shadow-lg active:scale-95 transition-transform pointer-events-auto"
        onTouchStart={(e) => {
          e.preventDefault();
          onBomb();
        }}
        onMouseDown={(e) => {
          e.preventDefault();
          onBomb();
        }}
      >
        BOMB
      </button>
    </div>
  );
}
