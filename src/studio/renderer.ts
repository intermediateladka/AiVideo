import {
  ActiveSceneState,
  BackgroundId,
  CaptionStyle,
  CartoonEpisode,
  CharacterRole,
  PropId,
  SceneActor,
} from './types';

export const STAGE_W = 360;
export const STAGE_H = 640;
export const INK = '#321c18';
export const HAIR = '#251716';
export const SKIN = '#bc7854';
export const RED = '#c32624';
export const NAVY = '#192442';
export const PAPER = '#fffaeb';
export const GOLD = '#ffd449';
export const MINT = '#5bf0bd';

function ease(u: number): number {
  const x = Math.min(1, Math.max(0, u));
  return x * x * (3 - 2 * x);
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill?: string | CanvasGradient,
  stroke?: string,
  lineWidth = 1.5
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function drawEllipse(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  fill?: string | CanvasGradient,
  stroke?: string,
  lineWidth = 1.5
) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.5, rx), Math.max(0.5, ry), 0, 0, Math.PI * 2);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function drawPoly(
  ctx: CanvasRenderingContext2D,
  pts: Array<[number, number]>,
  fill?: string,
  stroke?: string,
  lineWidth = 1.5
) {
  if (pts.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

function drawCloud(ctx: CanvasRenderingContext2D, x: number, y: number, k: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.globalAlpha = 0.72;
  drawEllipse(ctx, 0, 0, 55, 14, '#fffdf5');
  drawEllipse(ctx, 22, -6, 24, 14, '#fffdf5');
  drawEllipse(ctx, -14, -11, 25, 19, '#fffdf5');
  ctx.restore();
}

function drawTree(ctx: CanvasRenderingContext2D, x: number, y: number, k: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  drawRoundedRect(ctx, -8, -90, 16, 92, 2, '#81512d', INK, 1.4);
  const crowns: Array<[number, number]> = [
    [0, -119],
    [29, -89],
    [-29, -89],
    [0, -82],
  ];
  for (const [cx, cy] of crowns) {
    drawEllipse(ctx, cx, cy, 40, 40, '#439446', INK, 1.4);
  }
  ctx.restore();
}

function drawWindow(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#673f2b';
  ctx.fillRect(215, 94, 138, 169);
  const g = ctx.createLinearGradient(0, 103, 0, 253);
  g.addColorStop(0, '#72aad8');
  g.addColorStop(1, '#abdafa');
  ctx.fillStyle = g;
  ctx.fillRect(224, 102, 120, 151);
  drawCloud(ctx, 252, 156, 0.42);
  drawPoly(ctx, [[224, 102], [280, 102], [224, 205]], 'rgba(249,234,207,0.45)');
  ctx.fillStyle = '#583429';
  ctx.fillRect(282, 100, 5, 155);
  ctx.fillRect(224, 174, 121, 5);
  ctx.fillStyle = '#936340';
  ctx.fillRect(207, 254, 153, 14);
}

function drawBunting(ctx: CanvasRenderingContext2D, y: number) {
  const colors = ['#ef5940', '#ffd241', '#139b94', PAPER];
  for (let i = -1; i < 17; i++) {
    const a = i * 23;
    const b = a + 23;
    const h = y + 30 * Math.sin((Math.PI * a) / 360);
    const v = y + 30 * Math.sin((Math.PI * b) / 360);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(a, h);
    ctx.lineTo(b, v);
    ctx.stroke();
    drawPoly(ctx, [[a + 2, h + 1], [a + 11, h + 17], [b - 2, v + 1]], colors[(i + 4) % 4], INK, 0.7);
  }
}

function drawStrokedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  color: string,
  maxWidth = 310,
  outlineWidth = 0
) {
  ctx.save();
  ctx.font = `800 ${size}px "Bricolage Grotesque", "Noto Sans Devanagari", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const measured = Math.max(1, ctx.measureText(text).width);
  const scale = Math.min(1, maxWidth / measured);
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  if (outlineWidth > 0) {
    ctx.lineJoin = 'round';
    ctx.lineWidth = outlineWidth * 2;
    ctx.strokeStyle = INK;
    ctx.strokeText(text, 0, 0);
  }
  ctx.fillStyle = color;
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

export function drawBackground(
  ctx: CanvasRenderingContext2D,
  bg: BackgroundId,
  boardTitle?: string,
  boardSubtitle?: string
) {
  if (bg === 'burst') {
    const g = ctx.createLinearGradient(0, 0, 0, STAGE_H);
    g.addColorStop(0, '#ec522e');
    g.addColorStop(0.55, '#fbb531');
    g.addColorStop(1, '#ff743c');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    ctx.save();
    ctx.translate(180, 290);
    for (let i = 0; i < 18; i++) {
      ctx.save();
      ctx.rotate(((i * 20) * Math.PI) / 180);
      ctx.fillStyle = 'rgba(255, 248, 200, 0.25)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-34, -440);
      ctx.lineTo(34, -440);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  if (bg === 'field' || bg === 'road' || bg === 'gate' || bg === 'match' || bg === 'building') {
    const isGate = bg === 'gate';
    const sky = ctx.createLinearGradient(0, 0, 0, 395);
    if (isGate) {
      sky.addColorStop(0, '#7a91bd');
      sky.addColorStop(0.55, '#f8dca8');
      sky.addColorStop(1, '#ffdfac');
    } else if (bg === 'building') {
      sky.addColorStop(0, '#46b1d7');
      sky.addColorStop(0.6, '#a5e6f3');
      sky.addColorStop(1, '#ffe6b6');
    } else {
      sky.addColorStop(0, '#86c2d6');
      sky.addColorStop(0.6, '#c2e8e5');
      sky.addColorStop(1, '#edfdc7');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);

    drawEllipse(ctx, 274, 210, 48, 48, '#ffea9b');
    drawCloud(ctx, 68, 92, 0.68);
    drawCloud(ctx, 254, 42, 0.9);

    if (bg === 'match') {
      // Houses behind the gali cricket ground
      const houseColors = ['#ffa983', '#fdce77', '#85c9bf'];
      for (let j = 0; j < 6; j++) {
        const x = j * 68 - 24;
        const y = 324 - 20 * Math.cos(6 * j + 1) - 10 * (j % 3);
        ctx.fillStyle = houseColors[j % 3];
        ctx.strokeStyle = '#845342';
        ctx.lineWidth = 1.4;
        ctx.fillRect(x, y, 72, 96);
        ctx.strokeRect(x, y, 72, 96);
        ctx.fillStyle = PAPER;
        ctx.fillRect(x - 3, y, 78, 6);
        for (const a of [9, 41]) {
          ctx.fillStyle = '#396783';
          ctx.strokeStyle = PAPER;
          ctx.lineWidth = 1.8;
          ctx.fillRect(x + a, y + 16, 19, 26);
          ctx.strokeRect(x + a, y + 16, 19, 26);
        }
      }
      const ground = ctx.createLinearGradient(0, 376, 0, STAGE_H);
      ground.addColorStop(0, '#c99768');
      ground.addColorStop(0.5, '#efc990');
      ground.addColorStop(1, '#dc995e');
      ctx.fillStyle = ground;
      ctx.fillRect(0, 376, STAGE_W, STAGE_H - 376);
      drawPoly(ctx, [[100, 385], [254, 385], [430, 645], [-70, 645]], '#ebbd82');
      ctx.strokeStyle = PAPER;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 438);
      ctx.lineTo(STAGE_W, 438);
      ctx.stroke();
      drawBunting(ctx, 98);
      return;
    }

    if (bg === 'building') {
      // Three-story building with balconies (from dhakkan_art.py)
      const ground = ctx.createLinearGradient(0, 378, 0, STAGE_H);
      ground.addColorStop(0, '#ebb274');
      ground.addColorStop(0.55, '#ffd693');
      ground.addColorStop(1, '#e79664');
      ctx.fillStyle = ground;
      ctx.fillRect(0, 378, STAGE_W, STAGE_H - 378);
      drawPoly(ctx, [[133, 384], [213, 384], [436, 640], [-79, 640]], '#ffd398');
      ctx.fillStyle = '#e88059';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.fillRect(92, 105, 171, 333);
      ctx.strokeRect(92, 105, 171, 333);
      ctx.fillStyle = '#ffbe78';
      ctx.fillRect(94, 106, 16, 330);
      for (let floor = 0; floor < 3; floor++) {
        const by = 202 + floor * 94;
        ctx.fillStyle = '#864451';
        ctx.fillRect(123, by - 76, 113, 76);
        for (const wx of [132, 206]) {
          ctx.fillStyle = '#71babc';
          ctx.strokeStyle = NAVY;
          ctx.lineWidth = 1.4;
          ctx.fillRect(wx, by - 66, 20, 56);
          ctx.strokeRect(wx, by - 66, 20, 56);
        }
        ctx.fillStyle = '#ffdda2';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.2;
        ctx.fillRect(85, by, 186, 6);
        ctx.strokeRect(85, by, 186, 6);
        ctx.strokeStyle = NAVY;
        ctx.lineWidth = 1.5;
        for (let r = 118; r < 240; r += 10) {
          ctx.beginPath();
          ctx.moveTo(r, by);
          ctx.lineTo(r, by - 26);
          ctx.stroke();
        }
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(116, by - 26);
        ctx.lineTo(240, by - 26);
        ctx.stroke();
      }
      ctx.fillStyle = PAPER;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.fillRect(80, 97, 194, 10);
      ctx.strokeRect(80, 97, 194, 10);
      ctx.fillStyle = '#643044';
      ctx.fillRect(152, 394, 58, 44);
      return;
    }

    drawEllipse(ctx, -40, 452, 240, 120, '#76b456');
    drawEllipse(ctx, 275, 452, 240, 120, '#76b456');
    const grass = ctx.createLinearGradient(0, 379, 0, STAGE_H);
    grass.addColorStop(0, '#64a24a');
    grass.addColorStop(1, '#4e9342');
    ctx.fillStyle = grass;
    ctx.fillRect(0, 379, STAGE_W, STAGE_H - 379);
    for (const [tx, tk] of [[8, 0.92], [67, 0.72], [309, 0.72], [355, 0.9]] as const) {
      drawTree(ctx, tx, 394, tk);
    }
    ctx.strokeStyle = '#569346';
    ctx.lineWidth = 0.8;
    for (let y = 405; y < STAGE_H; y += 24) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(STAGE_W, y);
      ctx.stroke();
    }
    if (bg === 'road' || isGate) {
      drawPoly(
        ctx,
        [[95, 395], [274, 395], [470, 642], [-66, 642]],
        isGate ? '#bb9673' : '#817b71'
      );
    }
    if (isGate) {
      ctx.fillStyle = '#f3bc7f';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.fillRect(69, 203, 222, 189);
      ctx.strokeRect(69, 203, 222, 189);
      for (const wx of [94, 163, 232]) {
        ctx.fillStyle = '#6c807e';
        ctx.fillRect(wx, 246, 30, 70);
        ctx.strokeRect(wx, 246, 30, 70);
      }
      for (const px of [22, 308]) {
        ctx.fillStyle = '#e7b378';
        ctx.fillRect(px, 175, 30, 249);
        ctx.strokeRect(px, 175, 30, 249);
        ctx.fillStyle = '#b55436';
        ctx.fillRect(px - 5, 164, 40, 16);
        ctx.strokeRect(px - 5, 164, 40, 16);
      }
      ctx.fillStyle = '#6b3b30';
      ctx.fillRect(40, 145, 280, 51);
      ctx.strokeRect(40, 145, 280, 51);
      drawStrokedText(ctx, 'SCHOOL', 180, 171, 25, PAPER, 250);
      ctx.strokeStyle = '#3e4043';
      ctx.lineWidth = 4;
      for (let x = 54; x < 309; x += 16) {
        ctx.beginPath();
        ctx.moveTo(x, 217);
        ctx.lineTo(x, 418);
        ctx.stroke();
      }
      for (const gy of [217, 274, 404]) {
        ctx.fillStyle = '#3b3a3a';
        ctx.fillRect(51, gy, 258, 9);
      }
      ctx.fillStyle = '#343637';
      ctx.fillRect(174, 216, 9, 198);
    }
    return;
  }

  // Interior walls (room, door, blackboard, kitchen, office, night)
  const wall = ctx.createLinearGradient(0, 0, 0, STAGE_H);
  wall.addColorStop(0, '#e5cca6');
  wall.addColorStop(0.5, '#fae6c4');
  wall.addColorStop(1, '#e4c59f');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);

  ctx.fillStyle = 'rgba(164, 97, 52, 0.05)';
  for (let x = 0; x < STAGE_W; x += 30) {
    ctx.fillRect(x, 0, 15, 423);
  }

  const floor = ctx.createLinearGradient(0, 414, 0, STAGE_H);
  floor.addColorStop(0, '#d4ad80');
  floor.addColorStop(1, '#b58a66');
  ctx.fillStyle = floor;
  ctx.fillRect(0, 414, STAGE_W, STAGE_H - 414);

  ctx.strokeStyle = '#ac8664';
  ctx.lineWidth = 0.7;
  for (let x = -160; x < 560; x += 92) {
    ctx.beginPath();
    ctx.moveTo(x, 640);
    ctx.lineTo(178 + (x - 178) * 0.53, 413);
    ctx.stroke();
  }
  for (const y of [429, 453, 485, 527, 581]) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(STAGE_W, y);
    ctx.stroke();
  }
  ctx.fillStyle = '#79503a';
  ctx.fillRect(0, 404, STAGE_W, 16);

  if (bg === 'door') {
    ctx.fillStyle = '#74442c';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.fillRect(11, 156, 144, 266);
    ctx.strokeRect(11, 156, 144, 266);
    ctx.fillStyle = '#a1d1dd';
    ctx.fillRect(21, 168, 124, 253);
    ctx.fillStyle = '#74ab56';
    ctx.fillRect(21, 327, 124, 94);
    drawCloud(ctx, 72, 229, 0.72);
    drawPoly(ctx, [[22, 168], [73, 195], [73, 421], [22, 421]], '#ae7044', INK, 2);
    drawEllipse(ctx, 60, 344, 5, 5, GOLD, INK, 1.2);
    drawWindow(ctx);
  } else if (bg === 'blackboard') {
    ctx.fillStyle = '#99633a';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.fillRect(27, 90, 306, 176);
    ctx.strokeRect(27, 90, 306, 176);
    ctx.fillStyle = '#254e42';
    ctx.fillRect(35, 98, 290, 159);
    ctx.fillStyle = '#ab7246';
    ctx.fillRect(23, 263, 314, 9);
    ctx.fillStyle = PAPER;
    ctx.fillRect(265, 256, 27, 6);
    if (boardTitle) {
      drawStrokedText(ctx, boardTitle, 180, 142, 26, PAPER, 260);
    }
    if (boardSubtitle) {
      drawStrokedText(ctx, boardSubtitle, 180, 198, 34, GOLD, 260);
    }
  } else if (bg === 'kitchen') {
    drawWindow(ctx);
    for (let x = -10; x < 362; x += 32) {
      for (let y = 270; y < 403; y += 27) {
        ctx.fillStyle = '#f1d498';
        ctx.strokeStyle = '#d8ba82';
        ctx.lineWidth = 0.8;
        ctx.fillRect(x, y, 32, 27);
        ctx.strokeRect(x, y, 32, 27);
      }
    }
    for (const cx of [0, 90]) {
      drawRoundedRect(ctx, cx + 4, 99, 81, 108, 3, '#925236', INK, 1.4);
      drawRoundedRect(ctx, cx + 11, 108, 67, 89, 2, '#b66c49', '#813d20', 1);
      drawEllipse(ctx, cx + 69, 154, 3, 3, GOLD, INK, 1);
    }
    for (let x = 0; x < 360; x += 90) {
      drawRoundedRect(ctx, x, 346, 90, 76, 2, '#915236', INK, 1.2);
      drawRoundedRect(ctx, x + 5, 351, 80, 64, 1, '#ae6d4b');
      ctx.fillStyle = '#f7d48b';
      ctx.fillRect(x + 30, 363, 30, 3.5);
    }
    ctx.fillStyle = '#754838';
    ctx.fillRect(0, 334, STAGE_W, 13);
  } else if (bg === 'office') {
    drawWindow(ctx);
    drawRoundedRect(ctx, 10, 101, 158, 106, 6, '#77513a', INK, 1.5);
    ctx.fillStyle = '#e2e2d3';
    ctx.fillRect(17, 108, 144, 92);
    const bars = [13, 21, 35, 29, 56, 65];
    bars.forEach((h, i) => {
      ctx.fillStyle = '#368d8c';
      ctx.fillRect(30 + i * 20, 186 - h, 12, h);
    });
    ctx.strokeStyle = RED;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(26, 165);
    ctx.lineTo(60, 142);
    ctx.lineTo(98, 151);
    ctx.lineTo(144, 117);
    ctx.stroke();
    const bookColors = ['#b3472b', '#486c99', '#4d8a72'];
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = bookColors[i % 3];
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.8;
      ctx.fillRect(291 + 10 * i, 317, 9, 85);
      ctx.strokeRect(291 + 10 * i, 317, 9, 85);
    }
    ctx.fillStyle = '#6d4331';
    ctx.fillRect(282, 400, 78, 11);
  } else if (bg === 'night') {
    drawWindow(ctx);
    ctx.fillStyle = 'rgba(22, 24, 78, 0.65)';
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    ctx.fillStyle = '#19264c';
    ctx.fillRect(224, 102, 120, 151);
    drawEllipse(ctx, 302, 140, 22, 22, PAPER);
    const rnd = seededRand(42);
    for (let j = 0; j < 18; j++) {
      drawEllipse(ctx, 232 + rnd() * 102, 108 + rnd() * 135, 1.2, 1.2, PAPER);
    }
    ctx.fillStyle = '#583429';
    ctx.fillRect(282, 100, 5, 155);
    ctx.fillRect(224, 174, 121, 5);
  } else {
    drawWindow(ctx);
  }
}

export function drawClock(ctx: CanvasRenderingContext2D, t: number, x = 68, y = 166, r = 36) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(r / 40, r / 40);
  drawEllipse(ctx, 0, 0, 40, 40, '#623823', INK, 1.5);
  drawEllipse(ctx, 0, 0, 35, 35, '#fff6e3');
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 12; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 6);
    ctx.beginPath();
    ctx.moveTo(0, -28);
    ctx.lineTo(0, -33);
    ctx.stroke();
    ctx.restore();
  }
  const hands: Array<[number, number, number, string]> = [
    [240 + t * 2, 16, 2.6, INK],
    [30 + t * 18, 26, 2, INK],
    [t * 95, 29, 1, RED],
  ];
  for (const [deg, h, w, col] of hands) {
    ctx.save();
    ctx.rotate((deg * Math.PI) / 180);
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -h);
    ctx.stroke();
    ctx.restore();
  }
  drawEllipse(ctx, 0, 0, 2.6, 2.6, INK);
  ctx.restore();
}

function drawTiffin(ctx: CanvasRenderingContext2D, x: number, y: number, t: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.2, 1.2);
  drawRoundedRect(ctx, -46, -12, 92, 34, 8, '#2e817a', INK, 1.6);
  drawRoundedRect(ctx, -46, -22, 92, 32, 8, '#9edecc', INK, 1.4);
  drawRoundedRect(ctx, -40, -17, 80, 22, 6, '#fff2cf');
  drawEllipse(ctx, 0, -5, 20, 10, '#f5bb55', '#c47428', 1.4);
  // Animated hovering lid
  const lift = 18 + 8 * Math.sin(t * 2.5);
  ctx.save();
  ctx.translate(0, -lift);
  ctx.rotate(-0.08 * Math.sin(t * 2.5));
  drawRoundedRect(ctx, -48, -28, 96, 30, 8, '#f46f42', INK, 1.6);
  drawRoundedRect(ctx, -42, -23, 84, 20, 6, '#fc9861', '#ad4126', 1);
  drawStrokedText(ctx, 'CHINTU', 0, -13, 12, INK, 72);
  ctx.restore();
  ctx.restore();
}

function drawBall(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, angle: number, cricket = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((angle * Math.PI) / 180);
  if (cricket) {
    drawEllipse(ctx, 0, 0, r, r, '#e93736', INK, 1.8);
    ctx.strokeStyle = PAPER;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.68, -0.9, 0.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.68, Math.PI - 0.9, Math.PI + 0.9);
    ctx.stroke();
    drawEllipse(ctx, -r * 0.4, -r * 0.35, r * 0.2, r * 0.16, '#ffad8e');
  } else {
    drawEllipse(ctx, 0, 0, r, r, PAPER, INK, 1.6);
    const pts: Array<[number, number]> = [];
    for (let i = 0; i < 5; i++) {
      const a = (i * 2 * Math.PI) / 5 - Math.PI / 2;
      pts.push([Math.cos(a) * r * 0.36, Math.sin(a) * r * 0.36]);
    }
    drawPoly(ctx, pts, INK);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    for (const [px, py] of pts) {
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px * 2.5, py * 2.5);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawProp(
  ctx: CanvasRenderingContext2D,
  prop: PropId,
  t: number,
  localTime: number,
  bg?: BackgroundId
) {
  if (prop === 'none') return;
  if (prop === 'clock') {
    if (bg === 'door') {
      drawClock(ctx, t, 185, 134, 27);
    } else if (bg === 'gate') {
      drawClock(ctx, t, 56, 102, 26);
    } else if (bg === 'kitchen') {
      drawClock(ctx, t, 196, 128, 26);
    } else {
      drawClock(ctx, t, 88, 150, 32);
    }
    return;
  }
  if (prop === 'tiffin') {
    drawRoundedRect(ctx, 132, 386, 178, 13, 3, '#b57742', INK, 1.5);
    ctx.fillStyle = '#825237';
    ctx.fillRect(142, 399, 12, 54);
    ctx.fillRect(288, 399, 12, 54);
    drawTiffin(ctx, 224, 360, t);
    return;
  }
  if (prop === 'ball') {
    const bounce = Math.abs(Math.sin(t * 4)) * 68;
    drawBall(ctx, 182, 424 - bounce, 20, t * 130, false);
    return;
  }
  if (prop === 'cricket-ball') {
    const bounce = Math.abs(Math.sin(t * 5)) * 45;
    drawBall(ctx, 265, 310 - bounce, 18, t * 320, true);
    return;
  }
  if (prop === 'wicket') {
    ctx.save();
    ctx.translate(310, 444);
    for (const sx of [-14, 0, 14]) {
      drawRoundedRect(ctx, sx - 3, -72, 6, 72, 2, '#f3b658', INK, 1.5);
      ctx.fillStyle = RED;
      ctx.fillRect(sx - 2, -60, 4, 16);
    }
    for (const bx of [-14, 0]) {
      drawRoundedRect(ctx, bx, -77, 14, 4, 1, PAPER, INK, 1);
    }
    ctx.restore();
    return;
  }
  if (prop === 'bat') {
    ctx.save();
    ctx.translate(182, 344);
    ctx.rotate(Math.sin(t * 3) * 0.25);
    drawRoundedRect(ctx, -4, -36, 8, 38, 3, '#277667', INK, 1.6);
    drawRoundedRect(ctx, -11, 0, 22, 72, 4, '#ffce7e', INK, 2);
    ctx.fillStyle = NAVY;
    ctx.fillRect(-8, 8, 16, 20);
    drawStrokedText(ctx, '7', 0, 18, 13, GOLD, 16);
    ctx.restore();
    return;
  }
  if (prop === 'phone') {
    ctx.save();
    ctx.translate(232, 300 + Math.sin(t * 6) * 4);
    ctx.rotate(Math.sin(t * 18) * 0.08);
    drawRoundedRect(ctx, -24, -44, 48, 88, 8, NAVY, INK, 2);
    drawRoundedRect(ctx, -19, -38, 38, 74, 5, '#387d90', PAPER, 1);
    drawEllipse(ctx, 0, -14, 8, 8, PAPER);
    drawEllipse(ctx, 0, 2, 11, 7, PAPER);
    drawEllipse(ctx, -8, 22, 5, 5, '#e94b41');
    drawEllipse(ctx, 8, 22, 5, 5, MINT);
    ctx.restore();
    return;
  }
  if (prop === 'gift') {
    ctx.save();
    ctx.translate(226, 444);
    drawRoundedRect(ctx, -44, -56, 88, 56, 5, '#d33738', INK, 2);
    drawRoundedRect(ctx, -48, -64, 96, 16, 4, '#ed4843', INK, 2);
    ctx.fillStyle = GOLD;
    ctx.fillRect(-8, -64, 16, 64);
    drawEllipse(ctx, -14, -70, 14, 9, GOLD, INK, 1.5);
    drawEllipse(ctx, 14, -70, 14, 9, GOLD, INK, 1.5);
    ctx.restore();
    return;
  }
  if (prop === 'notebook') {
    ctx.save();
    ctx.translate(182, 326 + Math.sin(t * 2.5) * 4);
    ctx.rotate(-0.1);
    drawRoundedRect(ctx, -46, -58, 92, 116, 6, '#ab2828', INK, 1.8);
    drawRoundedRect(ctx, -43, -57, 88, 112, 4, '#db4843');
    drawRoundedRect(ctx, -26, -28, 60, 30, 3, PAPER, INK, 1);
    drawStrokedText(ctx, 'MATHS', 4, -13, 13, INK, 54);
    ctx.restore();
    return;
  }
  if (prop === 'envelope') {
    ctx.save();
    ctx.translate(186, 316 + Math.sin(t * 3) * 5);
    ctx.rotate(-0.12);
    drawRoundedRect(ctx, -64, -40, 128, 80, 5, '#ffeabd', INK, 2);
    drawPoly(ctx, [[-62, 38], [0, -6], [62, 38]], '#eaca94', INK, 1.4);
    drawPoly(ctx, [[-62, -38], [0, 10], [62, -38]], '#fff5d9', INK, 1.4);
    drawEllipse(ctx, 0, 10, 11, 11, RED, INK, 1.2);
    drawStrokedText(ctx, 'C', 0, 11, 12, PAPER, 18);
    ctx.restore();
    return;
  }
  if (prop === 'school-sign') {
    ctx.fillStyle = '#88512d';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.fillRect(253, 240, 11, 198);
    ctx.strokeRect(253, 240, 11, 198);
    drawRoundedRect(ctx, 182, 182, 152, 110, 6, GOLD, INK, 2.8);
    drawRoundedRect(ctx, 188, 188, 140, 98, 4, undefined, INK, 1);
    drawStrokedText(ctx, 'SCHOOL', 258, 208, 22, INK, 128);
    drawStrokedText(ctx, 'AAGE HAI', 258, 236, 17, INK, 128);
    drawStrokedText(ctx, 'DHEERE CHALEIN', 258, 265, 14, RED, 128);
    return;
  }
  if (prop === 'scoreboard') {
    drawRoundedRect(ctx, 64, 152, 232, 76, 12, NAVY, INK, 2);
    drawStrokedText(ctx, 'GALI CUP  •  FINAL', 180, 172, 12, MINT, 204);
    drawStrokedText(ctx, '1 BALL / 6 RUN', 180, 202, 24, PAPER, 210);
    return;
  }
  if (prop === 'halo') {
    ctx.save();
    for (let i = 0; i < 4; i++) {
      ctx.globalAlpha = 0.35 + 0.16 * Math.sin(4 * t + i);
      drawEllipse(ctx, 180, 300, 88 + i * 4 + 5 * Math.sin(t * 3), 88 + i * 4 + 5 * Math.sin(t * 3), undefined, '#fff88f', 2);
    }
    ctx.restore();
    return;
  }
  if (prop === 'confetti') {
    const colors = [RED, MINT, GOLD, PAPER];
    for (let j = 0; j < 28; j++) {
      const x = (71 * j + 12 * Math.sin(4 * t + j)) % STAGE_W;
      const y = 90 + ((j * 131 + 115 * t) % 390);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((t * 220 + j * 113) * (Math.PI / 180));
      ctx.fillStyle = colors[j % 4];
      ctx.fillRect(-3, -6, 6, 12);
      ctx.restore();
    }
    return;
  }
  if (prop === 'caps') {
    for (let j = 0; j < 10; j++) {
      const x = 68 + (j % 5) * 32;
      const y = 392 + Math.floor(j / 5) * 28 - Math.abs(Math.sin(localTime * 3 + j)) * 6;
      drawEllipse(ctx, x, y, 12, 12, '#1b5ec1', '#201b32', 1.4);
      drawEllipse(ctx, x, y, 8.5, 8.5, undefined, PAPER, 1);
    }
    return;
  }
  if (prop === 'bicycle') {
    const bx = 340 - ((localTime * 110) % 340);
    ctx.save();
    ctx.translate(bx, 426);
    ctx.scale(0.68, 0.68);
    for (const wx of [-54, 52]) {
      drawEllipse(ctx, wx, 0, 32, 32, undefined, INK, 5);
      drawEllipse(ctx, wx, 0, 28, 28, undefined, PAPER, 2);
    }
    ctx.strokeStyle = '#087e82';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-54, 0);
    ctx.lineTo(-16, -46);
    ctx.lineTo(36, -46);
    ctx.lineTo(-6, 0);
    ctx.closePath();
    ctx.stroke();
    drawEllipse(ctx, 35, -80, 7, 7, GOLD, INK, 1.5);
    ctx.restore();
    return;
  }
  if (prop === 'trophy' || prop === 'medal') {
    ctx.save();
    ctx.translate(180, 344 + Math.sin(t * 3) * 4);
    drawPoly(ctx, [[0, 12], [-14, 42], [-4, 34], [-2, 46]], '#c73527', INK, 1);
    drawPoly(ctx, [[0, 12], [14, 42], [4, 34], [2, 46]], '#c73527', INK, 1);
    drawEllipse(ctx, 0, 0, 24, 24, '#ce7f1e', INK, 2);
    drawEllipse(ctx, 0, -1, 19, 19, GOLD, '#ffef91', 1.8);
    drawStrokedText(ctx, '1', 0, 0, 22, INK, 28);
    ctx.restore();
  }
}

const ROLE_CONFIG: Record<
  CharacterRole,
  { clothes: string; label: string; isFemale?: boolean; isSuit?: boolean; isGuard?: boolean; isBoss?: boolean; isDad?: boolean }
> = {
  chintu: { clothes: '#437ac0', label: 'Chintu' },
  chinta: { clothes: '#db2777', label: 'Chinta', isFemale: true },
  meena: { clothes: '#dc365c', label: 'Meena', isFemale: true },
  golu: { clothes: '#198668', label: 'Golu' },
  didi: { clothes: '#192442', label: 'Didi', isFemale: true },
  dad: { clothes: '#68b6bc', label: 'Papa', isSuit: true, isDad: true },
  mom: { clothes: '#913982', label: 'Mummy', isFemale: true },
  teacher: { clothes: '#a12747', label: "Ma'am", isFemale: true },
  guard: { clothes: '#b78952', label: 'Guard', isGuard: true },
  boss: { clothes: '#414b74', label: 'Boss', isSuit: true, isBoss: true },
  uncle: { clothes: '#d98235', label: 'Uncle', isSuit: true },
};

export function drawActor(
  ctx: CanvasRenderingContext2D,
  actor: SceneActor,
  t: number,
  speakingEnergy: number
) {
  const cfg = ROLE_CONFIG[actor.role] || ROLE_CONFIG.chintu;
  const { pose, mood, flip } = actor;
  const dt = t + actor.x * 0.011;
  const running = pose === 'run';
  const phase = t * 14;

  ctx.save();
  ctx.translate(actor.x, actor.y);
  ctx.scale(actor.scale, actor.scale);
  if (flip) ctx.scale(-1, 1);

  // Ground shadow
  ctx.save();
  ctx.globalAlpha = 0.22;
  drawEllipse(ctx, 0, 2, 42, 7.5, INK);
  ctx.restore();

  // Legs
  for (const side of [-1, 1]) {
    const stride = running ? Math.sin(phase) * side * 22 : 0;
    const lift = running ? Math.max(0, Math.cos(phase) * side * 12) : 0;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(side * 9, -51);
    ctx.lineTo(side * 9 + stride, -8 - lift);
    ctx.stroke();

    ctx.strokeStyle = cfg.isSuit ? '#2e415e' : cfg.isGuard ? '#816549' : SKIN;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(side * 9, -51);
    ctx.lineTo(side * 9 + stride, -8 - lift);
    ctx.stroke();

    drawEllipse(ctx, side * 12 + stride, -5 - lift, 11.5, 6.2, '#311c1a', PAPER, 1.2);
  }

  // Body bob
  let bob = running ? Math.abs(Math.cos(phase)) * 6 : 1.8 * Math.sin(dt * 3.5);
  if (mood === 'laugh') bob += 2.6 * Math.sin(dt * 14);
  ctx.save();
  ctx.translate(0, -bob);

  // Neck
  drawRoundedRect(ctx, -5, -127, 10, 22, 2, SKIN, INK, 1.4);

  // Torso
  drawPoly(ctx, [[-22, -113], [22, -113], [31, -44], [-31, -44]], cfg.clothes, INK, 2);

  if (actor.role === 'teacher' || actor.role === 'mom') {
    drawPoly(
      ctx,
      [[-18, -113], [-6, -113], [19, -45], [6, -45]],
      actor.role === 'mom' ? '#ffb13b' : '#f1c34f',
      INK,
      0.8
    );
  }
  if (actor.role === 'chinta') {
    drawPoly(ctx, [[-12, -113], [0, -101], [12, -113], [7, -100], [0, -106], [-7, -100]], '#fdf2f8', INK, 1);
    drawEllipse(ctx, 0, -82, 6, 6, GOLD, INK, 1);
  }
  if (actor.role === 'chintu' || actor.role === 'meena' || actor.role === 'golu') {
    ctx.save();
    if (flip) ctx.scale(-1, 1);
    drawStrokedText(
      ctx,
      actor.role === 'chintu' ? '7' : actor.role === 'meena' ? '10' : '3',
      0,
      -78,
      20,
      PAPER,
      36,
      0.8
    );
    ctx.restore();
  }
  if (cfg.isGuard) {
    ctx.fillStyle = HAIR;
    ctx.fillRect(-28, -58, 56, 9);
    ctx.fillStyle = GOLD;
    ctx.strokeStyle = INK;
    ctx.fillRect(-6, -59, 12, 11);
    ctx.strokeRect(-6, -59, 12, 11);
  }
  if (cfg.isSuit) {
    drawPoly(ctx, [[-12, -113], [0, -106], [12, -113], [7, -97], [0, -103], [-7, -97]], PAPER, INK, 1);
    drawPoly(ctx, [[0, -106], [4, -99], [6, -66], [0, -60], [-6, -66], [-4, -99]], '#943637', INK, 1);
    ctx.fillStyle = '#2e415e';
    ctx.fillRect(-30, -55, 60, 10);
    ctx.fillStyle = GOLD;
    ctx.fillRect(-6, -55, 12, 6);
  }

  // Arms
  for (const side of [-1, 1]) {
    let angleDeg = 5;
    if (pose === 'wave') angleDeg = 136 + 10 * Math.sin(t * 7);
    else if (pose === 'point') angleDeg = 92 + 3 * Math.sin(t * 4);
    else if (pose === 'ask') angleDeg = 54;
    else if (pose === 'hero' || pose === 'wide') angleDeg = pose === 'wide' ? 92 : 132;
    else if (pose === 'laugh') angleDeg = 32;
    else if (pose === 'knock') angleDeg = 90 + 14 * Math.sin(t * 21);
    else if (pose === 'think') angleDeg = 22;
    else if (pose === 'run') angleDeg = 12 - side * Math.sin(phase) * 58;

    if (side < 0 && !['hero', 'ask', 'laugh', 'wide', 'run'].includes(pose)) {
      angleDeg = 6;
    }

    const a = ((angleDeg + 2 * Math.sin(dt * 3)) * Math.PI) / 180;
    let b = angleDeg > 40 ? a + 0.16 : a - 0.14;
    if (pose === 'think' && side === 1) b = 3.86;
    if (pose === 'ask') b = 1.91;
    if (pose === 'laugh') b = 2.16;

    const sx = side * 20;
    const sy = -107;
    const ex = sx + side * 24 * Math.sin(a);
    const ey = sy + 24 * Math.cos(a);
    const hx = ex + side * 24 * Math.sin(b);
    const hy = ey + 24 * Math.cos(b);

    ctx.strokeStyle = INK;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(ex, ey);
    ctx.lineTo(hx, hy);
    ctx.stroke();

    ctx.strokeStyle = SKIN;
    ctx.lineWidth = 5.6;
    ctx.stroke();

    drawEllipse(ctx, hx, hy, 5.2, 5.2, SKIN, INK, 1.5);
  }

  // Head
  ctx.save();
  ctx.translate(0, -150);
  const tilt = (2 * Math.sin(dt * 2.5) + (pose === 'ask' ? 6 : 0)) * (Math.PI / 180);
  ctx.rotate(tilt);

  if (actor.role === 'teacher' || actor.role === 'mom') {
    drawEllipse(ctx, actor.role === 'mom' ? -12 : 0, -30, 15, 15, HAIR, INK, 1.4);
  }
  if (actor.role === 'didi' || actor.role === 'meena' || actor.role === 'chinta') {
    for (const s of [-1, 1]) {
      drawEllipse(ctx, s * 32, 6, 10, 18, HAIR, INK, 1.4);
      if (actor.role === 'chinta') {
        drawEllipse(ctx, s * 28, -9, 6, 4.5, '#ffd449', INK, 1.2);
      }
    }
  }

  // Back hair halo
  drawEllipse(ctx, 0, -3, 33.5, 33.5, HAIR, PAPER, 1.5);
  // Face
  drawEllipse(ctx, 0, 0, 30.5, 30.5, SKIN, INK, 1.7);
  // Ears & cheeks
  for (const s of [-1, 1]) {
    drawEllipse(ctx, s * 30, 3, 5.5, 7, SKIN, INK, 1.6);
    drawEllipse(ctx, s * 16, 12, 6, 3.5, '#d97468');
  }

  // Hair front
  if (cfg.isFemale) {
    ctx.fillStyle = HAIR;
    ctx.beginPath();
    ctx.moveTo(-29, 1);
    ctx.bezierCurveTo(-34, -41, 27, -47, 30, 0);
    ctx.quadraticCurveTo(11, -11, 1, -23);
    ctx.quadraticCurveTo(-12, -9, -29, 1);
    ctx.closePath();
    ctx.fill();
    if (actor.role === 'teacher' || actor.role === 'mom') {
      drawEllipse(ctx, 0, -12, 2.8, 2.8, RED);
    }
  } else if (cfg.isBoss) {
    ctx.fillStyle = '#cbc3bc';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1;
    drawEllipse(ctx, -27, -11, 5, 12, '#cbc3bc', INK, 1);
    drawEllipse(ctx, 27, -11, 5, 12, '#cbc3bc', INK, 1);
  } else if (actor.role === 'golu') {
    for (const hx of [-18, -9, 0, 9, 18]) {
      drawEllipse(ctx, hx, -24, 9.5, 9.5, HAIR);
    }
  } else {
    ctx.fillStyle = HAIR;
    ctx.beginPath();
    ctx.moveTo(-30, 1);
    ctx.bezierCurveTo(-34, -44, 28, -44, 30, -2);
    ctx.lineTo(19, -18);
    ctx.lineTo(-16, -18);
    ctx.closePath();
    ctx.fill();
  }

  // Guard cap
  if (cfg.isGuard) {
    ctx.fillStyle = '#ae885d';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-30, -18);
    ctx.bezierCurveTo(-42, -45, 38, -46, 31, -18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#634633';
    ctx.fillRect(-33, -22, 67, 9);
    drawPoly(ctx, [[-4, -28], [0, -34], [4, -28], [0, -23]], GOLD);
  }

  // Eyes & eyebrows
  const isBlinking = (t + 0.36 * actor.x) % 4.1 < 0.12;
  for (const s of [-1, 1]) {
    if (mood === 'laugh' || isBlinking) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(s * 11 - 6, 2);
      ctx.quadraticCurveTo(s * 11, -8, s * 11 + 6, 2);
      ctx.stroke();
    } else {
      drawEllipse(ctx, s * 11, 0, 7.2, 8.8, '#fff9ee', INK, 1.5);
      drawEllipse(ctx, s * 11 + 1, 1, 4.3, 4.5, HAIR);
      drawEllipse(ctx, s * 11 + 2, -0.5, 1.6, 1.6, '#ffffff');
    }

    if (mood === 'angry' || mood === 'shock' || mood === 'sad') {
      const dy = mood === 'angry' ? 5 : -4;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(s * 5, -12 + dy);
      ctx.lineTo(s * 19, -13 - dy * 0.6);
      ctx.stroke();
    }
  }

  // Glasses for dad & golu
  if (cfg.isDad || actor.role === 'golu') {
    for (const s of [-1, 1]) {
      drawEllipse(ctx, s * 12, 0, 10.5, 10.5, undefined, NAVY, 1.7);
    }
    ctx.strokeStyle = NAVY;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-2, 0);
    ctx.lineTo(2, 0);
    ctx.stroke();
  }

  // Mouth with live lip-sync
  if (actor.speaking || ['laugh', 'shock', 'angry', 'tired'].includes(mood)) {
    const open = actor.speaking
      ? Math.max(1.8, speakingEnergy * 8.2)
      : 6.5;
    drawEllipse(ctx, 0, 17, 7.8, open, INK);
    if (open > 3.2) {
      drawEllipse(ctx, 0, 18 + open * 0.45, 5, open * 0.34, '#ee625e');
    }
  } else if (mood === 'sad') {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-6, 20);
    ctx.quadraticCurveTo(0, 14, 6, 20);
    ctx.stroke();
  } else {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-7, 15);
    ctx.quadraticCurveTo(0, 22, 7, 15);
    ctx.stroke();
  }

  // Mustaches
  if (cfg.isGuard || cfg.isDad || cfg.isBoss) {
    const mColor = cfg.isBoss ? '#eee0cc' : HAIR;
    for (const s of [-1, 1]) {
      ctx.fillStyle = mColor;
      ctx.beginPath();
      ctx.moveTo(0, 12);
      ctx.quadraticCurveTo(s * 11, 5, s * 17, 11);
      ctx.quadraticCurveTo(s * 12, 20, 0, 12);
      ctx.fill();
    }
  }

  ctx.restore(); // head
  ctx.restore(); // body bob
  ctx.restore(); // actor transform
}

function drawCaption(
  ctx: CanvasRenderingContext2D,
  text: string,
  style: CaptionStyle,
  index: number,
  accentWordIndex?: number
) {
  if (!text.trim()) return;
  const words = text.split(/\s+/).filter(Boolean);
  const accent =
    accentWordIndex !== undefined ? accentWordIndex : Math.max(0, words.length - 2);

  if (style === 'minimal') {
    drawStrokedText(ctx, text, 180, 504, 21, PAPER, 305, 3);
    return;
  }

  if (style === 'card') {
    const w = Math.min(316, Math.max(170, text.length * 9.5 + 32));
    drawRoundedRect(ctx, 180 - w / 2, 482, w, 54, 12, NAVY, INK, 1.8);
    drawRoundedRect(ctx, 180 - w / 2, 478, w, 54, 12, PAPER, INK, 1.8);
    drawStrokedText(ctx, text, 180, 506, 18, INK, w - 22);
    return;
  }

  // Signature paper-strip caption from chintu.py (wraps cleanly to 2 lines when needed)
  ctx.save();
  ctx.font = '800 17px "Bricolage Grotesque", "Noto Sans Devanagari", sans-serif';

  const lines: Array<{ words: Array<{ text: string; idx: number }>; width: number }> = [];
  const fullW = ctx.measureText(text).width;

  if (fullW <= 292 || words.length <= 4) {
    lines.push({
      words: words.map((w, idx) => ({ text: w, idx })),
      width: fullW,
    });
  } else {
    let bestSplit = Math.ceil(words.length / 2);
    let bestDiff = Infinity;
    for (let s = 1; s < words.length; s++) {
      const w1 = ctx.measureText(words.slice(0, s).join(' ')).width;
      const w2 = ctx.measureText(words.slice(s).join(' ')).width;
      const diff = Math.abs(w1 - w2);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestSplit = s;
      }
    }
    const l1 = words.slice(0, bestSplit).map((w, i) => ({ text: w, idx: i }));
    const l2 = words.slice(bestSplit).map((w, i) => ({ text: w, idx: bestSplit + i }));
    lines.push({
      words: l1,
      width: ctx.measureText(l1.map((x) => x.text).join(' ')).width,
    });
    lines.push({
      words: l2,
      width: ctx.measureText(l2.map((x) => x.text).join(' ')).width,
    });
  }

  const maxLineW = Math.max(...lines.map((l) => l.width), 1);
  const scale = Math.min(1, 292 / maxLineW);
  const half = (maxLineW * scale) / 2 + 16;
  const halfH = lines.length > 1 ? 30 : 22;

  ctx.translate(180, lines.length > 1 ? 498 : 502);
  ctx.rotate(((index % 2 === 0 ? 0.7 : -0.7) * Math.PI) / 180);

  const rnd = seededRand(index * 19 + 7);
  const pts: Array<[number, number]> = [];
  for (let q = 0; q <= 14; q++) {
    pts.push([-half + (q * 2 * half) / 14, -halfH + (rnd() - 0.5) * 3.2]);
  }
  for (let q = 14; q >= 0; q--) {
    pts.push([-half + (q * 2 * half) / 14, halfH + (rnd() - 0.5) * 3.0]);
  }

  ctx.save();
  ctx.translate(1, 3);
  ctx.globalAlpha = 0.28;
  drawPoly(ctx, pts, INK);
  ctx.restore();
  drawPoly(ctx, pts, PAPER, INK, 1.2);

  ctx.scale(scale, scale);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const lineSpacing = 22;
  const startY = lines.length > 1 ? -lineSpacing * 0.5 + 1 : 1;

  lines.forEach((line, li) => {
    let xCursor = -line.width / 2;
    const yPos = startY + li * lineSpacing;
    line.words.forEach((wObj) => {
      ctx.fillStyle = wObj.idx === accent ? RED : '#201614';
      ctx.fillText(wObj.text, xCursor, yPos);
      xCursor += ctx.measureText(`${wObj.text} `).width;
    });
  });
  ctx.restore();
}

function drawHeadlinePop(
  ctx: CanvasRenderingContext2D,
  text: string,
  color: string,
  localTime: number
) {
  if (!text.trim()) return;
  const k = 0.94 + 0.16 * Math.sin(Math.min(1, Math.max(0, localTime / 0.35)) * Math.PI) + 0.05 * ease(localTime / 0.4);
  ctx.save();
  ctx.translate(180, 72);
  ctx.scale(k, k);
  ctx.rotate((1.2 * Math.sin(localTime * 4) * Math.PI) / 180);
  drawStrokedText(ctx, text, 0, 3, 30, '#73362b', 300, 3.2);
  drawStrokedText(ctx, text, 0, 0, 30, color || GOLD, 300, 2.8);
  ctx.restore();
}

function drawTag(ctx: CanvasRenderingContext2D, text: string, x = 256, y = 212) {
  const w = Math.max(66, text.length * 8.5 + 18);
  drawRoundedRect(ctx, x - w / 2, y - 13, w, 26, 6, '#39221a', '#eeb744', 1.6);
  drawStrokedText(ctx, text, x, y + 1, 13, PAPER, w - 12);
}

export function renderCartoonFrame(
  ctx: CanvasRenderingContext2D,
  episode: CartoonEpisode,
  state: ActiveSceneState,
  showProgressBar = true
) {
  const { width, height } = ctx.canvas;
  const { scene, index, localTime, globalTime, speakingEnergy } = state;

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.clearRect(0, 0, width, height);
  ctx.scale(width / STAGE_W, height / STAGE_H);

  // 1. Background
  drawBackground(ctx, scene.background, scene.boardTitle, scene.boardSubtitle);

  // 2. Props behind actors (halo, school-sign, scoreboard, clock)
  if (['halo', 'school-sign', 'scoreboard', 'clock'].includes(scene.prop)) {
    drawProp(ctx, scene.prop, globalTime, localTime, scene.background);
  }

  // 3. Actors
  for (const actor of scene.actors) {
    drawActor(ctx, actor, globalTime, speakingEnergy);
  }

  // 4. Foreground props
  if (!['halo', 'school-sign', 'scoreboard', 'clock', 'none'].includes(scene.prop)) {
    drawProp(ctx, scene.prop, globalTime, localTime, scene.background);
  }

  // 5. Optional tag label
  if (scene.tagText) {
    drawTag(ctx, scene.tagText, 256, 206);
  }

  // 6. Pop headline
  drawHeadlinePop(ctx, scene.headline, scene.headlineColor, localTime);

  // 7. Subtitle caption
  drawCaption(ctx, scene.caption, episode.captionStyle, index, scene.accentWordIndex);

  // 8. Subtle progress bar at bottom (like dhakkan.py)
  if (showProgressBar) {
    const total = Math.max(0.5, episode.scenes.reduce((s, x) => s + x.duration, 0));
    const ratio = Math.min(1, Math.max(0, globalTime / total));
    drawRoundedRect(ctx, 36, 560, 288, 4, 2, 'rgba(25,36,66,0.45)');
    drawRoundedRect(ctx, 36, 560, 288 * ratio, 4, 2, GOLD);
    drawEllipse(ctx, 36 + 288 * ratio, 562, 5.5, 5.5, '#e93736', PAPER, 1.2);
  }

  // 9. Very subtle vignette for cinematic polish
  const vig = ctx.createRadialGradient(180, 310, 120, 180, 320, 390);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(25,18,15,0.22)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);

  ctx.restore();
}
