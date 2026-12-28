import {
  ActiveSceneState,
  BackgroundId,
  CartoonEpisode,
  CartoonScene,
  PropId,
  SfxName,
  WordTiming,
} from './types';

export function formatSrtTime(seconds: number): string {
  const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  const totalMs = Math.round(safe * 1000);
  const h = Math.floor(totalMs / 3600000);
  const m = Math.floor((totalMs % 3600000) / 60000);
  const s = Math.floor((totalMs % 60000) / 1000);
  const ms = totalMs % 1000;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(
    2,
    '0'
  )},${String(ms).padStart(3, '0')}`;
}

export function formatClock(seconds: number): string {
  const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  const m = Math.floor(safe / 60);
  const s = Math.floor(safe % 60);
  const tenths = Math.floor((safe * 10) % 10);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${tenths}`;
}

export function getEpisodeDuration(episode: CartoonEpisode): number {
  return episode.scenes.reduce((sum, s) => sum + Math.max(0.5, s.duration), 0);
}

export function getSceneBounds(episode: CartoonEpisode): Array<{ start: number; end: number }> {
  let cursor = 0;
  return episode.scenes.map((scene) => {
    const start = cursor;
    const dur = Math.max(0.5, scene.duration);
    cursor += dur;
    return { start, end: cursor };
  });
}

export function countVisualWeight(word: string): number {
  // Count base characters without combining Devanagari matras for fairer pacing
  const stripped = word.replace(/[\u0900-\u0903\u093A-\u094F\u0951-\u0957\u0962\u0963]/g, '');
  return Math.max(2, stripped.length);
}

export function buildWordTimings(episode: CartoonEpisode): WordTiming[] {
  const timings: WordTiming[] = [];
  const bounds = getSceneBounds(episode);

  episode.scenes.forEach((scene, idx) => {
    const { start, end } = bounds[idx];
    const sourceText = (scene.narration || scene.caption || '').replace(/\|/g, ' ').trim();
    if (!sourceText) return;
    const words = sourceText.split(/\s+/).filter(Boolean);
    if (words.length === 0) return;

    const usable = Math.max(0.2, end - start - 0.14);
    const weights = words.map(countVisualWeight);
    const totalWeight = weights.reduce((a, b) => a + b, 0);
    let cursor = start;

    for (let i = 0; i < words.length; i++) {
      const dur = (weights[i] / totalWeight) * usable;
      timings.push({
        start: Number(cursor.toFixed(4)),
        duration: Number(dur.toFixed(4)),
        word: words[i],
      });
      cursor += dur;
    }
  });

  return timings;
}

