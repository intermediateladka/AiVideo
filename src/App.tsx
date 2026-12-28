import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppView, CartoonEpisode, CartoonScene, SfxName } from './studio/types';
import { PRESET_EPISODES, createBlankEpisode } from './studio/presets';
import {
  buildWordTimings,
  getEpisodeDuration,
  getSceneBounds,
  resolveActiveScene,
  slugifyTitle,
} from './studio/scriptParser';
import { renderCartoonFrame } from './studio/renderer';
import { CartoonAudioEngine } from './studio/audioEngine';
import { triggerDownload } from './studio/pythonSetupPack';
import {
  generateEpisodeFromTopic,
  hashVoiceKey,
  loadCachedVoiceBuffer,
  synthesizeSceneVoice,
} from './studio/voiceService';
import { StudioView } from './components/StudioView';
import { ScriptView } from './components/ScriptView';
import { ChannelArtView } from './components/ChannelArtView';
import { AuditView } from './components/AuditView';
import { SetupView } from './components/SetupView';
import { KashmirRallyView } from './components/KashmirRallyView';
import { AiStoryModal } from './components/AiStoryModal';
import { SeriesSagaModal } from './components/SeriesSagaModal';
import {
  SeriesPartPlan,
  buildSeriesPartTopic,
  getNextPendingSeriesPart,
} from './studio/seriesArc';

const STORAGE_KEY = 'chintu_cartoon_studio_episodes_v1';

const NAV_ITEMS: Array<{ id: AppView; label: string }> = [
  { id: 'studio', label: 'Studio' },
  { id: 'script', label: 'Script' },
  { id: 'art', label: 'Channel Art' },
  { id: 'audit', label: 'File Audit' },
  { id: 'setup', label: 'Local Setup' },
  { id: 'rally', label: 'Kashmir Rally 3D' },
];

function loadSavedEpisodes(): { list: CartoonEpisode[]; defaultActiveId: string } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0 && parsed[0]?.scenes?.length > 0) {
        const saved = (parsed as CartoonEpisode[]).map((ep) => ({
          ...ep,
          voiceVolume: ep.voiceVolume ?? 1,
        }));
        const savedIds = new Set(saved.map((ep) => ep.id));
        const newPresets = PRESET_EPISODES.filter((p) => !savedIds.has(p.id));
        if (newPresets.length > 0) {
          return {
            list: [...newPresets, ...saved],
            defaultActiveId: newPresets[0].id,
          };
        }
        return {
          list: saved,
          defaultActiveId: saved[0].id,
        };
      }
    }
  } catch {
    // ignore corrupt storage
  }
  return {
    list: PRESET_EPISODES,
    defaultActiveId: PRESET_EPISODES[0].id,
  };
}

