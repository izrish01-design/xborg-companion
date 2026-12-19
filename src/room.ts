import {
  type AppState,
  clampStat,
  consumePower,
  payElectricityBill,
  saveState,
} from './core/state.ts';
import { BATH_ITEMS, FOOD_MENU, getSkin, REPAIR_JOBS, type RepairJob } from './core/catalog.ts';
import { pxIcon } from './core/pixelIcons.ts';
import { playSfx } from './core/sfx.ts';

type SubRoom = 'home' | 'makan' | 'mandi' | 'tidur' | 'kerja' | 'bil';

const ROOM_BG: Record<SubRoom, string> = {
  home: './assets/rooms/garage.jpg',
  makan: './assets/rooms/cafe.jpg',
  mandi: './assets/rooms/bathroom.jpg',
  tidur: './assets/rooms/bedroom.jpg',
  kerja: './assets/rooms/work.jpg',
  bil: './assets/rooms/garage.jpg',
};

function statBlocks(label: string, val: number, color: string): string {
  const filled = Math.round((val / 100) * 8);
  let blocks = '';
  for (let i = 0; i < 8; i++) {
    blocks += `<span class="px-blk" style="${i < filled ? `background:${color};` : ''}"></span>`;
  }
  return `<div class="px-stat"><span class="px-stat-label">${label}</span><div class="px-blocks">${blocks}</div></div>`;
}

