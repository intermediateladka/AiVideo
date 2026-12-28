import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Copy,
  Mic,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  BackgroundId,
  CaptionStyle,
  CartoonEpisode,
  CartoonScene,
  CharacterMood,
  CharacterPose,
  CharacterRole,
  MusicStyle,
  PropId,
  SceneActor,
  SfxName,
  VoiceName,
} from '../studio/types';
import { formatClock, getEpisodeDuration, getSceneBounds } from '../studio/scriptParser';
import { SeriesPartPlan } from '../studio/seriesArc';
import { VOICE_OPTIONS, pickVoiceForScene } from '../studio/voiceService';

const BACKGROUNDS: Array<{ id: BackgroundId; label: string }> = [
  { id: 'door', label: 'Classroom Door' },
  { id: 'room', label: 'Room' },
  { id: 'blackboard', label: 'Blackboard' },
  { id: 'field', label: 'Field' },
  { id: 'road', label: 'Road' },
  { id: 'gate', label: 'School Gate' },
  { id: 'kitchen', label: 'Kitchen' },
  { id: 'office', label: 'Office' },
  { id: 'night', label: 'Night' },
  { id: 'match', label: 'Gali Cricket' },
  { id: 'building', label: 'Building' },
  { id: 'burst', label: 'Comic Burst' },
];

const PROPS: Array<{ id: PropId; label: string }> = [
  { id: 'none', label: 'None' },
  { id: 'clock', label: 'Wall Clock' },
  { id: 'tiffin', label: 'Tiffin Box' },
  { id: 'ball', label: 'Football' },
  { id: 'cricket-ball', label: 'Cricket Ball' },
  { id: 'bat', label: 'Cricket Bat' },
  { id: 'wicket', label: 'Wicket' },
  { id: 'phone', label: 'Phone' },
  { id: 'gift', label: 'Gift Box' },
  { id: 'notebook', label: 'Maths Copy' },
  { id: 'envelope', label: 'Letter' },
  { id: 'school-sign', label: 'School Sign' },
  { id: 'scoreboard', label: 'Scoreboard' },
  { id: 'halo', label: 'Hero Halo' },
  { id: 'confetti', label: 'Confetti' },
  { id: 'caps', label: 'Bottle Caps' },
  { id: 'bicycle', label: 'Bicycle' },
  { id: 'medal', label: 'Gold Medal' },
];

const SFX_LIST: Array<{ id: SfxName; label: string }> = [
  { id: 'none', label: 'None' },
  { id: 'boing', label: 'Boing' },
  { id: 'whoosh', label: 'Whoosh' },
  { id: 'shimmer', label: 'Shimmer' },
  { id: 'click', label: 'Click' },
  { id: 'drum', label: 'Drum' },
  { id: 'bell', label: 'Bell' },
  { id: 'ring', label: 'Phone Ring' },
  { id: 'knock', label: 'Door Knock' },
];

const ROLES: Array<{ id: CharacterRole; label: string }> = [
  { id: 'chintu', label: 'Chintu' },
  { id: 'chinta', label: 'Chinta' },
  { id: 'meena', label: 'Meena' },
  { id: 'golu', label: 'Golu' },
  { id: 'didi', label: 'Didi' },
  { id: 'dad', label: 'Papa' },
  { id: 'mom', label: 'Mummy' },
  { id: 'teacher', label: "Ma'am" },
  { id: 'guard', label: 'Guard' },
  { id: 'boss', label: 'Boss' },
  { id: 'uncle', label: 'Uncle' },
];

const POSES: Array<{ id: CharacterPose; label: string }> = [
  { id: 'down', label: 'Stand' },
  { id: 'wave', label: 'Wave' },
  { id: 'point', label: 'Point' },
  { id: 'ask', label: 'Ask' },
  { id: 'hero', label: 'Hero' },
  { id: 'laugh', label: 'Laugh' },
  { id: 'think', label: 'Think' },
  { id: 'knock', label: 'Knock' },
  { id: 'run', label: 'Run' },
  { id: 'wide', label: 'Wide Umpire' },
];

