import { useState, useEffect, useRef } from "react";
import { OrbitalEngine } from "./game/engine";
import { CAMPAIGN_LEVELS, generateProceduralLevel, generateOdysseySector } from "./game/levels";
import type { LevelData, Probe, MissionResult } from "./game/types";
import { celestialSound } from "./game/sound";
import { 
  Rocket, RotateCcw, Volume2, VolumeX, Sparkles, 
  FastForward, Compass, CheckCircle2, AlertTriangle, 
  ChevronRight, Radio, Star, Flame, Trophy, Zap
} from "lucide-react";

export default function App() {
  const [gameMode, setGameMode] = useState<"campaign" | "odyssey" | "procedural">("campaign");
  const [levelIndex, setLevelIndex] = useState(0);
  const [procSeed, setProcSeed] = useState(42);
  const [odysseySector, setOdysseySector] = useState(1);
  const [bestSector, setBestSector] = useState(() => {
    const saved = localStorage.getItem("og_best_sector");
    return saved ? parseInt(saved, 10) : 1;
  });
  const [levelStars, setLevelStars] = useState<Record<string, number>>(() => {
    try {
      const raw = localStorage.getItem("og_level_stars");
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === "object" ? (parsed as Record<string, number>) : {};
    } catch {
      return {};
    }
  });
  const [warpBanner, setWarpBanner] = useState<string | null>(null);

  const [currentLevel, setCurrentLevel] = useState<LevelData>(CAMPAIGN_LEVELS[0]);

  // Live Telemetry
  const [speedKmh, setSpeedKmh] = useState(0);
  const [fuel, setFuel] = useState(100);
  const [maxFuel, setMaxFuel] = useState(100);
  const [relicsCount, setRelicsCount] = useState(0);
  const [totalRelics, setTotalRelics] = useState(1);
  const [probeState, setProbeState] = useState<Probe["state"]>("docked");
  const [isAerobraking, setIsAerobraking] = useState(false);
  const [timeWarp, setTimeWarpState] = useState(1);
  const [isMuted, setIsMuted] = useState(celestialSound.isMuted);
  const [volume, setVolumeState] = useState(celestialSound.volume);

  // Modals & Dialogue
  const [victoryModal, setVictoryModal] = useState<MissionResult | null>(null);
  const [failModal, setFailModal] = useState<string | null>(null);
  const [showBriefing, setShowBriefing] = useState(true);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<OrbitalEngine | null>(null);

  // Initialize Canvas & Engine
  useEffect(() => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    canvas.width = 1024;
    canvas.height = 680;

    const engine = new OrbitalEngine(canvas, currentLevel);

    engine.onStateUpdate = (probe, spd, rCount, rTotal) => {
      setSpeedKmh(spd);
      setFuel(probe.fuel);
      setMaxFuel(probe.maxFuel);
      setRelicsCount(rCount);
      setTotalRelics(rTotal);
      setProbeState(probe.state);
      setIsAerobraking(!!probe.isAerobraking);
    };

    engine.onMissionVictory = (result) => {
      setVictoryModal(result);
      const levelId = engine.currentLevel.id;
      if (!levelId.startsWith("odyssey")) {
        setLevelStars((prev) => {
          if ((prev[levelId] || 0) >= result.stars) return prev;
          const next = { ...prev, [levelId]: result.stars };
          localStorage.setItem("og_level_stars", JSON.stringify(next));
          return next;
        });
      }
    };

    engine.onMissionFailed = (reason) => {
      setFailModal(reason);
    };

    engine.onOdysseyWarp = (nextSec, fuelRemaining) => {
      setOdysseySector(nextSec);
      setBestSector((prev) => {
        if (nextSec <= prev) return prev;
        localStorage.setItem("og_best_sector", nextSec.toString());
        return nextSec;
      });
      setWarpBanner(`Warping to sector ${nextSec} (+${fuelRemaining} fuel)`);
      setTimeout(() => {
        setWarpBanner(null);
      }, 2400);
    };

    engineRef.current = engine;
    engine.start();

    // Browser audio unlock listener
    const handleFirstInteraction = () => {
      celestialSound.startBgm();
      window.removeEventListener("pointerdown", handleFirstInteraction);
    };
    window.addEventListener("pointerdown", handleFirstInteraction);

    return () => {
      engine.stop();
      window.removeEventListener("pointerdown", handleFirstInteraction);
    };
  }, []);

  // Level Switcher
  const loadLevel = (level: LevelData) => {
    setCurrentLevel(level);
    setShowBriefing(true);
    setVictoryModal(null);
    setFailModal(null);
    if (engineRef.current) {
      engineRef.current.setLevel(level);
    }
  };

  const handleNextLevel = () => {
    if (gameMode === "procedural") {
      const nextSeed = procSeed + 1;
      setProcSeed(nextSeed);
      loadLevel(generateProceduralLevel(nextSeed));
    } else if (gameMode === "odyssey") {
      const nextSec = odysseySector + 1;
      setOdysseySector(nextSec);
      loadLevel(generateOdysseySector(nextSec, 160));
    } else {
      const nextIdx = (levelIndex + 1) % CAMPAIGN_LEVELS.length;
      setLevelIndex(nextIdx);
      loadLevel(CAMPAIGN_LEVELS[nextIdx]);
    }
  };

  const handleModeSwitch = (newMode: "campaign" | "odyssey" | "procedural") => {
    setGameMode(newMode);
    if (newMode === "odyssey") {
      setOdysseySector(1);
      if (engineRef.current) {
        engineRef.current.isOdysseyMode = true;
        engineRef.current.odysseySector = 1;
      }
      loadLevel(generateOdysseySector(1, 160));
    } else if (newMode === "procedural") {
      if (engineRef.current) {
        engineRef.current.isOdysseyMode = false;
      }
      loadLevel(generateProceduralLevel(procSeed));
    } else {
      if (engineRef.current) {
        engineRef.current.isOdysseyMode = false;
      }
      loadLevel(CAMPAIGN_LEVELS[levelIndex]);
    }
  };

  const handleResetFlight = () => {
    setFailModal(null);
    setVictoryModal(null);
    if (engineRef.current) {
      engineRef.current.resetProbe();
    }
  };

  const handleRestartOdyssey = () => {
    setFailModal(null);
    setVictoryModal(null);
    setOdysseySector(1);
    if (engineRef.current) {
      engineRef.current.odysseySector = 1;
      loadLevel(generateOdysseySector(1, 160));
    }
  };

  const handleTimeWarp = (warp: number) => {
    setTimeWarpState(warp);
    if (engineRef.current) {
      engineRef.current.setTimeWarp(warp);
    }
  };

  const toggleSound = () => {
    const muted = celestialSound.toggleMute();
    setIsMuted(muted);
  };

  const handleVolumeChange = (newVol: number) => {
    setVolumeState(newVol);
    celestialSound.setVolume(newVol);
    if (isMuted && newVol > 0) {
      celestialSound.toggleMute();
      setIsMuted(false);
    }
  };

  const fuelPercent = Math.round((fuel / maxFuel) * 100);
  const totalStars = CAMPAIGN_LEVELS.reduce((sum, lvl) => sum + (levelStars[lvl.id] || 0), 0);
  const maxStars = CAMPAIGN_LEVELS.length * 3;
  const companionName =
    currentLevel.companion === "koji"
      ? "Koji"
      : currentLevel.companion === "mochi"
      ? "Mochi"
      : "Kai";

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-slate-950 font-sans select-none flex flex-col items-center justify-center touch-none">
      {/* ── Top Navigation & Mission Header ──────────────────────────────────── */}
      <header className="absolute top-0 left-0 right-0 z-30 flex items-center justify-between px-3 py-2 sm:px-6 sm:py-4 bg-slate-950 border-b border-white/10">
        <div className="flex items-center gap-2 sm:gap-4">
          <div className="flex items-center gap-1.5 sm:gap-2 text-sky-400 whitespace-nowrap">
            <Compass className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
            <span className="text-sm font-extrabold text-white">Orbit Drift</span>
          </div>
        </div>

        {/* Level & Mode Selectors */}
        <div className="flex items-center gap-1.5 sm:gap-2.5">
          {/* Mode Switcher */}
          <div className="flex bg-slate-900 border border-white/10 rounded-xl p-0.5 sm:p-1 text-[10px] sm:text-xs font-mono">
            <button
              onClick={() => handleModeSwitch("campaign")}
              className={`px-2 py-1 rounded-lg transition-all ${
                gameMode === "campaign"
                  ? "bg-sky-600 text-white font-bold"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Campaign
            </button>
            <button
              onClick={() => handleModeSwitch("odyssey")}
              className={`px-2 py-1 rounded-lg transition-all ${
                gameMode === "odyssey"
                  ? "bg-sky-600 text-white font-bold"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Odyssey
            </button>
            <button
              onClick={() => handleModeSwitch("procedural")}
              className={`px-2 py-1 rounded-lg transition-all ${
                gameMode === "procedural"
                  ? "bg-sky-600 text-white font-bold"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Seed
            </button>
          </div>

          {gameMode === "campaign" && (
            <select
              value={levelIndex}
              onChange={(e) => {
                const idx = parseInt(e.target.value, 10);
                setLevelIndex(idx);
                loadLevel(CAMPAIGN_LEVELS[idx]);
              }}
              className="glass-panel px-2 py-1 sm:px-3 sm:py-1.5 text-[11px] sm:text-xs font-mono text-white bg-slate-900 border border-white/15 rounded-xl outline-none cursor-pointer max-w-[120px] sm:max-w-none truncate"
            >
              {CAMPAIGN_LEVELS.map((lvl, idx) => {
                const stars = levelStars[lvl.id] || 0;
                return (
                  <option key={lvl.id} value={idx}>
                    S{lvl.sector}: {lvl.title}{stars > 0 ? ` (${stars}/3 stars)` : ""}
                  </option>
                );
              })}
            </select>
          )}

          {gameMode === "campaign" && (
            <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 bg-slate-900 border border-white/10 rounded-xl text-xs font-mono text-slate-300">
              <Star className="w-3.5 h-3.5 text-amber-400" />
              <span>{totalStars}/{maxStars}</span>
            </div>
          )}

          {gameMode === "odyssey" && (
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 bg-slate-900 border border-white/10 rounded-xl text-xs font-mono text-slate-300">
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
              <span>Sector {odysseySector}</span>
              <span className="text-slate-500">/ best {bestSector}</span>
            </div>
          )}

          {/* Audio Indicator */}
          {!isMuted && volume > 0 && (
            <div className="hidden xl:flex items-center gap-2 px-3 py-1.5 bg-slate-900 border border-white/10 rounded-full text-xs font-mono text-slate-300 whitespace-nowrap">
              Music: <span className="text-[11px] font-semibold text-white">Orbiting the Pale Star</span>
            </div>
          )}

          {/* Volume Slider & Mute Control */}
          <div className="glass-panel px-2 py-1 sm:px-3 sm:py-1.5 flex items-center gap-1.5 sm:gap-2 rounded-xl">
            <button
              onClick={toggleSound}
              className="text-slate-300 hover:text-white transition-all cursor-pointer flex items-center justify-center"
              title={isMuted ? "Unmute Audio" : "Mute Audio"}
            >
              {isMuted || volume === 0 ? <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-sky-400" />}
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={isMuted ? 0 : volume}
              onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
              className="volume-slider w-12 sm:w-16"
              title={`Master Volume: ${Math.round((isMuted ? 0 : volume) * 100)}%`}
            />
            <span className="text-[10px] font-mono text-slate-400 w-6 sm:w-7 text-right hidden xs:inline">
              {isMuted ? "0%" : `${Math.round(volume * 100)}%`}
            </span>
          </div>
        </div>
      </header>

      {/* ── Warp Odyssey Hyperdrive Banner ───────────────────────────────────── */}
      {warpBanner && (
        <div className="absolute top-16 sm:top-20 z-50 flex justify-center pointer-events-none">
          <div className="glass-panel px-5 py-2.5 sm:px-7 sm:py-3.5 rounded-2xl bg-slate-900 border border-sky-500/40 flex items-center gap-3">
            <Zap className="w-5 h-5 text-amber-300" />
            <span className="text-xs sm:text-sm font-mono font-bold text-slate-100">
              {warpBanner}
            </span>
          </div>
        </div>
      )}

      {/* ── Main Canvas Stage ─────────────────────────────────────────────────── */}
      <div className="stage-viewport">
        <div className="stage-wrapper">
          <canvas
            ref={canvasRef}
            className="canvas-element"
          />

          {/* ── Top-Left HUD Overlay ───────────────────────────────────────────── */}
          <div className="hud-top-left">
            {/* Velocity & Status */}
            <div className="glass-panel px-3 py-1.5 sm:px-4 sm:py-2 flex items-center gap-2 sm:gap-3 text-[11px] sm:text-xs font-mono text-white">
              <Rocket className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-sky-400" />
              <div>
                <span className="text-slate-400">Speed: </span>
                <span className="font-bold text-sky-300">{speedKmh.toLocaleString()} km/s</span>
              </div>
            </div>

            {/* Atmospheric Aerobraking Drag Alert */}
            {isAerobraking && (
              <div className="glass-panel px-3 py-1.5 sm:px-4 sm:py-2 flex items-center gap-2 text-[11px] sm:text-xs font-mono text-amber-300 border border-amber-500/50 bg-amber-950/50">
                <Flame className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400" />
                <span className="font-bold">Aerobraking drag</span>
              </div>
            )}

            {/* RCS Fuel Gauge */}
            <div className="glass-panel px-3 py-1.5 sm:px-4 sm:py-2 flex flex-col gap-1 sm:gap-1.5 text-[11px] sm:text-xs font-mono text-white w-36 sm:w-44">
              <div className="flex justify-between items-center text-[10px] sm:text-[11px]">
                <span className="text-slate-400">RCS fuel</span>
                <span className={`font-bold ${fuelPercent > 30 ? "text-emerald-400" : "text-amber-400"}`}>
                  {fuelPercent}%
                </span>
              </div>
              <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-150 ${
                    fuelPercent > 30 ? "bg-emerald-400" : "bg-amber-400"
                  }`}
                  style={{ width: `${fuelPercent}%` }}
                />
              </div>
            </div>

            {/* Relics Recovered */}
            <div className="glass-panel px-3 py-1.5 sm:px-4 sm:py-2 flex items-center gap-2 text-[11px] sm:text-xs font-mono text-white">
              <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400" />
              <span className="text-slate-400">Relics: </span>
              <span className="font-bold text-amber-300">
                {relicsCount} / {totalRelics}
              </span>
            </div>
          </div>

          {/* Time Warp Selector (Top-Right of Canvas) */}
          <div className="hud-top-right glass-panel p-1 sm:p-1.5 text-[11px] sm:text-xs font-mono">
            <FastForward className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-slate-400 ml-1 sm:ml-1.5" />
            {[1, 2, 4].map((warp) => (
              <button
                key={warp}
                onClick={() => handleTimeWarp(warp)}
                className={`px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-lg transition-all ${
                  timeWarp === warp
                    ? "bg-sky-600 text-white font-bold"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {warp}x
              </button>
            ))}
          </div>

          {/* Slingshot Guidance Prompt */}
          {probeState === "docked" && (
            <div className="hud-bottom-center glass-pill px-3 py-1.5 sm:px-5 sm:py-2 text-[10px] sm:text-xs font-mono text-slate-300 border border-white/10 flex items-center gap-2 whitespace-nowrap">
              <Radio className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-sky-400 shrink-0" />
              <span>Drag back to aim · pull further for more force</span>
            </div>
          )}

          {/* In-Flight RCS Touch Thrusters (Mobile / Mouse Friendly) */}
          {probeState === "flying" && (
            <div className="hud-bottom-right glass-panel p-1.5 sm:p-2">
              <div className="text-[9px] sm:text-[10px] font-mono text-slate-400 mb-0.5">Thrusters (WASD)</div>
              <button
                onClick={() => engineRef.current?.applyRcsImpulse("up")}
                className="glass-btn px-3 py-1.5 rounded text-xs font-mono text-white active:bg-sky-600"
              >
                ▲
              </button>
              <div className="flex gap-1">
                <button
                  onClick={() => engineRef.current?.applyRcsImpulse("left")}
                  className="glass-btn px-3 py-1.5 rounded text-xs font-mono text-white active:bg-sky-600"
                >
                  ◀
                </button>
                <button
                  onClick={() => engineRef.current?.applyRcsImpulse("down")}
                  className="glass-btn px-3 py-1.5 rounded text-xs font-mono text-white active:bg-sky-600"
                >
                  ▼
                </button>
                <button
                  onClick={() => engineRef.current?.applyRcsImpulse("right")}
                  className="glass-btn px-3 py-1.5 rounded text-xs font-mono text-white active:bg-sky-600"
                >
                  ▶
                </button>
              </div>
            </div>
          )}

          {/* Reset Flight Button */}
          <div className="hud-bottom-left">
            <button
              onClick={handleResetFlight}
              className="glass-btn px-3 py-2 sm:px-4 sm:py-2.5 rounded-xl text-[11px] sm:text-xs font-mono text-slate-300 hover:text-white flex items-center gap-1.5 sm:gap-2 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400" />
              <span>Reset flight</span>
            </button>
          </div>

          {/* ── Companion Briefing Window ─────────────────────────────────────── */}
          {showBriefing && (
            <div className="hud-comms glass-panel p-3.5 sm:p-4 border border-white/10 rounded-2xl">
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold text-sky-300">
                    {companionName} · briefing
                  </span>
                </div>
                <button
                  onClick={() => setShowBriefing(false)}
                  className="text-xs text-slate-400 hover:text-white px-2 py-0.5 rounded hover:bg-white/10 cursor-pointer"
                  aria-label="Close briefing"
                >
                  Close
                </button>
              </div>
              <p className="text-xs font-mono text-slate-300 leading-relaxed">
                "{currentLevel.briefing}"
              </p>
            </div>
          )}

        {/* ── Victory Clearance Modal (Campaign & Procedural) ───────────────────── */}
        {victoryModal && gameMode !== "odyssey" && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/85">
            <div className="glass-panel p-8 max-w-md w-full border border-emerald-500/40 text-center flex flex-col items-center space-y-5">
              <div className="w-12 h-12 rounded-full bg-emerald-500/20 flex items-center justify-center border border-emerald-500/50">
                <CheckCircle2 className="w-7 h-7 text-emerald-400" />
              </div>

              <div>
                <h2 className="text-2xl font-black tracking-tight text-white">
                  Mission complete
                </h2>
                <p className="text-xs font-mono text-emerald-400 mt-1">
                  Target beacon captured.
                </p>
              </div>

              {/* Star rating display */}
              <div className="flex gap-2">
                {[1, 2, 3].map((s) => (
                  <Star
                    key={s}
                    className={`w-8 h-8 ${s <= victoryModal.stars ? "text-amber-400 fill-amber-400" : "text-slate-700"}`}
                    fill={s <= victoryModal.stars ? "#fbbf24" : "none"}
                    color={s <= victoryModal.stars ? "#fbbf24" : "#334155"}
                  />
                ))}
              </div>

              {/* Stats Table */}
              <div className="w-full bg-slate-900/60 border border-white/10 rounded-xl p-3.5 space-y-2 text-xs font-mono">
                <div className="flex justify-between text-slate-400">
                  <span>Flight time:</span>
                  <span className="text-white font-bold">{victoryModal.timeTaken}s</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Fuel remaining:</span>
                  <span className="text-emerald-400 font-bold">{victoryModal.fuelRemaining}%</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Relics:</span>
                  <span className="text-amber-400 font-bold">
                    {victoryModal.relicsCollected} / {victoryModal.totalRelics}
                  </span>
                </div>
              </div>

              <div className="flex gap-3 w-full">
                <button
                  onClick={handleResetFlight}
                  className="flex-1 glass-btn py-3 rounded-xl text-xs font-mono font-bold text-slate-300"
                >
                  Replay
                </button>
                <button
                  onClick={handleNextLevel}
                  className="flex-1 bg-sky-600 hover:bg-sky-500 text-white font-bold py-3 rounded-xl text-xs font-mono flex items-center justify-center gap-2"
                >
                  <span>Next mission</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── Mission Failed Modal ────────────────────────────────────────────── */}
        {failModal && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/85">
            <div className="glass-panel p-8 max-w-md w-full border border-rose-500/40 text-center flex flex-col items-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-rose-500/20 flex items-center justify-center border border-rose-500/50">
                <AlertTriangle className="w-6 h-6 text-rose-400" />
              </div>

              <div>
                <h2 className="text-xl font-black tracking-tight text-white">
                  {gameMode === "odyssey" ? `Odyssey ended · Sector ${odysseySector}` : "Trajectory failed"}
                </h2>
                <p className="text-xs font-mono text-rose-300 mt-2">
                  {failModal}
                </p>
                {gameMode === "odyssey" && (
                  <p className="text-[11px] font-mono text-slate-300 mt-1">
                    Reached sector {odysseySector} · best {bestSector}
                  </p>
                )}
              </div>

              <div className="flex gap-3 w-full">
                <button
                  onClick={handleResetFlight}
                  className="flex-1 bg-sky-600 hover:bg-sky-500 text-white font-bold py-3 rounded-xl text-xs font-mono flex items-center justify-center gap-2"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Retry</span>
                </button>
                {gameMode === "odyssey" && (
                  <button
                    onClick={handleRestartOdyssey}
                    className="flex-1 glass-btn py-3 rounded-xl text-xs font-mono font-bold text-slate-300 hover:text-white"
                  >
                    Reset run
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  </div>
);
}
