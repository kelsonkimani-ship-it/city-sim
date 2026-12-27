/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Droplets,
  FastForward,
  Menu,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Sun,
  Sunset,
  Trash2,
  Users,
  Volume2,
  VolumeX,
  Zap,
  X,
  ArrowUpCircle,
} from 'lucide-react';
import { CityScene } from './game/CityScene';
import {
  BUILD_ORDER,
  BUILDING_CATALOG,
  type GameSnapshot,
  type LightingMood,
  type SimSpeed,
  type ToolType,
  VICTORY_POPULATION,
} from './game/types';
import { CityLogo } from './components/CityLogo';
import { BuildingIcon } from './components/BuildingIcon';

function moodLabel(mood: LightingMood): string {
  return mood === 'morning' ? 'Day' : mood === 'golden' ? 'Golden' : 'Dusk';
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<CityScene | null>(null);
  const [snap, setSnap] = useState<GameSnapshot | null>(null);
  const [dockOpen, setDockOpen] = useState(true);
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const cityScene = new CityScene(el, {
      onSnapshot: (next) => setSnap(next),
      onWebGLContextLost: () => setContextLost(true),
    });
    sceneRef.current = cityScene;

    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyH') {
        setDockOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);

    return () => {
      window.removeEventListener('keydown', onKey);
      cityScene.dispose();
      sceneRef.current = null;
    };
  }, []);

  const isDusk = snap?.mood === 'dusk';
  const surfaceClass = isDusk
    ? 'bg-[#162233]/92 text-[#eef3f8] border border-white/14 shadow-[0_8px_24px_rgba(4,10,18,0.42)]'
    : 'bg-[#f8f6f0]/94 text-[#16232e] border border-[#16232e]/12 shadow-[0_8px_24px_rgba(22,35,46,0.14)]';
  const mutedText = isDusk ? 'text-[#9db0c4]' : 'text-[#526270]';
  const dividerClass = isDusk ? 'bg-white/14' : 'bg-[#16232e]/12';

  const stats = snap?.stats;
  const powerShort = stats ? stats.powerUsed > stats.powerProduced : false;
  const waterShort = stats ? stats.waterUsed > stats.waterProduced : false;

  const renderToolBtn = (tool: ToolType, label: string, hotkey: string, cost?: number) => {
    const active = snap?.activeTool === tool;
    const cantAfford = cost !== undefined && stats ? stats.funds < cost : false;
    return (
      <button
        key={tool}
        type="button"
        onClick={() => sceneRef.current?.setTool(tool)}
        title={
          tool === 'inspect'
            ? 'Inspect tile (1)'
            : tool === 'bulldoze'
              ? 'Demolish for 50% refund (X)'
              : `${BUILDING_CATALOG[tool].description}`
        }
        className={`relative flex flex-col items-center justify-center min-w-[60px] h-[58px] px-2 rounded-lg transition-transform duration-150 shrink-0 ${
          active
            ? isDusk
              ? 'bg-[#d96b27] text-white -translate-y-0.5 shadow-sm'
              : 'bg-[#1d3140] text-[#f8f6f0] -translate-y-0.5 shadow-sm'
            : isDusk
              ? 'hover:bg-white/10 text-[#e4ecf4]'
              : 'hover:bg-[#16232e]/8 text-[#1b2b38]'
        } ${cantAfford && !active ? 'opacity-55' : ''}`}
      >
        <span
          className={`absolute top-1 left-1.5 text-[9px] font-mono leading-none ${
            active ? 'opacity-80' : 'opacity-45'
          }`}
        >
          {hotkey}
        </span>
        <BuildingIcon tool={tool} className="w-[19px] h-[19px] mb-0.5" />
        <span className="text-[10.5px] font-semibold leading-tight whitespace-nowrap">{label}</span>
        {cost !== undefined ? (
          <span
            className={`text-[9.5px] font-mono tabular-nums leading-none mt-0.5 ${
              active
                ? 'text-white/85'
                : cantAfford
                  ? 'text-[#c44d38]'
                  : isDusk
                    ? 'text-[#9db0c4]'
                    : 'text-[#5b6b78]'
            }`}
          >
            ${cost}
          </span>
        ) : (
          <span className="text-[9.5px] leading-none mt-0.5 opacity-0">·</span>
        )}
      </button>
    );
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#cce2f2]">
      {/* Dedicated WebGL Mount — completely isolated from React HUD re-renders */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* Fallback if WebGL context drops */}
      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#d6e6f2] p-6">
          <div className="max-w-sm rounded-xl bg-[#f8f6f0] p-6 text-center shadow-lg border border-[#16232e]/12">
            <h2 className="text-lg font-bold text-[#16232e]">Graphics paused</h2>
            <p className="mt-2 text-sm text-[#526270]">
              The 3D view lost its graphics context. Reload the page to restore your city.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 px-5 py-2.5 rounded-lg bg-[#1d3140] text-white text-sm font-semibold"
            >
              Reload
            </button>
          </div>
        </div>
      )}

      {/* HUD Overlay Wrapper — pointer-events: none so 3D viewport stays 100% interactive */}
      {snap && (
        <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between">
          {/* ================= TITLE SCREEN ================= */}
          {snap.phase === 'title' && (
            <div className="flex-1 flex flex-col items-center justify-between py-10 px-6">
              <div className="flex flex-col items-center text-center mt-2">
                <CityLogo />
                <p
                  className="mt-2 text-sm sm:text-base font-medium text-[#213444]"
                  style={{ textShadow: '0 1px 8px rgba(255,255,255,0.8)' }}
                >
                  Shape a sunlit valley into a thriving metropolis
                </p>
              </div>

              <div className="pointer-events-auto flex flex-col items-center gap-3 mb-2">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => sceneRef.current?.startGame(snap.hasSave)}
                    className="px-7 py-3 rounded-xl bg-[#1d3140] text-[#f8f6f0] text-base font-bold shadow-[0_8px_22px_rgba(22,35,46,0.28)] hover:bg-[#d96b27] transition-colors duration-150 whitespace-nowrap"
                  >
                    {snap.hasSave ? 'Continue City' : 'Start Building'}
                  </button>
                  {snap.hasSave && (
                    <button
                      type="button"
                      onClick={() => sceneRef.current?.startNewCity()}
                      className="px-5 py-3 rounded-xl bg-[#f8f6f0]/94 text-[#16232e] border border-[#16232e]/14 text-sm font-semibold hover:bg-white transition-colors duration-150 whitespace-nowrap shadow-sm"
                    >
                      New City
                    </button>
                  )}
                </div>
                <div
                  className="text-xs font-medium text-[#1b2d3b] tracking-tight"
                  style={{ textShadow: '0 1px 6px rgba(255,255,255,0.88)' }}
                >
                  Left Click Build · Right Drag Orbit · WASD Pan · Scroll Zoom · 1–9 Tools · Space Pause
                </div>
              </div>
            </div>
          )}

          {/* ================= ACTIVE PLAYING HUD ================= */}
          {snap.phase !== 'title' && stats && (
            <>
              {/* Compact Top Perimeter Status Strip */}
              <div className="flex items-start justify-between gap-3 px-4 pt-3.5">
                <div
                  className={`pointer-events-auto flex items-center gap-3.5 px-4 py-2 rounded-xl overflow-x-auto max-w-[calc(100vw-240px)] ${surfaceClass}`}
                >
                  {/* Treasury & Net */}
                  <div className="flex flex-col leading-none shrink-0">
                    <span className={`text-[10px] font-medium ${mutedText}`}>Treasury</span>
                    <div className="flex items-baseline gap-1.5 mt-0.5">
                      <span
                        className={`text-sm font-bold font-mono tabular-nums ${
                          stats.funds < 0 ? 'text-[#c44d38]' : ''
                        }`}
                      >
                        ${stats.funds.toLocaleString()}
                      </span>
                      <span
                        className={`text-[10.5px] font-mono tabular-nums font-medium ${
                          stats.netPerTick >= 0 ? 'text-[#2f8a5b]' : 'text-[#c44d38]'
                        }`}
                      >
                        {stats.netPerTick >= 0 ? '+' : ''}
                        {stats.netPerTick}
                      </span>
                    </div>
                  </div>

                  <span className={`w-px h-7 shrink-0 ${dividerClass}`} />

                  {/* Population & Tier Progress */}
                  <div className="flex flex-col leading-none shrink-0">
                    <span className={`text-[10px] font-medium ${mutedText}`}>
                      {stats.tierName}
                    </span>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <Users className="w-3.5 h-3.5 opacity-70" />
                      <span className="text-sm font-bold font-mono tabular-nums">
                        {stats.population}
                      </span>
                      {stats.nextTierPop && (
                        <span className={`text-[10.5px] font-mono tabular-nums ${mutedText}`}>
                          /{stats.nextTierPop}
                        </span>
                      )}
                    </div>
                  </div>

                  <span className={`w-px h-7 shrink-0 ${dividerClass}`} />

                  {/* Power */}
                  <div className="flex flex-col leading-none shrink-0">
                    <span className={`text-[10px] font-medium ${powerShort ? 'text-[#c44d38]' : mutedText}`}>
                      Power
                    </span>
                    <div className="flex items-center gap-1 mt-0.5">
                      <Zap
                        className={`w-3.5 h-3.5 ${powerShort ? 'text-[#c44d38]' : 'text-[#d99b1a]'}`}
                      />
                      <span
                        className={`text-sm font-bold font-mono tabular-nums ${
                          powerShort ? 'text-[#c44d38]' : ''
                        }`}
                      >
                        {stats.powerUsed}/{stats.powerProduced}
                      </span>
                    </div>
                  </div>

                  {/* Water */}
                  <div className="flex flex-col leading-none shrink-0">
                    <span className={`text-[10px] font-medium ${waterShort ? 'text-[#c44d38]' : mutedText}`}>
                      Water
                    </span>
                    <div className="flex items-center gap-1 mt-0.5">
                      <Droplets
                        className={`w-3.5 h-3.5 ${waterShort ? 'text-[#c44d38]' : 'text-[#2187b3]'}`}
                      />
                      <span
                        className={`text-sm font-bold font-mono tabular-nums ${
                          waterShort ? 'text-[#c44d38]' : ''
                        }`}
                      >
                        {stats.waterUsed}/{stats.waterProduced}
                      </span>
                    </div>
                  </div>

                  <span className={`w-px h-7 shrink-0 hidden sm:block ${dividerClass}`} />

                  {/* Happiness */}
                  <div className="hidden sm:flex flex-col leading-none shrink-0">
                    <span className={`text-[10px] font-medium ${mutedText}`}>Happiness</span>
                    <span
                      className={`text-sm font-bold font-mono tabular-nums mt-0.5 ${
                        stats.happiness >= 70
                          ? 'text-[#2f8a5b]'
                          : stats.happiness < 45
                            ? 'text-[#c44d38]'
                            : ''
                      }`}
                    >
                      {stats.happiness}%
                    </span>
                  </div>

                  <span className={`w-px h-7 shrink-0 hidden md:block ${dividerClass}`} />

                  {/* Day */}
                  <div className="hidden md:flex flex-col leading-none shrink-0">
                    <span className={`text-[10px] font-medium ${mutedText}`}>Day</span>
                    <span className="text-sm font-bold font-mono tabular-nums mt-0.5">
                      {stats.day}
                    </span>
                  </div>
                </div>

                {/* Top-Right Compact Controls (Speed · Mood · Mute · Menu) */}
                <div className={`pointer-events-auto flex items-center gap-1 px-2 py-1.5 rounded-xl shrink-0 ${surfaceClass}`}>
                  {([0, 1, 2, 4] as SimSpeed[]).map((spd) => {
                    const active = snap.speed === spd;
                    return (
                      <button
                        key={spd}
                        type="button"
                        onClick={() => sceneRef.current?.setSpeed(spd)}
                        title={spd === 0 ? 'Pause simulation (Space)' : `Speed ${spd}x`}
                        className={`h-8 min-w-[30px] px-1.5 rounded-lg flex items-center justify-center text-xs font-mono font-semibold transition-colors ${
                          active
                            ? isDusk
                              ? 'bg-[#d96b27] text-white'
                              : 'bg-[#1d3140] text-white'
                            : isDusk
                              ? 'hover:bg-white/10'
                              : 'hover:bg-[#16232e]/8'
                        }`}
                      >
                        {spd === 0 ? (
                          <Pause className="w-3.5 h-3.5" />
                        ) : spd === 1 ? (
                          <Play className="w-3.5 h-3.5" />
                        ) : spd === 2 ? (
                          '2×'
                        ) : (
                          <span className="inline-flex items-center gap-0.5">
                            <FastForward className="w-3 h-3" />4
                          </span>
                        )}
                      </button>
                    );
                  })}

                  <span className={`w-px h-5 mx-1 ${dividerClass}`} />

                  <button
                    type="button"
                    onClick={() => sceneRef.current?.cycleMood()}
                    title={`Lighting: ${moodLabel(snap.mood)} (L)`}
                    className={`h-8 w-8 rounded-lg flex items-center justify-center transition-colors ${
                      isDusk ? 'hover:bg-white/10' : 'hover:bg-[#16232e]/8'
                    }`}
                  >
                    {snap.mood === 'morning' ? (
                      <Sun className="w-4 h-4" />
                    ) : snap.mood === 'golden' ? (
                      <Sunset className="w-4 h-4" />
                    ) : (
                      <Moon className="w-4 h-4" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => sceneRef.current?.resetCamera()}
                    title="Reset camera (R)"
                    className={`h-8 w-8 rounded-lg flex items-center justify-center transition-colors ${
                      isDusk ? 'hover:bg-white/10' : 'hover:bg-[#16232e]/8'
                    }`}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => sceneRef.current?.toggleMute()}
                    title={snap.muted ? 'Unmute audio (M)' : 'Mute audio (M)'}
                    className={`h-8 w-8 rounded-lg flex items-center justify-center transition-colors ${
                      isDusk ? 'hover:bg-white/10' : 'hover:bg-[#16232e]/8'
                    }`}
                  >
                    {snap.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => sceneRef.current?.togglePauseMenu()}
                    title="Menu (Esc)"
                    className={`h-8 w-8 rounded-lg flex items-center justify-center transition-colors ${
                      isDusk ? 'hover:bg-white/10' : 'hover:bg-[#16232e]/8'
                    }`}
                  >
                    <Menu className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Bottom Region: Toast + Optional Tile Inspector + Collapsible Bottom Build Dock */}
              <div className="relative flex flex-col items-center pb-3.5 px-3 gap-2">
                {/* Toast Notification */}
                {snap.toast && (
                  <div
                    key={snap.toast.id}
                    className={`animate-toast-enter px-4 py-1.5 rounded-lg text-xs font-semibold shadow-md border whitespace-nowrap ${
                      snap.toast.tone === 'positive'
                        ? 'bg-[#21593c] text-white border-[#1b4831]'
                        : snap.toast.tone === 'warning'
                          ? 'bg-[#9d3826] text-white border-[#822d1e]'
                          : isDusk
                            ? 'bg-[#1c2b40] text-white border-white/15'
                            : 'bg-[#1d3140] text-white border-[#16232e]/10'
                    }`}
                  >
                    {snap.toast.message}
                  </div>
                )}

                {/* Contextual Selected Tile Inspector (Inspect tool only) */}
                {snap.selectedTile && snap.selectedTile.building && (
                  <div
                    className={`pointer-events-auto animate-modal-enter w-full max-w-[380px] rounded-xl px-4 py-3 ${surfaceClass}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold leading-tight">
                          {BUILDING_CATALOG[snap.selectedTile.building].label}
                          {BUILDING_CATALOG[snap.selectedTile.building].canUpgrade && (
                            <span className={`ml-2 text-xs font-mono font-medium ${mutedText}`}>
                              Lv.{snap.selectedTile.level}
                            </span>
                          )}
                        </h3>
                        <div className={`flex items-center gap-2 text-[11px] mt-1 font-mono tabular-nums ${mutedText}`}>
                          <span>Tax +${snap.selectedTile.income}</span>
                          <span>·</span>
                          <span>Upkeep -${snap.selectedTile.upkeep}</span>
                          {snap.selectedTile.population > 0 && (
                            <>
                              <span>·</span>
                              <span>{snap.selectedTile.population} res</span>
                            </>
                          )}
                          {snap.selectedTile.jobs > 0 && (
                            <>
                              <span>·</span>
                              <span>{snap.selectedTile.jobs} jobs</span>
                            </>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => sceneRef.current?.clearSelection()}
                        className="p-1 rounded-md opacity-60 hover:opacity-100"
                        title="Close inspector"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Explicit Status Line */}
                    {snap.selectedTile.building !== 'road' && (
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-[11px] font-medium">
                        <span className={snap.selectedTile.hasRoad ? 'text-[#2f8a5b]' : 'text-[#c44d38]'}>
                          {snap.selectedTile.hasRoad ? 'Road OK' : 'Needs road'}
                        </span>
                        <span className={snap.selectedTile.hasPower ? 'text-[#2f8a5b]' : 'text-[#c44d38]'}>
                          {snap.selectedTile.hasPower ? 'Power OK' : 'Needs power'}
                        </span>
                        <span className={snap.selectedTile.hasWater ? 'text-[#2f8a5b]' : 'text-[#c44d38]'}>
                          {snap.selectedTile.hasWater ? 'Water OK' : 'Needs water'}
                        </span>
                        <span className="font-mono tabular-nums">
                          {snap.selectedTile.happiness}% happy
                        </span>
                      </div>
                    )}

                    {/* Actions */}
                    <div className="flex items-center gap-2 mt-2.5">
                      {snap.selectedTile.canManualUpgrade && (
                        <button
                          type="button"
                          onClick={() => sceneRef.current?.manualUpgradeSelected()}
                          className="flex-1 h-8 px-3 rounded-lg bg-[#2f8a5b] hover:bg-[#25734a] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <ArrowUpCircle className="w-3.5 h-3.5" />
                          Upgrade · ${snap.selectedTile.manualUpgradeCost}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => sceneRef.current?.demolishSelected()}
                        className="h-8 px-3 rounded-lg bg-[#c44d38]/12 hover:bg-[#c44d38] text-[#c44d38] hover:text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Demolish
                      </button>
                    </div>
                  </div>
                )}

                {/* Collapsible Bottom Control Dock */}
                <div className="pointer-events-auto flex flex-col items-center">
                  <button
                    type="button"
                    onClick={() => setDockOpen((v) => !v)}
                    className={`mb-1 px-3 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 transition-colors ${surfaceClass}`}
                  >
                    {dockOpen ? (
                      <>
                        <ChevronDown className="w-3.5 h-3.5" />
                        Hide Tools
                      </>
                    ) : (
                      <>
                        <ChevronUp className="w-3.5 h-3.5" />
                        Build Tools
                      </>
                    )}
                  </button>

                  <div
                    className={`transition-transform duration-200 ease-out ${
                      dockOpen ? 'translate-y-0 opacity-100' : 'translate-y-24 opacity-0 pointer-events-none h-0 overflow-hidden'
                    }`}
                  >
                    <div
                      className={`flex items-center gap-1 px-2 py-1.5 rounded-xl overflow-x-auto max-w-[95vw] ${surfaceClass}`}
                    >
                      {renderToolBtn('inspect', 'Inspect', '1')}
                      <span className={`w-px h-9 mx-0.5 shrink-0 ${dividerClass}`} />
                      {BUILD_ORDER.map((type) => {
                        const def = BUILDING_CATALOG[type];
                        return renderToolBtn(type, def.shortLabel, def.hotkey, def.cost);
                      })}
                      <span className={`w-px h-9 mx-0.5 shrink-0 ${dividerClass}`} />
                      {renderToolBtn('bulldoze', 'Clear', 'X')}
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* ================= PAUSE / MENU MODAL ================= */}
          {snap.phase === 'paused' && stats && (
            <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#0f1a24]/45 p-4">
              <div className={`animate-modal-enter w-full max-w-sm rounded-2xl p-6 ${surfaceClass}`}>
                <h2
                  className="text-2xl font-bold tracking-tight"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  City Paused
                </h2>
                <div className="grid grid-cols-3 gap-3 mt-4 py-3 border-y border-current/10">
                  <div>
                    <div className={`text-[11px] ${mutedText}`}>Population</div>
                    <div className="text-base font-bold font-mono tabular-nums">{stats.population}</div>
                  </div>
                  <div>
                    <div className={`text-[11px] ${mutedText}`}>Treasury</div>
                    <div className="text-base font-bold font-mono tabular-nums">${stats.funds.toLocaleString()}</div>
                  </div>
                  <div>
                    <div className={`text-[11px] ${mutedText}`}>Day</div>
                    <div className="text-base font-bold font-mono tabular-nums">{stats.day}</div>
                  </div>
                </div>
                <p className={`mt-3 text-xs leading-relaxed ${mutedText}`}>
                  Left click or drag to build · Right drag to orbit · Middle drag or WASD to pan · Q/E rotate · Scroll zoom · H hide dock. Progress saves automatically.
                </p>
                <div className="flex flex-col gap-2 mt-5">
                  <button
                    type="button"
                    onClick={() => sceneRef.current?.togglePauseMenu()}
                    className="w-full py-2.5 rounded-xl bg-[#1d3140] text-white text-sm font-semibold hover:bg-[#d96b27] transition-colors"
                  >
                    Resume Building
                  </button>
                  <button
                    type="button"
                    onClick={() => sceneRef.current?.startNewCity()}
                    className={`w-full py-2.5 rounded-xl text-sm font-semibold border transition-colors ${
                      isDusk
                        ? 'border-white/15 hover:bg-white/10 text-white'
                        : 'border-[#16232e]/14 hover:bg-[#16232e]/6 text-[#16232e]'
                    }`}
                  >
                    Start New City
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ================= VICTORY / METROPOLIS MODAL ================= */}
          {snap.phase === 'victory' && stats && (
            <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#0f1a24]/45 p-4">
              <div className={`animate-modal-enter w-full max-w-md rounded-2xl p-6 text-center ${surfaceClass}`}>
                <div className={`text-xs font-semibold ${mutedText}`}>Milestone Reached</div>
                <h2
                  className="text-3xl font-extrabold tracking-tight mt-1"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Metropolis Founded
                </h2>
                <p className={`mt-2 text-sm ${mutedText}`}>
                  Your river valley surpassed {VICTORY_POPULATION} residents in {stats.day} days.
                </p>
                <div className="grid grid-cols-3 gap-3 mt-5 py-3 border-y border-current/10">
                  <div>
                    <div className={`text-[11px] ${mutedText}`}>Population</div>
                    <div className="text-lg font-bold font-mono tabular-nums">{stats.population}</div>
                  </div>
                  <div>
                    <div className={`text-[11px] ${mutedText}`}>Happiness</div>
                    <div className="text-lg font-bold font-mono tabular-nums text-[#2f8a5b]">
                      {stats.happiness}%
                    </div>
                  </div>
                  <div>
                    <div className={`text-[11px] ${mutedText}`}>Treasury</div>
                    <div className="text-lg font-bold font-mono tabular-nums">
                      ${stats.funds.toLocaleString()}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 mt-5">
                  <button
                    type="button"
                    onClick={() => sceneRef.current?.continueSandbox()}
                    className="flex-1 py-2.5 rounded-xl bg-[#2f8a5b] text-white text-sm font-semibold hover:bg-[#25734a] transition-colors"
                  >
                    Keep Building
                  </button>
                  <button
                    type="button"
                    onClick={() => sceneRef.current?.startNewCity()}
                    className={`flex-1 py-2.5 rounded-xl text-sm font-semibold border transition-colors ${
                      isDusk
                        ? 'border-white/15 hover:bg-white/10 text-white'
                        : 'border-[#16232e]/14 hover:bg-[#16232e]/6 text-[#16232e]'
                    }`}
                  >
                    New City
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ================= GAME OVER / BANKRUPTCY MODAL ================= */}
          {snap.phase === 'gameover' && stats && (
            <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#0f1a24]/50 p-4">
              <div className={`animate-modal-enter w-full max-w-sm rounded-2xl p-6 text-center ${surfaceClass}`}>
                <h2
                  className="text-2xl font-extrabold tracking-tight text-[#c44d38]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Treasury Depleted
                </h2>
                <p className={`mt-2 text-sm ${mutedText}`}>
                  Upkeep exceeded tax revenue on Day {stats.day}. Try balancing homes and shops near parks next time.
                </p>
                <div className="grid grid-cols-2 gap-3 mt-4 py-3 border-y border-current/10">
                  <div>
                    <div className={`text-[11px] ${mutedText}`}>Peak Population</div>
                    <div className="text-lg font-bold font-mono tabular-nums">{stats.population}</div>
                  </div>
                  <div>
                    <div className={`text-[11px] ${mutedText}`}>Buildings</div>
                    <div className="text-lg font-bold font-mono tabular-nums">{stats.buildingsCount}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => sceneRef.current?.startNewCity()}
                  className="w-full mt-5 py-2.5 rounded-xl bg-[#1d3140] text-white text-sm font-semibold hover:bg-[#d96b27] transition-colors"
                >
                  Start New City
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
