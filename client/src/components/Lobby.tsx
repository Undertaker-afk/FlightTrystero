import { useState } from "react";
import * as THREE from "three";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { useFlightGame } from "@/lib/stores/useFlightGame";
import { useMultiplayer, selfId } from "@/lib/stores/useMultiplayer";

export default function Lobby() {
  const [playerName, setPlayerName] = useState("");
  const [roomId, setRoomId] = useState("");
  const [isJoining, setIsJoining] = useState(false);
  
  const { setPhase, setLocalPlayerId, setPlayerName: setGamePlayerName, setRoomId: setGameRoomId, addAircraft, initializeBases } = useFlightGame();
  const { connect } = useMultiplayer();
  
  const handleJoinRoom = async () => {
    if (!playerName.trim() || !roomId.trim()) {
      alert("Please enter both your name and a room ID");
      return;
    }
    
    setIsJoining(true);
    
    try {
      console.log(`Joining room ${roomId} as ${playerName}`);
      
      // Connect to multiplayer
      await connect(roomId, playerName);
      
      // Set up local player
      setGamePlayerName(playerName);
      setGameRoomId(roomId);
      setLocalPlayerId(selfId);
      
      // Initialize game objects
      initializeBases();
      
      // Add local aircraft
      addAircraft(selfId, {
        id: selfId,
        position: new THREE.Vector3(0, 20, 0),
        rotation: new THREE.Euler(0, 0, 0),
        velocity: new THREE.Vector3(0, 0, 0),
        health: 100,
        maxHealth: 100,
        ammo: 100,
        bombs: 10,
        kills: 0,
        playerName: playerName,
        isLocal: true,
      });
      
      // Start game
      setPhase("playing");
    } catch (error) {
      console.error("Error joining room:", error);
      alert("Failed to join room. Please try again.");
      setIsJoining(false);
    }
  };
  
  const generateRoomId = () => {
    const randomId = Math.random().toString(36).substring(2, 8).toUpperCase();
    setRoomId(randomId);
  };
  
  return (
    <div className="w-full h-full flex items-center justify-center bg-gradient-to-b from-sky-400 to-blue-600">
      <Card className="w-full max-w-md mx-4 shadow-2xl">
        <CardHeader className="space-y-1">
          <CardTitle className="text-3xl font-bold text-center">Sky Dogfight</CardTitle>
          <CardDescription className="text-center text-lg">
            Multiplayer aerial combat arena
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="playerName">Your Pilot Name</Label>
            <Input
              id="playerName"
              placeholder="Enter your name"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && handleJoinRoom()}
              disabled={isJoining}
              className="text-lg"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="roomId">Room ID</Label>
            <div className="flex gap-2">
              <Input
                id="roomId"
                placeholder="Enter or generate room ID"
                value={roomId}
                onChange={(e) => setRoomId(e.target.value.toUpperCase())}
                onKeyPress={(e) => e.key === "Enter" && handleJoinRoom()}
                disabled={isJoining}
                className="text-lg"
              />
              <Button
                variant="outline"
                onClick={generateRoomId}
                disabled={isJoining}
              >
                Generate
              </Button>
            </div>
            <p className="text-sm text-muted-foreground">
              Share the room ID with friends to play together
            </p>
          </div>
          
          <Button
            onClick={handleJoinRoom}
            disabled={isJoining || !playerName.trim() || !roomId.trim()}
            className="w-full text-lg py-6"
            size="lg"
          >
            {isJoining ? "Joining..." : "Take Off 🛩️"}
          </Button>
          
          <div className="space-y-2 pt-4 border-t">
            <h3 className="font-semibold">Controls:</h3>
            <ul className="text-sm space-y-1 text-muted-foreground">
              <li>• WASD / Arrow Keys - Fly</li>
              <li>• Mouse - Look around</li>
              <li>• Space - Shoot</li>
              <li>• B - Drop Bomb</li>
              <li>• Mobile - Use onscreen joystick</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
