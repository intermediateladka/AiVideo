import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  TECHNIQUE_DEFS,
  RallyToggles,
  TechniqueKey,
  countEnabledToggles,
  createAllToggles,
} from '../rally/rallyLogic';
import { RallySceneController, RallyTelemetry, mountKashmirRallyScene } from '../rally/rallyScene';
import { triggerDownload } from '../studio/pythonSetupPack';

export interface KashmirRallyViewProps {
  onRegisterExport?: (handler: (() => void) | null) => void;
  onNotify?: (message: string) => void;
}

export const KashmirRallyView: React.FC<KashmirRallyViewProps> = ({
  onRegisterExport,
  onNotify,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<RallySceneController | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordStreamRef = useRef<MediaStream | null>(null);
  const recordTimerRef = useRef<number | null>(null);
  const recordTickRef = useRef<number | null>(null);

  const onRegisterExportRef = useRef(onRegisterExport);
  const onNotifyRef = useRef(onNotify);
  onRegisterExportRef.current = onRegisterExport;
  onNotifyRef.current = onNotify;

  const [toggles, setToggles] = useState<RallyToggles>(() => createAllToggles(true));
  const [qualityMode, setQualityMode] = useState<'ultra' | 'standard'>('ultra');
  const [dockOpen, setDockOpen] = useState(true);
  const [isRecording, setIsRecording] = useState(false);
  const [recordProgress, setRecordProgress] = useState(0);
  const [telemetry, setTelemetry] = useState<RallyTelemetry>({
    speedKmh: 49,
    autoPilot: true,
    isSoftwareGl: false,
    cameraMode: 'chase',
  });

  const clearRecordingTimers = useCallback(() => {
    if (recordTimerRef.current !== null) {
      window.clearTimeout(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (recordTickRef.current !== null) {
      window.clearInterval(recordTickRef.current);
      recordTickRef.current = null;
    }
  }, []);

  const stopRecordingTracks = useCallback(() => {
    if (recordStreamRef.current) {
      for (const track of recordStreamRef.current.getTracks()) {
        track.stop();
      }
      recordStreamRef.current = null;
    }
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const controller = mountKashmirRallyScene(container, toggles, setTelemetry);
    controllerRef.current = controller;
    controller.setQualityMode(qualityMode);

    return () => {
      clearRecordingTimers();
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        try {
          recorderRef.current.onstop = null;
          recorderRef.current.stop();
        } catch {
          // ignore unmount recorder teardown
        }
      }
      recorderRef.current = null;
      stopRecordingTracks();
      controller.dispose();
      controllerRef.current = null;
    };
    // Mount WebGL scene once per view lifetime; toggles/quality sync via controllerRef
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    controllerRef.current?.setToggles(toggles);
  }, [toggles]);

  useEffect(() => {
    controllerRef.current?.setQualityMode(qualityMode);
  }, [qualityMode]);

  useEffect(() => {
    const handleShortcut = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'KeyH') {
        setDockOpen((prev) => !prev);
      } else if (e.code === 'KeyB') {
        setToggles((prev) => createAllToggles(countEnabledToggles(prev) === 0));
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);

  const handleToggleRecordReel = useCallback(
    (durationSec = 10) => {
      if (recorderRef.current && recorderRef.current.state === 'recording') {
        clearRecordingTimers();
        recorderRef.current.stop();
        return;
      }

      const controller = controllerRef.current;
      if (!controller) return;

      // Ensure all 12 prompts and Ultra mode are active for the highest quality reel export
      setToggles(createAllToggles(true));
      setQualityMode('ultra');
      controller.setToggles(createAllToggles(true));
      controller.setQualityMode('ultra');

      const canvas = controller.getCanvas();
      if (typeof canvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
        onNotifyRef.current?.('Reel recording requires a browser supporting MediaRecorder.');
        return;
      }

      try {
        const stream = canvas.captureStream(60);
        recordStreamRef.current = stream;

        const mimeCandidates = [
          'video/webm;codecs=vp9',
          'video/webm;codecs=vp8',
          'video/webm',
        ];
        const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';
        const recorder = new MediaRecorder(
          stream,
          mimeType
            ? { mimeType, videoBitsPerSecond: 14_000_000 }
            : { videoBitsPerSecond: 14_000_000 }
        );

        const chunks: Blob[] = [];
        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) chunks.push(ev.data);
        };
        recorder.onerror = () => {
          clearRecordingTimers();
          stopRecordingTracks();
          recorderRef.current = null;
          setIsRecording(false);
          setRecordProgress(0);
          onNotifyRef.current?.('Reel recording failed on this browser.');
        };
        recorder.onstop = () => {
          clearRecordingTimers();
          stopRecordingTracks();
          recorderRef.current = null;
          setIsRecording(false);
          setRecordProgress(0);

          if (chunks.length > 0) {
            const blob = new Blob(chunks, { type: mimeType || 'video/webm' });
            triggerDownload(blob, 'kashmir-rally-3d-reel.webm');
            onNotifyRef.current?.('Saved 60fps Ultra Reel (kashmir-rally-3d-reel.webm).');
          }
        };

        recorderRef.current = recorder;
        setIsRecording(true);
        setRecordProgress(1);
        recorder.start(250);
        onNotifyRef.current?.('Recording 10s 60fps Ultra 3D Reel...');

        const startedAt = performance.now();
        const durationMs = durationSec * 1000;
        recordTickRef.current = window.setInterval(() => {
          const pct = Math.min(99, Math.round(((performance.now() - startedAt) / durationMs) * 100));
          setRecordProgress(Math.max(1, pct));
        }, 150);

        recordTimerRef.current = window.setTimeout(() => {
          if (recorderRef.current && recorderRef.current.state === 'recording') {
            recorderRef.current.stop();
          }
        }, durationMs);
      } catch {
        clearRecordingTimers();
        stopRecordingTracks();
        recorderRef.current = null;
        setIsRecording(false);
        setRecordProgress(0);
        onNotifyRef.current?.('Unable to start 3D WebM reel capture in this browser.');
      }
    },
    [clearRecordingTimers, stopRecordingTracks]
  );

  const exportHandlerRef = useRef<() => void>(() => {});
  exportHandlerRef.current = () => handleToggleRecordReel(10);

  useEffect(() => {
    onRegisterExportRef.current?.(() => exportHandlerRef.current());
    return () => {
      onRegisterExportRef.current?.(null);
    };
  }, []);

  const enabledCount = countEnabledToggles(toggles);

  const handleToggleTechnique = (key: TechniqueKey) => {
    setToggles((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleApplyAllUltra = () => {
    setToggles(createAllToggles(true));
    setQualityMode('ultra');
    onNotifyRef.current?.('Applied all 12 prompts in Ultra quality.');
  };

  return (
    <div className="relative w-full h-[calc(100vh-61px)] min-h-[560px] bg-[#162033] overflow-hidden select-none">
      {/* Isolated WebGL viewport */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Minimal top-left HUD bar (no backdrop-blur over WebGL, no center overlap) */}
      <div className="absolute top-3 left-3 z-20 flex flex-wrap items-center gap-2 bg-[#0f172a]/92 border border-white/15 rounded-md px-3 py-2 text-white shadow-lg">
        <div className="pr-2 border-r border-white/15">
          <div className="text-xs font-bold tracking-wide text-[#ffd6a5]">Kashmir Rally 3D</div>
          <div className="text-[11px] text-slate-300 font-mono-tabular">
            {telemetry.speedKmh} km/h · {telemetry.autoPilot ? 'Auto-Drive' : 'WASD / Arrows'}
          </div>
        </div>

        <button
          type="button"
          onClick={() => controllerRef.current?.setAutoPilot(!telemetry.autoPilot)}
          className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors ${
            telemetry.autoPilot
              ? 'bg-[#C83E2B] text-white'
              : 'bg-slate-700 hover:bg-slate-600 text-slate-100'
          }`}
        >
          {telemetry.autoPilot ? 'Auto-Drive: ON' : 'Manual Drive'}
        </button>

        <button
          type="button"
          onClick={() =>
            controllerRef.current?.setCameraMode(telemetry.cameraMode === 'chase' ? 'orbit' : 'chase')
          }
          className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] font-medium text-slate-100 border border-white/10"
        >
          {telemetry.cameraMode === 'chase' ? 'Chase Cam' : 'Orbit Cam'}
        </button>

        <button
          type="button"
          data-testid="rally-quality-btn"
          onClick={() => setQualityMode((prev) => (prev === 'ultra' ? 'standard' : 'ultra'))}
          className={`px-2.5 py-1 rounded text-[11px] font-semibold border transition-colors ${
            qualityMode === 'ultra'
              ? 'bg-[#1e3a5f] text-[#ffd6a5] border-[#f29f67]/60'
              : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-white/10'
          }`}
        >
          {qualityMode === 'ultra' ? 'Quality: Ultra' : 'Quality: Std'}
        </button>

        <button
          type="button"
          data-testid="rally-record-btn"
          onClick={() => handleToggleRecordReel(10)}
          className={`px-2.5 py-1 rounded text-[11px] font-semibold border transition-colors ${
            isRecording
              ? 'bg-[#C83E2B] text-white border-[#ff8b78]'
              : 'bg-emerald-700 hover:bg-emerald-600 text-white border-emerald-400/40'
          }`}
        >
          {isRecording ? `Stop & Save (${recordProgress}%)` : 'Record 10s Reel'}
        </button>

        <button
          type="button"
          onClick={() => controllerRef.current?.resetVehicle()}
          className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] font-medium text-slate-100 border border-white/10"
        >
          Reset
        </button>
      </div>

      {/* Collapsible Bottom Dock containing all 12 Prompt Switches */}
      <div className="absolute bottom-3 left-3 right-3 z-20 flex flex-col items-center pointer-events-none">
        <div className="w-full max-w-6xl pointer-events-auto bg-[#0f172a]/94 border border-white/15 rounded-lg shadow-2xl text-white overflow-hidden">
          <div className="px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 border-b border-white/10">
            <div className="flex items-center gap-2.5">
              <span className="text-xs font-bold tracking-wide text-white">
                12 Prompt Switches
              </span>
              <span className="px-2 py-0.5 rounded bg-slate-800 border border-white/10 text-[11px] font-mono-tabular text-[#ffd6a5]">
                {enabledCount}/12 Active
              </span>
              <span className="hidden md:inline text-[11px] text-slate-400">
                Drag canvas to orbit · WASD / Arrows to drive · H to hide dock
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                data-testid="rally-base-btn"
                onClick={() => setToggles(createAllToggles(false))}
                className={`px-2.5 py-1 rounded text-[11px] font-semibold border transition-colors ${
                  enabledCount === 0
                    ? 'bg-slate-100 text-slate-900 border-white'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-white/10'
                }`}
              >
                Base Flat (0/12)
              </button>
              <button
                type="button"
                data-testid="rally-all-btn"
                onClick={handleApplyAllUltra}
                className={`px-2.5 py-1 rounded text-[11px] font-semibold border transition-colors ${
                  enabledCount === 12 && qualityMode === 'ultra'
                    ? 'bg-[#C83E2B] text-white border-[#e25a47]'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-white/10'
                }`}
              >
                Apply All + Ultra
              </button>
              <button
                type="button"
                data-testid="rally-toggle-dock"
                onClick={() => setDockOpen((prev) => !prev)}
                className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] font-medium text-slate-200 border border-white/10"
              >
                {dockOpen ? 'Hide Controls' : 'Show Controls'}
              </button>
            </div>
          </div>

          {dockOpen && (
            <div className="p-2.5 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-1.5 max-h-[210px] overflow-y-auto">
              {TECHNIQUE_DEFS.map((tech) => {
                const active = toggles[tech.key];
                return (
                  <button
                    key={tech.key}
                    type="button"
                    data-testid={`switch-${tech.key}`}
                    title={tech.description}
                    aria-pressed={active}
                    onClick={() => handleToggleTechnique(tech.key)}
                    className={`text-left px-2.5 py-1.5 rounded border transition-colors flex flex-col gap-0.5 ${
                      active
                        ? 'bg-[#1e2d4a] border-[#f29f67] text-white'
                        : 'bg-slate-900/80 border-white/10 text-slate-400 hover:text-slate-200 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] font-mono-tabular uppercase tracking-wider text-slate-400">
                        #{tech.number}
                      </span>
                      <span
                        className={`text-[10px] font-semibold px-1.5 py-0.2 rounded ${
                          active ? 'bg-[#C83E2B] text-white' : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {active ? 'ON' : 'OFF'}
                      </span>
                    </div>
                    <div className="text-[11px] font-semibold leading-tight truncate">
                      {tech.label}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