const MOODS: Array<{ id: CharacterMood; label: string }> = [
  { id: 'smile', label: 'Smile' },
  { id: 'angry', label: 'Angry' },
  { id: 'shock', label: 'Shock' },
  { id: 'sad', label: 'Sad' },
  { id: 'laugh', label: 'Laugh' },
  { id: 'tired', label: 'Tired' },
];

const HEADLINE_SWATCHES = ['#ffd449', '#ff6e5b', '#5bf0bd', '#fffaeb'];

interface StudioViewProps {
  episodes: CartoonEpisode[];
  activeEpisode: CartoonEpisode;
  selectedSceneIndex: number;
  isPlaying: boolean;
  isMuted: boolean;
  isExporting: boolean;
  isGeneratingVoices: boolean;
  voiceGenStatus: string | null;
  voicedScenesCount: number;
  exportProgress: number;
  playhead: number;
  voiceUrl: string | null;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  onSelectEpisode: (id: string) => void;
  onCreateEpisode: () => void;
  onOpenAiStory: () => void;
  onOpenSeriesSaga: () => void;
  nextPendingPart: SeriesPartPlan | null;
  isCreatingStory: boolean;
  onBuildSeriesPart: (part: SeriesPartPlan) => void;
  onDeleteEpisode: (id: string) => void;
  onUpdateEpisode: (patch: Partial<CartoonEpisode>) => void;
  onSelectScene: (index: number) => void;
  onUpdateScene: (index: number, patch: Partial<CartoonScene>) => void;
  onAddScene: () => void;
  onDuplicateScene: (index: number) => void;
  onDeleteScene: (index: number) => void;
  onMoveScene: (index: number, dir: -1 | 1) => void;
  onTogglePlay: () => void;
  onRestart: () => void;
  onScrub: (time: number) => void;
  onToggleMute: () => void;
  onPreviewSfx: (name: SfxName) => void;
  onGenerateEpisodeVoices: (forceRegenerate?: boolean) => void;
  onSpeakScene: (index: number) => void;
  onExportVideo: () => void;
}

