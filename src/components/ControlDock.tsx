import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import {
  MaterialFinish,
  MOTION_PRESETS,
  MotionPresetId,
  POLYTOPE_MAP,
  POLYTOPES,
  PolytopeId,
  ProjectionMode,
  radToDegNormalized,
  RenderMode,
  ROTATION_PLANES,
  RotationAngles,
  RotationPlane,
} from '../math/polytopes';

type DockTab = 'shapes' | 'rotation' | 'projection' | 'appearance';

interface ControlDockProps {
  polytopeId: PolytopeId;
  onPolytopeChange: (id: PolytopeId) => void;
  renderMode: RenderMode;
  onRenderModeChange: (mode: RenderMode) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onReset: () => void;
  speed: number;
  onSpeedChange: (value: number) => void;
  preset: MotionPresetId;
  onPresetChange: (preset: MotionPresetId) => void;
  angles: RotationAngles;
  onPlaneAngleChange: (plane: RotationPlane, radians: number) => void;
  projectionMode: ProjectionMode;
  onProjectionModeChange: (mode: ProjectionMode) => void;
  cameraW: number;
  onCameraWChange: (value: number) => void;
  cameraV: number;
  onCameraVChange: (value: number) => void;
  showEdges: boolean;
  onToggleEdges: () => void;
  showFaces: boolean;
  onToggleFaces: () => void;
  showVertices: boolean;
  onToggleVertices: () => void;
  showPulses: boolean;
  onTogglePulses: () => void;
  showStage: boolean;
  onToggleStage: () => void;
  finish: MaterialFinish;
  onFinishChange: (finish: MaterialFinish) => void;
  selectedCell: number | null;
  onSelectedCellChange: (cellId: number | null) => void;
  strutThickness: number;
  onStrutThicknessChange: (value: number) => void;
  glow: number;
  onGlowChange: (value: number) => void;
  volumetricThick: number;
  onVolumetricThickChange: (value: number) => void;
}

const FINISH_OPTIONS: Array<{ id: MaterialFinish; label: string; swatch: string }> = [
  {
    id: 'spectrum',
    label: 'Espectro W/V',
    swatch: 'linear-gradient(135deg, #68c5ff 0%, #c078ff 48%, #f8c46a 100%)',
  },
  {
    id: 'cobalt',
    label: 'Cobalto',
    swatch: 'linear-gradient(135deg, #2c8cf5 0%, #34e8c4 52%, #ffb54a 100%)',
  },
  {
    id: 'brass',
    label: 'Latão e vidro',
    swatch: 'linear-gradient(135deg, #efd49b 0%, #5c7fa6 100%)',
  },
  {
    id: 'titanium',
    label: 'Titânio',
    swatch: 'linear-gradient(135deg, #e2e8f0 0%, #4b5e78 100%)',
  },
];

const POLYTOPES_4D = POLYTOPES.filter((p) => p.dimension === 4);
const POLYTOPES_5D = POLYTOPES.filter((p) => p.dimension === 5);