export function getSpeakingEnergy(
  globalTime: number,
  wordTimings: WordTiming[],
  hasSpeakingActor: boolean
): number {
  if (!hasSpeakingActor) return 0;
  // Binary search for current word
  let lo = 0;
  let hi = wordTimings.length - 1;
  let found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (wordTimings[mid].start <= globalTime) {
      found = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  if (found < 0) return 0;
  const w = wordTimings[found];
  const dt = globalTime - w.start;
  if (dt < 0 || dt > w.duration) return 0;
  const env = Math.sin((dt / Math.max(0.05, w.duration)) * Math.PI);
  return Math.max(0.18, Math.min(1, env * (0.65 + 0.35 * Math.pow(Math.sin(globalTime * 24), 2))));
}

export function resolveActiveScene(
  episode: CartoonEpisode,
  globalTime: number,
  wordTimings: WordTiming[]
): ActiveSceneState {
  const total = Math.max(0.5, getEpisodeDuration(episode));
  const clamped = Math.max(0, Math.min(total - 0.001, globalTime));
  const bounds = getSceneBounds(episode);

  let index = 0;
  for (let i = 0; i < bounds.length; i++) {
    if (clamped >= bounds[i].start && clamped < bounds[i].end) {
      index = i;
      break;
    }
    if (i === bounds.length - 1) index = i;
  }

  const scene = episode.scenes[index];
  const { start, end } = bounds[index];
  const localTime = Math.max(0, clamped - start);
  const progress = Math.max(0, Math.min(1, localTime / Math.max(0.1, end - start)));
  const hasSpeaker = scene.actors.some((a) => a.speaking);

  return {
    scene,
    index,
    localTime,
    progress,
    globalTime: clamped,
    startTime: start,
    endTime: end,
    speakingEnergy: getSpeakingEnergy(clamped, wordTimings, hasSpeaker),
  };
}

export function exportSrt(episode: CartoonEpisode, useDevanagari = true): string {
  const bounds = getSceneBounds(episode);
  const blocks: string[] = [];

  episode.scenes.forEach((scene, i) => {
    const raw = (useDevanagari ? scene.narration || scene.caption : scene.caption || scene.narration)
      .replace(/\|/g, ' ')
      .trim();
    if (!raw) return;

    let body = raw;
    if (body.length > 36 && body.includes(' ')) {
      const mid = Math.floor(body.length / 2);
      const spaces = [...body].reduce<number[]>((acc, ch, idx) => {
        if (ch === ' ') acc.push(idx);
        return acc;
      }, []);
      const cut = spaces.reduce((best, pos) =>
        Math.abs(pos - mid) < Math.abs(best - mid) ? pos : best
      );
      body = `${body.slice(0, cut)}\n${body.slice(cut + 1)}`;
    }

    const { start, end } = bounds[i];
    blocks.push(`${blocks.length + 1}\n${formatSrtTime(start)} --> ${formatSrtTime(end)}\n${body}`);
  });

  return blocks.join('\n\n') + '\n';
}

export function estimateLineDuration(text: string, tempo = 1.0): number {
  const words = text.replace(/\|/g, ' ').trim().split(/\s+/).filter(Boolean);
  const base = Math.max(1.8, words.length * 0.42 + 0.55);
  return Number(Math.max(1.4, Math.min(8, base / Math.max(0.7, Math.min(1.5, tempo)))).toFixed(1));
}

function guessSceneVisuals(line: string, idx: number): {
  background: BackgroundId;
  prop: PropId;
  sfx: SfxName;
  headline: string;
} {
  const lower = line.toLowerCase();
  if (/cricket|ball|bat|over|out|run|गेंद|बल्ला|आउट|रन|छक्का|चौका/.test(lower)) {
    return { background: 'match', prop: 'cricket-ball', sfx: 'drum', headline: 'CRICKET TIME!' };
  }
  if (/tiffin|paratha|roti|टिफिन|पराठा|डब्बा/.test(lower)) {
    return { background: 'kitchen', prop: 'tiffin', sfx: 'boing', headline: 'TIFFIN?' };
  }
  if (/school|gate|guard|स्कूल|गेट|चौकीदार/.test(lower)) {
    return { background: 'gate', prop: 'clock', sfx: 'knock', headline: 'SCHOOL GATE!' };
  }
  if (/maths|class|homework|board|मैथ्स|गणित|कॉपी|क्लास|सवाल/.test(lower)) {
    return { background: 'blackboard', prop: 'notebook', sfx: 'click', headline: 'MATHS!' };
  }
  if (/boss|office|table|बॉस|ऑफिस|चिट्ठी/.test(lower)) {
    return { background: 'office', prop: 'envelope', sfx: 'whoosh', headline: 'OFFICE!' };
  }
  if (/phone|call|फ़ोन|फोन|कॉल/.test(lower)) {
    return { background: 'room', prop: 'phone', sfx: 'ring', headline: 'RING! RING!' };
  }
  if (/santa|gift|christmas|गिफ्ट|क्रिसमस/.test(lower)) {
    return { background: 'night', prop: 'gift', sfx: 'shimmer', headline: 'SURPRISE!' };
  }
  if (/genius|win|jeet|जीनियस|जीत|वाइड/.test(lower)) {
    return { background: 'burst', prop: 'confetti', sfx: 'shimmer', headline: 'BOOM!' };
  }
  const bgs: BackgroundId[] = ['door', 'room', 'field', 'road', 'room', 'blackboard'];
  const words = line.replace(/\|/g, ' ').replace(/[।?!,."“”]/g, '').trim().split(/\s+/);
  const shortHead = words.slice(0, 2).join(' ').toUpperCase() || `SCENE ${idx + 1}`;
  return {
    background: bgs[idx % bgs.length],
    prop: idx % 3 === 0 ? 'clock' : 'none',
    sfx: idx === 0 ? 'bell' : idx % 2 === 0 ? 'boing' : 'whoosh',
    headline: shortHead.slice(0, 18),
  };
}

export function parseScriptToScenes(
  hindiScript: string,
  hinglishScript: string,
  tempo = 1.1
): CartoonScene[] {
  const hiLines = hindiScript
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const enLines = hinglishScript
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const count = Math.max(hiLines.length, enLines.length);
  if (count === 0) return [];

  const scenes: CartoonScene[] = [];
  for (let i = 0; i < count; i++) {
    const narration = (hiLines[i] || enLines[i] || '').trim();
    const caption = (enLines[i] || hiLines[i] || '').replace(/\|/g, ' ').trim();
    const vis = guessSceneVisuals(`${narration} ${caption}`, i);
    const hasTeacher = /ma'am|mam|मैम|टीचर|मम्मी|mummy/i.test(`${narration} ${caption}`);
    const hasDad = /papa|पापा/i.test(`${narration} ${caption}`);
    const hasGolu = /golu|गोलू/i.test(`${narration} ${caption}`);
    const hasMeena = /meena|मीना/i.test(`${narration} ${caption}`);
    const hasChinta = /chinta|चिंता/i.test(`${narration} ${caption}`);
    const hasDidi = /didi|दीदी/i.test(`${narration} ${caption}`);
    const hasGuard = /guard|चौकीदार|uncle|अंकल/i.test(`${narration} ${caption}`);
    const hasBoss = /boss|बॉस/i.test(`${narration} ${caption}`);

    const actors: CartoonScene['actors'] = [
      {
        id: `sc-${i}-a1`,
        role: 'chintu',
        x: 100,
        y: 452,
        scale: 1.0,
        pose: i % 3 === 0 ? 'point' : i % 3 === 1 ? 'wave' : 'ask',
        mood: /late|लेट|shock|अरे/.test(`${narration} ${caption}`) ? 'shock' : 'smile',
        flip: false,
        speaking: i % 2 === 0,
      },
    ];

    const secondRole = hasTeacher
      ? 'teacher'
      : hasDad
      ? 'dad'
      : hasChinta
      ? 'chinta'
      : hasGolu
      ? 'golu'
      : hasMeena
      ? 'meena'
      : hasDidi
      ? 'didi'
      : hasGuard
      ? 'guard'
      : hasBoss
      ? 'boss'
      : null;

    if (secondRole) {
      actors.push({
        id: `sc-${i}-a2`,
        role: secondRole,
        x: 262,
        y: 452,
        scale: secondRole === 'dad' || secondRole === 'teacher' || secondRole === 'boss' ? 1.14 : 1.02,
        pose: secondRole === 'teacher' ? 'point' : 'ask',
        mood: secondRole === 'teacher' || secondRole === 'boss' ? 'angry' : 'smile',
        flip: true,
        speaking: i % 2 === 1,
      });
    } else {
      actors[0].x = 180;
      actors[0].scale = 1.16;
    }

    scenes.push({
      id: `scene-gen-${Date.now()}-${i}`,
      duration: estimateLineDuration(narration, tempo),
      background: vis.background,
      headline: vis.headline,
      headlineColor: i % 2 === 0 ? '#ffd449' : '#ff7057',
      caption: caption.slice(0, 84),
      narration: narration.replace(/\|/g, ' '),
      prop: vis.prop,
      sfx: vis.sfx,
      actors,
    });
  }

  return scenes;
}

export function slugifyTitle(title: string): string {
  const cleaned = title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
  return cleaned || 'chintu-story';
}
