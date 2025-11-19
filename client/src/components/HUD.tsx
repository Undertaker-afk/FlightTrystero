import { useFlightGame } from "@/lib/stores/useFlightGame";
import { useMultiplayer } from "@/lib/stores/useMultiplayer";

export default function HUD() {
  const { localPlayerId, aircraft, roomId, playerName } = useFlightGame();
  const { peers } = useMultiplayer();
  
  const localAircraft = localPlayerId ? aircraft.get(localPlayerId) : null;
  
  if (!localAircraft) return null;
  
  const speed = Math.round(localAircraft.velocity.length() * 10);
  const altitude = Math.round(localAircraft.position.y);
  
  const healthPercent = (localAircraft.health / localAircraft.maxHealth) * 100;
  
  return (
    <div className="fixed inset-0 pointer-events-none select-none" style={{ fontFamily: 'monospace' }}>
      {/* Top bar - Room info and players */}
      <div className="absolute top-4 left-4 right-4 flex justify-between items-start">
        <div className="bg-black/60 text-white px-4 py-2 rounded-lg backdrop-blur-sm border border-white/20">
          <div className="text-xs text-gray-300">Room: {roomId}</div>
          <div className="text-sm font-bold">{playerName}</div>
        </div>
        
        <div className="bg-black/60 text-white px-4 py-2 rounded-lg backdrop-blur-sm border border-white/20">
          <div className="text-xs text-gray-300">Players Online</div>
          <div className="text-xl font-bold">{peers.size + 1}</div>
        </div>
      </div>
      
      {/* Bottom left - Stats */}
      <div className="absolute bottom-4 left-4 space-y-2">
        {/* Health bar */}
        <div className="bg-black/60 backdrop-blur-sm rounded-lg p-3 border border-white/20 min-w-[200px]">
          <div className="text-xs text-gray-300 mb-1">HEALTH</div>
          <div className="h-4 bg-gray-700 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                healthPercent > 60 ? 'bg-green-500' :
                healthPercent > 30 ? 'bg-yellow-500' : 'bg-red-500'
              }`}
              style={{ width: `${healthPercent}%` }}
            />
          </div>
          <div className="text-xs text-right mt-1 text-white font-bold">
            {localAircraft.health} / {localAircraft.maxHealth}
          </div>
        </div>
        
        {/* Ammo and Bombs */}
        <div className="flex gap-2">
          <div className="bg-black/60 backdrop-blur-sm rounded-lg p-3 border border-white/20 flex-1">
            <div className="text-xs text-gray-300">AMMO</div>
            <div className="text-2xl font-bold text-white">{localAircraft.ammo}</div>
          </div>
          <div className="bg-black/60 backdrop-blur-sm rounded-lg p-3 border border-white/20 flex-1">
            <div className="text-xs text-gray-300">BOMBS</div>
            <div className="text-2xl font-bold text-white">{localAircraft.bombs}</div>
          </div>
        </div>
        
        {/* Kills */}
        <div className="bg-black/60 backdrop-blur-sm rounded-lg p-3 border border-white/20">
          <div className="text-xs text-gray-300">KILLS</div>
          <div className="text-3xl font-bold text-yellow-400">{localAircraft.kills}</div>
        </div>
      </div>
      
      {/* Bottom right - Flight data */}
      <div className="absolute bottom-4 right-4 space-y-2">
        <div className="bg-black/60 backdrop-blur-sm rounded-lg p-3 border border-white/20 min-w-[150px]">
          <div className="text-xs text-gray-300">SPEED</div>
          <div className="text-2xl font-bold text-cyan-400">{speed} <span className="text-sm">km/h</span></div>
        </div>
        
        <div className="bg-black/60 backdrop-blur-sm rounded-lg p-3 border border-white/20 min-w-[150px]">
          <div className="text-xs text-gray-300">ALTITUDE</div>
          <div className="text-2xl font-bold text-cyan-400">{altitude} <span className="text-sm">m</span></div>
        </div>
      </div>
      
      {/* Crosshair */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
        <div className="relative w-8 h-8">
          <div className="absolute top-0 left-1/2 w-0.5 h-2 bg-white/80 -translate-x-1/2"></div>
          <div className="absolute bottom-0 left-1/2 w-0.5 h-2 bg-white/80 -translate-x-1/2"></div>
          <div className="absolute left-0 top-1/2 w-2 h-0.5 bg-white/80 -translate-y-1/2"></div>
          <div className="absolute right-0 top-1/2 w-2 h-0.5 bg-white/80 -translate-y-1/2"></div>
          <div className="absolute top-1/2 left-1/2 w-1 h-1 bg-red-500 rounded-full -translate-x-1/2 -translate-y-1/2"></div>
        </div>
      </div>
    </div>
  );
}
