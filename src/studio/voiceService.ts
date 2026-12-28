import {
  BackgroundId,
  CartoonEpisode,
  CartoonScene,
  CharacterMood,
  CharacterPose,
  CharacterRole,
  MusicStyle,
  PropId,
  SfxName,
  VoiceName,
} from './types';
import { estimateLineDuration, slugifyTitle } from './scriptParser';

export const VOICE_OPTIONS: Array<{ id: VoiceName; label: string; hint: string }> = [
  { id: 'Puck', label: 'Chintu / Kid (Puck)', hint: 'Playful boy & energetic narrator' },
  { id: 'Kore', label: 'Ma\'am / Mummy (Kore)', hint: 'Expressive mother or teacher' },
  { id: 'Charon', label: 'Papa / Uncle (Charon)', hint: 'Warm deep father or doctor' },
  { id: 'Zephyr', label: 'Meena / Didi (Zephyr)', hint: 'Bright lively girl voice' },
  { id: 'Fenrir', label: 'Boss / Guard (Fenrir)', hint: 'Gruff comic authority voice' },
];

const VALID_ROLES = new Set<CharacterRole>([
  'chintu', 'chinta', 'meena', 'golu', 'didi', 'dad', 'mom', 'teacher', 'guard', 'boss', 'uncle',
]);
const VALID_POSES = new Set<CharacterPose>([
  'down', 'wave', 'point', 'ask', 'hero', 'laugh', 'think', 'knock', 'run', 'wide',
]);
const VALID_MOODS = new Set<CharacterMood>([
  'smile', 'angry', 'shock', 'sad', 'laugh', 'tired',
]);
const VALID_BACKGROUNDS = new Set<BackgroundId>([
  'room', 'door', 'blackboard', 'field', 'road', 'gate', 'kitchen', 'office', 'night', 'match', 'building', 'burst',
]);
const VALID_PROPS = new Set<PropId>([
  'none', 'clock', 'tiffin', 'ball', 'cricket-ball', 'bat', 'wicket', 'phone', 'gift',
  'notebook', 'envelope', 'school-sign', 'trophy', 'halo', 'confetti', 'caps', 'bicycle', 'scoreboard', 'medal',
]);
const VALID_SFX = new Set<SfxName>([
  'none', 'boing', 'whoosh', 'shimmer', 'click', 'drum', 'bell', 'ring', 'knock',
]);

export function pickVoiceForScene(scene: CartoonScene): { voice: VoiceName; style: string } {
  if (scene.voiceName) {
    const opt = VOICE_OPTIONS.find((v) => v.id === scene.voiceName);
    return {
      voice: scene.voiceName,
      style: opt ? `${opt.hint}, expressive Hindi cartoon voice` : 'Expressive Hindi cartoon voice',
    };
  }

  const speaker = scene.actors.find((a) => a.speaking) || scene.actors[0];
  const role = speaker?.role || 'chintu';

  switch (role) {
    case 'teacher':
    case 'mom':
      return { voice: 'Kore', style: 'Expressive, dramatic Hindi cartoon mother or teacher' };
    case 'meena':
    case 'didi':
    case 'chinta':
      return { voice: 'Zephyr', style: 'Bright, expressive Hindi cartoon girl' };
    case 'dad':
    case 'uncle':
      return { voice: 'Charon', style: 'Warm, comedic Hindi cartoon dad or uncle' };
    case 'guard':
    case 'boss':
      return { voice: 'Fenrir', style: 'Gruff, dramatic Hindi cartoon guard or boss' };
    default:
      return { voice: 'Puck', style: 'Playful, energetic Hindi cartoon boy storyteller' };
  }
}

export function hashVoiceKey(scene: CartoonScene): string {
  const { voice } = pickVoiceForScene(scene);
  const text = (scene.narration || scene.caption || '').trim();
  let h = 2166136261;
  const raw = `${voice}::${text}`;
  for (let i = 0; i < raw.length; i++) {
    h ^= raw.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `${scene.id}:${voice}:${(h >>> 0).toString(16)}`;
}

// Lightweight IndexedDB cache so synthesized WAV clips persist across browser reloads
const DB_NAME = 'chintu_voice_cache_v1';
const STORE_NAME = 'clips';

function openVoiceDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
  });
}

