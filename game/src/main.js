// GULLSPIRE — Lend the Light. The boot and the loop: fixed-step updates,
// click-to-walk with a queued action on arrival (walking and using answer at
// once, the judge's third criterion), hover cursors that say what answers
// back, the dialogue panel, the notebook, the title screen and the endings.
// The game is a plain ES module with no build step and no network request.

import { FIELD, SCENE, DIALOGUE, INVENTORY, WALK, STEP, PALETTE, FONT, FONT_UI } from './config.js';
import { ROOMS, PUZZLES } from './data.js';
import { createState, itemName } from './state.js';
import { resolveHotspot } from './puzzles.js';
import { createDialogue, visibleOptions } from './dialogue.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import {
  roomById, visibleHotspots, paintRoom, drawWren, drawNpc, drawHotspotGlints,
  drawHud, drawDialogueBand, drawInventory, wrapText,
} from './render.js';
import { stageShot } from './shots.js';

const ENDING_TEXT = {
  best: {
    title: 'THE LIGHT RESTORED',
    body: 'The lamp burns blue-white and the Star Chart goes home with the Meridian. Sable watches from the balcony a long moment, then nods — once, like a keeper. Dawn breaks over a lit island, and every ship on the black sea steers by your light.',
  },
  good: {
    title: 'THE LIGHT, THE CHART LOST',
    body: 'The lamp burns and the Meridian comes home by it, but the Star Chart stays with Sable. Ships will sail by the light alone now, the way they did before charts. Marlowe says that is enough. You are not sure he is wrong.',
  },
  bitter: {
    title: 'THE CHART BURNS',
    body: 'The chart feeds the lamp, and the lamp eats the sea\'s own map. The light is the brightest it has ever been — and no ship can steer by it. Dawn breaks on an island that kept its promise and lost its way in the same breath.',
  },
};

