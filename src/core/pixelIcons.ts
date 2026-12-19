// Hand-crafted 16x16 classic Nintendo / Tamagotchi pixel-art SVG icons (zero OS emojis!)
const wrap = (body: string, size = 24) =>
  `<svg class="px-ico" width="${size}" height="${size}" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">${body}</svg>`;

export function pxIcon(
  name:
    | 'home' | 'chat' | 'game' | 'shop' | 'gear'
    | 'food' | 'bath' | 'sleep' | 'play'
    | 'coin' | 'heart' | 'heartEmpty' | 'lock' | 'trophy' | 'star' | 'fire' | 'crown',
  size = 22
): string {
  switch (name) {
    case 'home':
      return wrap(`
        <rect x="7" y="1" width="2" height="1" fill="#2B1F2E"/>
        <rect x="5" y="2" width="6" height="1" fill="#E84855"/>
        <rect x="3" y="3" width="10" height="2" fill="#E84855"/>
        <rect x="2" y="5" width="12" height="2" fill="#C93440"/>
        <rect x="3" y="7" width="10" height="7" fill="#FFF4DC"/>
        <rect x="2" y="7" width="1" height="7" fill="#2B1F2E"/>
        <rect x="13" y="7" width="1" height="7" fill="#2B1F2E"/>
        <rect x="2" y="14" width="12" height="1" fill="#2B1F2E"/>
        <rect x="6" y="9" width="4" height="5" fill="#9E6B43"/>
        <rect x="9" y="11" width="1" height="1" fill="#F6C453"/>
      `, size);
    case 'chat':
      return wrap(`
        <rect x="2" y="2" width="12" height="9" fill="#FFFDF7"/>
        <rect x="2" y="1" width="12" height="1" fill="#2B1F2E"/>
        <rect x="1" y="2" width="1" height="9" fill="#2B1F2E"/>
        <rect x="14" y="2" width="1" height="9" fill="#2B1F2E"/>
        <rect x="2" y="11" width="4" height="1" fill="#2B1F2E"/>
        <rect x="9" y="11" width="5" height="1" fill="#2B1F2E"/>
        <rect x="5" y="12" width="1" height="2" fill="#2B1F2E"/>
        <rect x="6" y="11" width="3" height="2" fill="#FFFDF7"/>
        <rect x="6" y="13" width="2" height="1" fill="#2B1F2E"/>
        <rect x="4" y="5" width="2" height="2" fill="#48A8E0"/>
        <rect x="7" y="5" width="2" height="2" fill="#48A8E0"/>
        <rect x="10" y="5" width="2" height="2" fill="#48A8E0"/>
      `, size);
    case 'game':
      return wrap(`
        <rect x="2" y="4" width="12" height="8" fill="#5B5D70"/>
        <rect x="2" y="3" width="12" height="1" fill="#2B1F2E"/>
        <rect x="2" y="12" width="12" height="1" fill="#2B1F2E"/>
        <rect x="1" y="4" width="1" height="8" fill="#2B1F2E"/>
        <rect x="14" y="4" width="1" height="8" fill="#2B1F2E"/>
        <rect x="4" y="6" width="1" height="4" fill="#FFFDF7"/>
        <rect x="3" y="7" width="3" height="2" fill="#FFFDF7"/>
        <rect x="10" y="6" width="2" height="2" fill="#E84855"/>
        <rect x="11" y="8" width="2" height="2" fill="#F6C453"/>
      `, size);
    case 'shop':
      return wrap(`
        <rect x="5" y="2" width="6" height="1" fill="#2B1F2E"/>
        <rect x="4" y="3" width="1" height="2" fill="#2B1F2E"/>
        <rect x="11" y="3" width="1" height="2" fill="#2B1F2E"/>
        <rect x="2" y="5" width="12" height="9" fill="#F6C453"/>
        <rect x="2" y="5" width="12" height="2" fill="#E84855"/>
        <rect x="1" y="5" width="1" height="9" fill="#2B1F2E"/>
        <rect x="14" y="5" width="1" height="9" fill="#2B1F2E"/>
        <rect x="2" y="14" width="12" height="1" fill="#2B1F2E"/>
        <rect x="7" y="9" width="2" height="3" fill="#FFFDF7"/>
      `, size);
    case 'gear':
      return wrap(`
        <rect x="6" y="1" width="4" height="2" fill="#2B1F2E"/>
        <rect x="6" y="13" width="4" height="2" fill="#2B1F2E"/>
        <rect x="1" y="6" width="2" height="4" fill="#2B1F2E"/>
        <rect x="13" y="6" width="2" height="4" fill="#2B1F2E"/>
        <rect x="3" y="3" width="10" height="10" fill="#8C99AD"/>
        <rect x="4" y="4" width="8" height="8" fill="#B8C4D4"/>
        <rect x="6" y="6" width="4" height="4" fill="#2B1F2E"/>
        <rect x="7" y="7" width="2" height="2" fill="#FFFDF7"/>
      `, size);
    case 'food':
      // Classic Nintendo pixel onigiri / burger
      return wrap(`
        <rect x="4" y="2" width="8" height="1" fill="#2B1F2E"/>
        <rect x="3" y="3" width="10" height="3" fill="#E9A85B"/>
        <rect x="5" y="4" width="1" height="1" fill="#FFFDF7"/>
        <rect x="9" y="4" width="1" height="1" fill="#FFFDF7"/>
        <rect x="2" y="6" width="12" height="2" fill="#58B878"/>
        <rect x="2" y="8" width="12" height="2" fill="#8D4B32"/>
        <rect x="3" y="10" width="10" height="3" fill="#E9A85B"/>
        <rect x="2" y="3" width="1" height="10" fill="#2B1F2E"/>
        <rect x="13" y="3" width="1" height="10" fill="#2B1F2E"/>
        <rect x="3" y="13" width="10" height="1" fill="#2B1F2E"/>
      `, size);
    case 'bath':
      // Classic pixel water drop + soap bubble
      return wrap(`
        <rect x="7" y="1" width="2" height="2" fill="#2B1F2E"/>
        <rect x="6" y="3" width="4" height="2" fill="#48A8E0"/>
        <rect x="4" y="5" width="8" height="4" fill="#48A8E0"/>
        <rect x="3" y="9" width="10" height="3" fill="#48A8E0"/>
        <rect x="5" y="12" width="6" height="2" fill="#2D86BC"/>
        <rect x="5" y="6" width="2" height="3" fill="#B8E8FF"/>
        <rect x="11" y="2" width="3" height="3" fill="#B8E8FF"/>
        <rect x="12" y="3" width="1" height="1" fill="#FFFDF7"/>
      `, size);
    case 'sleep':
      // Pixel crescent moon + star
      return wrap(`
        <rect x="6" y="2" width="5" height="2" fill="#F6C453"/>
        <rect x="4" y="4" width="4" height="2" fill="#F6C453"/>
        <rect x="3" y="6" width="4" height="4" fill="#F6C453"/>
        <rect x="4" y="10" width="4" height="2" fill="#F6C453"/>
        <rect x="6" y="12" width="5" height="2" fill="#F6C453"/>
        <rect x="11" y="4" width="2" height="2" fill="#FFFDF7"/>
        <rect x="10" y="5" width="4" height="1" fill="#FFFDF7"/>
      `, size);
    case 'play':
      // Pixel Pokeball/arcade ball
      return wrap(`
        <rect x="5" y="1" width="6" height="1" fill="#2B1F2E"/>
        <rect x="3" y="2" width="10" height="5" fill="#E84855"/>
        <rect x="2" y="7" width="12" height="2" fill="#2B1F2E"/>
        <rect x="3" y="9" width="10" height="5" fill="#FFFDF7"/>
        <rect x="5" y="14" width="6" height="1" fill="#2B1F2E"/>
        <rect x="6" y="6" width="4" height="4" fill="#2B1F2E"/>
        <rect x="7" y="7" width="2" height="2" fill="#FFFDF7"/>
      `, size);
    case 'coin':
      return wrap(`
        <rect x="5" y="1" width="6" height="1" fill="#2B1F2E"/>
        <rect x="4" y="2" width="8" height="12" fill="#F6C453"/>
        <rect x="3" y="4" width="10" height="8" fill="#F6C453"/>
        <rect x="5" y="3" width="2" height="10" fill="#FFE68A"/>
        <rect x="7" y="5" width="2" height="6" fill="#C98A1B"/>
        <rect x="5" y="14" width="6" height="1" fill="#2B1F2E"/>
      `, size);
    case 'heart':
      return wrap(`
        <rect x="2" y="3" width="4" height="2" fill="#E84855"/>
        <rect x="10" y="3" width="4" height="2" fill="#E84855"/>
        <rect x="1" y="5" width="14" height="3" fill="#E84855"/>
        <rect x="2" y="8" width="12" height="2" fill="#E84855"/>
        <rect x="4" y="10" width="8" height="2" fill="#E84855"/>
        <rect x="6" y="12" width="4" height="2" fill="#E84855"/>
        <rect x="3" y="4" width="2" height="2" fill="#FF9AA2"/>
      `, size);
    case 'heartEmpty':
      return wrap(`
        <rect x="2" y="3" width="4" height="2" fill="#D4C7B4"/>
        <rect x="10" y="3" width="4" height="2" fill="#D4C7B4"/>
        <rect x="1" y="5" width="14" height="3" fill="#D4C7B4"/>
        <rect x="2" y="8" width="12" height="2" fill="#D4C7B4"/>
        <rect x="4" y="10" width="8" height="2" fill="#D4C7B4"/>
        <rect x="6" y="12" width="4" height="2" fill="#D4C7B4"/>
      `, size);
    case 'lock':
      return wrap(`
        <rect x="5" y="2" width="6" height="1" fill="#2B1F2E"/>
        <rect x="4" y="3" width="2" height="4" fill="#2B1F2E"/>
        <rect x="10" y="3" width="2" height="4" fill="#2B1F2E"/>
        <rect x="3" y="7" width="10" height="7" fill="#8C99AD"/>
        <rect x="2" y="7" width="1" height="7" fill="#2B1F2E"/>
        <rect x="13" y="7" width="1" height="7" fill="#2B1F2E"/>
        <rect x="3" y="14" width="10" height="1" fill="#2B1F2E"/>
        <rect x="7" y="9" width="2" height="3" fill="#2B1F2E"/>
      `, size);
    case 'trophy':
      return wrap(`
        <rect x="3" y="2" width="10" height="6" fill="#F6C453"/>
        <rect x="1" y="3" width="2" height="3" fill="#D49C2A"/>
        <rect x="13" y="3" width="2" height="3" fill="#D49C2A"/>
        <rect x="5" y="8" width="6" height="2" fill="#D49C2A"/>
        <rect x="7" y="10" width="2" height="2" fill="#D49C2A"/>
        <rect x="4" y="12" width="8" height="2" fill="#2B1F2E"/>
      `, size);
    case 'star':
      return wrap(`
        <rect x="7" y="1" width="2" height="4" fill="#F6C453"/>
        <rect x="2" y="5" width="12" height="3" fill="#F6C453"/>
        <rect x="4" y="8" width="8" height="3" fill="#F6C453"/>
        <rect x="3" y="11" width="3" height="3" fill="#F6C453"/>
        <rect x="10" y="11" width="3" height="3" fill="#F6C453"/>
      `, size);
    case 'fire':
      return wrap(`
        <rect x="7" y="1" width="2" height="3" fill="#E84855"/>
        <rect x="5" y="4" width="6" height="4" fill="#E84855"/>
        <rect x="4" y="8" width="8" height="5" fill="#E84855"/>
        <rect x="6" y="7" width="4" height="5" fill="#F6C453"/>
        <rect x="7" y="10" width="2" height="3" fill="#FFFDF7"/>
      `, size);
    case 'crown':
      return wrap(`
        <rect x="2" y="4" width="2" height="2" fill="#F6C453"/>
        <rect x="7" y="3" width="2" height="3" fill="#F6C453"/>
        <rect x="12" y="4" width="2" height="2" fill="#F6C453"/>
        <rect x="2" y="6" width="12" height="6" fill="#F6C453"/>
        <rect x="2" y="11" width="12" height="2" fill="#E84855"/>
        <rect x="4" y="8" width="2" height="2" fill="#48A8E0"/>
        <rect x="10" y="8" width="2" height="2" fill="#48A8E0"/>
      `, size);
  }
}