async function idbGetClip(key: string): Promise<ArrayBuffer | null> {
  const db = await openVoiceDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(key);
      req.onsuccess = () => resolve((req.result as ArrayBuffer | undefined) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbPutClip(key: string, buf: ArrayBuffer): Promise<void> {
  const db = await openVoiceDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(buf, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

function base64ToArrayBuffer(b64: string): ArrayBuffer {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes.buffer;
}

async function decodeAudioBytes(buf: ArrayBuffer, ctx?: AudioContext): Promise<AudioBuffer> {
  if (ctx) {
    return await ctx.decodeAudioData(buf.slice(0));
  }
  const OfflineCtx =
    window.OfflineAudioContext ||
    (window as unknown as { webkitOfflineAudioContext: typeof OfflineAudioContext })
      .webkitOfflineAudioContext;
  const offline = new OfflineCtx(1, 1, 24000);
  return await offline.decodeAudioData(buf.slice(0));
}

export async function loadCachedVoiceBuffer(
  scene: CartoonScene,
  ctx?: AudioContext
): Promise<AudioBuffer | null> {
  const key = hashVoiceKey(scene);
  const cachedBytes = await idbGetClip(key);
  if (cachedBytes) {
    try {
      return await decodeAudioBytes(cachedBytes, ctx);
    } catch {
      // fall through to static asset if corrupt
    }
  }

  if (scene.voiceAssetUrl) {
    try {
      const res = await fetch(scene.voiceAssetUrl);
      if (res.ok) {
        const arr = await res.arrayBuffer();
        const decoded = await decodeAudioBytes(arr, ctx);
        await idbPutClip(key, arr);
        return decoded;
      }
    } catch {
      // ignore missing asset
    }
  }

  return null;
}

export async function synthesizeSceneVoice(
  scene: CartoonScene,
  ctx?: AudioContext,
  forceRefresh = false
): Promise<{ buffer: AudioBuffer; duration: number; voice: VoiceName }> {
  const { voice, style } = pickVoiceForScene(scene);
  const key = hashVoiceKey(scene);

  if (!forceRefresh) {
    const existing = await loadCachedVoiceBuffer(scene, ctx);
    if (existing) {
      return { buffer: existing, duration: existing.duration, voice };
    }
  }

  const text = (scene.narration || scene.caption || '').replace(/\|/g, ' ').trim();
  if (!text) {
    throw new Error('Scene has no narration text to speak.');
  }

  const res = await fetch('/api/voice/synthesize', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text,
      voice,
      style,
      language: 'hi-IN',
    }),
  });

  const payload = (await res.json().catch(() => ({}))) as {
    audioBase64?: string;
    error?: string;
  };
  if (!res.ok || !payload.audioBase64) {
    throw new Error(payload.error || 'Voice generation failed.');
  }

  const rawBuffer = base64ToArrayBuffer(payload.audioBase64);
  const decoded = await decodeAudioBytes(rawBuffer, ctx);
  await idbPutClip(key, rawBuffer);
  return { buffer: decoded, duration: decoded.duration, voice };
}

export async function generateEpisodeFromTopic(
  topic: string,
  sceneCount = 5,
  language: 'hinglish' | 'hi' = 'hinglish'
): Promise<CartoonEpisode> {
  const res = await fetch('/api/episode/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ topic, sceneCount, language }),
  });

  const data = (await res.json().catch(() => ({}))) as {
    title?: string;
    musicStyle?: string;
    scenes?: Array<{
      headline?: string;
      caption?: string;
      narration?: string;
      background?: string;
      prop?: string;
      sfx?: string;
      actors?: Array<{
        role?: string;
        pose?: string;
        mood?: string;
        speaking?: boolean;
      }>;
    }>;
    error?: string;
  };

  if (!res.ok || !Array.isArray(data.scenes) || data.scenes.length === 0) {
    throw new Error(data.error || 'Could not generate cartoon story.');
  }

  const title = (data.title || topic).trim().slice(0, 64);
  const musicStyle: MusicStyle =
    data.musicStyle === 'match' || data.musicStyle === 'calm' ? data.musicStyle : 'cheerful';

  const now = Date.now();
  const scenes: CartoonScene[] = data.scenes.slice(0, 10).map((sc, idx) => {
    const rawActors = Array.isArray(sc.actors) && sc.actors.length > 0
      ? sc.actors.slice(0, 3)
      : [{ role: 'chintu', pose: 'wave', mood: 'smile', speaking: true }];

    const actors = rawActors.map((a, aIdx) => {
      const role = VALID_ROLES.has(a.role as CharacterRole) ? (a.role as CharacterRole) : 'chintu';
      const pose = VALID_POSES.has(a.pose as CharacterPose) ? (a.pose as CharacterPose) : 'wave';
      const mood = VALID_MOODS.has(a.mood as CharacterMood) ? (a.mood as CharacterMood) : 'smile';
      const x =
        rawActors.length === 1
          ? 180
          : rawActors.length === 2
          ? aIdx === 0
            ? 100
            : 264
          : aIdx === 0
          ? 76
          : aIdx === 1
          ? 180
          : 284;
      const scale = role === 'dad' || role === 'teacher' || role === 'boss' || role === 'mom' ? 1.12 : 1.0;

      return {
        id: `ai-${now}-${idx}-${aIdx}`,
        role,
        x,
        y: 452,
        scale,
        pose,
        mood,
        flip: aIdx > 0,
        speaking: Boolean(a.speaking) || (rawActors.length === 1 && aIdx === 0),
      };
    });

    const narration = (sc.narration || sc.caption || '').trim();
    const caption = (sc.caption || narration).trim().slice(0, 92);
    const sceneObj: CartoonScene = {
      id: `ai-sc-${now}-${idx}`,
      duration: estimateLineDuration(narration, 1.05),
      background: VALID_BACKGROUNDS.has(sc.background as BackgroundId)
        ? (sc.background as BackgroundId)
        : 'room',
      headline: (sc.headline || `SCENE ${idx + 1}`).toUpperCase().slice(0, 22),
      headlineColor: idx % 2 === 0 ? '#ffd449' : '#ff6e5b',
      caption,
      narration,
      prop: VALID_PROPS.has(sc.prop as PropId) ? (sc.prop as PropId) : 'none',
      sfx: VALID_SFX.has(sc.sfx as SfxName) ? (sc.sfx as SfxName) : idx === 0 ? 'bell' : 'boing',
      actors,
    };

    sceneObj.voiceName = pickVoiceForScene(sceneObj).voice;
    return sceneObj;
  });

  return {
    id: `ep-ai-${now}`,
    title,
    slug: slugifyTitle(title),
    language,
    captionStyle: 'paper',
    musicStyle,
    musicVolume: 0.32,
    sfxVolume: 0.65,
    voiceVolume: 1,
    voiceTempo: 1.08,
    bpm: musicStyle === 'match' ? 124 : 114,
    scenes,
    updatedAt: new Date().toISOString().slice(0, 10),
  };
}