export function renderRoom(
  container: HTMLElement,
  state: AppState,
  toast: (msg: string) => void,
  onStateChange: () => void
): () => void {
  let sub: SubRoom = 'home';
  let activeJob: RepairJob | null = null;
  let jobProgress = 0;
  let rafId = 0;
  let dragGhost: HTMLElement | null = null;

  interface PxParticle {
    x: number; y: number; vx: number; vy: number;
    life: number; maxLife: number; color: string; size: number; txt?: string;
  }
  const particles: PxParticle[] = [];

  function removeGhost() {
    if (dragGhost) { dragGhost.remove(); dragGhost = null; }
  }

  function spawnFx(x: number, y: number, color: string, count: number, txt?: string) {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      particles.push({
        x, y, vx: Math.cos(a) * 2.2, vy: Math.sin(a) * 2.2 - 1.5,
        life: 28, maxLife: 28, color, size: 6,
      });
    }
    if (txt) {
      particles.push({ x, y: y - 14, vx: 0, vy: -1, life: 42, maxLife: 42, color, size: 12, txt });
    }
  }

  function render() {
    cancelAnimationFrame(rafId);
    removeGhost();
    const skin = getSkin(state.equippedSkin);
    const blackout = state.powerUnit <= 0;

    let dialogue = 'Garaj Utama! Sentuh X.Borg atau pilih bilik di bawah!';
    if (blackout && sub !== 'kerja' && sub !== 'bil') {
      dialogue = 'PUTUS ELEKTRIK! Rumah gelap & pam air mati! Pergi KERJA & bayar BIL!';
    } else if (sub === 'makan') {
      dialogue = 'Kedai Makan! SERET makanan ke X.Borg (atau tekan BELI)!';
    } else if (sub === 'mandi') {
      dialogue = 'Bilik Mandi! SERET Sabun / Air / Syampu ke X.Borg untuk gosok!';
    } else if (sub === 'tidur') {
      dialogue = state.sleeping
        ? 'Shh... X.Borg sedang tidur nyenyak! Zzz... (Tekan Bangun atau Lampu)'
        : 'Bilik Tidur! SERET X.Borg ke katil kiri & tutup lampu!';
    } else if (sub === 'kerja') {
      dialogue = activeJob
        ? `Sedang baiki ${activeJob.name}: ketuk bolt berkilau (${jobProgress}/${activeJob.steps})!`
        : 'Tempat Kerja! Pilih Tugasan Baiki untuk dapat upah syiling!';
    } else if (sub === 'bil') {
      dialogue = blackout
        ? `ELEKTRIK TERPUTUS! Bayar bil ${state.billDue} syiling untuk hidupkan semula!`
        : `Meter Elektrik: ${state.powerUnit}%. Bayar awal supaya rumah tak gelap!`;
    }

    // Right side panel content per sub-room
    let sidePanel = '';
    if (sub === 'makan') {
      sidePanel = `
        <div class="room-side-panel wood">
          <div class="side-title">MENU MAKAN (SERET!)</div>
          ${FOOD_MENU.map((f) => `
            <div class="side-item" data-drag-food="${f.id}">
              <span>${f.name}</span>
              <button class="side-mini-btn" data-buy-food="${f.id}">${f.price}</button>
            </div>
          `).join('')}
        </div>
      `;
    } else if (sub === 'mandi') {
      sidePanel = `
        <div class="room-side-panel">
          <div class="side-title">KELENGKAPAN (SERET!)</div>
          ${BATH_ITEMS.map((b) => `
            <div class="side-item" data-drag-bath="${b.id}">
              <span>${b.name}</span>
              <button class="side-mini-btn" data-use-bath="${b.id}">GUNA</button>
            </div>
          `).join('')}
        </div>
      `;
    } else if (sub === 'tidur') {
      sidePanel = `
        <div class="room-side-panel" style="bottom:auto;">
          <div class="side-title">KAWALAN BILIK TIDUR</div>
          <button class="btn ${state.lampOn ? 'btn-gold' : ''}" id="btn-lamp" style="min-height:38px;font-size:9px;">
            LAMPU: ${state.lampOn ? 'ON' : 'OFF'}
          </button>
          <button class="btn ${state.sleeping ? 'btn-sky' : 'btn-mint'}" id="btn-tuck" style="min-height:38px;font-size:9px;">
            ${state.sleeping ? 'BANGUNKAN' : 'SELIMUTKAN'}
          </button>
        </div>
      `;
    } else if (sub === 'kerja') {
      if (activeJob) {
        sidePanel = `
          <div class="room-side-panel">
            <div class="side-title">BAIKI: ${activeJob.name}</div>
            <div style="font-size:10px;font-weight:800;text-align:center;padding:4px;">
              KETUK BOLT ROSAK! (${jobProgress}/${activeJob.steps})
            </div>
            <button class="btn btn-gold" id="btn-fix-bolt" style="min-height:54px;font-size:11px;">
              BAIKI BOLT!
            </button>
            <button class="btn" id="btn-cancel-job" style="min-height:36px;font-size:9px;">BATAL</button>
          </div>
        `;
      } else {
        sidePanel = `
          <div class="room-side-panel">
            <div class="side-title">TUGASAN BAIKI</div>
            ${REPAIR_JOBS.map((j) => `
              <div class="side-item">
                <span>${j.name}<br><small>+${j.wage} syiling</small></span>
                <button class="side-mini-btn" data-start-job="${j.id}">BAIKI</button>
              </div>
            `).join('')}
          </div>
        `;
      }
    } else if (sub === 'bil') {
      sidePanel = `
        <div class="room-side-panel" style="bottom:auto;">
          <div class="side-title">METER ELEKTRIK</div>
          <div style="background:#232931;color:${blackout ? '#E03C4B' : '#4EBC6B'};padding:8px;text-align:center;font-family:Silkscreen,monospace;font-size:12px;">
            ${blackout ? 'PUTUS! 0%' : `${state.powerUnit}% ON`}
          </div>
          <button class="btn btn-gold" id="btn-pay-bill" style="min-height:44px;">
            BAYAR BIL (${state.billDue})
          </button>
        </div>
      `;
    }

    const showSleepPhoto = sub === 'tidur' && state.sleeping && !blackout;
    const isDimmed = (sub === 'tidur' && !state.lampOn) || (sub === 'bil' && blackout);

    container.innerHTML = `
      <div class="room-wrap">
        <div class="lcd-bezel">
          <div class="lcd-screen" id="xb-stage">
            <img class="room-bg-img ${isDimmed ? 'dimmed' : ''}" src="${ROOM_BG[sub]}" alt="${sub}" draggable="false" />
            ${showSleepPhoto ? `<img class="sleep-scene-img ${!state.lampOn ? 'dimmed' : ''}" src="./assets/sleep_scene.png" alt="X.Borg Tidur" />` : `
              <div class="xborg-actor ${sub === 'home' ? 'centered' : ''}" id="xb-actor">
                <img src="${skin.sprite}" alt="X.Borg" draggable="false" />
              </div>
            `}
            ${sidePanel}
            ${blackout && sub !== 'kerja' && sub !== 'bil' ? `
              <div class="blackout-veil">
                <div class="blackout-badge">PUTUS ELEKTRIK! BAYAR BIL!</div>
              </div>
            ` : ''}
            <canvas class="stage-particles" id="xb-particles"></canvas>
          </div>
        </div>

        <div class="hazard-box">
          <div class="hazard-inner">
            <span id="xb-speech">${dialogue}</span>
            <span class="rpg-cursor">▼</span>
          </div>
        </div>

        <div class="px-stats-grid" id="xb-stats">
          ${statBlocks('LAPAR', state.hunger, '#E03C4B')}
          ${statBlocks('BERSIH', state.hygiene, '#38B6FF')}
          ${statBlocks('TENAGA', state.energy, '#4EBC6B')}
          ${statBlocks('MOOD', state.mood, '#F6C453')}
        </div>

        <div class="room-actions">
          <button class="action-tile ${sub === 'makan' ? 'act-red' : ''}" data-sub="makan">${pxIcon('food', 18)}<span>MAKAN</span></button>
          <button class="action-tile ${sub === 'mandi' ? 'act-cyan' : ''}" data-sub="mandi">${pxIcon('bath', 18)}<span>MANDI</span></button>
          <button class="action-tile ${sub === 'tidur' ? 'act-gold' : ''}" data-sub="tidur">${pxIcon('sleep', 18)}<span>TIDUR</span></button>
          <button class="action-tile ${sub === 'kerja' ? 'act-cyan' : ''}" data-sub="kerja">${pxIcon('gear', 18)}<span>KERJA</span></button>
          <button class="action-tile ${blackout ? 'act-alert' : sub === 'bil' ? 'act-gold' : ''}" data-sub="bil">${pxIcon('fire', 18)}<span>BIL</span></button>
        </div>
      </div>
    `;

    const stage = container.querySelector<HTMLElement>('#xb-stage')!;
    const pCanvas = container.querySelector<HTMLCanvasElement>('#xb-particles')!;
    const pCtx = pCanvas.getContext('2d')!;
    const actor = container.querySelector<HTMLElement>('#xb-actor');
    const speechEl = container.querySelector<HTMLElement>('#xb-speech')!;

    const resizeFx = () => {
      const r = stage.getBoundingClientRect();
      pCanvas.width = Math.max(1, Math.floor(r.width));
      pCanvas.height = Math.max(1, Math.floor(r.height));
    };
    resizeFx();

    const loop = () => {
      pCtx.clearRect(0, 0, pCanvas.width, pCanvas.height);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx; p.y += p.vy;
        if (!p.txt) p.vy += 0.1;
        p.life--;
        if (p.life <= 0) { particles.splice(i, 1); continue; }
        pCtx.globalAlpha = Math.max(0, p.life / p.maxLife);
        if (p.txt) {
          pCtx.font = `bold ${p.size}px Silkscreen, monospace`;
          pCtx.fillStyle = '#232931';
          pCtx.fillText(p.txt, p.x + 1, p.y + 1);
          pCtx.fillStyle = p.color;
          pCtx.fillText(p.txt, p.x, p.y);
        } else {
          pCtx.fillStyle = p.color;
          pCtx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
        }
      }
      pCtx.globalAlpha = 1;
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    function hitActor(clientX: number, clientY: number): boolean {
      if (!actor) return false;
      const r = actor.getBoundingClientRect();
      return clientX >= r.left - 18 && clientX <= r.right + 18 && clientY >= r.top - 18 && clientY <= r.bottom + 18;
    }

    function applyFood(foodId: string) {
      const f = FOOD_MENU.find((x) => x.id === foodId);
      if (!f) return;
      if (state.coins < f.price) {
        playSfx('lose', state.sound);
        toast(`Syiling tak cukup! Kerja dulu untuk beli ${f.name}.`);
        return;
      }
      state.coins -= f.price;
      state.hunger = clampStat(state.hunger + f.hunger);
      state.mood = clampStat(state.mood + f.mood);
      playSfx('eat', state.sound);
      saveState(state);
      onStateChange();
      spawnFx(pCanvas.width * 0.34, pCanvas.height * 0.52, '#F6C453', 10, `+${f.hunger}`);
      speechEl.textContent = `NYAM! ${f.name} sedap gila!`;
      actor?.classList.remove('anim-eat');
      void actor?.offsetWidth;
      actor?.classList.add('anim-eat');
      updateStats();
    }

    function applyBath(bathId: string) {
      if (state.powerUnit <= 0) {
        playSfx('lose', state.sound);
        toast('Tiada elektrik! Pam air mati — bayar BIL dulu!');
        return;
      }
      const b = BATH_ITEMS.find((x) => x.id === bathId);
      if (!b) return;
      state.hygiene = clampStat(state.hygiene + b.hygiene);
      state.mood = clampStat(state.mood + b.mood);
      consumePower(state, 5);
      playSfx('move', state.sound);
      saveState(state);
      onStateChange();
      spawnFx(pCanvas.width * 0.34, pCanvas.height * 0.5, '#38B6FF', 12, 'BUIH!');
      speechEl.textContent = `Segar pakai ${b.name}! Bersih berkilat!`;
      actor?.classList.remove('anim-bath');
      void actor?.offsetWidth;
      actor?.classList.add('anim-bath');
      updateStats();
      if (state.powerUnit <= 0) render();
    }

    function updateStats() {
      const s = container.querySelector('#xb-stats');
      if (s) {
        s.innerHTML = `
          ${statBlocks('LAPAR', state.hunger, '#E03C4B')}
          ${statBlocks('BERSIH', state.hygiene, '#38B6FF')}
          ${statBlocks('TENAGA', state.energy, '#4EBC6B')}
          ${statBlocks('MOOD', state.mood, '#F6C453')}
        `;
      }
    }

    // Drag-to-Feed (Kedai Makan)
    container.querySelectorAll<HTMLElement>('[data-drag-food]').forEach((row) => {
      const fid = row.dataset.dragFood!;
      const food = FOOD_MENU.find((x) => x.id === fid)!;
      row.addEventListener('pointerdown', (e) => {
        if ((e.target as HTMLElement).closest('button')) return;
        removeGhost();
        dragGhost = document.createElement('div');
        dragGhost.className = 'drag-ghost';
        dragGhost.textContent = `${food.name} (-${food.price})`;
        dragGhost.style.left = `${e.clientX - 30}px`;
        dragGhost.style.top = `${e.clientY - 20}px`;
        document.body.appendChild(dragGhost);
        const onMove = (ev: PointerEvent) => {
          if (!dragGhost) return;
          dragGhost.style.left = `${ev.clientX - 30}px`;
          dragGhost.style.top = `${ev.clientY - 20}px`;
        };
        const onUp = (ev: PointerEvent) => {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          removeGhost();
          if (hitActor(ev.clientX, ev.clientY)) applyFood(fid);
        };
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-buy-food]').forEach((b) => {
      b.addEventListener('click', () => applyFood(b.dataset.buyFood!));
    });

    // Drag-to-Wash (Bilik Mandi)
    container.querySelectorAll<HTMLElement>('[data-drag-bath]').forEach((row) => {
      const bid = row.dataset.dragBath!;
      const item = BATH_ITEMS.find((x) => x.id === bid)!;
      row.addEventListener('pointerdown', (e) => {
        if ((e.target as HTMLElement).closest('button')) return;
        removeGhost();
        dragGhost = document.createElement('div');
        dragGhost.className = 'drag-ghost';
        dragGhost.textContent = item.name;
        dragGhost.style.left = `${e.clientX - 24}px`;
        dragGhost.style.top = `${e.clientY - 18}px`;
        document.body.appendChild(dragGhost);
        const onMove = (ev: PointerEvent) => {
          if (!dragGhost) return;
          dragGhost.style.left = `${ev.clientX - 24}px`;
          dragGhost.style.top = `${ev.clientY - 18}px`;
        };
        const onUp = (ev: PointerEvent) => {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          removeGhost();
          if (hitActor(ev.clientX, ev.clientY)) applyBath(bid);
        };
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-use-bath]').forEach((b) => {
      b.addEventListener('click', () => applyBath(b.dataset.useBath!));
    });

    // Drag X.Borg onto Bed (Bilik Tidur) OR Tap X.Borg in Home
    if (actor) {
      actor.addEventListener('pointerdown', (e) => {
        if (sub === 'tidur' && !state.sleeping) {
          actor.setPointerCapture(e.pointerId);
          const startX = e.clientX;
          const onMove = (ev: PointerEvent) => {
            const dx = Math.max(-70, Math.min(40, ev.clientX - startX));
            actor.style.transform = `translateX(calc(-50% + ${dx}px))`;
          };
          const onUp = (ev: PointerEvent) => {
            actor.removeEventListener('pointermove', onMove);
            actor.removeEventListener('pointerup', onUp);
            actor.style.transform = 'translateX(-50%)';
            const sr = stage.getBoundingClientRect();
            if (ev.clientX < sr.left + sr.width * 0.48) {
              state.sleeping = true;
              state.energy = clampStat(state.energy + 25);
              playSfx('tap', state.sound);
              saveState(state);
              onStateChange();
              render();
            }
          };
          actor.addEventListener('pointermove', onMove);
          actor.addEventListener('pointerup', onUp);
        } else {
          state.mood = clampStat(state.mood + 3);
          playSfx('tap', state.sound);
          spawnFx(pCanvas.width * (sub === 'home' ? 0.5 : 0.34), pCanvas.height * 0.5, '#E03C4B', 8, '!');
          speechEl.textContent = 'Hehe! Jom kerja atau main game pixel!';
          actor.classList.remove('anim-jump');
          void actor.offsetWidth;
          actor.classList.add('anim-jump');
          updateStats();
          saveState(state);
          onStateChange();
        }
      });
    }

    // Bedroom Lamp & Tuck controls
    container.querySelector('#btn-lamp')?.addEventListener('click', () => {
      state.lampOn = !state.lampOn;
      if (!state.lampOn && state.sleeping) state.energy = clampStat(state.energy + 15);
      playSfx('tap', state.sound);
      saveState(state);
      render();
    });
    container.querySelector('#btn-tuck')?.addEventListener('click', () => {
      state.sleeping = !state.sleeping;
      if (state.sleeping) state.energy = clampStat(state.energy + 25);
      playSfx('tap', state.sound);
      saveState(state);
      onStateChange();
      render();
    });

    // Repair Jobs (Tempat Kerja)
    container.querySelectorAll<HTMLButtonElement>('[data-start-job]').forEach((b) => {
      b.addEventListener('click', () => {
        const job = REPAIR_JOBS.find((x) => x.id === b.dataset.startJob)!;
        if (state.energy < job.energyCost) {
          toast('Tenaga tak cukup! Pergi TIDUR dulu.');
          playSfx('lose', state.sound);
          return;
        }
        activeJob = job;
        jobProgress = 0;
        playSfx('tap', state.sound);
        render();
      });
    });

    container.querySelector('#btn-fix-bolt')?.addEventListener('click', () => {
      if (!activeJob) return;
      jobProgress++;
      playSfx('clack', state.sound);
      spawnFx(pCanvas.width * 0.34, pCanvas.height * 0.55, '#F6C453', 8, 'KLAK!');
      if (jobProgress >= activeJob.steps) {
        const wage = activeJob.wage;
        const name = activeJob.name;
        state.coins += wage;
        state.energy = clampStat(state.energy - activeJob.energyCost);
        state.hygiene = clampStat(state.hygiene - activeJob.hygieneCost);
        state.mood = clampStat(state.mood + 4);
        activeJob = null;
        jobProgress = 0;
        playSfx('win', state.sound);
        saveState(state);
        onStateChange();
        toast(`YES! ${name} siap dibaiki! Upah +${wage} syiling!`);
        render();
      } else {
        render();
      }
    });

    container.querySelector('#btn-cancel-job')?.addEventListener('click', () => {
      activeJob = null;
      jobProgress = 0;
      render();
    });

    // Electricity Bill Payment (Ruangan Bil)
    container.querySelector('#btn-pay-bill')?.addEventListener('click', () => {
      if (payElectricityBill(state)) {
        playSfx('win', state.sound);
        saveState(state);
        onStateChange();
        toast('YES! Bil elektrik dibayar! Kuasa 100%!');
        render();
      } else {
        playSfx('lose', state.sound);
        toast(`Syiling tak cukup! Perlukan ${state.billDue} syiling — pergi KERJA!`);
      }
    });

    // Sub-room switcher buttons
    container.querySelectorAll<HTMLButtonElement>('[data-sub]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.sub as SubRoom;
        sub = sub === target ? 'home' : target;
        activeJob = null;
        playSfx('tap', state.sound);
        render();
      });
    });
  }

  const onDecay = () => render();
  window.addEventListener('xborg-decay', onDecay);
  render();

  return () => {
    cancelAnimationFrame(rafId);
    removeGhost();
    window.removeEventListener('xborg-decay', onDecay);
  };
}
