import { CartoonEpisode } from './types';
import { drawActor, NAVY, PAPER, GOLD, RED, renderCartoonFrame } from './renderer';
import { buildWordTimings, getSceneBounds } from './scriptParser';

function drawRays(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  count: number,
  radius: number,
  color: string,
  alpha: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    ctx.save();
    ctx.rotate((i * 2 * Math.PI) / count);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo((-radius * 1.45) / count, -radius);
    ctx.lineTo((radius * 1.45) / count, -radius);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  rot = 0
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((rot * Math.PI) / 180);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function renderChannelAvatar(ctx: CanvasRenderingContext2D, size = 1000) {
  ctx.save();
  ctx.clearRect(0, 0, size, size);
  const s = size / 1000;
  ctx.scale(s, s);

  const bg = ctx.createLinearGradient(0, 0, 0, 1000);
  bg.addColorStop(0, '#ffed69');
  bg.addColorStop(0.55, '#ffbd1d');
  bg.addColorStop(1, '#ff7522');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1000, 1000);

  drawRays(ctx, 500, 510, 16, 980, '#fff3a4', 0.38);

  // Outer rings
  ctx.beginPath();
  ctx.arc(500, 500, 470, 0, Math.PI * 2);
  ctx.strokeStyle = NAVY;
  ctx.lineWidth = 48;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(500, 500, 438, 0, Math.PI * 2);
  ctx.strokeStyle = PAPER;
  ctx.lineWidth = 14;
  ctx.stroke();

  // Mascot Chintu
  ctx.save();
  ctx.translate(485, 895);
  ctx.rotate((-5 * Math.PI) / 180);
  drawActor(
    ctx,
    {
      id: 'avatar-chintu',
      role: 'chintu',
      x: 0,
      y: 0,
      scale: 4.5,
      pose: 'wave',
      mood: 'smile',
      flip: false,
      speaking: false,
    },
    0.8,
    0
  );
  ctx.restore();

  drawStar(ctx, 810, 236, 40, PAPER, 14);
  drawStar(ctx, 160, 390, 28, PAPER, -10);
  drawStar(ctx, 770, 770, 24, PAPER, 22);
  ctx.restore();
}

