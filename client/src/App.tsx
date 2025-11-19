import { Suspense } from "react";
import "@fontsource/inter";
import { useFlightGame } from "@/lib/stores/useFlightGame";
import Lobby from "@/components/Lobby";
import Game from "@/components/game/Game";

function App() {
  const { phase } = useFlightGame();
  
  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative', overflow: 'hidden' }}>
      <Suspense fallback={
        <div className="w-full h-full flex items-center justify-center bg-sky-400">
          <div className="text-white text-2xl font-bold">Loading...</div>
        </div>
      }>
        {phase === "lobby" && <Lobby />}
        {phase === "playing" && <Game />}
      </Suspense>
    </div>
  );
}

export default App;
