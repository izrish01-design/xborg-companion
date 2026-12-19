import { type AppState } from '../core/state.ts';
import { getSkin } from '../core/catalog.ts';

export interface XborgHudController {
  react: (mood: 'yes' | 'aloo' | 'idle', line: string) => void;
}

export function renderXborgHudHtml(state: AppState, initialLine: string): string {
  const skin = getSkin(state.equippedSkin);
  return `
    <div class="xborg-hud">
      <div class="xborg-hud-avatar" id="g-xb-av">
        <img src="${skin.sprite}" alt="X.Borg" />
      </div>
      <div style="flex:1;min-width:0;">
        <div class="xborg-hud-tag">CPU: X.BORG</div>
        <div class="xborg-hud-text" id="g-xb-msg">${initialLine}</div>
      </div>
    </div>
  `;
}

export function bindXborgHud(container: HTMLElement): XborgHudController {
  const av = container.querySelector<HTMLElement>('#g-xb-av');
  const msg = container.querySelector<HTMLElement>('#g-xb-msg');
  return {
    react(mood, line) {
      if (msg) msg.textContent = line;
      if (!av) return;
      av.classList.remove('react-yes', 'react-aloo');
      void av.offsetWidth;
      if (mood === 'yes') av.classList.add('react-yes');
      if (mood === 'aloo') av.classList.add('react-aloo');
    },
  };
}