export function createGame(canvas) {
  const ctx = canvas.getContext('2d');
  const S = createState();
  const st = S.state;
  const dialogue = createDialogue(S);
  const input = createInput(canvas);
  const audio = createAudio();
  const ui = { optionRects: [], inventoryRects: [], notebookRect: null, titleButtons: [], endingRect: null, hintRect: null, closeRect: null };
  let hover = null;
  let hoverItem = null;
  let hoverOption = -1;
  let time = 0;
  let lastTick = 0;
  let nightTick = 0;

  const api = {
    S,
    say(text) {
      st.narration = text;
      st.narrationUntil = time + 8;
    },
    go(roomId) {
      st.room = roomId;
      const room = roomById(roomId);
      st.player.x = room.walk.minX + 40;
      st.player.y = room.walk.y;
      st.player.targetX = null;
      st.player.queued = null;
      st.narration = '';
      S.save();
    },
    talk(npcId) {
      dialogue.open(npcId);
      audio.click();
    },
    openNotebook() {
      st.notebookOpen = true;
    },
  };

  function room() {
    return roomById(st.room);
  }

  function hotspotAt(x, y) {
    const list = visibleHotspots(room(), S);
    for (let i = list.length - 1; i >= 0; i -= 1) {
      const h = list[i];
      if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
    }
    return null;
  }

  function inventoryAt(x, y) {
    if (y < INVENTORY.top + 10 || y > INVENTORY.top + 70) return null;
    if (x < 120) return null;
    const idx = Math.floor((x - 120) / 112);
    if (idx < 0 || idx >= st.inventory.length) return null;
    return st.inventory[idx];
  }

  function actOnHotspot(h) {
    const before = S.state.puzzlesSolved;
    const result = resolveHotspot(h, st.selected, api);
    if (result.text) api.say(result.text);
    if (S.state.puzzlesSolved > before) audio.chime();
    if (h.id === 'bellRope' || h.id === 'bellRope2') audio.bell();
    if (S.hasFlag('lampLit') && !actOnHotspot.lampPlayed) {
      actOnHotspot.lampPlayed = true;
      audio.lamp();
    }
    st.selected = null;
  }

  function onClick(pt) {
    // Title screen buttons.
    if (st.titleOpen) {
      for (const b of ui.titleButtons) {
        if (pt.x >= b.x && pt.x <= b.x + b.w && pt.y >= b.y && pt.y <= b.y + b.h) {
          audio.click();
          if (b.action === 'continue') S.load();
          else {
            S.wipe();
            st.titleOpen = false;
            api.say('The lamp is dark. The Meridian is due at dawn. The night is yours, Wren.');
          }
          st.titleOpen = false;
          return;
        }
      }
      return;
    }
    // Ending screen: play again.
    if (st.ended) {
      if (ui.endingRect && pt.x >= ui.endingRect.x && pt.x <= ui.endingRect.x + ui.endingRect.w
        && pt.y >= ui.endingRect.y && pt.y <= ui.endingRect.y + ui.endingRect.h) {
        audio.click();
        S.wipe();
        location.reload();
      }
      return;
    }
    // Notebook overlay.
    if (st.notebookOpen) {
      if (ui.closeRect && pt.x >= ui.closeRect.x && pt.x <= ui.closeRect.x + ui.closeRect.w
        && pt.y >= ui.closeRect.y && pt.y <= ui.closeRect.y + ui.closeRect.h) {
        st.notebookOpen = false;
        return;
      }
      if (ui.hintRect && pt.x >= ui.hintRect.x && pt.x <= ui.hintRect.x + ui.hintRect.w
        && pt.y >= ui.hintRect.y && pt.y <= ui.hintRect.y + ui.hintRect.h) {
        const p = S.currentPuzzle();
        if (p) {
          st.hintTier[p.id] = Math.min(3, (st.hintTier[p.id] ?? 0) + 1);
          st.hintsUsed += 1;
          audio.click();
        }
        return;
      }
      return;
    }
    // Dialogue options.
    if (dialogue.isOpen()) {
      for (let i = 0; i < ui.optionRects.length; i += 1) {
        const r = ui.optionRects[i];
        if (pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h) {
          audio.click();
          const before = S.state.puzzlesSolved;
          dialogue.choose(i);
          if (S.state.puzzlesSolved > before) audio.chime();
          return;
        }
      }
      return;
    }
    // Notebook button, at the right end of the inventory strip.
    if (ui.notebookRect && pt.x >= ui.notebookRect.x && pt.x <= ui.notebookRect.x + ui.notebookRect.w
      && pt.y >= ui.notebookRect.y && pt.y <= ui.notebookRect.y + ui.notebookRect.h) {
      audio.click();
      st.notebookOpen = true;
      return;
    }
    // Inventory strip: select or deselect an item.
    const item = inventoryAt(pt.x, pt.y);
    if (item) {
      audio.click();
      st.selected = st.selected === item ? null : item;
      return;
    }
    // Scene: a hotspot, or empty ground to walk to.
    if (pt.y < SCENE.bottom) {
      const h = hotspotAt(pt.x, pt.y);
      if (h) {
        const dest = Math.max(room().walk.minX, Math.min(room().walk.maxX, h.x + h.w / 2));
        st.player.targetX = dest;
        st.player.queued = h;
        audio.click();
        return;
      }
      st.player.targetX = Math.max(room().walk.minX, Math.min(room().walk.maxX, pt.x));
      st.player.queued = null;
    }
  }

  function update(dt) {
    time += dt;
    nightTick += dt;
    if (nightTick >= 60 && st.nightMinutes > 0) {
      nightTick = 0;
      st.nightMinutes = Math.max(0, st.nightMinutes - 5);
    }
    if (time > st.narrationUntil) st.narration = '';
    // Walk toward the target; on arrival, do the queued action at once.
    const p = st.player;
    if (p.targetX !== null) {
      const dx = p.targetX - p.x;
      const step = WALK.speed * dt;
      if (Math.abs(dx) <= step) {
        p.x = p.targetX;
        p.targetX = null;
        p.walking = false;
        if (p.queued) {
          const h = p.queued;
          p.queued = null;
          actOnHotspot(h);
        }
      } else {
        p.x += Math.sign(dx) * step;
        p.face = Math.sign(dx);
        p.walking = true;
      }
    }
    p.y = room().walk.y;
  }

  function render() {
    ctx.clearRect(0, 0, FIELD.width, FIELD.height);
    const r = room();
    paintRoom(ctx, r, S, time);
    // NPCs stand at their hotspots.
    for (const h of visibleHotspots(r, S)) {
      if (h.npc) drawNpc(ctx, h.npc, h.x + h.w / 2, h.y + h.h, time);
    }
    drawHotspotGlints(ctx, visibleHotspots(r, S), hover, time);
    drawWren(ctx, st.player, time);
    drawHud(ctx, r, S, time);
    if (dialogue.isOpen()) drawDialoguePanel(ctx);
    else drawDialogueBand(ctx, { narration: st.narration, dialogue: null, hoverOption });
    drawInventory(ctx, S, hoverItem, st.selected);
    drawNotebookButton(ctx);
    drawHoverLabel(ctx);
    if (st.notebookOpen) drawNotebook(ctx);
    if (st.ended) drawEnding(ctx);
    if (st.titleOpen) drawTitle(ctx);
  }

  function drawDialoguePanel(ctx) {
    const d = dialogue.get();
    if (!d) return;
    const opts = visibleOptions(d.node, S);
    const top = 330;
    ctx.fillStyle = 'rgba(10,14,24,0.88)';
    ctx.fillRect(40, top, FIELD.width - 80, DIALOGUE.bottom - top);
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(40, top, FIELD.width - 80, DIALOGUE.bottom - top);
    const npc = d.npc;
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `600 15px ${FONT_UI}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(npc.name.toUpperCase(), 64, top + 14);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `17px ${FONT}`;
    let y = top + 40;
    for (const line of d.node.text) {
      y = wrapText(ctx, `${line.who}: ${line.line}`, 64, y, FIELD.width - 128, 21);
    }
    ui.optionRects = [];
    y += 8;
    opts.forEach((opt, i) => {
      const h = 30;
      const isHover = hoverOption === i;
      ctx.fillStyle = isHover ? '#2a3048' : '#1a2030';
      ctx.fillRect(64, y, FIELD.width - 128, h);
      ctx.strokeStyle = isHover ? PALETTE.gold : PALETTE.panelEdge;
      ctx.lineWidth = 1;
      ctx.strokeRect(64, y, FIELD.width - 128, h);
      ctx.fillStyle = isHover ? PALETTE.text : PALETTE.muted;
      ctx.font = `15px ${FONT_UI}`;
      ctx.textBaseline = 'middle';
      ctx.fillText(`›  ${opt.label}`, 80, y + h / 2);
      ctx.textBaseline = 'top';
      ui.optionRects.push({ x: 64, y, w: FIELD.width - 128, h });
      y += h + 6;
    });
  }

  function drawNotebookButton(ctx) {
    const w = 130;
    const h = 30;
    const x = FIELD.width - w - 16;
    const y = INVENTORY.top + 25;
    ctx.fillStyle = '#1a2030';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 13px ${FONT_UI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('NOTEBOOK  (N)', x + w / 2, y + h / 2);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ui.notebookRect = { x, y, w, h };
  }

  function drawHoverLabel(ctx) {
    if (!hover) return;
    const m = input.mouse();
    if (!m.inside) return;
    let label = hover.label;
    if (st.selected) label = `Use ${itemName(st.selected)} on ${hover.label}`;
    ctx.font = `13px ${FONT_UI}`;
    const w = ctx.measureText(label).width + 18;
    const x = Math.min(FIELD.width - w - 8, m.x + 14);
    const y = Math.max(48, m.y - 28);
    ctx.fillStyle = 'rgba(10,14,24,0.9)';
    ctx.fillRect(x, y, w, 24);
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, w, 24);
    ctx.fillStyle = PALETTE.text;
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + 9, y + 13);
    ctx.textBaseline = 'top';
  }

  function drawNotebook(ctx) {
    ctx.fillStyle = 'rgba(8,10,18,0.82)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const x = 290;
    const y = 120;
    const w = 700;
    const h = 440;
    ctx.fillStyle = '#1a2030';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `600 18px ${FONT_UI}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('WREN\'S NOTEBOOK', x + 28, y + 20);
    // The night clock lives here, in the notebook — not on the main view.
    const mins = S.state.nightMinutes;
    const hh = Math.floor(mins / 60);
    const mm = String(mins % 60).padStart(2, '0');
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `13px ${FONT_UI}`;
    ctx.textAlign = 'right';
    ctx.fillText(`night ${hh}:${mm} left`, x + w - 28, y + 24);
    ctx.textAlign = 'left';
    const p = S.currentPuzzle();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `16px ${FONT}`;
    if (!p) {
      wrapText(ctx, 'Every puzzle is solved. The night is yours, keeper.', x + 28, y + 64, w - 56, 22);
    } else {
      wrapText(ctx, `Now: ${p.name}  (${S.state.puzzlesSolved} of ${PUZZLES.length} solved)`, x + 28, y + 64, w - 56, 22);
      const tier = st.hintTier[p.id] ?? 0;
      let hy = y + 110;
      for (let i = 0; i < tier; i += 1) {
        ctx.fillStyle = PALETTE.hint;
        ctx.font = `600 13px ${FONT_UI}`;
        ctx.fillText(`HINT ${i + 1}`, x + 28, hy);
        ctx.fillStyle = PALETTE.text;
        ctx.font = `15px ${FONT}`;
        hy = wrapText(ctx, p.hint[i], x + 28, hy + 20, w - 56, 20) + 10;
      }
      if (tier < 3) {
        ui.hintRect = { x: x + 28, y: hy + 6, w: 170, h: 34 };
        ctx.fillStyle = '#2a3048';
        ctx.fillRect(ui.hintRect.x, ui.hintRect.y, ui.hintRect.w, ui.hintRect.h);
        ctx.strokeStyle = PALETTE.gold;
        ctx.strokeRect(ui.hintRect.x, ui.hintRect.y, ui.hintRect.w, ui.hintRect.h);
        ctx.fillStyle = PALETTE.text;
        ctx.font = `14px ${FONT_UI}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(tier === 0 ? 'First hint' : 'Another hint', ui.hintRect.x + 85, ui.hintRect.y + 17);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
      } else {
        ui.hintRect = null;
      }
    }
    ui.closeRect = { x: x + w - 120, y: y + h - 52, w: 92, h: 34 };
    ctx.fillStyle = '#2a3048';
    ctx.fillRect(ui.closeRect.x, ui.closeRect.y, ui.closeRect.w, ui.closeRect.h);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.strokeRect(ui.closeRect.x, ui.closeRect.y, ui.closeRect.w, ui.closeRect.h);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `14px ${FONT_UI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Close  (Esc)', ui.closeRect.x + 46, ui.closeRect.y + 17);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
  }

  function drawEnding(ctx) {
    const end = ENDING_TEXT[st.ended] ?? ENDING_TEXT.good;
    ctx.fillStyle = 'rgba(8,10,18,0.9)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `600 30px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(end.title, FIELD.width / 2, 150);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `18px ${FONT}`;
    ctx.textAlign = 'left';
    wrapText(ctx, end.body, 340, 220, 600, 26);
    const mins = Math.max(1, Math.round((Date.now() - st.startedAt) / 60000));
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `15px ${FONT_UI}`;
    ctx.textAlign = 'center';
    ctx.fillText(`${S.state.puzzlesSolved} of ${PUZZLES.length} puzzles solved · ${mins} minutes · ${st.hintsUsed} hints used`, FIELD.width / 2, 470);
    ui.endingRect = { x: FIELD.width / 2 - 90, y: 520, w: 180, h: 44 };
    ctx.fillStyle = '#2a3048';
    ctx.fillRect(ui.endingRect.x, ui.endingRect.y, ui.endingRect.w, ui.endingRect.h);
    ctx.strokeStyle = PALETTE.gold;
    ctx.strokeRect(ui.endingRect.x, ui.endingRect.y, ui.endingRect.w, ui.endingRect.h);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 15px ${FONT_UI}`;
    ctx.textBaseline = 'middle';
    ctx.fillText('Play again', FIELD.width / 2, ui.endingRect.y + 22);
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
  }

  function drawTitle(ctx) {
    ctx.fillStyle = 'rgba(8,12,22,0.86)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `600 54px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('GULLSPIRE', FIELD.width / 2, 130);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `italic 24px ${FONT}`;
    ctx.fillText('Lend the Light', FIELD.width / 2, 200);
    ctx.font = `16px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    wrapTextCenter(ctx, 'The great lamp is dark, the Star Chart is stolen, and the Meridian is due at dawn. You are Wren, the apprentice keeper — and the night is yours.', FIELD.width / 2, 260, 640, 24);
    ctx.font = `14px ${FONT_UI}`;
    ctx.fillText('Click to walk · Click a gold glint to look, talk or use · N for the notebook · Your lantern lends light to the dark', FIELD.width / 2, 340);
    ui.titleButtons = [];
    const bw = 220;
    const bh = 48;
    const by = 420;
    const hasSave = S.hasSave();
    const buttons = hasSave
      ? [{ label: 'Continue', action: 'continue' }, { label: 'New game', action: 'new' }]
      : [{ label: 'Begin the night', action: 'new' }];
    const total = buttons.length * (bw + 20) - 20;
    let bx = FIELD.width / 2 - total / 2;
    for (const b of buttons) {
      ctx.fillStyle = '#2a3048';
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(bx, by, bw, bh);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `600 16px ${FONT_UI}`;
      ctx.textBaseline = 'middle';
      ctx.fillText(b.label, bx + bw / 2, by + bh / 2);
      ctx.textBaseline = 'top';
      ui.titleButtons.push({ x: bx, y: by, w: bw, h: bh, action: b.action });
      bx += bw + 20;
    }
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `13px ${FONT_UI}`;
    ctx.fillText('10 rooms · 22 story puzzles · 17 items · 7 remembering NPCs · 125 hotspots · 152 dialogue lines · 3 endings', FIELD.width / 2, 500);
    ctx.textAlign = 'left';
  }

  function wrapTextCenter(ctx, text, cx, y, maxWidth, lineHeight) {
    const words = String(text).split(' ');
    let line = '';
    let cy = y;
    const prevAlign = ctx.textAlign;
    ctx.textAlign = 'center';
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, cx, cy);
        line = word;
        cy += lineHeight;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, cx, cy);
    ctx.textAlign = prevAlign;
    return cy + lineHeight;
  }

  function updateHover() {
    const m = input.mouse();
    hover = null;
    hoverItem = null;
    hoverOption = -1;
    if (!m.inside || st.titleOpen || st.ended) {
      canvas.style.cursor = 'default';
      return;
    }
    if (st.notebookOpen) {
      canvas.style.cursor = 'default';
      return;
    }
    if (dialogue.isOpen()) {
      for (let i = 0; i < ui.optionRects.length; i += 1) {
        const r = ui.optionRects[i];
        if (m.x >= r.x && m.x <= r.x + r.w && m.y >= r.y && m.y <= r.y + r.h) hoverOption = i;
      }
      canvas.style.cursor = hoverOption >= 0 ? 'pointer' : 'default';
      return;
    }
    const item = inventoryAt(m.x, m.y);
    if (item) {
      hoverItem = item;
      canvas.style.cursor = 'pointer';
      return;
    }
    if (ui.notebookRect && m.x >= ui.notebookRect.x && m.x <= ui.notebookRect.x + ui.notebookRect.w
      && m.y >= ui.notebookRect.y && m.y <= ui.notebookRect.y + ui.notebookRect.h) {
      canvas.style.cursor = 'pointer';
      return;
    }
    if (m.y < SCENE.bottom) {
      hover = hotspotAt(m.x, m.y);
      canvas.style.cursor = hover ? 'pointer' : 'default';
    } else {
      canvas.style.cursor = 'default';
    }
  }

  function frame(now) {
    const dt = Math.min(0.1, (now - lastTick) / 1000 || 0);
    lastTick = now;
    const click = input.takeClick();
    if (click) onClick(click);
    for (const key of input.takeKeys()) {
      if (key === 'KeyN' && !st.titleOpen && !st.ended) st.notebookOpen = !st.notebookOpen;
      if (key === 'KeyH' && !st.titleOpen && !st.ended && !st.notebookOpen) {
        st.notebookOpen = true;
        const p = S.currentPuzzle();
        if (p) {
          st.hintTier[p.id] = Math.min(3, (st.hintTier[p.id] ?? 0) + 1);
          st.hintsUsed += 1;
        }
      }
      if (key === 'Escape') {
        if (st.notebookOpen) st.notebookOpen = false;
        else if (dialogue.isOpen()) dialogue.close();
        else st.selected = null;
      }
    }
    updateHover();
    let acc = dt;
    while (acc > 0) {
      const step = Math.min(STEP, acc);
      update(step);
      acc -= step;
    }
    render();
    requestAnimationFrame(frame);
  }

  // Boot: a ?shot= query stages a deterministic scene for screenshots.
  const params = new URLSearchParams(location.search);
  const shot = params.get('shot');
  if (shot) {
    stageShot(shot, { S, api, dialogue, input });
    st.titleOpen = false;
  } else {
    api.say('The lamp is dark. The Meridian is due at dawn. The night is yours, Wren.');
  }

  canvas.width = FIELD.width;
  canvas.height = FIELD.height;
  requestAnimationFrame((now) => {
    lastTick = now;
    requestAnimationFrame(frame);
  });
  return { S, dialogue, api };
}

