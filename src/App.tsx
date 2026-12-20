/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { BookOpen } from 'lucide-react';
import { ControlDock } from './components/ControlDock';
import { GuideDrawer } from './components/GuideDrawer';
import {
  formatCoord,
  INITIAL_ANGLES,
  MaterialFinish,
  MotionPresetId,
  POLYTOPE_MAP,
  PolytopeId,
  ProjectionMode,
  RenderMode,
  RotationAngles,
  RotationPlane,
} from './math/polytopes';
import {
  InspectedVertex,
  SceneSettings,
  TesseractSceneController,
} from './scene/TesseractScene';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<TesseractSceneController | null>(null);

  const [polytopeId, setPolytopeId] = useState<PolytopeId>('tesseract');
  const [renderMode, setRenderMode] = useState<RenderMode>('volumetric');
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState(0.5);
  const [preset, setPreset] = useState<MotionPresetId>('classic');
  const [projectionMode, setProjectionMode] = useState<ProjectionMode>('perspective');
  const [cameraW, setCameraW] = useState(3.0);
  const [cameraV, setCameraV] = useState(3.4);
  const [showEdges, setShowEdges] = useState(true);
  const [showFaces, setShowFaces] = useState(true);
  const [showVertices, setShowVertices] = useState(true);
  const [showPulses, setShowPulses] = useState(true);
  const [showStage, setShowStage] = useState(true);
  const [finish, setFinish] = useState<MaterialFinish>('spectrum');
  const [selectedCell, setSelectedCell] = useState<number | null>(null);
  const [strutThickness, setStrutThickness] = useState(1.0);
  const [glow, setGlow] = useState(1.0);
  const [volumetricThick, setVolumetricThick] = useState(0.025);

  const [angles, setAngles] = useState<RotationAngles>(INITIAL_ANGLES);
  const [hoveredVertex, setHoveredVertex] = useState<InspectedVertex | null>(null);
  const [selectedVertex, setSelectedVertex] = useState<InspectedVertex | null>(null);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);

  const initialSettingsRef = useRef<SceneSettings>({
    polytopeId,
    renderMode,
    isPlaying,
    speed,
    preset,
    projectionMode,
    cameraW,
    cameraV,
    showEdges,
    showFaces,
    showVertices,
    showPulses,
    showStage,
    finish,
    selectedCell,
    strutThickness,
    glow,
    volumetricThick,
  });

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    let controller: TesseractSceneController | null = null;
    try {
      controller = new TesseractSceneController(
        mount,
        INITIAL_ANGLES,
        initialSettingsRef.current,
        {
          onAnglesSample: (sampled) => setAngles(sampled),
          onVertexHover: (v) => setHoveredVertex(v),
          onVertexSelect: (v) => setSelectedVertex(v),
          onContextLost: (lost) => setContextLost(lost),
        },
      );
      controllerRef.current = controller;
      setInitError(null);
    } catch (err) {
      setInitError(
        err instanceof Error
          ? err.message
          : 'Não foi possível iniciar o WebGL neste navegador.',
      );
    }

    return () => {
      controller?.dispose();
      controllerRef.current = null;
    };
  }, []);

  useEffect(() => {
    controllerRef.current?.updateSettings({
      polytopeId,
      renderMode,
      isPlaying,
      speed,
      preset,
      projectionMode,
      cameraW,
      cameraV,
      showEdges,
      showFaces,
      showVertices,
      showPulses,
      showStage,
      finish,
      selectedCell,
      strutThickness,
      glow,
      volumetricThick,
    });
  }, [
    polytopeId,
    renderMode,
    isPlaying,
    speed,
    preset,
    projectionMode,
    cameraW,
    cameraV,
    showEdges,
    showFaces,
    showVertices,
    showPulses,
    showStage,
    finish,
    selectedCell,
    strutThickness,
    glow,
    volumetricThick,
  ]);

  const handlePolytopeChange = useCallback((nextId: PolytopeId) => {
    setPolytopeId(nextId);
    setSelectedCell(null);
    setSelectedVertex(null);
    setHoveredVertex(null);
  }, []);

  const handlePlaneAngleChange = useCallback((plane: RotationPlane, radians: number) => {
    setAngles((prev) => ({ ...prev, [plane]: radians }));
    controllerRef.current?.setPlaneAngle(plane, radians);
  }, []);

  const handlePresetChange = useCallback((nextPreset: MotionPresetId) => {
    setPreset(nextPreset);
    setIsPlaying(nextPreset !== 'static');
  }, []);

  const handleReset = useCallback(() => {
    setAngles({ ...INITIAL_ANGLES });
    setPreset('classic');
    setSpeed(0.5);
    setCameraW(3.0);
    setCameraV(3.4);
    setGlow(1.0);
    setVolumetricThick(0.025);
    setProjectionMode('perspective');
    setSelectedCell(null);
    setSelectedVertex(null);
    setIsPlaying(true);
    controllerRef.current?.setAllAngles(INITIAL_ANGLES);
    controllerRef.current?.resetCamera();
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((prev) => !prev);
      } else if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      } else if (e.key === 'r' || e.key === 'R') {
        handleReset();
      } else if (e.key === 'Escape') {
        setGuideOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleReset]);

  const activePoly = POLYTOPE_MAP[polytopeId];
  const inspectedVertex = selectedVertex ?? hoveredVertex;

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#070912]">
      {/* Isolated WebGL Viewport Container */}
      <div
        ref={canvasMountRef}
        className="absolute inset-0 z-0 cursor-grab active:cursor-grabbing"
        aria-label={`Visualização interativa de ${activePoly.name}`}
      />

      {(contextLost || initError) && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#070912] px-6 text-center">
          <div className="max-w-sm space-y-2">
            <h2 className="text-lg font-semibold text-[#eef2f8]">
              {initError ? 'WebGL indisponível' : 'Renderização 3D interrompida'}
            </h2>
            <p className="text-sm text-[#9aa6b8]">
              {initError
                ? initError
                : 'O contexto gráfico foi perdido temporariamente. Aguarde a restauração ou recarregue a página.'}
            </p>
          </div>
        </div>
      )}

      {/* Minimal Top-Left Dynamic Editorial Title */}
      <header className="fixed top-5 left-6 z-10 pointer-events-none select-none max-w-[70vw]">
        <h1 className="text-[22px] sm:text-[26px] font-semibold tracking-tight text-[#eef2f8] leading-tight">
          {activePoly.name}
        </h1>
        <p className="mt-1 text-[12px] text-[#98a5b9] flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums">
          <span className={activePoly.dimension === 5 ? 'text-[#b79bff]' : 'text-[#efd49b]'}>
            {activePoly.dimension}D
          </span>
          <span aria-hidden="true">·</span>
          <span>{activePoly.vertexCount} vértices</span>
          <span aria-hidden="true">·</span>
          <span>{activePoly.edgeCount} arestas</span>
          <span aria-hidden="true">·</span>
          <span className="hidden sm:inline">{activePoly.faceCount} faces</span>
          <span className="hidden sm:inline" aria-hidden="true">·</span>
          <span className="hidden sm:inline">{activePoly.cellCountLabel}</span>
        </p>
      </header>

      {/* Single Top-Right Action */}
      <div className="fixed top-5 right-6 z-10">
        <button
          type="button"
          onClick={() => setGuideOpen(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium text-[#dce4f0] hover:text-white bg-[rgba(13,17,24,0.88)] border border-white/10 hover:border-white/25 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-1 focus-visible:outline-[#d4af6a]"
        >
          <BookOpen className="w-3.5 h-3.5 text-[#d4af6a]" />
          <span>Guia</span>
        </button>
      </div>

      {/* Live 4D / 5D Vertex Coordinate Readout */}
      {inspectedVertex && (
        <div
          className={`fixed left-6 z-10 pointer-events-none bg-[rgba(11,15,22,0.92)] border border-white/10 rounded-lg px-3.5 py-2.5 text-[12px] transition-all duration-150 ${
            dockCollapsed ? 'bottom-12' : 'bottom-[212px] sm:bottom-[190px]'
          }`}
        >
          <div className="flex items-center gap-2 text-[#eef2f8] font-medium">
            <span>Vértice {inspectedVertex.index + 1}</span>
            <span className="text-[#7c899c]" aria-hidden="true">·</span>
            <span className="font-mono text-[11px] text-[#98a5b9]">
              {inspectedVertex.dimension}D
            </span>
          </div>
          <div className="mt-1 font-mono text-[11.5px] tabular-nums text-[#aeb9c9] flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
            <span>x {formatCoord(inspectedVertex.x)}</span>
            <span>y {formatCoord(inspectedVertex.y)}</span>
            <span>z {formatCoord(inspectedVertex.z)}</span>
            <span className="text-[#efd49b]">w {formatCoord(inspectedVertex.w)}</span>
            {inspectedVertex.dimension === 5 && (
              <span className="text-[#b79bff]">v {formatCoord(inspectedVertex.v)}</span>
            )}
          </div>
        </div>
      )}

      <ControlDock
        polytopeId={polytopeId}
        onPolytopeChange={handlePolytopeChange}
        renderMode={renderMode}
        onRenderModeChange={setRenderMode}
        collapsed={dockCollapsed}
        onToggleCollapse={() => setDockCollapsed((prev) => !prev)}
        isPlaying={isPlaying}
        onTogglePlay={() => setIsPlaying((prev) => !prev)}
        onReset={handleReset}
        speed={speed}
        onSpeedChange={setSpeed}
        preset={preset}
        onPresetChange={handlePresetChange}
        angles={angles}
        onPlaneAngleChange={handlePlaneAngleChange}
        projectionMode={projectionMode}
        onProjectionModeChange={setProjectionMode}
        cameraW={cameraW}
        onCameraWChange={setCameraW}
        cameraV={cameraV}
        onCameraVChange={setCameraV}
        showEdges={showEdges}
        onToggleEdges={() => setShowEdges((prev) => !prev)}
        showFaces={showFaces}
        onToggleFaces={() => setShowFaces((prev) => !prev)}
        showVertices={showVertices}
        onToggleVertices={() => setShowVertices((prev) => !prev)}
        showPulses={showPulses}
        onTogglePulses={() => setShowPulses((prev) => !prev)}
        showStage={showStage}
        onToggleStage={() => setShowStage((prev) => !prev)}
        finish={finish}
        onFinishChange={setFinish}
        selectedCell={selectedCell}
        onSelectedCellChange={setSelectedCell}
        strutThickness={strutThickness}
        onStrutThicknessChange={setStrutThickness}
        glow={glow}
        onGlowChange={setGlow}
        volumetricThick={volumetricThick}
        onVolumetricThickChange={setVolumetricThick}
      />

      <GuideDrawer open={guideOpen} onClose={() => setGuideOpen(false)} />
    </div>
  );
}
