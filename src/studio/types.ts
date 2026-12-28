export type CharacterRole =
  | 'chintu'
  | 'chinta'
  | 'meena'
  | 'golu'
  | 'didi'
  | 'dad'
  | 'mom'
  | 'teacher'
  | 'guard'
  | 'boss'
  | 'uncle';

export type CharacterPose =
  | 'down'
  | 'wave'
  | 'point'
  | 'ask'
  | 'hero'
  | 'laugh'
  | 'think'
  | 'knock'
  | 'run'
  | 'wide';

export type CharacterMood = 'smile' | 'angry' | 'shock' | 'sad' | 'laugh' | 'tired';

export type BackgroundId =
  | 'room'
  | 'door'
  | 'blackboard'
  | 'field'
  | 'road'
  | 'gate'
  | 'kitchen'
  | 'office'
  | 'night'
  | 'match'
  | 'building'
  | 'burst';

export type PropId =
  | 'none'
  | 'clock'
  | 'tiffin'
  | 'ball'
  | 'cricket-ball'
  | 'bat'
  | 'wicket'
  | 'phone'
  | 'gift'
  | 'notebook'
  | 'envelope'
  | 'school-sign'
  | 'trophy'
  | 'halo'
  | 'confetti'
  | 'caps'
  | 'bicycle'
  | 'scoreboard'
  | 'medal';

export type SfxName =
  | 'none'
  | 'boing'
  | 'whoosh'
  | 'shimmer'
  | 'click'
  | 'drum'
  | 'bell'
  | 'ring'
  | 'knock';

export type MusicStyle = 'cheerful' | 'match' | 'calm' | 'off';

export type CaptionStyle = 'paper' | 'card' | 'minimal';

export type VoiceName = 'Puck' | 'Kore' | 'Charon' | 'Zephyr' | 'Fenrir';

export interface SceneActor {
  id: string;
  role: CharacterRole;
  x: number; // 0..360 logical canvas units
  y: number; // baseline ~450
  scale: number; // 0.6..1.5
  pose: CharacterPose;
  mood: CharacterMood;
  flip: boolean;
  speaking: boolean;
}

export interface CartoonScene {
  id: string;
  duration: number; // seconds
  background: BackgroundId;
  headline: string;
  headlineColor: string;
  caption: string; // On-screen subtitle (Hinglish or Hindi)
  narration: string; // Hindi Devanagari narration for TTS/SRT
  boardTitle?: string;
  boardSubtitle?: string;
  tagText?: string;
  prop: PropId;
  sfx: SfxName;
  accentWordIndex?: number;
  voiceName?: VoiceName;
  voiceAssetUrl?: string;
  actors: SceneActor[];
}

export interface CartoonEpisode {
  id: string;
  title: string;
  slug: string;
  language: 'hi' | 'hinglish';
  captionStyle: CaptionStyle;
  musicStyle: MusicStyle;
  musicVolume: number; // 0..1
  sfxVolume: number; // 0..1
  voiceVolume?: number; // 0..1
  voiceTempo: number; // 0.8..1.4
  bpm: number;
  scenes: CartoonScene[];
  updatedAt: string;
}

export interface WordTiming {
  start: number;
  duration: number;
  word: string;
}

export interface ActiveSceneState {
  scene: CartoonScene;
  index: number;
  localTime: number;
  progress: number;
  globalTime: number;
  startTime: number;
  endTime: number;
  speakingEnergy: number;
}

export interface AuditFileEntry {
  filename: string;
  originalName: string;
  category: 'core' | 'cartoon' | 'voice' | 'music' | 'data';
  role: string;
  status: 'ok' | 'warning' | 'issue';
  notes: string;
}

export interface AuditIssue {
  id: string;
  severity: 'high' | 'medium' | 'low';
  title: string;
  files: string[];
  impact: string;
  fix: string;
}

export type AppView = 'studio' | 'script' | 'art' | 'audit' | 'setup' | 'rally';