export default function App() {
  const initialData = useMemo(() => loadSavedEpisodes(), []);

  const [view, setView] = useState<AppView>('studio');
  const [episodes, setEpisodes] = useState<CartoonEpisode[]>(initialData.list);
  const [activeEpisodeId, setActiveEpisodeId] = useState<string>(initialData.defaultActiveId);
  const [selectedSceneIndex, setSelectedSceneIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [playhead, setPlayhead] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  const [isGeneratingVoices, setIsGeneratingVoices] = useState(false);
  const [voiceGenStatus, setVoiceGenStatus] = useState<string | null>(null);
  const [voiceCacheTick, setVoiceCacheTick] = useState(0);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [seriesModalOpen, setSeriesModalOpen] = useState(false);
  const [isCreatingStory, setIsCreatingStory] = useState(false);

  const [voiceUrl, setVoiceUrl] = useState<string | null>(null);
  const [voiceName, setVoiceName] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rallyExportRef = useRef<(() => void) | null>(null);
  const audioRef = useRef<CartoonAudioEngine | null>(null);
  const voiceElRef = useRef<HTMLAudioElement | null>(null);
  const voiceNodeConnectedRef = useRef(false);
  const voiceBuffersRef = useRef<Map<string, AudioBuffer>>(new Map());

  const playheadRef = useRef(0);
  const playingRef = useRef(false);
  const lastFrameRef = useRef<number | null>(null);
  const lastUiSyncRef = useRef(0);
  const lastSceneIdxRef = useRef(-1);

  const activeEpisode = useMemo(
    () => episodes.find((e) => e.id === activeEpisodeId) || episodes[0],
    [episodes, activeEpisodeId]
  );

  const wordTimings = useMemo(() => buildWordTimings(activeEpisode), [activeEpisode]);
  const totalDuration = useMemo(() => getEpisodeDuration(activeEpisode), [activeEpisode]);
  const sceneBounds = useMemo(() => getSceneBounds(activeEpisode), [activeEpisode]);

  const voicedScenesCount = useMemo(() => {
    void voiceCacheTick;
    return activeEpisode.scenes.filter((sc) => voiceBuffersRef.current.has(hashVoiceKey(sc))).length;
  }, [activeEpisode.scenes, voiceCacheTick]);

  const nextPendingPart = useMemo(() => getNextPendingSeriesPart(episodes), [episodes]);

  const episodeRef = useRef(activeEpisode);
  const timingsRef = useRef(wordTimings);
  const durationRef = useRef(totalDuration);
  const mutedRef = useRef(isMuted);

  episodeRef.current = activeEpisode;
  timingsRef.current = wordTimings;
  durationRef.current = totalDuration;
  mutedRef.current = isMuted;
  playingRef.current = isPlaying;

  // Persist episodes to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(episodes));
    } catch {
      // ignore storage quota errors
    }
  }, [episodes]);

  // Lazy-init audio engine
  const getAudio = useCallback(() => {
    if (!audioRef.current) {
      audioRef.current = new CartoonAudioEngine();
    }
    return audioRef.current;
  }, []);

  useEffect(() => {
    audioRef.current?.setVolumes(
      activeEpisode.musicVolume,
      activeEpisode.sfxVolume,
      isMuted,
      activeEpisode.voiceVolume ?? 1
    );
  }, [activeEpisode.musicVolume, activeEpisode.sfxVolume, activeEpisode.voiceVolume, isMuted]);

  useEffect(() => {
    return () => {
      audioRef.current?.dispose();
      if (voiceUrl) URL.revokeObjectURL(voiceUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3500);
  }, []);

  // Preload static/IndexedDB cached voice clips whenever active episode scenes change
  useEffect(() => {
    let cancelled = false;
    const preload = async () => {
      let updated = false;
      for (const sc of activeEpisode.scenes) {
        const key = hashVoiceKey(sc);
        if (voiceBuffersRef.current.has(key)) continue;
        const buf = await loadCachedVoiceBuffer(sc);
        if (cancelled) return;
        if (buf) {
          voiceBuffersRef.current.set(key, buf);
          updated = true;
        }
      }
      if (updated && !cancelled) {
        setVoiceCacheTick((t) => t + 1);
      }
    };
    void preload();
    return () => {
      cancelled = true;
    };
  }, [activeEpisode.id, activeEpisode.scenes]);

  const drawAt = useCallback((t: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const ep = episodeRef.current;
    const state = resolveActiveScene(ep, t, timingsRef.current);
    renderCartoonFrame(ctx, ep, state, true);
    return state;
  }, []);

  // Re-draw immediately when scene/episode edits happen while paused
  useEffect(() => {
    if (!isPlaying && view === 'studio') {
      drawAt(playheadRef.current);
    }
  }, [activeEpisode, selectedSceneIndex, view, isPlaying, drawAt]);

  const playVoiceForState = useCallback(
    (scene: CartoonScene, offsetSeconds: number) => {
      if (voiceUrl || mutedRef.current) return;
      const buf = voiceBuffersRef.current.get(hashVoiceKey(scene));
      if (buf) {
        getAudio().playSceneVoice(buf, offsetSeconds);
      } else {
        getAudio().stopSceneVoice();
      }
    },
    [voiceUrl, getAudio]
  );

  // Synthesize missing (or all) scene voices via server-side Gemini TTS
  const ensureEpisodeVoices = useCallback(
    async (episode: CartoonEpisode, forceRegenerate = false): Promise<CartoonEpisode> => {
      const audio = getAudio();
      const ctx = audio.ensureContext();
      const totalScenes = episode.scenes.length;
      const pendingIndices: number[] = [];

      for (let i = 0; i < totalScenes; i++) {
        const sc = episode.scenes[i];
        const key = hashVoiceKey(sc);
        if (!forceRegenerate && voiceBuffersRef.current.has(key)) continue;
        if (!forceRegenerate) {
          const cached = await loadCachedVoiceBuffer(sc, ctx);
          if (cached) {
            voiceBuffersRef.current.set(key, cached);
            continue;
          }
        }
        if ((sc.narration || sc.caption || '').trim()) {
          pendingIndices.push(i);
        }
      }

      if (pendingIndices.length === 0) {
        setVoiceCacheTick((t) => t + 1);
        return episode;
      }

      setIsGeneratingVoices(true);
      let workingScenes = [...episode.scenes];
      let done = 0;

      try {
        for (const idx of pendingIndices) {
          const sc = workingScenes[idx];
          done += 1;
          setVoiceGenStatus(`Generating voice ${done}/${pendingIndices.length}...`);

          const { buffer, duration, voice } = await synthesizeSceneVoice(sc, ctx, forceRegenerate);
          const fittedDuration = Number(Math.max(sc.duration, duration + 0.35).toFixed(1));
          const updatedScene: CartoonScene = {
            ...sc,
            voiceName: sc.voiceName || voice,
            duration: fittedDuration,
          };
          voiceBuffersRef.current.set(hashVoiceKey(updatedScene), buffer);
          workingScenes[idx] = updatedScene;
        }

        const updatedEpisode: CartoonEpisode = {
          ...episode,
          scenes: workingScenes,
          updatedAt: new Date().toISOString().slice(0, 10),
        };

        setEpisodes((prev) =>
          prev.map((ep) => (ep.id === updatedEpisode.id ? updatedEpisode : ep))
        );
        episodeRef.current = updatedEpisode;
        setVoiceCacheTick((t) => t + 1);
        return updatedEpisode;
      } finally {
        setIsGeneratingVoices(false);
        setVoiceGenStatus(null);
      }
    },
    [getAudio]
  );

  // Main animation loop (updates canvas at display refresh rate, throttles React state)
  useEffect(() => {
    let rafId = 0;

    const tick = (now: number) => {
      if (playingRef.current) {
        if (lastFrameRef.current === null) lastFrameRef.current = now;
        const dt = Math.min(0.1, (now - lastFrameRef.current) / 1000);
        lastFrameRef.current = now;

        const next = playheadRef.current + dt;
        const total = durationRef.current;

        if (next >= total) {
          playheadRef.current = total;
          setPlayhead(total);
          setIsPlaying(false);
          playingRef.current = false;
          audioRef.current?.stopSceneVoice();
          audioRef.current?.stopMusic();
          voiceElRef.current?.pause();
          lastFrameRef.current = null;
          drawAt(total - 0.01);
        } else {
          playheadRef.current = next;
          const state = drawAt(next);
          if (state && state.index !== lastSceneIdxRef.current) {
            lastSceneIdxRef.current = state.index;
            setSelectedSceneIndex(state.index);
            if (!mutedRef.current && state.scene.sfx !== 'none') {
              getAudio().playSfx(state.scene.sfx);
            }
            playVoiceForState(state.scene, state.localTime);
          }
          if (now - lastUiSyncRef.current > 80) {
            lastUiSyncRef.current = now;
            setPlayhead(next);
          }
        }
      } else {
        lastFrameRef.current = null;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [drawAt, getAudio, playVoiceForState]);

  const stopPlayback = useCallback(() => {
    setIsPlaying(false);
    playingRef.current = false;
    audioRef.current?.stopSceneVoice();
    audioRef.current?.stopMusic();
    voiceElRef.current?.pause();
  }, []);

  const handleTogglePlay = useCallback(async () => {
    if (isExporting || isGeneratingVoices) return;
    if (isPlaying) {
      stopPlayback();
      return;
    }

    const audio = getAudio();
    audio.ensureContext();
    audio.setVolumes(
      activeEpisode.musicVolume,
      activeEpisode.sfxVolume,
      isMuted,
      activeEpisode.voiceVolume ?? 1
    );

    let readyEpisode = activeEpisode;
    if (!voiceUrl) {
      const missingAny = activeEpisode.scenes.some(
        (sc) => !voiceBuffersRef.current.has(hashVoiceKey(sc))
      );
      if (missingAny) {
        try {
          readyEpisode = await ensureEpisodeVoices(activeEpisode, false);
        } catch (err) {
          notify(
            err instanceof Error
              ? err.message
              : 'Could not generate voiceover; playing music and SFX.'
          );
        }
      }
    }

    const readyTotal = getEpisodeDuration(readyEpisode);
    if (playheadRef.current >= readyTotal - 0.1) {
      playheadRef.current = 0;
      setPlayhead(0);
      lastSceneIdxRef.current = -1;
    }

    if (voiceElRef.current && voiceUrl) {
      if (!voiceNodeConnectedRef.current) {
        audio.connectMediaElement(voiceElRef.current);
        voiceNodeConnectedRef.current = true;
      }
      voiceElRef.current.currentTime = playheadRef.current;
      void voiceElRef.current.play().catch(() => {});
    } else {
      const state = resolveActiveScene(
        readyEpisode,
        playheadRef.current,
        buildWordTimings(readyEpisode)
      );
      lastSceneIdxRef.current = state.index;
      setSelectedSceneIndex(state.index);
      if (!isMuted && state.scene.sfx !== 'none' && state.localTime < 0.2) {
        audio.playSfx(state.scene.sfx);
      }
      playVoiceForState(state.scene, state.localTime);
    }

    audio.startMusic(readyEpisode.musicStyle, readyEpisode.bpm);
    lastFrameRef.current = null;
    setIsPlaying(true);
    playingRef.current = true;
  }, [
    isExporting,
    isGeneratingVoices,
    isPlaying,
    stopPlayback,
    getAudio,
    activeEpisode,
    isMuted,
    voiceUrl,
    ensureEpisodeVoices,
    notify,
    playVoiceForState,
  ]);

  const handleRestart = useCallback(() => {
    stopPlayback();
    playheadRef.current = 0;
    lastSceneIdxRef.current = -1;
    setPlayhead(0);
    setSelectedSceneIndex(0);
    if (voiceElRef.current) voiceElRef.current.currentTime = 0;
    drawAt(0);
  }, [stopPlayback, drawAt]);

  const handleScrub = useCallback(
    (time: number) => {
      const clamped = Math.max(0, Math.min(totalDuration, time));
      playheadRef.current = clamped;
      setPlayhead(clamped);
      if (voiceElRef.current && voiceUrl) {
        voiceElRef.current.currentTime = clamped;
      }
      const state = drawAt(clamped);
      if (state) {
        lastSceneIdxRef.current = state.index;
        setSelectedSceneIndex(state.index);
        if (playingRef.current) {
          playVoiceForState(state.scene, state.localTime);
        } else {
          audioRef.current?.stopSceneVoice();
        }
      }
    },
    [totalDuration, voiceUrl, drawAt, playVoiceForState]
  );

  const handleSelectScene = useCallback(
    (index: number) => {
      const safeIdx = Math.max(0, Math.min(activeEpisode.scenes.length - 1, index));
      setSelectedSceneIndex(safeIdx);
      const start = sceneBounds[safeIdx]?.start ?? 0;
      playheadRef.current = start + 0.15;
      setPlayhead(playheadRef.current);
      lastSceneIdxRef.current = safeIdx;
      drawAt(playheadRef.current);
      if (playingRef.current) {
        playVoiceForState(activeEpisode.scenes[safeIdx], 0.15);
      } else {
        audioRef.current?.stopSceneVoice();
      }
    },
    [activeEpisode.scenes, sceneBounds, drawAt, playVoiceForState]
  );

  const handleUpdateEpisode = useCallback(
    (patch: Partial<CartoonEpisode>) => {
      setEpisodes((prev) =>
        prev.map((ep) => {
          if (ep.id !== activeEpisodeId) return ep;
          const nextTitle = patch.title !== undefined ? patch.title : ep.title;
          return {
            ...ep,
            ...patch,
            slug: patch.title !== undefined ? slugifyTitle(nextTitle) : ep.slug,
            updatedAt: new Date().toISOString().slice(0, 10),
          };
        })
      );
    },
    [activeEpisodeId]
  );

  const handleUpdateScene = useCallback(
    (index: number, patch: Partial<CartoonScene>) => {
      setEpisodes((prev) =>
        prev.map((ep) => {
          if (ep.id !== activeEpisodeId) return ep;
          const scenes = ep.scenes.map((sc, i) => (i === index ? { ...sc, ...patch } : sc));
          return { ...ep, scenes, updatedAt: new Date().toISOString().slice(0, 10) };
        })
      );
    },
    [activeEpisodeId]
  );

  const handleSpeakScene = useCallback(
    async (index: number) => {
      const sc = activeEpisode.scenes[index];
      if (!sc || isGeneratingVoices) return;
      const audio = getAudio();
      const ctx = audio.ensureContext();
      audio.setVolumes(
        activeEpisode.musicVolume,
        activeEpisode.sfxVolume,
        false,
        activeEpisode.voiceVolume ?? 1
      );
      setIsGeneratingVoices(true);
      setVoiceGenStatus(`Speaking scene ${index + 1}...`);
      try {
        const key = hashVoiceKey(sc);
        let buf = voiceBuffersRef.current.get(key) || (await loadCachedVoiceBuffer(sc, ctx));
        if (!buf) {
          const synth = await synthesizeSceneVoice(sc, ctx, true);
          buf = synth.buffer;
          const fitted = Number(Math.max(sc.duration, synth.duration + 0.35).toFixed(1));
          const updatedScene: CartoonScene = {
            ...sc,
            voiceName: sc.voiceName || synth.voice,
            duration: fitted,
          };
          voiceBuffersRef.current.set(hashVoiceKey(updatedScene), buf);
          handleUpdateScene(index, {
            voiceName: updatedScene.voiceName,
            duration: updatedScene.duration,
          });
        } else {
          voiceBuffersRef.current.set(key, buf);
        }
        setVoiceCacheTick((t) => t + 1);
        audio.playSceneVoice(buf, 0);
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Could not synthesize scene voice.');
      } finally {
        setIsGeneratingVoices(false);
        setVoiceGenStatus(null);
      }
    },
    [activeEpisode, isGeneratingVoices, getAudio, handleUpdateScene, notify]
  );

  const handleGenerateEpisodeVoices = useCallback(
    async (forceRegenerate = false) => {
      if (isGeneratingVoices || isExporting) return;
      try {
        const updated = await ensureEpisodeVoices(activeEpisode, forceRegenerate);
        notify(`Voiceover ready for all ${updated.scenes.length} scenes!`);
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Failed to generate voices.');
      }
    },
    [isGeneratingVoices, isExporting, ensureEpisodeVoices, activeEpisode, notify]
  );

  const handleCreateAiStory = useCallback(
    async (topic: string, sceneCount: number, language: 'hinglish' | 'hi') => {
      if (isCreatingStory) return;
      stopPlayback();
      setIsCreatingStory(true);
      try {
        const created = await generateEpisodeFromTopic(topic, sceneCount, language);
        setEpisodes((prev) => [created, ...prev]);
        setActiveEpisodeId(created.id);
        setSelectedSceneIndex(0);
        playheadRef.current = 0;
        lastSceneIdxRef.current = -1;
        setPlayhead(0);
        setAiModalOpen(false);
        setView('studio');
        notify(`Story "${created.title}" created! Generating Hindi voices...`);

        const voiced = await ensureEpisodeVoices(created, false);
        notify(`"${voiced.title}" is ready with full Hindi voiceover! Click Play or Export.`);
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Could not create cartoon story.');
      } finally {
        setIsCreatingStory(false);
      }
    },
    [isCreatingStory, stopPlayback, ensureEpisodeVoices, notify]
  );

  const handleBuildSeriesPart = useCallback(
    async (part: SeriesPartPlan) => {
      if (isCreatingStory || isGeneratingVoices) return;
      stopPlayback();
      setIsCreatingStory(true);
      try {
        const topic = buildSeriesPartTopic(part);
        const generated = await generateEpisodeFromTopic(topic, part.recommendedScenes, 'hinglish');
        const created: CartoonEpisode = {
          ...generated,
          title: part.title,
          musicStyle: 'calm',
        };
        setEpisodes((prev) => [created, ...prev]);
        setActiveEpisodeId(created.id);
        setSelectedSceneIndex(0);
        playheadRef.current = 0;
        lastSceneIdxRef.current = -1;
        setPlayhead(0);
        setSeriesModalOpen(false);
        setView('studio');
        notify(`Built ${part.title}! Generating Hindi voices...`);

        const voiced = await ensureEpisodeVoices(created, false);
        notify(`Part ${part.partNumber} is ready with Hindi voiceover! Click Play or Export.`);
      } catch (err) {
        notify(err instanceof Error ? err.message : `Could not build Part ${part.partNumber}.`);
      } finally {
        setIsCreatingStory(false);
      }
    },
    [isCreatingStory, isGeneratingVoices, stopPlayback, ensureEpisodeVoices, notify]
  );

  const handleAddScene = useCallback(() => {
    const newScene: CartoonScene = {
      id: `sc-${Date.now()}`,
      duration: 3.4,
      background: 'room',
      headline: 'NEW SCENE!',
      headlineColor: '#ffd449',
      caption: 'Chintu ne phir ek mazedaar baat kahi!',
      narration: 'चिंटू ने फिर एक मज़ेदार बात कही!',
      prop: 'none',
      sfx: 'boing',
      voiceName: 'Puck',
      actors: [
        {
          id: `ac-${Date.now()}`,
          role: 'chintu',
          x: 180,
          y: 452,
          scale: 1.08,
          pose: 'wave',
          mood: 'smile',
          flip: false,
          speaking: true,
        },
      ],
    };
    setEpisodes((prev) =>
      prev.map((ep) =>
        ep.id === activeEpisodeId ? { ...ep, scenes: [...ep.scenes, newScene] } : ep
      )
    );
    const nextIdx = activeEpisode.scenes.length;
    setTimeout(() => handleSelectScene(nextIdx), 30);
  }, [activeEpisodeId, activeEpisode.scenes.length, handleSelectScene]);

  const handleDuplicateScene = useCallback(
    (index: number) => {
      const src = activeEpisode.scenes[index];
      if (!src) return;
      const copy: CartoonScene = {
        ...src,
        id: `sc-${Date.now()}`,
        actors: src.actors.map((a, i) => ({ ...a, id: `ac-${Date.now()}-${i}` })),
      };
      setEpisodes((prev) =>
        prev.map((ep) => {
          if (ep.id !== activeEpisodeId) return ep;
          const next = [...ep.scenes];
          next.splice(index + 1, 0, copy);
          return { ...ep, scenes: next };
        })
      );
      setTimeout(() => handleSelectScene(index + 1), 30);
    },
    [activeEpisode.scenes, activeEpisodeId, handleSelectScene]
  );

  const handleDeleteScene = useCallback(
    (index: number) => {
      if (activeEpisode.scenes.length <= 1) return;
      setEpisodes((prev) =>
        prev.map((ep) =>
          ep.id === activeEpisodeId
            ? { ...ep, scenes: ep.scenes.filter((_, i) => i !== index) }
            : ep
        )
      );
      setSelectedSceneIndex((prev) => Math.max(0, Math.min(prev, activeEpisode.scenes.length - 2)));
    },
    [activeEpisode.scenes.length, activeEpisodeId]
  );

  const handleMoveScene = useCallback(
    (index: number, dir: -1 | 1) => {
      const target = index + dir;
      if (target < 0 || target >= activeEpisode.scenes.length) return;
      setEpisodes((prev) =>
        prev.map((ep) => {
          if (ep.id !== activeEpisodeId) return ep;
          const next = [...ep.scenes];
          [next[index], next[target]] = [next[target], next[index]];
          return { ...ep, scenes: next };
        })
      );
      setSelectedSceneIndex(target);
    },
    [activeEpisode.scenes.length, activeEpisodeId]
  );

  const handleCreateEpisode = useCallback(() => {
    stopPlayback();
    const ep = createBlankEpisode(`Chintu Story ${episodes.length + 1}`);
    setEpisodes((prev) => [ep, ...prev]);
    setActiveEpisodeId(ep.id);
    setSelectedSceneIndex(0);
    playheadRef.current = 0;
    setPlayhead(0);
    notify('Created new blank cartoon episode.');
  }, [episodes.length, stopPlayback, notify]);

  const handleDeleteEpisode = useCallback(
    (id: string) => {
      if (episodes.length <= 1) return;
      stopPlayback();
      const remaining = episodes.filter((e) => e.id !== id);
      setEpisodes(remaining);
      setActiveEpisodeId(remaining[0].id);
      setSelectedSceneIndex(0);
      playheadRef.current = 0;
      setPlayhead(0);
    },
    [episodes, stopPlayback]
  );

  const handleSelectEpisode = useCallback(
    (id: string) => {
      stopPlayback();
      setActiveEpisodeId(id);
      setSelectedSceneIndex(0);
      playheadRef.current = 0;
      lastSceneIdxRef.current = -1;
      setPlayhead(0);
    },
    [stopPlayback]
  );

  const handleUploadVoice = useCallback(
    (file: File) => {
      if (voiceUrl) URL.revokeObjectURL(voiceUrl);
      const url = URL.createObjectURL(file);
      setVoiceUrl(url);
      setVoiceName(file.name);
      notify(`Loaded voiceover: ${file.name}`);
    },
    [voiceUrl, notify]
  );

  const handleClearVoice = useCallback(() => {
    if (voiceUrl) URL.revokeObjectURL(voiceUrl);
    setVoiceUrl(null);
    setVoiceName(null);
    if (voiceElRef.current) voiceElRef.current.pause();
  }, [voiceUrl]);

  const handlePreviewSfx = useCallback(
    (name: SfxName) => {
      getAudio().setVolumes(
        activeEpisode.musicVolume,
        activeEpisode.sfxVolume,
        false,
        activeEpisode.voiceVolume ?? 1
      );
      getAudio().playSfx(name);
    },
    [getAudio, activeEpisode.musicVolume, activeEpisode.sfxVolume, activeEpisode.voiceVolume]
  );

  // Real in-browser WebM video recording (Canvas 2D + Web Audio Voice/Music/SFX mix, or 3D Rally)
  const handleExportVideo = useCallback(async () => {
    if (isExporting || isGeneratingVoices) return;
    if (view === 'rally' && rallyExportRef.current) {
      rallyExportRef.current();
      return;
    }
    if (view !== 'studio') {
      setView('studio');
      await new Promise((r) => setTimeout(r, 80));
    }
    const canvas = canvasRef.current;
    if (!canvas || typeof MediaRecorder === 'undefined') {
      notify('Video recording is not supported in this browser. Use Local Setup (.zip) instead.');
      return;
    }

    stopPlayback();

    let readyEpisode = activeEpisode;
    if (!voiceUrl) {
      try {
        readyEpisode = await ensureEpisodeVoices(activeEpisode, false);
      } catch (err) {
        notify(
          err instanceof Error
            ? err.message
            : 'Voice generation failed; exporting with music & SFX.'
        );
      }
    }

    setIsExporting(true);
    setExportProgress(0);

    try {
      const audio = getAudio();
      audio.ensureContext();
      audio.setVolumes(
        readyEpisode.musicVolume,
        readyEpisode.sfxVolume,
        false,
        readyEpisode.voiceVolume ?? 1
      );

      const videoStream = canvas.captureStream(60);
      const audioStream = audio.getOutputStream();
      const tracks = [...videoStream.getVideoTracks()];
      if (audioStream) tracks.push(...audioStream.getAudioTracks());

      const combined = new MediaStream(tracks);
      const mimeType = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find(
        (m) => MediaRecorder.isTypeSupported(m)
      );
      const recorder = new MediaRecorder(
        combined,
        mimeType ? { mimeType, videoBitsPerSecond: 12_000_000 } : undefined
      );
      const chunks: Blob[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };

      const done = new Promise<Blob>((resolve) => {
        recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType || 'video/webm' }));
      });

      const timingsForExport = buildWordTimings(readyEpisode);
      const total = getEpisodeDuration(readyEpisode);

      playheadRef.current = 0;
      lastSceneIdxRef.current = -1;
      setPlayhead(0);
      renderCartoonFrame(
        canvas.getContext('2d')!,
        readyEpisode,
        resolveActiveScene(readyEpisode, 0, timingsForExport),
        true
      );

      recorder.start(250);

      if (voiceElRef.current && voiceUrl) {
        if (!voiceNodeConnectedRef.current) {
          audio.connectMediaElement(voiceElRef.current);
          voiceNodeConnectedRef.current = true;
        }
        voiceElRef.current.currentTime = 0;
        void voiceElRef.current.play().catch(() => {});
      }

      audio.startMusic(readyEpisode.musicStyle, readyEpisode.bpm);
      const startWall = performance.now();

      await new Promise<void>((resolve) => {
        const step = () => {
          const elapsed = (performance.now() - startWall) / 1000;
          if (elapsed >= total) {
            resolve();
            return;
          }
          playheadRef.current = elapsed;
          const st = resolveActiveScene(readyEpisode, elapsed, timingsForExport);
          const ctx2d = canvas.getContext('2d');
          if (ctx2d) renderCartoonFrame(ctx2d, readyEpisode, st, true);

          if (st.index !== lastSceneIdxRef.current) {
            lastSceneIdxRef.current = st.index;
            if (st.scene.sfx !== 'none') audio.playSfx(st.scene.sfx);
            if (!voiceUrl) {
              const buf = voiceBuffersRef.current.get(hashVoiceKey(st.scene));
              if (buf) audio.playSceneVoice(buf, st.localTime);
            }
          }
          setExportProgress(Math.min(1, elapsed / total));
          setPlayhead(elapsed);
          window.requestAnimationFrame(step);
        };
        window.requestAnimationFrame(step);
      });

      audio.stopSceneVoice();
      audio.stopMusic();
      voiceElRef.current?.pause();
      recorder.stop();
      const blob = await done;
      triggerDownload(blob, `${readyEpisode.slug}.webm`);
      setExportProgress(1);
      notify(`Exported ${readyEpisode.slug}.webm with voiceover!`);
    } catch {
      notify('Could not record WebM video. Try the Local Setup (.zip) for FFmpeg MP4 export.');
    } finally {
      setIsExporting(false);
      setExportProgress(0);
    }
  }, [
    isExporting,
    isGeneratingVoices,
    view,
    notify,
    stopPlayback,
    activeEpisode,
    voiceUrl,
    ensureEpisodeVoices,
    getAudio,
  ]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F9] text-[#111827]">
      {/* Hidden audio element for custom voiceover override playback */}
      {voiceUrl && <audio ref={voiceElRef} src={voiceUrl} preload="auto" className="hidden" />}

      {/* 3-Zone Top Bar Contract */}
      <header className="h-[61px] bg-white border-b border-[#E2E6EC] px-6 flex items-center justify-between gap-8 shrink-0">
        <button
          type="button"
          onClick={() => setView('studio')}
          className="font-display text-lg font-bold tracking-tight text-[#192442] whitespace-nowrap shrink-0"
        >
          Chintu Studio
        </button>

        <nav className="flex items-center gap-5 sm:gap-7 overflow-x-auto" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id !== 'studio') stopPlayback();
                  setView(item.id);
                }}
                className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                  active
                    ? 'text-[#192442] border-[#C83E2B]'
                    : 'text-[#64748B] border-transparent hover:text-[#111827]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={handleExportVideo}
          disabled={isExporting || isGeneratingVoices}
          className="h-9 px-4 rounded-md bg-[#C83E2B] hover:bg-[#b03322] text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors disabled:opacity-60"
        >
          {isGeneratingVoices
            ? 'Voicing...'
            : isExporting
            ? `Recording ${Math.round(exportProgress * 100)}%`
            : 'Export Video'}
        </button>
      </header>

      {/* Active View */}
      <div className="flex-1 min-h-0">
        {view === 'studio' && (
          <StudioView
            episodes={episodes}
            activeEpisode={activeEpisode}
            selectedSceneIndex={selectedSceneIndex}
            isPlaying={isPlaying}
            isMuted={isMuted}
            isExporting={isExporting}
            isGeneratingVoices={isGeneratingVoices}
            voiceGenStatus={voiceGenStatus}
            voicedScenesCount={voicedScenesCount}
            exportProgress={exportProgress}
            playhead={playhead}
            voiceUrl={voiceUrl}
            canvasRef={canvasRef}
            onSelectEpisode={handleSelectEpisode}
            onCreateEpisode={handleCreateEpisode}
            onOpenAiStory={() => setAiModalOpen(true)}
            onOpenSeriesSaga={() => setSeriesModalOpen(true)}
            nextPendingPart={nextPendingPart}
            isCreatingStory={isCreatingStory}
            onBuildSeriesPart={(part) => void handleBuildSeriesPart(part)}
            onDeleteEpisode={handleDeleteEpisode}
            onUpdateEpisode={handleUpdateEpisode}
            onSelectScene={handleSelectScene}
            onUpdateScene={handleUpdateScene}
            onAddScene={handleAddScene}
            onDuplicateScene={handleDuplicateScene}
            onDeleteScene={handleDeleteScene}
            onMoveScene={handleMoveScene}
            onTogglePlay={handleTogglePlay}
            onRestart={handleRestart}
            onScrub={handleScrub}
            onToggleMute={() => setIsMuted((m) => !m)}
            onPreviewSfx={handlePreviewSfx}
            onGenerateEpisodeVoices={handleGenerateEpisodeVoices}
            onSpeakScene={handleSpeakScene}
            onExportVideo={handleExportVideo}
          />
        )}

        {view === 'script' && (
          <ScriptView
            episode={activeEpisode}
            voiceUrl={voiceUrl}
            voiceName={voiceName}
            voicedScenesCount={voicedScenesCount}
            isGeneratingVoices={isGeneratingVoices}
            onReplaceScenes={(scenes) => {
              handleUpdateEpisode({ scenes });
              setSelectedSceneIndex(0);
              playheadRef.current = 0;
              setPlayhead(0);
              setView('studio');
            }}
            onOpenAiStory={() => setAiModalOpen(true)}
            onGenerateVoices={() => void handleGenerateEpisodeVoices(false)}
            onUploadVoice={handleUploadVoice}
            onClearVoice={handleClearVoice}
            onNotify={notify}
          />
        )}

        {view === 'art' && <ChannelArtView episode={activeEpisode} />}

        {view === 'audit' && <AuditView />}

        {view === 'setup' && <SetupView episode={activeEpisode} onNotify={notify} />}

        {view === 'rally' && (
          <KashmirRallyView
            onRegisterExport={(fn) => {
              rallyExportRef.current = fn;
            }}
            onNotify={notify}
          />
        )}
      </div>

      <AiStoryModal
        isOpen={aiModalOpen}
        isBusy={isCreatingStory || isGeneratingVoices}
        onClose={() => setAiModalOpen(false)}
        onCreateStory={(topic, count, lang) => void handleCreateAiStory(topic, count, lang)}
      />

      <SeriesSagaModal
        isOpen={seriesModalOpen}
        isBusy={isCreatingStory || isGeneratingVoices}
        episodes={episodes}
        activeEpisodeId={activeEpisodeId}
        onClose={() => setSeriesModalOpen(false)}
        onOpenEpisode={handleSelectEpisode}
        onBuildSeriesPart={(part) => void handleBuildSeriesPart(part)}
      />

      {/* Subtle Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 bg-[#192442] text-white text-xs font-medium px-4 py-2.5 rounded-md shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