export const StudioView: React.FC<StudioViewProps> = ({
  episodes,
  activeEpisode,
  selectedSceneIndex,
  isPlaying,
  isMuted,
  isExporting,
  isGeneratingVoices,
  voiceGenStatus,
  voicedScenesCount,
  exportProgress,
  playhead,
  voiceUrl,
  canvasRef,
  onSelectEpisode,
  onCreateEpisode,
  onOpenAiStory,
  onOpenSeriesSaga,
  nextPendingPart,
  isCreatingStory,
  onBuildSeriesPart,
  onDeleteEpisode,
  onUpdateEpisode,
  onSelectScene,
  onUpdateScene,
  onAddScene,
  onDuplicateScene,
  onDeleteScene,
  onMoveScene,
  onTogglePlay,
  onRestart,
  onScrub,
  onToggleMute,
  onPreviewSfx,
  onGenerateEpisodeVoices,
  onSpeakScene,
}) => {
  const totalDuration = getEpisodeDuration(activeEpisode);
  const bounds = getSceneBounds(activeEpisode);
  const scene = activeEpisode.scenes[selectedSceneIndex] || activeEpisode.scenes[0];

  const updateActor = (actorId: string, patch: Partial<SceneActor>) => {
    const nextActors = scene.actors.map((a) => (a.id === actorId ? { ...a, ...patch } : a));
    onUpdateScene(selectedSceneIndex, { actors: nextActors });
  };

  const addActor = () => {
    if (scene.actors.length >= 3) return;
    const used = new Set(scene.actors.map((a) => a.role));
    const pick = ROLES.find((r) => !used.has(r.id))?.id || 'golu';
    const nextX = scene.actors.length === 0 ? 180 : scene.actors.length === 1 ? 268 : 180;
    onUpdateScene(selectedSceneIndex, {
      actors: [
        ...scene.actors,
        {
          id: `ac-${Date.now()}`,
          role: pick,
          x: nextX,
          y: 452,
          scale: 0.96,
          pose: 'wave',
          mood: 'smile',
          flip: scene.actors.length === 1,
          speaking: false,
        },
      ],
    });
  };

  const removeActor = (actorId: string) => {
    if (scene.actors.length <= 1) return;
    onUpdateScene(selectedSceneIndex, {
      actors: scene.actors.filter((a) => a.id !== actorId),
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[276px_minmax(0,1fr)_336px] min-h-[calc(100vh-61px)] bg-[#F6F7F9]">
      {/* LEFT PANEL: Episodes & Scene Storyboard */}
      <aside className="bg-white border-b lg:border-b-0 lg:border-r border-[#E2E6EC] flex flex-col">
        <div className="p-4 border-b border-[#E2E6EC]">
          <div className="flex items-center justify-between mb-2">
            <label htmlFor="episode-select" className="text-xs font-semibold text-[#475569]">
              Episode
            </label>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onOpenSeriesSaga}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#192442] hover:text-[#C83E2B] px-1 py-0.5 whitespace-nowrap"
                title="View 10-Part Musafir Cafe saga hooks and build next episodes"
              >
                <BookOpen className="w-3 h-3" />
                10-Part
              </button>
              <button
                type="button"
                onClick={onOpenAiStory}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#C83E2B] hover:text-[#a63120] px-1.5 py-0.5 whitespace-nowrap"
                title="Create a new cartoon story with voice using AI"
              >
                <Sparkles className="w-3 h-3" />
                AI Story
              </button>
              <button
                type="button"
                onClick={onCreateEpisode}
                className="text-xs font-medium text-[#192442] hover:text-[#C83E2B] px-1 py-0.5 whitespace-nowrap"
                title="Create new blank episode"
              >
                + New
              </button>
              {episodes.length > 1 && (
                <button
                  type="button"
                  onClick={() => onDeleteEpisode(activeEpisode.id)}
                  className="text-[#64748B] hover:text-[#C83E2B] p-1"
                  aria-label="Delete current episode"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
          <select
            id="episode-select"
            value={activeEpisode.id}
            onChange={(e) => onSelectEpisode(e.target.value)}
            className="w-full h-9 px-2.5 text-sm font-medium bg-[#F8FAFC] border border-[#CBD5E1] rounded-md text-[#111827]"
          >
            {episodes.map((ep) => (
              <option key={ep.id} value={ep.id}>
                {ep.title}
              </option>
            ))}
          </select>
          <p className="mt-2 text-xs text-[#64748B] font-mono-tabular">
            {activeEpisode.scenes.length} scenes · {formatClock(totalDuration)} · 9:16
          </p>
          {nextPendingPart && (
            <div className="mt-2.5 pt-2.5 border-t border-[#EEF1F5] flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-[#192442] truncate">
                  Next Hook: Part {nextPendingPart.partNumber}/10
                </p>
                <p className="text-[11px] text-[#64748B] truncate">{nextPendingPart.subtitle}</p>
              </div>
              <button
                type="button"
                disabled={isCreatingStory || isGeneratingVoices}
                onClick={() => onBuildSeriesPart(nextPendingPart)}
                className="h-7 px-2.5 rounded bg-[#C83E2B] hover:bg-[#b03322] text-white text-[11px] font-semibold shrink-0 disabled:opacity-55"
              >
                {isCreatingStory ? 'Building...' : `Build Part ${nextPendingPart.partNumber}`}
              </button>
            </div>
          )}
        </div>

        <div className="p-3 border-b border-[#E2E6EC] flex items-center justify-between">
          <h2 className="text-xs font-semibold text-[#475569]">Scenes</h2>
          <button
            type="button"
            onClick={onAddScene}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#192442] hover:text-[#C83E2B] px-2 py-1 rounded hover:bg-[#F1F5F9] whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Scene
          </button>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[#EEF1F5] max-h-[320px] lg:max-h-[calc(100vh-230px)]">
          {activeEpisode.scenes.map((sc, idx) => {
            const active = idx === selectedSceneIndex;
            const b = bounds[idx];
            return (
              <div
                key={sc.id}
                className={`group flex items-start gap-2 px-3 py-2.5 transition-colors ${
                  active ? 'bg-[#F1F4F9]' : 'hover:bg-[#F8FAFC]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectScene(idx)}
                  className="flex-1 text-left min-w-0"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-xs font-semibold truncate ${active ? 'text-[#192442]' : 'text-[#1F2937]'}`}>
                      {String(idx + 1).padStart(2, '0')}. {sc.headline || 'Untitled'}
                    </span>
                    <span className="text-[11px] font-mono-tabular text-[#64748B] shrink-0">
                      {b ? formatClock(b.start) : '00:00.0'}
                    </span>
                  </div>
                  <p className="text-xs text-[#64748B] truncate mt-0.5">{sc.caption || sc.narration}</p>
                  <p className="text-[11px] text-[#94A3B8] mt-1">
                    {sc.background} · {sc.duration.toFixed(1)}s · {sc.actors.length} cast
                  </p>
                </button>
                <div className="flex flex-col gap-0.5 shrink-0 opacity-70 group-hover:opacity-100">
                  <button
                    type="button"
                    onClick={() => onMoveScene(idx, -1)}
                    disabled={idx === 0}
                    aria-label={`Move scene ${idx + 1} up`}
                    className="p-0.5 text-[#64748B] hover:text-[#111827] disabled:opacity-25"
                  >
                    <ArrowUp className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onMoveScene(idx, 1)}
                    disabled={idx === activeEpisode.scenes.length - 1}
                    aria-label={`Move scene ${idx + 1} down`}
                    className="p-0.5 text-[#64748B] hover:text-[#111827] disabled:opacity-25"
                  >
                    <ArrowDown className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </aside>

      {/* CENTER PANEL: Live 9:16 Stage & Transport */}
      <main className="flex flex-col items-center justify-between p-5 lg:p-6 gap-4 min-w-0">
        <div className="w-full max-w-[540px] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <input
              type="text"
              aria-label="Episode title"
              value={activeEpisode.title}
              onChange={(e) => onUpdateEpisode({ title: e.target.value })}
              className="font-display text-lg font-bold text-[#111827] bg-transparent border-b border-transparent hover:border-[#CBD5E1] focus:border-[#192442] w-full truncate outline-none pb-0.5"
            />
            <p className="text-xs text-[#64748B]">
              1080×1920 vertical · 30 fps ·{' '}
              {voiceUrl
                ? 'Custom voiceover loaded'
                : voiceGenStatus
                ? voiceGenStatus
                : `${voicedScenesCount}/${activeEpisode.scenes.length} scenes voiced`}
            </p>
          </div>
          {!voiceUrl && (
            <button
              type="button"
              onClick={() => onGenerateEpisodeVoices(voicedScenesCount >= activeEpisode.scenes.length)}
              disabled={isGeneratingVoices || isExporting}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-xs font-semibold text-[#192442] whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <Mic className="w-3.5 h-3.5 text-[#C83E2B]" />
              {isGeneratingVoices
                ? 'Generating...'
                : voicedScenesCount >= activeEpisode.scenes.length
                ? 'Refresh Voices'
                : 'Generate Voices'}
            </button>
          )}
        </div>

        {/* Stage Canvas Frame */}
        <div className="relative flex items-center justify-center flex-1 w-full">
          <div className="rounded-xl overflow-hidden bg-[#192442] border border-[#CBD5E1] shadow-[0_14px_38px_-14px_rgba(25,36,66,0.35)]">
            <canvas
              ref={canvasRef}
              width={1080}
              height={1920}
              data-testid="cartoon-stage-canvas"
              className="block w-[270px] h-[480px] sm:w-[315px] sm:h-[560px] lg:w-[330px] lg:h-[586px]"
            />
          </div>
          {isExporting && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="bg-[#192442]/92 text-white px-5 py-3 rounded-lg text-center shadow-lg">
                <p className="text-sm font-semibold">Recording cartoon video...</p>
                <p className="text-xs text-[#FFD449] font-mono-tabular mt-1">
                  {Math.round(exportProgress * 100)}% complete
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Transport & Timeline Scrubber */}
        <div className="w-full max-w-[540px] bg-white border border-[#E2E6EC] rounded-lg px-4 py-3 space-y-2.5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onTogglePlay}
              disabled={isExporting || isGeneratingVoices}
              className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-md bg-[#192442] hover:bg-[#24345e] text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors disabled:opacity-50"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {isGeneratingVoices ? 'Voicing...' : isPlaying ? 'Pause' : 'Play'}
            </button>
            <button
              type="button"
              onClick={onRestart}
              aria-label="Restart episode"
              className="h-9 w-9 inline-flex items-center justify-center rounded-md border border-[#CBD5E1] text-[#334155] hover:bg-[#F1F5F9] shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>

            <div className="flex-1 min-w-0">
              <input
                type="range"
                aria-label="Timeline scrubber"
                min={0}
                max={Math.max(0.5, totalDuration)}
                step={0.05}
                value={Math.min(playhead, totalDuration)}
                onChange={(e) => onScrub(parseFloat(e.target.value))}
                className="w-full accent-[#C83E2B]"
              />
            </div>

            <span className="text-xs font-mono-tabular text-[#334155] whitespace-nowrap shrink-0">
              {formatClock(playhead)} / {formatClock(totalDuration)}
            </span>

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
              className="h-9 w-9 inline-flex items-center justify-center rounded-md border border-[#CBD5E1] text-[#334155] hover:bg-[#F1F5F9] shrink-0"
            >
              {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>
          </div>

          {/* Scene timeline segments */}
          <div className="flex items-center gap-1 h-4">
            {activeEpisode.scenes.map((sc, idx) => {
              const pct = (sc.duration / Math.max(0.5, totalDuration)) * 100;
              const isSelected = idx === selectedSceneIndex;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => onSelectScene(idx)}
                  style={{ width: `${Math.max(3, pct)}%` }}
                  title={`Scene ${idx + 1}: ${sc.headline} (${sc.duration.toFixed(1)}s)`}
                  aria-label={`Jump to scene ${idx + 1}`}
                  className={`h-full rounded-[3px] transition-colors ${
                    isSelected
                      ? 'bg-[#C83E2B]'
                      : 'bg-[#DCE2EA] hover:bg-[#94A3B8]'
                  }`}
                />
              );
            })}
          </div>
        </div>
      </main>

      {/* RIGHT PANEL: Scene Inspector, Cast, Audio */}
      <aside className="bg-white border-t lg:border-t-0 lg:border-l border-[#E2E6EC] p-4 overflow-y-auto lg:max-h-[calc(100vh-61px)] space-y-5">
        <div className="flex items-center justify-between border-b border-[#E2E6EC] pb-3">
          <div>
            <h2 className="text-sm font-bold text-[#111827]">
              Scene {selectedSceneIndex + 1} Inspector
            </h2>
            <p className="text-xs text-[#64748B]">Edit frame copy, props & cast</p>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onDuplicateScene(selectedSceneIndex)}
              aria-label="Duplicate scene"
              className="p-1.5 rounded text-[#475569] hover:bg-[#F1F5F9] hover:text-[#111827]"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onDeleteScene(selectedSceneIndex)}
              disabled={activeEpisode.scenes.length <= 1}
              aria-label="Delete scene"
              className="p-1.5 rounded text-[#475569] hover:bg-[#FEF2F2] hover:text-[#C83E2B] disabled:opacity-30"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Copy */}
        <section className="space-y-3">
          <div className="grid grid-cols-[1fr_92px] gap-2.5">
            <div>
              <label htmlFor="sc-headline" className="block text-xs font-medium text-[#475569] mb-1">
                Pop Headline
              </label>
              <input
                id="sc-headline"
                type="text"
                value={scene.headline}
                onChange={(e) => onUpdateScene(selectedSceneIndex, { headline: e.target.value })}
                className="w-full h-9 px-2.5 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-md"
              />
            </div>
            <div>
              <label htmlFor="sc-duration" className="block text-xs font-medium text-[#475569] mb-1">
                Duration (s)
              </label>
              <input
                id="sc-duration"
                type="number"
                min={0.8}
                max={15}
                step={0.1}
                value={scene.duration}
                onChange={(e) =>
                  onUpdateScene(selectedSceneIndex, {
                    duration: Math.max(0.8, Math.min(15, parseFloat(e.target.value) || 3)),
                  })
                }
                className="w-full h-9 px-2 text-sm font-mono-tabular bg-[#F8FAFC] border border-[#CBD5E1] rounded-md"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-[#64748B]">Headline color</span>
            <div className="flex items-center gap-1.5">
              {HEADLINE_SWATCHES.map((col) => (
                <button
                  key={col}
                  type="button"
                  onClick={() => onUpdateScene(selectedSceneIndex, { headlineColor: col })}
                  aria-label={`Set headline color ${col}`}
                  style={{ backgroundColor: col }}
                  className={`w-5 h-5 rounded border ${
                    scene.headlineColor === col ? 'border-[#192442] ring-2 ring-[#192442]/30' : 'border-[#CBD5E1]'
                  }`}
                />
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="sc-caption" className="block text-xs font-medium text-[#475569] mb-1">
              On-screen Caption
            </label>
            <textarea
              id="sc-caption"
              rows={2}
              value={scene.caption}
              onChange={(e) => onUpdateScene(selectedSceneIndex, { caption: e.target.value })}
              className="w-full p-2.5 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-md resize-none"
            />
          </div>

          <div>
            <label htmlFor="sc-narration" className="block text-xs font-medium text-[#475569] mb-1">
              Hindi Narration (Spoken Voice & SRT)
            </label>
            <textarea
              id="sc-narration"
              rows={2}
              value={scene.narration}
              onChange={(e) => onUpdateScene(selectedSceneIndex, { narration: e.target.value })}
              className="w-full p-2.5 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-md resize-none"
            />
          </div>

          <div className="grid grid-cols-[1fr_auto] gap-2 items-end">
            <div>
              <label htmlFor="sc-voice" className="block text-xs font-medium text-[#475569] mb-1">
                Voice Actor
              </label>
              <select
                id="sc-voice"
                value={scene.voiceName || pickVoiceForScene(scene).voice}
                onChange={(e) =>
                  onUpdateScene(selectedSceneIndex, {
                    voiceName: e.target.value as VoiceName,
                    voiceAssetUrl: undefined,
                  })
                }
                className="w-full h-9 px-2 text-xs bg-[#F8FAFC] border border-[#CBD5E1] rounded-md"
              >
                {VOICE_OPTIONS.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => onSpeakScene(selectedSceneIndex)}
              disabled={isGeneratingVoices}
              className="inline-flex items-center gap-1 h-9 px-3 text-xs font-semibold rounded-md border border-[#CBD5E1] text-[#192442] hover:bg-[#F1F5F9] disabled:opacity-40 whitespace-nowrap"
            >
              <Mic className="w-3.5 h-3.5 text-[#C83E2B]" />
              Speak
            </button>
          </div>
        </section>

        {/* Visuals */}
        <section className="space-y-3 border-t border-[#E2E6EC] pt-4">
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="sc-bg" className="block text-xs font-medium text-[#475569] mb-1">
                Background
              </label>
              <select
                id="sc-bg"
                value={scene.background}
                onChange={(e) =>
                  onUpdateScene(selectedSceneIndex, { background: e.target.value as BackgroundId })
                }
                className="w-full h-9 px-2 text-xs bg-[#F8FAFC] border border-[#CBD5E1] rounded-md"
              >
                {BACKGROUNDS.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="sc-prop" className="block text-xs font-medium text-[#475569] mb-1">
                Prop / FX
              </label>
              <select
                id="sc-prop"
                value={scene.prop}
                onChange={(e) =>
                  onUpdateScene(selectedSceneIndex, { prop: e.target.value as PropId })
                }
                className="w-full h-9 px-2 text-xs bg-[#F8FAFC] border border-[#CBD5E1] rounded-md"
              >
                {PROPS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-[1fr_auto] gap-2 items-end">
            <div>
              <label htmlFor="sc-sfx" className="block text-xs font-medium text-[#475569] mb-1">
                Scene Sound Effect
              </label>
              <select
                id="sc-sfx"
                value={scene.sfx}
                onChange={(e) =>
                  onUpdateScene(selectedSceneIndex, { sfx: e.target.value as SfxName })
                }
                className="w-full h-9 px-2 text-xs bg-[#F8FAFC] border border-[#CBD5E1] rounded-md"
              >
                {SFX_LIST.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => onPreviewSfx(scene.sfx)}
              disabled={scene.sfx === 'none'}
              className="h-9 px-3 text-xs font-medium rounded-md border border-[#CBD5E1] text-[#192442] hover:bg-[#F1F5F9] disabled:opacity-40 whitespace-nowrap"
            >
              Test
            </button>
          </div>

          {scene.background === 'blackboard' && (
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="sc-bt" className="block text-xs font-medium text-[#475569] mb-1">
                  Board Title
                </label>
                <input
                  id="sc-bt"
                  type="text"
                  value={scene.boardTitle || ''}
                  onChange={(e) => onUpdateScene(selectedSceneIndex, { boardTitle: e.target.value })}
                  className="w-full h-8 px-2 text-xs bg-[#F8FAFC] border border-[#CBD5E1] rounded-md"
                />
              </div>
              <div>
                <label htmlFor="sc-bs" className="block text-xs font-medium text-[#475569] mb-1">
                  Board Line 2
                </label>
                <input
                  id="sc-bs"
                  type="text"
                  value={scene.boardSubtitle || ''}
                  onChange={(e) => onUpdateScene(selectedSceneIndex, { boardSubtitle: e.target.value })}
                  className="w-full h-8 px-2 text-xs bg-[#F8FAFC] border border-[#CBD5E1] rounded-md"
                />
              </div>
            </div>
          )}
        </section>

        {/* Cast */}
        <section className="space-y-3 border-t border-[#E2E6EC] pt-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-[#475569]">
              Cast ({scene.actors.length}/3)
            </h3>
            <button
              type="button"
              onClick={addActor}
              disabled={scene.actors.length >= 3}
              className="text-xs font-semibold text-[#192442] hover:text-[#C83E2B] disabled:opacity-35 whitespace-nowrap"
            >
              + Add Character
            </button>
          </div>

          <div className="divide-y divide-[#EEF1F5]">
            {scene.actors.map((actor, aIdx) => (
              <div key={actor.id} className="py-3 space-y-2 first:pt-1">
                <div className="flex items-center justify-between gap-2">
                  <select
                    aria-label={`Character ${aIdx + 1} role`}
                    value={actor.role}
                    onChange={(e) => updateActor(actor.id, { role: e.target.value as CharacterRole })}
                    className="h-8 px-2 text-xs font-semibold bg-[#F8FAFC] border border-[#CBD5E1] rounded"
                  >
                    {ROLES.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                  <div className="flex items-center gap-2">
                    <label className="inline-flex items-center gap-1 text-xs text-[#475569]">
                      <input
                        type="checkbox"
                        checked={actor.speaking}
                        onChange={(e) => updateActor(actor.id, { speaking: e.target.checked })}
                        className="accent-[#C83E2B]"
                      />
                      Talk
                    </label>
                    <label className="inline-flex items-center gap-1 text-xs text-[#475569]">
                      <input
                        type="checkbox"
                        checked={actor.flip}
                        onChange={(e) => updateActor(actor.id, { flip: e.target.checked })}
                        className="accent-[#192442]"
                      />
                      Flip
                    </label>
                    {scene.actors.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeActor(actor.id)}
                        aria-label={`Remove ${actor.role}`}
                        className="text-[#94A3B8] hover:text-[#C83E2B]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <select
                    aria-label={`${actor.role} pose`}
                    value={actor.pose}
                    onChange={(e) => updateActor(actor.id, { pose: e.target.value as CharacterPose })}
                    className="h-8 px-2 text-xs bg-[#F8FAFC] border border-[#CBD5E1] rounded"
                  >
                    {POSES.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label={`${actor.role} mood`}
                    value={actor.mood}
                    onChange={(e) => updateActor(actor.id, { mood: e.target.value as CharacterMood })}
                    className="h-8 px-2 text-xs bg-[#F8FAFC] border border-[#CBD5E1] rounded"
                  >
                    {MOODS.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2 text-xs text-[#64748B]">
                  <span className="w-4">X</span>
                  <input
                    type="range"
                    aria-label={`${actor.role} horizontal position`}
                    min={44}
                    max={316}
                    value={actor.x}
                    onChange={(e) => updateActor(actor.id, { x: Number(e.target.value) })}
                    className="flex-1 accent-[#192442]"
                  />
                  <span className="w-7 text-right font-mono-tabular">{Math.round(actor.x)}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Global Episode Style & Audio */}
        <section className="space-y-3 border-t border-[#E2E6EC] pt-4">
          <h3 className="text-xs font-semibold text-[#475569]">Episode Audio & Style</h3>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="ep-caption" className="block text-xs text-[#64748B] mb-1">
                Caption Style
              </label>
              <select
                id="ep-caption"
                value={activeEpisode.captionStyle}
                onChange={(e) => onUpdateEpisode({ captionStyle: e.target.value as CaptionStyle })}
                className="w-full h-8 px-2 text-xs bg-[#F8FAFC] border border-[#CBD5E1] rounded"
              >
                <option value="paper">Paper Strip</option>
                <option value="card">Navy Card</option>
                <option value="minimal">Clean Outline</option>
              </select>
            </div>
            <div>
              <label htmlFor="ep-music" className="block text-xs text-[#64748B] mb-1">
                Music Score
              </label>
              <select
                id="ep-music"
                value={activeEpisode.musicStyle}
                onChange={(e) => onUpdateEpisode({ musicStyle: e.target.value as MusicStyle })}
                className="w-full h-8 px-2 text-xs bg-[#F8FAFC] border border-[#CBD5E1] rounded"
              >
                <option value="cheerful">Cheerful 114 BPM</option>
                <option value="match">Match Day 124 BPM</option>
                <option value="calm">Calm Story</option>
                <option value="off">No Music</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-[#64748B]">
            <span className="w-12">Voice</span>
            <input
              type="range"
              aria-label="Voice volume"
              min={0}
              max={1.2}
              step={0.05}
              value={activeEpisode.voiceVolume ?? 1}
              onChange={(e) => onUpdateEpisode({ voiceVolume: parseFloat(e.target.value) })}
              className="flex-1 accent-[#192442]"
            />
            <span className="w-8 text-right font-mono-tabular">
              {Math.round((activeEpisode.voiceVolume ?? 1) * 100)}%
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs text-[#64748B]">
            <span className="w-12">Music</span>
            <input
              type="range"
              aria-label="Music volume"
              min={0}
              max={1}
              step={0.05}
              value={activeEpisode.musicVolume}
              onChange={(e) => onUpdateEpisode({ musicVolume: parseFloat(e.target.value) })}
              className="flex-1 accent-[#192442]"
            />
            <span className="w-8 text-right font-mono-tabular">
              {Math.round(activeEpisode.musicVolume * 100)}%
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs text-[#64748B]">
            <span className="w-12">SFX</span>
            <input
              type="range"
              aria-label="SFX volume"
              min={0}
              max={1}
              step={0.05}
              value={activeEpisode.sfxVolume}
              onChange={(e) => onUpdateEpisode({ sfxVolume: parseFloat(e.target.value) })}
              className="flex-1 accent-[#C83E2B]"
            />
            <span className="w-8 text-right font-mono-tabular">
              {Math.round(activeEpisode.sfxVolume * 100)}%
            </span>
          </div>
        </section>
      </aside>
    </div>
  );
};
