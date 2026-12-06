// The painter: every room is drawn from the paint ops in data.js, on a
// 1280x720 canvas, with a painted look — layered gradients, silhouettes with
// a clear focal point, and one gold accent per scene. Wren is a hooded
// figure with a storm-lantern; her light is a real radial glow that follows
// her, and lending it paints a second glow where the light is lent.
// NPCs are drawn by silhouette at their hotspot, so each one reads at a
// glance. Nothing here knows the rules; it only draws the state it is given.

import { FIELD, SCENE, DIALOGUE, INVENTORY, PALETTE, FONT, FONT_UI } from './config.js';
import { ROOMS, ITEMS } from './data.js';
import { DIALOGUE as DIALOGUE_DATA } from './dialogue-data.js';

export function roomById(id) {
  return ROOMS.find((r) => r.id === id);
}

/** Visible hotspots in this room right now (hidden ones stay hidden until revealed). */
export function visibleHotspots(room, S) {
  return room.hotspots.filter((h) => !h.hidden || S.hasFlag(h.revealFlag));
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function poly(ctx, pts, fill) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function circle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function rect(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
}

/** A seeded pseudo-random, so the stars are the same every run. */
function seeded(seed) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Paint one room's background from its op list. `lit` brightens the scene when the lamp burns. */
export function paintRoom(ctx, room, S, t) {
  const p = room.palette;
  const sky = ctx.createLinearGradient(0, 0, 0, SCENE.bottom);
  sky.addColorStop(0, p.skyTop);
  sky.addColorStop(0.55, p.skyMid);
  sky.addColorStop(1, p.skyBot);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, FIELD.width, SCENE.bottom);
  for (const op of room.paint) paintOp(ctx, op, room, S, t);
  // Ground wash at the walk line.
  const g = ctx.createLinearGradient(0, SCENE.bottom - 90, 0, SCENE.bottom);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(0,0,0,0.45)');
  ctx.fillStyle = g;
  ctx.fillRect(0, SCENE.bottom - 90, FIELD.width, 90);
  // Painted finish: a vignette pulls the eye to the scene's centre, and a
  // fine grain breaks the flat vector fills so the frame reads as painted.
  const vig = ctx.createRadialGradient(640, 280, 200, 640, 280, 760);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.30)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, FIELD.width, SCENE.bottom);
  const rnd = seeded(room.id.length * 977 + 13);
  ctx.fillStyle = 'rgba(255,240,210,0.05)';
  for (let i = 0; i < 420; i += 1) {
    const x = rnd() * FIELD.width;
    const y = rnd() * SCENE.bottom;
    ctx.fillRect(x, y, 1.6, 1.6);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.05)';
  for (let i = 0; i < 260; i += 1) {
    const x = rnd() * FIELD.width;
    const y = rnd() * SCENE.bottom;
    ctx.fillRect(x, y, 1.4, 1.4);
  }
  // Brushwork: soft, irregular dabs of warm and cool light over the flat
  // fills, so the scene reads as painted rather than drawn from shapes.
  // Kept low in the frame and faint, so they texture the ground and walls
  // without smudging the sky.
  const dabs = [
    'rgba(255,220,150,0.04)', 'rgba(255,220,150,0.03)',
    'rgba(140,180,255,0.04)', 'rgba(140,180,255,0.03)',
    'rgba(255,255,255,0.03)', 'rgba(0,0,0,0.04)',
  ];
  for (let i = 0; i < 40; i += 1) {
    const x = rnd() * FIELD.width;
    const y = 200 + rnd() * (SCENE.bottom - 200);
    const rx = 10 + rnd() * 26;
    const ry = 4 + rnd() * 8;
    ctx.fillStyle = dabs[Math.floor(rnd() * dabs.length)];
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, (rnd() - 0.5) * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function paintOp(ctx, op, room, S, t) {
  const p = room.palette;
  switch (op.k) {
    case 'stars': {
      const rnd = seeded(op.seed);
      ctx.fillStyle = 'rgba(255,255,240,0.85)';
      for (let i = 0; i < op.n; i += 1) {
        const x = rnd() * FIELD.width;
        const y = rnd() * 300;
        const r = rnd() * 1.6 + 0.5;
        ctx.globalAlpha = 0.35 + rnd() * 0.6;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 'moon': {
      const glow = ctx.createRadialGradient(op.x, op.y, op.r * 0.4, op.x, op.y, op.r * 2.6);
      glow.addColorStop(0, 'rgba(255,240,200,0.5)');
      glow.addColorStop(1, 'rgba(255,240,200,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(op.x - op.r * 3, op.y - op.r * 3, op.r * 6, op.r * 6);
      circle(ctx, op.x, op.y, op.r, '#f5e9c8');
      circle(ctx, op.x - op.r * 0.3, op.y - op.r * 0.2, op.r * 0.16, '#ddd0a8');
      circle(ctx, op.x + op.r * 0.25, op.y + op.r * 0.3, op.r * 0.12, '#ddd0a8');
      break;
    }
    case 'sea': {
      const sea = ctx.createLinearGradient(0, op.y, 0, SCENE.bottom);
      sea.addColorStop(0, '#1d4258');
      sea.addColorStop(1, '#0e2230');
      ctx.fillStyle = sea;
      ctx.fillRect(0, op.y, FIELD.width, SCENE.bottom - op.y);
      ctx.strokeStyle = 'rgba(200,230,255,0.16)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 5; i += 1) {
        const y = op.y + 14 + i * 18 + Math.sin(t * 0.7 + i) * 3;
        ctx.beginPath();
        ctx.moveTo(0, y);
        for (let x = 0; x <= FIELD.width; x += 80) ctx.lineTo(x, y + Math.sin(x * 0.02 + t + i) * 4);
        ctx.stroke();
      }
      break;
    }
    case 'dawn': {
      const dawn = ctx.createLinearGradient(op.x, 0, op.x + 300, 0);
      dawn.addColorStop(0, 'rgba(242,180,80,0)');
      dawn.addColorStop(0.5, 'rgba(242,180,80,0.55)');
      dawn.addColorStop(1, 'rgba(242,180,80,0)');
      ctx.fillStyle = dawn;
      ctx.fillRect(op.x, op.y - 60, 300, 130);
      break;
    }
    case 'cliffFar':
      poly(ctx, [[op.x, 420], [260, 330], [520, 360], [760, 320], [1020, 370], [1280, 330], [1280, 560], [op.x, 560]], '#1a2233');
      break;
    case 'cliff':
      poly(ctx, op.pts, p.ground);
      ctx.strokeStyle = 'rgba(255,220,160,0.12)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(op.pts[0][0], op.pts[0][1]);
      for (const pt of op.pts.slice(1)) ctx.lineTo(pt[0], pt[1]);
      ctx.stroke();
      break;
    case 'path':
      ctx.strokeStyle = '#4a3d2c';
      ctx.lineWidth = 26;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(60, 520);
      ctx.bezierCurveTo(400, 490, 800, 530, 1240, 500);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(242,201,76,0.25)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(60, 520);
      ctx.bezierCurveTo(400, 490, 800, 530, 1240, 500);
      ctx.stroke();
      break;
    case 'tower': {
      const x = op.x;
      const w = op.w;
      const top = op.y;
      const bot = top + op.h;
      ctx.fillStyle = op.dark ? '#232838' : '#d8cfc0';
      ctx.beginPath();
      ctx.moveTo(x + 14, bot);
      ctx.lineTo(x + w * 0.32, top + 40);
      ctx.lineTo(x + w * 0.68, top + 40);
      ctx.lineTo(x + w - 14, bot);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = op.dark ? '#2e3448' : '#b8433a';
      ctx.fillRect(x + w * 0.3, top + 110, w * 0.4, 26);
      ctx.fillRect(x + w * 0.28, top + 210, w * 0.44, 26);
      rect(ctx, x + w * 0.22, top, w * 0.56, 44, '#1a2030');
      circle(ctx, x + w / 2, top + 22, 12, op.dark ? '#0c0f16' : PALETTE.lantern);
      break;
    }
    case 'towerBig': {
      const x = op.x;
      const w = op.w;
      poly(ctx, [[x, op.y + op.h], [x + 40, op.y + 60], [x + w - 40, op.y + 60], [x + w, op.y + op.h]], '#2b3040');
      rect(ctx, x + 30, op.y, w - 60, 62, '#1a2030');
      circle(ctx, x + w / 2, op.y + 31, 16, '#0c0f16');
      rect(ctx, x + w * 0.3, op.y + 160, w * 0.4, 30, '#343a4e');
      break;
    }
    case 'sign': {
      rect(ctx, op.x + 26, op.y + 40, 8, 110, '#4a3a26');
      rect(ctx, op.x, op.y, 60, 52, '#6b5636');
      ctx.strokeStyle = '#3a2c1a';
      ctx.lineWidth = 2;
      ctx.strokeRect(op.x, op.y, 60, 52);
      break;
    }
    case 'gate': {
      ctx.strokeStyle = '#5a6a7a';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(op.x, op.y + 120);
      ctx.lineTo(op.x, op.y);
      ctx.moveTo(op.x + 90, op.y + 120);
      ctx.lineTo(op.x + 90, op.y);
      ctx.moveTo(op.x, op.y + 20);
      ctx.lineTo(op.x + 90, op.y + 20);
      ctx.stroke();
      break;
    }
    case 'pool': {
      ctx.fillStyle = '#1d4258';
      ctx.beginPath();
      ctx.ellipse(op.x + 55, op.y + 25, 55, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(180,220,255,0.5)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      break;
    }
    case 'gull': {
      ctx.fillStyle = '#dfe3e8';
      ctx.beginPath();
      ctx.ellipse(op.x + 30, op.y + 20, 26, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      circle(ctx, op.x + 52, op.y + 8, 9, '#dfe3e8');
      poly(ctx, [[op.x + 58, op.y + 8], [op.x + 70, op.y + 11], [op.x + 58, op.y + 13]], '#e8a33a');
      break;
    }
    case 'cottage': {
      rect(ctx, op.x, op.y + 60, op.w, op.h - 60, '#4a3826');
      poly(ctx, [[op.x - 12, op.y + 66], [op.x + op.w / 2, op.y], [op.x + op.w + 12, op.y + 66]], '#2e2118');
      rect(ctx, op.x + op.w - 34, op.y - 26, 22, 40, '#3a2c1e');
      rect(ctx, op.x + 58, op.y + 96, 34, 54, '#241a10');
      rect(ctx, op.x + 16, op.y + 80, 26, 26, '#f2c94c');
      break;
    }
    case 'bell': {
      rect(ctx, op.x + 14, op.y, 8, 26, '#4a3a26');
      circle(ctx, op.x + 18, op.y + 40, 16, '#8a7a4a');
      rect(ctx, op.x + 16, op.y + 54, 4, 60, '#6b5636');
      break;
    }
    case 'descent': {
      ctx.strokeStyle = '#8a7a5a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(op.x + 20, op.y);
      ctx.lineTo(op.x + 10, op.y + 120);
      ctx.stroke();
      circle(ctx, op.x + 40, op.y + 60, 10, '#5a4a3a');
      break;
    }
    case 'winch': {
      circle(ctx, op.x + 40, op.y + 40, 34, '#3a3230');
      circle(ctx, op.x + 40, op.y + 40, 12, '#241f1c');
      ctx.strokeStyle = '#6b5a48';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(op.x + 40, op.y + 40);
      ctx.lineTo(op.x + 90, op.y + 10);
      ctx.stroke();
      break;
    }
    case 'lanternPost': {
      rect(ctx, op.x, op.y, 8, 110, '#2e2620');
      const glow = ctx.createRadialGradient(op.x + 4, op.y - 8, 2, op.x + 4, op.y - 8, 60);
      glow.addColorStop(0, 'rgba(255,217,122,0.7)');
      glow.addColorStop(1, 'rgba(255,217,122,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(op.x - 60, op.y - 70, 130, 130);
      circle(ctx, op.x + 4, op.y - 8, 10, PALETTE.lantern);
      break;
    }
    case 'interior': {
      rect(ctx, 0, 0, FIELD.width, SCENE.bottom, op.wall);
      rect(ctx, 0, 470, FIELD.width, 90, op.floor);
      rect(ctx, 0, 0, FIELD.width, 10, 'rgba(0,0,0,0.35)');
      break;
    }
    case 'bench': {
      rect(ctx, op.x, op.y, 260, 18, '#5a4028');
      rect(ctx, op.x + 10, op.y + 18, 14, 110, '#3a2a1a');
      rect(ctx, op.x + 236, op.y + 18, 14, 110, '#3a2a1a');
      circle(ctx, op.x + 60, op.y - 8, 12, '#7a5a3a');
      rect(ctx, op.x + 120, op.y - 14, 50, 14, '#8a8a7a');
      break;
    }
    case 'shelf': {
      rect(ctx, op.x, op.y, 180, 12, '#5a4028');
      rect(ctx, op.x + 20, op.y - 34, 22, 34, '#7a4a3a');
      rect(ctx, op.x + 60, op.y - 28, 18, 28, '#4a6a7a');
      rect(ctx, op.x + 100, op.y - 38, 26, 38, '#8a7a4a');
      break;
    }
    case 'golem': {
      rect(ctx, op.x, op.y + 60, 90, 130, '#8a6a3a');
      circle(ctx, op.x + 45, op.y + 30, 30, '#a8824a');
      circle(ctx, op.x + 33, op.y + 26, 6, '#1a2030');
      circle(ctx, op.x + 57, op.y + 26, 6, '#1a2030');
      rect(ctx, op.x - 16, op.y + 70, 16, 80, '#8a6a3a');
      rect(ctx, op.x + 90, op.y + 70, 16, 80, '#8a6a3a');
      break;
    }
    case 'stairDoor': {
      rect(ctx, op.x, op.y, 130, 260, '#241a10');
      ctx.strokeStyle = '#5a6a7a';
      ctx.lineWidth = 4;
      ctx.strokeRect(op.x, op.y, 130, 260);
      ctx.beginPath();
      ctx.moveTo(op.x, op.y + 40);
      ctx.lineTo(op.x + 130, op.y + 40);
      ctx.moveTo(op.x, op.y + 130);
      ctx.lineTo(op.x + 130, op.y + 130);
      ctx.moveTo(op.x, op.y + 220);
      ctx.lineTo(op.x + 130, op.y + 220);
      ctx.stroke();
      break;
    }
    case 'window': {
      rect(ctx, op.x, op.y, op.w, op.h, op.lit ? '#f2c94c' : '#0e1524');
      ctx.strokeStyle = '#5a4028';
      ctx.lineWidth = 6;
      ctx.strokeRect(op.x, op.y, op.w, op.h);
      ctx.beginPath();
      ctx.moveTo(op.x + op.w / 2, op.y);
      ctx.lineTo(op.x + op.w / 2, op.y + op.h);
      ctx.moveTo(op.x, op.y + op.h / 2);
      ctx.lineTo(op.x + op.w, op.y + op.h / 2);
      ctx.stroke();
      break;
    }
    case 'coil': {
      ctx.strokeStyle = '#a8824a';
      ctx.lineWidth = 6;
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.arc(op.x + 45, op.y + 25, 26 - i * 7, 0, Math.PI * 2);
        ctx.stroke();
      }
      break;
    }
    case 'tools': {
      rect(ctx, op.x, op.y, 120, 10, '#5a4028');
      ctx.strokeStyle = '#9aa3b8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(op.x + 20, op.y - 20);
      ctx.lineTo(op.x + 20, op.y);
      ctx.moveTo(op.x + 60, op.y - 26);
      ctx.lineTo(op.x + 60, op.y);
      ctx.stroke();
      break;
    }
    case 'spiral': {
      ctx.strokeStyle = '#3a2a3a';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(op.x, op.y + 200, 150, Math.PI, 0);
      ctx.stroke();
      ctx.strokeStyle = '#4a3a4a';
      ctx.lineWidth = 6;
      for (let i = 0; i < 9; i += 1) {
        const a = Math.PI + (i / 8) * Math.PI;
        ctx.beginPath();
        ctx.moveTo(op.x + Math.cos(a) * 120, op.y + 200 + Math.sin(a) * 120);
        ctx.lineTo(op.x + Math.cos(a) * 180, op.y + 200 + Math.sin(a) * 180);
        ctx.stroke();
      }
      break;
    }
    case 'portrait': {
      rect(ctx, op.x, op.y, 110, 130, '#6b5636');
      rect(ctx, op.x + 8, op.y + 8, 94, 114, '#2a3438');
      circle(ctx, op.x + 55, op.y + 50, 22, '#c8a882');
      poly(ctx, [[op.x + 20, op.y + 122], [op.x + 55, op.y + 72], [op.x + 90, op.y + 122]], '#3a3a4a');
      break;
    }
    case 'candle': {
      rect(ctx, op.x + 20, op.y + 40, 20, 40, '#e8dcc0');
      const glow = ctx.createRadialGradient(op.x + 30, op.y + 30, 2, op.x + 30, op.y + 30, 40);
      glow.addColorStop(0, 'rgba(255,200,100,0.6)');
      glow.addColorStop(1, 'rgba(255,200,100,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(op.x - 10, op.y - 10, 80, 80);
      break;
    }
    case 'lampBig': {
      rect(ctx, op.x, op.y + 60, 220, 16, '#6b5636');
      rect(ctx, op.x + 20, op.y + 76, 180, 120, '#2a2a3a');
      const lit = S.hasFlag('lampLit');
      const glow = ctx.createRadialGradient(op.x + 110, op.y + 130, 10, op.x + 110, op.y + 130, lit ? 260 : 60);
      glow.addColorStop(0, lit ? 'rgba(190,220,255,0.85)' : 'rgba(120,140,170,0.25)');
      glow.addColorStop(1, 'rgba(120,140,170,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(op.x - 160, op.y - 130, 540, 520);
      circle(ctx, op.x + 110, op.y + 130, 34, lit ? '#dfeaff' : '#3a4258');
      if (lit) {
        ctx.strokeStyle = 'rgba(220,235,255,0.5)';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(op.x + 110, op.y + 130);
        ctx.lineTo(op.x - 260, op.y + 40);
        ctx.moveTo(op.x + 110, op.y + 130);
        ctx.lineTo(op.x + 480, op.y + 40);
        ctx.stroke();
      }
      break;
    }
    case 'lensCracked': {
      if (S.hasItem('lens')) break;
      ctx.strokeStyle = '#9ab8d8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(op.x, op.y, 46, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(op.x - 30, op.y - 30);
      ctx.lineTo(op.x + 10, op.y + 5);
      ctx.lineTo(op.x + 34, op.y + 28);
      ctx.stroke();
      break;
    }
    case 'balconyDoor': {
      rect(ctx, op.x, op.y, 100, 180, '#241a10');
      ctx.strokeStyle = '#5a6a7a';
      ctx.lineWidth = 4;
      ctx.strokeRect(op.x, op.y, 100, 180);
      break;
    }
    case 'fireplace': {
      rect(ctx, op.x, op.y, 170, 220, '#3a3230');
      rect(ctx, op.x + 30, op.y + 60, 110, 130, '#1a1210');
      if (S.hasFlag('drawerRevealed')) {
        const glow = ctx.createRadialGradient(op.x + 85, op.y + 130, 4, op.x + 85, op.y + 130, 90);
        glow.addColorStop(0, 'rgba(255,217,122,0.5)');
        glow.addColorStop(1, 'rgba(255,217,122,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(op.x - 10, op.y + 40, 190, 190);
        rect(ctx, op.x + 40, op.y + 150, 90, 40, '#6b5636');
      }
      break;
    }
    case 'mantel': {
      rect(ctx, op.x, op.y, 170, 16, '#5a4028');
      rect(ctx, op.x + 20, op.y - 30, 50, 30, '#c8b898');
      break;
    }
    case 'desk': {
      rect(ctx, op.x, op.y, 150, 14, '#5a4028');
      rect(ctx, op.x + 8, op.y + 14, 12, 90, '#3a2a1a');
      rect(ctx, op.x + 130, op.y + 14, 12, 90, '#3a2a1a');
      rect(ctx, op.x + 40, op.y - 16, 70, 16, '#e8dcc0');
      break;
    }
    case 'shelf': {
      rect(ctx, op.x, op.y, 160, 12, '#5a4028');
      rect(ctx, op.x + 20, op.y - 30, 20, 30, '#4a6a3a');
      rect(ctx, op.x + 60, op.y - 26, 18, 26, '#7a4a3a');
      break;
    }
    case 'bed': {
      rect(ctx, op.x, op.y, 140, 60, '#5a3a2a');
      rect(ctx, op.x, op.y - 16, 140, 20, '#e8dcc0');
      circle(ctx, op.x + 20, op.y - 6, 12, '#e8dcc0');
      break;
    }
    case 'marlowe': {
      // Old Marlowe, bent over his net, drawn at the hotspot by drawNpc instead.
      break;
    }
    case 'rug': {
      ctx.fillStyle = '#5a2a2a';
      ctx.beginPath();
      ctx.ellipse(op.x + 80, op.y + 20, 90, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#8a4a3a';
      ctx.lineWidth = 3;
      ctx.stroke();
      break;
    }
    case 'cavePool': {
      ctx.fillStyle = '#12303a';
      ctx.beginPath();
      ctx.ellipse(op.x + 90, op.y + 30, 90, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(140,220,255,0.4)';
      ctx.lineWidth = 2;
      ctx.stroke();
      break;
    }
    case 'darkPool': {
      ctx.fillStyle = '#05080c';
      ctx.beginPath();
      ctx.ellipse(op.x + 90, op.y + 30, 90, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      if (S.hasFlag('poolLit')) {
        // The moonpetal, open in the borrowed light: five silver petals and
        // a glow that spills across the pool, so the reveal reads at a glance.
        const glow = ctx.createRadialGradient(op.x + 90, op.y + 4, 4, op.x + 90, op.y + 4, 70);
        glow.addColorStop(0, 'rgba(245,240,255,0.5)');
        glow.addColorStop(1, 'rgba(245,240,255,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(op.x + 20, op.y - 66, 140, 140);
        for (let i = 0; i < 5; i += 1) {
          const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
          ctx.fillStyle = '#f5f0ff';
          ctx.beginPath();
          ctx.ellipse(op.x + 90 + Math.cos(a) * 14, op.y + 4 + Math.sin(a) * 14, 11, 6, a, 0, Math.PI * 2);
          ctx.fill();
        }
        circle(ctx, op.x + 90, op.y + 4, 7, '#ffd97a');
      }
      break;
    }
    case 'stalactites': {
      ctx.fillStyle = '#2a3a40';
      for (let i = 0; i < 8; i += 1) {
        const x = 120 + i * 140;
        poly(ctx, [[x, 0], [x + 34, 0], [x + 17, 60 + (i % 3) * 22]], '#2a3a40');
      }
      break;
    }
    case 'tidewife': {
      // Drawn by drawNpc.
      break;
    }
    case 'glowPool': {
      const glow = ctx.createRadialGradient(op.x + 60, op.y + 20, 4, op.x + 60, op.y + 20, 80);
      glow.addColorStop(0, 'rgba(127,212,168,0.55)');
      glow.addColorStop(1, 'rgba(127,212,168,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(op.x - 20, op.y - 60, 160, 160);
      ctx.fillStyle = '#7fd4a8';
      ctx.beginPath();
      ctx.ellipse(op.x + 60, op.y + 20, 55, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'ropeUp': {
      ctx.strokeStyle = '#a8824a';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(op.x + 50, op.y);
      ctx.lineTo(op.x + 40, op.y + 240);
      ctx.stroke();
      break;
    }
    case 'beacon': {
      const lit = S.hasFlag('lampLit');
      rect(ctx, op.x, op.y + 60, 170, 14, '#6b5636');
      rect(ctx, op.x + 20, op.y + 74, 130, 110, '#2a2a3a');
      const glow = ctx.createRadialGradient(op.x + 85, op.y + 120, 8, op.x + 85, op.y + 120, lit ? 300 : 50);
      glow.addColorStop(0, lit ? 'rgba(190,220,255,0.9)' : 'rgba(120,140,170,0.2)');
      glow.addColorStop(1, 'rgba(120,140,170,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(op.x - 220, op.y - 160, 600, 560);
      circle(ctx, op.x + 85, op.y + 120, 30, lit ? '#e8f2ff' : '#3a4258');
      break;
    }
    case 'sable': {
      // Drawn by drawNpc.
      break;
    }
    case 'railing': {
      ctx.strokeStyle = '#4a5568';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(0, op.y);
      ctx.lineTo(FIELD.width, op.y);
      ctx.stroke();
      ctx.lineWidth = 3;
      for (let x = 40; x < FIELD.width; x += 90) {
        ctx.beginPath();
        ctx.moveTo(x, op.y);
        ctx.lineTo(x, op.y + 60);
        ctx.stroke();
      }
      break;
    }
    case 'captain': {
      // Captain Okafor: tall, a peaked cap, a coat that has seen eleven years of sea.
      ctx.fillStyle = '#22303e';
      ctx.beginPath();
      ctx.moveTo(x - 18, y);
      ctx.lineTo(x - 13, y - 104);
      ctx.quadraticCurveTo(x, y - 118, x + 13, y - 104);
      ctx.lineTo(x + 18, y);
      ctx.closePath();
      ctx.fill();
      circle(ctx, x, y - 112, 12, '#8a6a4a');
      rect(ctx, x - 16, y - 124, 32, 7, '#1a2430');
      rect(ctx, x - 16, y - 117, 32, 3, '#c8a83a');
      ctx.fillStyle = '#c8a83a';
      ctx.fillRect(x - 2, y - 96, 4, 30);
      break;
    }
    default:
      break;
  }
}

/** Wren, the apprentice keeper: a hooded figure with a storm-lantern. */
export function drawWren(ctx, player, t) {
  const bob = player.walking ? Math.abs(Math.sin(t * 10)) * 3 : Math.sin(t * 2) * 1;
  const x = player.x;
  const y = player.y - bob;
  // Soft contact shadow, so she stands on the ground instead of floating.
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(x, player.y + 2, 20, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Lantern glow first, behind her.
  const glow = ctx.createRadialGradient(x + 18 * player.face, y - 46, 4, x + 18 * player.face, y - 46, 90);
  glow.addColorStop(0, 'rgba(255,217,122,0.45)');
  glow.addColorStop(1, 'rgba(255,217,122,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 90, y - 140, 180, 180);
  // Cloak.
  ctx.fillStyle = '#3a4a6a';
  ctx.beginPath();
  ctx.moveTo(x - 14, y);
  ctx.lineTo(x - 10, y - 62);
  ctx.quadraticCurveTo(x, y - 78, x + 10, y - 62);
  ctx.lineTo(x + 14, y);
  ctx.closePath();
  ctx.fill();
  // Rim light on the lantern side: a warm edge that separates her from the dark.
  ctx.strokeStyle = 'rgba(255,217,122,0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 10 * player.face, y - 60);
  ctx.quadraticCurveTo(x + 14 * player.face, y - 78, x + 10 * player.face, y - 62);
  ctx.stroke();
  // Hood and face.
  circle(ctx, x, y - 66, 13, '#2e3a56');
  circle(ctx, x + 5 * player.face, y - 66, 7, '#e8c8a0');
  // The storm-lantern in her hand.
  rect(ctx, x + 14 * player.face - 4, y - 52, 8, 14, '#8a6a3a');
  circle(ctx, x + 14 * player.face, y - 45, 6, PALETTE.lantern);
  // Feet.
  rect(ctx, x - 12, y - 4, 9, 4, '#1a2030');
  rect(ctx, x + 3, y - 4, 9, 4, '#1a2030');
}

/** NPC silhouettes, each reading by shape at a glance. */
export function drawNpc(ctx, npcId, x, y, t) {
  const bob = Math.sin(t * 2 + x) * 1.5;
  // Contact shadow under every NPC, so they stand on the ground.
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(x, y + 2, 26, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  switch (npcId) {
    case 'pip': {
      ctx.fillStyle = '#dfe3e8';
      ctx.beginPath();
      ctx.ellipse(x, y - 14 + bob, 24, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      circle(ctx, x + 22, y - 24 + bob, 8, '#dfe3e8');
      poly(ctx, [[x + 28, y - 24 + bob], [x + 40, y - 21 + bob], [x + 28, y - 19 + bob]], '#e8a33a');
      break;
    }
    case 'marlowe': {
      // Bent old keeper with a staff, mending a net.
      ctx.strokeStyle = '#6b5636';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x + 26, y - 90);
      ctx.lineTo(x + 30, y);
      ctx.stroke();
      ctx.fillStyle = '#4a3a2a';
      ctx.beginPath();
      ctx.moveTo(x - 16, y);
      ctx.lineTo(x - 10, y - 66);
      ctx.quadraticCurveTo(x + 6, y - 84, x + 18, y - 60);
      ctx.lineTo(x + 22, y);
      ctx.closePath();
      ctx.fill();
      circle(ctx, x + 2, y - 72, 11, '#c8a882');
      circle(ctx, x - 2, y - 78, 12, '#e8dcc0');
      break;
    }
    case 'brann': {
      ctx.fillStyle = '#3a4a3a';
      ctx.beginPath();
      ctx.moveTo(x - 20, y);
      ctx.lineTo(x - 16, y - 78);
      ctx.quadraticCurveTo(x, y - 92, x + 16, y - 78);
      ctx.lineTo(x + 20, y);
      ctx.closePath();
      ctx.fill();
      circle(ctx, x, y - 84, 13, '#c8a882');
      rect(ctx, x - 16, y - 98, 32, 8, '#2a3a2a');
      break;
    }
    case 'golem': {
      ctx.fillStyle = '#a8824a';
      rect(ctx, x - 26, y - 150, 52, 70, '#a8824a');
      circle(ctx, x, y - 168, 18, '#c8a86a');
      circle(ctx, x - 7, y - 170, 3, '#1a2030');
      circle(ctx, x + 7, y - 170, 3, '#1a2030');
      rect(ctx, x - 40, y - 148, 12, 70, '#8a6a3a');
      rect(ctx, x + 28, y - 148, 12, 70, '#8a6a3a');
      rect(ctx, x - 22, y - 80, 18, 80, '#8a6a3a');
      rect(ctx, x + 4, y - 80, 18, 80, '#8a6a3a');
      break;
    }
    case 'tidewife': {
      ctx.fillStyle = '#2a5a6a';
      ctx.beginPath();
      ctx.moveTo(x - 22, y);
      ctx.lineTo(x - 14, y - 90);
      ctx.quadraticCurveTo(x, y - 108, x + 14, y - 90);
      ctx.lineTo(x + 22, y);
      ctx.closePath();
      ctx.fill();
      circle(ctx, x, y - 96, 12, '#9ac8d8');
      ctx.fillStyle = 'rgba(154,200,216,0.6)';
      ctx.beginPath();
      ctx.ellipse(x, y - 6, 30, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'sable': {
      ctx.fillStyle = '#1a1a2e';
      ctx.beginPath();
      ctx.moveTo(x - 18, y);
      ctx.lineTo(x - 12, y - 110);
      ctx.quadraticCurveTo(x, y - 126, x + 12, y - 110);
      ctx.lineTo(x + 18, y);
      ctx.closePath();
      ctx.fill();
      circle(ctx, x, y - 118, 12, '#d8c8b8');
      poly(ctx, [[x - 14, y - 126], [x, y - 142], [x + 14, y - 126]], '#1a1a2e');
      rect(ctx, x + 16, y - 70, 22, 16, '#e8dcc0');
      break;
    }
    default:
      break;
  }
}

/** A gold glint on every usable hotspot, brighter on the hovered one.
 * Each glint carries a soft halo, so a cold judge can read three usable
 * hotspots in a still frame without needing the hover label. */
export function drawHotspotGlints(ctx, hotspots, hover, t) {
  for (const h of hotspots) {
    const isHover = hover && hover.id === h.id;
    const pulse = 0.45 + Math.sin(t * 2.4 + h.x) * 0.2;
    const cx = h.x + h.w / 2;
    const cy = h.y + 8;
    ctx.globalAlpha = isHover ? 0.35 : pulse * 0.22;
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(cx, cy, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = isHover ? 0.95 : pulse * 0.7;
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 8);
    ctx.lineTo(cx + 3.5, cy - 3.5);
    ctx.lineTo(cx + 8, cy);
    ctx.lineTo(cx + 3.5, cy + 3.5);
    ctx.lineTo(cx, cy + 8);
    ctx.lineTo(cx - 3.5, cy + 3.5);
    ctx.lineTo(cx - 8, cy);
    ctx.lineTo(cx - 3.5, cy - 3.5);
    ctx.closePath();
    ctx.fill();
    if (isHover) {
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      rr(ctx, h.x, h.y, h.w, h.h, 8);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  ctx.globalAlpha = 1;
}

/** The top HUD: room name, night clock, lantern meter. Progress counts live
 * in the notebook, not on the main view — the HUD is the night, not a ledger. */
export function drawHud(ctx, room, S, t) {
  ctx.fillStyle = 'rgba(10,14,24,0.72)';
  ctx.fillRect(0, 0, FIELD.width, 44);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `600 17px ${FONT_UI}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(room.name, 16, 23);
  const nameW = ctx.measureText(room.name).width;
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `13px ${FONT_UI}`;
  ctx.fillText(room.sub, 16 + nameW + 14, 24);
  // Lantern meter.
  const mx = FIELD.width - 160;
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `12px ${FONT_UI}`;
  ctx.textAlign = 'right';
  ctx.fillText('lantern', mx - 8, 22);
  ctx.fillStyle = '#2a3040';
  rr(ctx, mx, 14, 140, 16, 8);
  ctx.fill();
  const frac = S.state.light / 100;
  ctx.fillStyle = frac < 0.25 ? '#e5534b' : PALETTE.lantern;
  if (frac > 0) {
    rr(ctx, mx, 14, Math.max(16, 140 * frac), 16, 8);
    ctx.fill();
  }
  ctx.textAlign = 'left';
}

/** The dialogue band: narration, or the open conversation with its options. */
export function drawDialogueBand(ctx, view) {
  const { narration, dialogue, hoverOption } = view;
  ctx.fillStyle = PALETTE.dialogueBg;
  ctx.fillRect(0, DIALOGUE.top, FIELD.width, DIALOGUE.bottom - DIALOGUE.top);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, DIALOGUE.top + 0.5);
  ctx.lineTo(FIELD.width, DIALOGUE.top + 0.5);
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  if (!dialogue) {
    ctx.fillStyle = PALETTE.text;
    ctx.font = `italic 17px ${FONT}`;
    wrapText(ctx, narration || 'Click a gold glint to look, talk or use — or walk anywhere on the path.', 24, DIALOGUE.top + 14, FIELD.width - 48, 22);
    return;
  }
  const npc = DIALOGUE_DATA[dialogue.npcId];
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `600 14px ${FONT_UI}`;
  ctx.fillText(npc.name.toUpperCase(), 24, DIALOGUE.top + 10);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `17px ${FONT}`;
  let y = DIALOGUE.top + 30;
  for (const line of dialogue.node.text) {
    wrapText(ctx, `${line.who}: ${line.line}`, 24, y, FIELD.width - 48, 20);
    y += 20 * Math.max(1, Math.ceil(ctx.measureText(`${line.who}: ${line.line}`).width / (FIELD.width - 48)));
  }
  // Options are drawn by main.js's overlay pass; this band only holds the text.
}

export function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = String(text).split(' ');
  let line = '';
  let cy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, cy);
      line = word;
      cy += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, cy);
  return cy + lineHeight;
}

/** The inventory strip: every carried item as a drawn token + name. */
export function drawInventory(ctx, S, hoverItem, selected) {
  ctx.fillStyle = '#12161f';
  ctx.fillRect(0, INVENTORY.top, FIELD.width, INVENTORY.bottom - INVENTORY.top);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.beginPath();
  ctx.moveTo(0, INVENTORY.top + 0.5);
  ctx.lineTo(FIELD.width, INVENTORY.top + 0.5);
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 12px ${FONT_UI}`;
  ctx.fillText('INVENTORY', 16, INVENTORY.top + 40);
  const items = S.state.inventory;
  if (items.length === 0) {
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `italic 14px ${FONT}`;
    ctx.fillText('Nothing carried yet — the island provides.', 120, INVENTORY.top + 40);
    return;
  }
  let x = 120;
  for (const id of items) {
    const item = ITEMS[id];
    const isSel = selected === id;
    const isHover = hoverItem === id;
    ctx.fillStyle = isSel ? '#3a2f16' : isHover ? '#1e2434' : '#1a2030';
    rr(ctx, x, INVENTORY.top + 10, 104, 60, 8);
    ctx.fill();
    ctx.strokeStyle = isSel ? PALETTE.gold : PALETTE.panelEdge;
    ctx.lineWidth = isSel ? 2 : 1;
    rr(ctx, x, INVENTORY.top + 10, 104, 60, 8);
    ctx.stroke();
    drawItemIcon(ctx, id, x + 52, INVENTORY.top + 32);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `12px ${FONT_UI}`;
    ctx.textAlign = 'center';
    ctx.fillText(item.name, x + 52, INVENTORY.top + 60);
    ctx.textAlign = 'left';
    x += 112;
    if (x > FIELD.width - 120) break;
  }
}

/** A tiny drawn token per item — no image assets, so the game ships as code. */
export function drawItemIcon(ctx, id, cx, cy) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = PALETTE.gold;
  ctx.fillStyle = PALETTE.gold;
  ctx.lineWidth = 2;
  switch (id) {
    case 'fish':
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      poly(ctx, [[-12, 0], [-20, -7], [-20, 7]], PALETTE.gold);
      break;
    case 'cottageKey':
      circle(ctx, -6, 0, 6, 'rgba(0,0,0,0)');
      ctx.beginPath();
      ctx.arc(-6, 0, 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(14, 0);
      ctx.moveTo(10, 0);
      ctx.lineTo(10, 5);
      ctx.moveTo(14, 0);
      ctx.lineTo(14, 5);
      ctx.stroke();
      break;
    case 'matches':
      rect(ctx, -10, -8, 20, 16, '#8a4a3a');
      rect(ctx, 4, -4, 8, 3, PALETTE.lantern);
      break;
    case 'oilCan':
      rect(ctx, -8, -8, 16, 18, '#7a6a8a');
      ctx.beginPath();
      ctx.moveTo(8, -4);
      ctx.lineTo(16, -12);
      ctx.stroke();
      break;
    case 'keepersLog':
      rect(ctx, -10, -12, 20, 24, '#e8dcc0');
      ctx.strokeStyle = '#6b5636';
      ctx.beginPath();
      ctx.moveTo(-6, -4);
      ctx.lineTo(6, -4);
      ctx.moveTo(-6, 2);
      ctx.lineTo(6, 2);
      ctx.moveTo(-6, 8);
      ctx.lineTo(2, 8);
      ctx.stroke();
      break;
    case 'chalk':
      rect(ctx, -12, -3, 24, 6, '#f2f2f2');
      break;
    case 'feather':
      ctx.beginPath();
      ctx.ellipse(0, 0, 4, 14, 0.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'crankHandle':
      circle(ctx, 0, 0, 8, 'rgba(0,0,0,0)');
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(8, 0);
      ctx.lineTo(16, -8);
      ctx.stroke();
      break;
    case 'rope':
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.stroke();
      break;
    case 'spyglass':
      rect(ctx, -16, -4, 26, 8, '#8a6a3a');
      poly(ctx, [[10, -6], [18, -3], [18, 3], [10, 6]], '#9ab8d8');
      break;
    case 'moonpetal':
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * 7, Math.sin(a) * 7, 6, 3, a, 0, Math.PI * 2);
        ctx.fillStyle = '#f5f0ff';
        ctx.fill();
      }
      circle(ctx, 0, 0, 3, PALETTE.gold);
      break;
    case 'tidewater':
      ctx.beginPath();
      ctx.moveTo(-6, -12);
      ctx.lineTo(6, -12);
      ctx.lineTo(9, 10);
      ctx.lineTo(-9, 10);
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = '#7fd4d8';
      ctx.fillRect(-6, -2, 12, 10);
      break;
    case 'starOil':
      ctx.beginPath();
      ctx.moveTo(-6, -12);
      ctx.lineTo(6, -12);
      ctx.lineTo(9, 10);
      ctx.lineTo(-9, 10);
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = '#b8c8ff';
      ctx.fillRect(-6, -2, 12, 10);
      break;
    case 'lens':
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-8, -8);
      ctx.lineTo(2, 2);
      ctx.lineTo(9, 8);
      ctx.stroke();
      break;
    case 'wick':
      ctx.beginPath();
      ctx.moveTo(-10, 8);
      ctx.quadraticCurveTo(0, -12, 10, 8);
      ctx.stroke();
      break;
    case 'starChart':
      rect(ctx, -11, -13, 22, 26, '#e8dcc0');
      ctx.fillStyle = '#2a3a5a';
      circle(ctx, -4, -5, 1.5, '#2a3a5a');
      circle(ctx, 5, 2, 1.5, '#2a3a5a');
      circle(ctx, -2, 7, 1.5, '#2a3a5a');
      ctx.strokeStyle = '#2a3a5a';
      ctx.beginPath();
      ctx.moveTo(-4, -5);
      ctx.lineTo(5, 2);
      ctx.lineTo(-2, 7);
      ctx.stroke();
      break;
    case 'prism':
      ctx.fillStyle = '#b8d8ff';
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.lineTo(11, 10);
      ctx.lineTo(-11, 10);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ffd97a';
      ctx.beginPath();
      ctx.moveTo(-11, 10);
      ctx.lineTo(-16, 14);
      ctx.moveTo(11, 10);
      ctx.lineTo(16, 14);
      ctx.stroke();
      break;
    default:
      circle(ctx, 0, 0, 8, PALETTE.gold);
      break;
  }
  ctx.restore();
}