export function renderChannelBanner(
  ctx: CanvasRenderingContext2D,
  title: string,
  tagline: string,
  width = 1280,
  height = 720
) {
  ctx.save();
  ctx.clearRect(0, 0, width, height);
  const s = width / 2560;
  ctx.scale(s, s);
  const logicalH = height / s;

  const bg = ctx.createLinearGradient(0, 0, 0, logicalH);
  bg.addColorStop(0, '#ff883d');
  bg.addColorStop(0.35, '#ffd632');
  bg.addColorStop(0.7, '#ffed8e');
  bg.addColorStop(1, '#ffab26');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 2560, logicalH);

  drawRays(ctx, 1280, logicalH * 0.5, 24, 1980, '#fff6b0', 0.36);

  // Clouds
  const clouds: Array<[number, number, number]> = [
    [520, 350, 1],
    [1980, 260, 1.3],
    [1290, 170, 0.8],
    [1640, 1090, 1.1],
    [820, 1010, 0.68],
  ];
  for (const [cx, cy, ck] of clouds) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(ck, ck);
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = PAPER;
    ctx.beginPath();
    ctx.arc(-110, 0, 55, 0, Math.PI * 2);
    ctx.arc(-48, -32, 75, 0, Math.PI * 2);
    ctx.arc(43, -12, 62, 0, Math.PI * 2);
    ctx.arc(120, 10, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Stylized buildings on edges
  const houses: Array<[number, number, string]> = [
    [-20, 620, '#438bbe'],
    [220, 820, '#51c3bb'],
    [2060, 820, '#fa8864'],
    [2320, 600, '#f47259'],
  ];
  for (const [hx, hy, col] of houses) {
    ctx.fillStyle = col;
    ctx.strokeStyle = NAVY;
    ctx.lineWidth = 8;
    ctx.fillRect(hx, hy, 280, logicalH - hy + 40);
    ctx.strokeRect(hx, hy, 280, logicalH - hy + 40);
    for (let row = 0; row < 4; row++) {
      for (let colIdx = 0; colIdx < 2; colIdx++) {
        ctx.fillStyle = '#287897';
        ctx.strokeStyle = PAPER;
        ctx.lineWidth = 8;
        ctx.fillRect(hx + 38 + colIdx * 130, hy + 52 + row * 170, 74, 104);
        ctx.strokeRect(hx + 38 + colIdx * 130, hy + 52 + row * 170, 74, 104);
      }
    }
  }

  // Chintu & Meena flanking title
  drawActor(
    ctx,
    {
      id: 'b-chintu',
      role: 'chintu',
      x: 680,
      y: 1120,
      scale: 2.9,
      pose: 'wave',
      mood: 'laugh',
      flip: true,
      speaking: false,
    },
    0.4,
    0
  );
  drawActor(
    ctx,
    {
      id: 'b-meena',
      role: 'meena',
      x: 1880,
      y: 1120,
      scale: 2.8,
      pose: 'wave',
      mood: 'smile',
      flip: false,
      speaking: false,
    },
    1.1,
    0
  );

  // Main channel title
  ctx.save();
  ctx.translate(1280, 650);
  ctx.rotate((-2.5 * Math.PI) / 180);
  ctx.font = '900 185px "Noto Serif Devanagari", "Bricolage Grotesque", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = NAVY;
  ctx.lineWidth = 42;
  ctx.strokeText(title, 0, 14);
  ctx.strokeStyle = PAPER;
  ctx.lineWidth = 28;
  ctx.strokeText(title, 0, 0);
  ctx.fillStyle = RED;
  ctx.fillText(title, 0, 0);
  ctx.restore();

  // Tagline ribbon
  ctx.save();
  ctx.translate(1280, 860);
  ctx.rotate((-1.5 * Math.PI) / 180);
  ctx.fillStyle = NAVY;
  ctx.strokeStyle = PAPER;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(-360, -48, 720, 96, 22);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.font = '700 44px "Noto Sans Devanagari", "DM Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(tagline, 0, 2);
  ctx.restore();

  drawStar(ctx, 510, 420, 32, RED, -14);
  drawStar(ctx, 2050, 440, 34, RED, 18);
  drawStar(ctx, 1020, 1210, 28, PAPER, 12);
  drawStar(ctx, 1520, 1240, 26, PAPER, -12);
  ctx.restore();
}

export function renderContactSheet(canvas: HTMLCanvasElement, episode: CartoonEpisode) {
  const cols = Math.min(5, Math.max(1, episode.scenes.length));
  const rows = Math.ceil(episode.scenes.length / cols);
  const cellW = 198;
  const cellH = 352;
  canvas.width = cols * cellW;
  canvas.height = rows * cellH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = NAVY;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const off = document.createElement('canvas');
  off.width = 360;
  off.height = 640;
  const offCtx = off.getContext('2d');
  if (!offCtx) return;

  const timings = buildWordTimings(episode);
  const bounds = getSceneBounds(episode);

  episode.scenes.forEach((scene, i) => {
    const { start, end } = bounds[i];
    const mid = start + (end - start) * 0.45;
    renderCartoonFrame(
      offCtx,
      episode,
      {
        scene,
        index: i,
        localTime: mid - start,
        progress: 0.45,
        globalTime: mid,
        startTime: start,
        endTime: end,
        speakingEnergy: timings.length > 0 ? 0.6 : 0,
      },
      false
    );
    const col = i % cols;
    const row = Math.floor(i / cols);
    ctx.drawImage(off, col * cellW + 3, row * cellH + 3, cellW - 6, cellH - 6);
  });
}