export function ControlDock(props: ControlDockProps) {
  const [tab, setTab] = useState<DockTab>('shapes');
  const activePoly = POLYTOPE_MAP[props.polytopeId];
  const is5D = activePoly.dimension === 5;
  const activeCell =
    props.selectedCell !== null ? activePoly.cells[props.selectedCell] ?? null : null;

  const visiblePlanes = is5D
    ? ROTATION_PLANES
    : ROTATION_PLANES.filter((p) => p.dimGroup !== 5);

  return (
    <>
      {/* Expand button when collapsed */}
      <div
        className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-20 transition-all duration-200 ease-out ${
          props.collapsed
            ? 'opacity-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 translate-y-2 pointer-events-none'
        }`}
      >
        <button
          type="button"
          onClick={props.onToggleCollapse}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-medium text-[#e2e8f2] bg-[rgba(13,17,24,0.92)] border border-white/15 hover:text-white hover:border-white/30 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-1 focus-visible:outline-[#d4af6a]"
          title="Mostrar controles (tecla H)"
        >
          <ChevronUp className="w-3.5 h-3.5 text-[#d4af6a]" />
          <span>Mostrar controles</span>
        </button>
      </div>

      {/* Collapsible Unified Bottom Dock */}
      <div
        className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-20 w-[min(960px,calc(100vw-24px))] transition-all duration-200 ease-out ${
          props.collapsed
            ? 'translate-y-[calc(100%+24px)] opacity-0 pointer-events-none'
            : 'translate-y-0 opacity-100 pointer-events-auto'
        }`}
      >
        <div className="flex justify-center mb-1.5">
          <button
            type="button"
            onClick={props.onToggleCollapse}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-[11.5px] font-medium text-[#d4dce8] bg-[rgba(14,18,26,0.9)] border border-white/10 hover:text-white hover:border-white/20 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-1 focus-visible:outline-[#d4af6a]"
            title="Ocultar controles (tecla H)"
          >
            <ChevronDown className="w-3.5 h-3.5" />
            <span>Ocultar controles</span>
          </button>
        </div>

        <div className="bg-[rgba(11,15,22,0.92)] border border-white/10 rounded-xl shadow-[0_20px_50px_rgba(0,0,0,0.58)] overflow-hidden">
          {/* Top Bar: Transport + Render Mode + Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 border-b border-white/8">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={props.onTogglePlay}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-[#d4af6a] text-[#0c0f15] hover:bg-[#e2c284] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-1 focus-visible:outline-white"
              >
                {props.isPlaying ? (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    <span>Pausar</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    <span>Continuar</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={props.onReset}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-[#cfd8e5] hover:text-white bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-1 focus-visible:outline-[#d4af6a]"
                title="Restaurar posição inicial (tecla R)"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Restaurar</span>
              </button>
            </div>

            {/* Visual Mode Switcher */}
            <div
              role="group"
              aria-label="Modo visual"
              className="flex items-center gap-1 p-0.5 rounded-lg bg-white/[0.04] border border-white/[0.07]"
            >
              {(
                [
                  { id: 'volumetric', label: 'Volumétrico' },
                  { id: 'sculpted', label: 'Escultura 3D' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={props.renderMode === m.id}
                  onClick={() => props.onRenderModeChange(m.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-1 focus-visible:outline-[#d4af6a] ${
                    props.renderMode === m.id
                      ? 'bg-[#d4af6a]/20 text-[#f5dfb3]'
                      : 'text-[#9aa6b8] hover:text-[#e8edf5]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {/* Section Tabs */}
            <div
              role="tablist"
              aria-label="Seções de controle"
              className="flex items-center gap-0.5 p-0.5 rounded-lg bg-white/[0.04] border border-white/[0.07]"
            >
              {(
                [
                  { id: 'shapes', label: 'Formas' },
                  { id: 'rotation', label: 'Rotação' },
                  { id: 'projection', label: 'Projeção' },
                  { id: 'appearance', label: 'Aparência' },
                ] as const
              ).map((item) => {
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    onClick={() => setTab(item.id)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-1 focus-visible:outline-[#d4af6a] ${
                      active
                        ? 'bg-white/[0.12] text-white'
                        : 'text-[#9aa6b8] hover:text-[#e8edf5]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tab Body */}
          <div className="px-4 py-3.5">
            {tab === 'shapes' && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {/* 4th Dimension */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11.5px] text-[#95a2b5]">
                      <span>4ª Dimensão (4D)</span>
                      <span className="font-mono text-[#7d8b9f]">Eixos X · Y · Z · W</span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      {POLYTOPES_4D.map((poly) => {
                        const active = props.polytopeId === poly.id;
                        return (
                          <button
                            key={poly.id}
                            type="button"
                            onClick={() => props.onPolytopeChange(poly.id)}
                            title={poly.description}
                            className={`px-2.5 py-2 rounded-md border text-left transition-colors focus-visible:outline-1 focus-visible:outline-[#d4af6a] ${
                              active
                                ? 'bg-[#d4af6a]/16 border-[#d4af6a]/65 text-[#f7e2b8]'
                                : 'bg-white/[0.02] border-white/[0.08] text-[#c4cfde] hover:text-white hover:border-white/20'
                            }`}
                          >
                            <div className="text-xs font-medium truncate">{poly.name}</div>
                            <div className="text-[10.5px] font-mono tabular-nums text-[#8d9ab0] mt-0.5 truncate">
                              {poly.vertexCount}v · {poly.edgeCount}a
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 5th Dimension */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11.5px] text-[#95a2b5]">
                      <span>5ª Dimensão (5D)</span>
                      <span className="font-mono text-[#7d8b9f]">Eixos X · Y · Z · W · V</span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      {POLYTOPES_5D.map((poly) => {
                        const active = props.polytopeId === poly.id;
                        return (
                          <button
                            key={poly.id}
                            type="button"
                            onClick={() => props.onPolytopeChange(poly.id)}
                            title={poly.description}
                            className={`px-2.5 py-2 rounded-md border text-left transition-colors focus-visible:outline-1 focus-visible:outline-[#d4af6a] ${
                              active
                                ? 'bg-[#d4af6a]/16 border-[#d4af6a]/65 text-[#f7e2b8]'
                                : 'bg-white/[0.02] border-white/[0.08] text-[#c4cfde] hover:text-white hover:border-white/20'
                            }`}
                          >
                            <div className="text-xs font-medium truncate">{poly.name}</div>
                            <div className="text-[10.5px] font-mono tabular-nums text-[#8d9ab0] mt-0.5 truncate">
                              {poly.vertexCount}v · {poly.edgeCount}a
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Selected Polytope Description Line */}
                <div className="pt-2 border-t border-white/[0.07] flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[12px]">
                  <p className="text-[#c5d0df] truncate">{activePoly.description}</p>
                  <span className="font-mono text-[11px] tabular-nums text-[#efd49b] whitespace-nowrap shrink-0">
                    {activePoly.altName}
                  </span>
                </div>
              </div>
            )}

            {tab === 'rotation' && (
              <div className="space-y-3">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[11.5px] text-[#95a2b5] mr-1">Movimento</span>
                    {MOTION_PRESETS.map((p) => {
                      const active = props.preset === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          title={p.description}
                          onClick={() => props.onPresetChange(p.id)}
                          className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-1 focus-visible:outline-[#d4af6a] ${
                            active
                              ? 'bg-[#d4af6a]/15 border-[#d4af6a]/60 text-[#f5dfb3]'
                              : 'bg-white/[0.02] border-white/[0.08] text-[#b4c0d0] hover:text-white hover:border-white/20'
                          }`}
                        >
                          {p.label}
                        </button>
                      );
                    })}
                  </div>

                  <label className="flex items-center gap-3 md:w-[230px] shrink-0">
                    <span className="text-[11.5px] text-[#95a2b5] whitespace-nowrap">
                      Velocidade
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={2.0}
                      step={0.05}
                      value={props.speed}
                      onChange={(e) => props.onSpeedChange(parseFloat(e.target.value))}
                      className="studio-slider"
                      aria-label="Velocidade da rotação"
                    />
                    <span className="font-mono text-[11.5px] tabular-nums text-[#e8edf5] w-10 text-right">
                      {props.speed.toFixed(2)}×
                    </span>
                  </label>
                </div>

                {/* 6 planes for 4D, 10 planes for 5D */}
                <div
                  className={`grid gap-x-3.5 gap-y-2 pt-2.5 border-t border-white/[0.07] ${
                    is5D
                      ? 'grid-cols-2 sm:grid-cols-5'
                      : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6'
                  }`}
                >
                  {visiblePlanes.map((plane) => {
                    const deg = radToDegNormalized(props.angles[plane.id]);
                    const normalizedRad =
                      ((props.angles[plane.id] % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
                    const labelColor =
                      plane.dimGroup === 5
                        ? 'text-[#b79bff]'
                        : plane.dimGroup === 4
                        ? 'text-[#efd49b]'
                        : 'text-[#b6c2d2]';
                    return (
                      <label
                        key={plane.id}
                        className="flex flex-col gap-0.5"
                        title={plane.description}
                      >
                        <div className="flex items-center justify-between text-[11.5px]">
                          <span className={`font-mono font-medium ${labelColor}`}>
                            {plane.label}
                          </span>
                          <span className="font-mono tabular-nums text-[#94a2b6]">
                            {deg}°
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={Math.PI * 2}
                          step={0.01}
                          value={normalizedRad}
                          onChange={(e) =>
                            props.onPlaneAngleChange(plane.id, parseFloat(e.target.value))
                          }
                          className="studio-slider"
                          aria-label={`Ângulo do plano ${plane.label}`}
                        />
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            {tab === 'projection' && (
              <div className="space-y-3">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  {/* Projection Mode */}
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11.5px] text-[#95a2b5]">Tipo</span>
                    <div className="flex items-center gap-1 p-0.5 rounded-lg bg-white/[0.04] border border-white/[0.08]">
                      {(
                        [
                          { id: 'perspective', label: 'Perspectiva' },
                          { id: 'orthographic', label: 'Ortográfica' },
                        ] as const
                      ).map((mode) => (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() => props.onProjectionModeChange(mode.id)}
                          className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-1 focus-visible:outline-[#d4af6a] ${
                            props.projectionMode === mode.id
                              ? 'bg-[#d4af6a]/20 text-[#f5dfb3]'
                              : 'text-[#9aa6b8] hover:text-white'
                          }`}
                        >
                          {mode.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Camera W & Camera V */}
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3.5">
                    <label
                      className={`flex items-center gap-2.5 sm:w-[205px] transition-opacity ${
                        props.projectionMode === 'orthographic' ? 'opacity-45' : 'opacity-100'
                      }`}
                    >
                      <span className="text-[11.5px] text-[#efd49b] font-mono whitespace-nowrap">
                        Persp. W
                      </span>
                      <input
                        type="range"
                        min={1.6}
                        max={6.0}
                        step={0.1}
                        value={props.cameraW}
                        onChange={(e) => props.onCameraWChange(parseFloat(e.target.value))}
                        className="studio-slider"
                        disabled={props.projectionMode === 'orthographic'}
                        aria-label="Perspectiva na quarta dimensão W"
                      />
                      <span className="font-mono text-[11.5px] tabular-nums text-[#e8edf5] w-8 text-right">
                        {props.cameraW.toFixed(1)}
                      </span>
                    </label>

                    <label
                      className={`flex items-center gap-2.5 sm:w-[205px] transition-opacity ${
                        !is5D || props.projectionMode === 'orthographic'
                          ? 'opacity-40'
                          : 'opacity-100'
                      }`}
                    >
                      <span className="text-[11.5px] text-[#b79bff] font-mono whitespace-nowrap">
                        Persp. V
                      </span>
                      <input
                        type="range"
                        min={1.8}
                        max={6.5}
                        step={0.1}
                        value={props.cameraV}
                        onChange={(e) => props.onCameraVChange(parseFloat(e.target.value))}
                        className="studio-slider"
                        disabled={!is5D || props.projectionMode === 'orthographic'}
                        aria-label="Perspectiva na quinta dimensão V"
                      />
                      <span className="font-mono text-[11.5px] tabular-nums text-[#e8edf5] w-8 text-right">
                        {props.cameraV.toFixed(1)}
                      </span>
                    </label>
                  </div>
                </div>

                {/* Layer Visibility Toggles */}
                <div className="pt-2.5 border-t border-white/[0.07] flex items-center gap-1.5 flex-wrap">
                  <span className="text-[11.5px] text-[#95a2b5] mr-1">Camadas</span>
                  {(
                    [
                      { label: 'Arestas', active: props.showEdges, toggle: props.onToggleEdges },
                      { label: 'Faces', active: props.showFaces, toggle: props.onToggleFaces },
                      { label: 'Vértices', active: props.showVertices, toggle: props.onToggleVertices },
                      {
                        label: 'Pulsos de luz',
                        active: props.showPulses,
                        toggle: props.onTogglePulses,
                      },
                      { label: 'Referência', active: props.showStage, toggle: props.onToggleStage },
                    ] as const
                  ).map((layer) => (
                    <button
                      key={layer.label}
                      type="button"
                      aria-pressed={layer.active}
                      onClick={layer.toggle}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-1 focus-visible:outline-[#d4af6a] ${
                        layer.active
                          ? 'bg-white/[0.11] border-white/25 text-white'
                          : 'bg-transparent border-white/[0.08] text-[#8693a6] hover:text-[#cbd5e1]'
                      }`}
                    >
                      {layer.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {tab === 'appearance' && (
              <div className="space-y-3">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  {/* Palettes / Finishes */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[11.5px] text-[#95a2b5] mr-0.5">Paleta</span>
                    {FINISH_OPTIONS.map((opt) => {
                      const active = props.finish === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => props.onFinishChange(opt.id)}
                          className={`inline-flex items-center gap-2 px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-1 focus-visible:outline-[#d4af6a] ${
                            active
                              ? 'bg-[#d4af6a]/15 border-[#d4af6a]/60 text-[#f5dfb3]'
                              : 'bg-white/[0.02] border-white/[0.08] text-[#b4c0d0] hover:text-white hover:border-white/20'
                          }`}
                        >
                          <span
                            className="w-3 h-3 rounded-full border border-white/25 shrink-0"
                            style={{ background: opt.swatch }}
                            aria-hidden="true"
                          />
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Glow / Thickness */}
                  {props.renderMode === 'volumetric' ? (
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3 shrink-0">
                      <label className="flex items-center gap-2 sm:w-[165px]">
                        <span className="text-[11.5px] text-[#95a2b5] whitespace-nowrap">
                          Brilho
                        </span>
                        <input
                          type="range"
                          min={0.2}
                          max={3.0}
                          step={0.05}
                          value={props.glow}
                          onChange={(e) => props.onGlowChange(parseFloat(e.target.value))}
                          className="studio-slider"
                          aria-label="Intensidade do brilho volumétrico"
                        />
                        <span className="font-mono text-[11.5px] tabular-nums text-[#e8edf5] w-9 text-right">
                          {props.glow.toFixed(2)}
                        </span>
                      </label>
                      <label className="flex items-center gap-2 sm:w-[175px]">
                        <span className="text-[11.5px] text-[#95a2b5] whitespace-nowrap">
                          Espessura
                        </span>
                        <input
                          type="range"
                          min={0.008}
                          max={0.07}
                          step={0.001}
                          value={props.volumetricThick}
                          onChange={(e) => props.onVolumetricThickChange(parseFloat(e.target.value))}
                          className="studio-slider"
                          aria-label="Espessura dos feixes de luz"
                        />
                        <span className="font-mono text-[11.5px] tabular-nums text-[#e8edf5] w-11 text-right">
                          {props.volumetricThick.toFixed(3)}
                        </span>
                      </label>
                    </div>
                  ) : (
                    <label className="flex items-center gap-3 md:w-[220px] shrink-0">
                      <span className="text-[11.5px] text-[#95a2b5] whitespace-nowrap">
                        Espessura
                      </span>
                      <input
                        type="range"
                        min={0.55}
                        max={1.7}
                        step={0.05}
                        value={props.strutThickness}
                        onChange={(e) => props.onStrutThicknessChange(parseFloat(e.target.value))}
                        className="studio-slider"
                        aria-label="Espessura das arestas"
                      />
                      <span className="font-mono text-[11.5px] tabular-nums text-[#e8edf5] w-9 text-right">
                        {props.strutThickness.toFixed(2)}
                      </span>
                    </label>
                  )}
                </div>

                {/* Sub-cells Inspector for the active polytope */}
                {activePoly.cells.length > 0 && (
                  <div className="pt-2.5 border-t border-white/[0.07] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-1 flex-wrap">
                      <span className="text-[11.5px] text-[#95a2b5] mr-1">
                        {is5D ? 'Hipercélula' : 'Célula'}
                      </span>
                      <button
                        type="button"
                        onClick={() => props.onSelectedCellChange(null)}
                        className={`px-2 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-1 focus-visible:outline-[#d4af6a] ${
                          props.selectedCell === null
                            ? 'bg-white/[0.12] border-white/25 text-white'
                            : 'bg-transparent border-white/[0.08] text-[#9aa6b8] hover:text-white'
                        }`}
                      >
                        Todas
                      </button>
                      {activePoly.cells.map((cell) => {
                        const active = props.selectedCell === cell.id;
                        return (
                          <button
                            key={cell.id}
                            type="button"
                            onClick={() => props.onSelectedCellChange(active ? null : cell.id)}
                            title={cell.description}
                            className={`px-2 py-1 text-[11.5px] font-mono font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-1 focus-visible:outline-[#d4af6a] ${
                              active
                                ? 'bg-[#d4af6a]/20 border-[#d4af6a]/65 text-[#f7e1b5]'
                                : 'bg-transparent border-white/[0.08] text-[#aeb9c9] hover:text-white hover:border-white/20'
                            }`}
                          >
                            {cell.shortLabel}
                          </button>
                        );
                      })}
                    </div>

                    {activeCell ? (
                      <p className="text-[11.5px] text-[#e6c98e] whitespace-nowrap truncate">
                        {activeCell.description}
                      </p>
                    ) : (
                      <p className="text-[11.5px] text-[#8d9ab0] whitespace-nowrap truncate">
                        Destaque uma sub-estrutura geométrica
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
