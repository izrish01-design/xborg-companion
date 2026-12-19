export interface SkinDef {
  id: string;
  name: string;
  category: 'kostum' | 'street' | 'collab';
  price: number;
  sprite: string;
}

export interface FoodItem {
  id: string;
  name: string;
  price: number;
  hunger: number;
  mood: number;
  icon: string;
}

export interface BathItem {
  id: string;
  name: string;
  hygiene: number;
  mood: number;
  kind: 'soap' | 'water' | 'brush' | 'shampoo' | 'towel' | 'scrub';
}

export interface RepairJob {
  id: string;
  name: string;
  wage: number;
  steps: number;
  energyCost: number;
  hygieneCost: number;
}

export interface GameDef {
  id:
    | 'dam-ular'
    | 'carrom'
    | 'congkak'
    | 'ttt'
    | 'chess'
    | 'connect4'
    | 'memory'
    | 'rps'
    | 'flame-dodge'
    | 'g2048';
  name: string;
  desc: string;
  price: number;
  reward: number;
}

// 40 Real Pixel-Art X.Borg Skins sliced directly from user's uploaded sheets
export const SKINS: SkinDef[] = [
  // Sheet 1: 10 Kostum Klasik
  { id: 'costume_01', name: 'Street Asal', category: 'kostum', price: 0, sprite: './assets/xborg.png' },
  { id: 'costume_02', name: 'Tukang Paip Retro', category: 'kostum', price: 60, sprite: './assets/skins/costume_02.png' },
  { id: 'costume_03', name: 'Api Firaga', category: 'kostum', price: 90, sprite: './assets/skins/costume_03.png' },
  { id: 'costume_04', name: 'Armor Cyber', category: 'kostum', price: 120, sprite: './assets/skins/costume_04.png' },
  { id: 'costume_05', name: 'Ninja Bayang', category: 'kostum', price: 100, sprite: './assets/skins/costume_05.png' },
  { id: 'costume_06', name: 'Jaket Musim Sejuk', category: 'kostum', price: 80, sprite: './assets/skins/costume_06.png' },
  { id: 'costume_07', name: 'Rocker Punk', category: 'kostum', price: 95, sprite: './assets/skins/costume_07.png' },
  { id: 'costume_08', name: 'Kesatria Emas', category: 'kostum', price: 150, sprite: './assets/skins/costume_08.png' },
  { id: 'costume_09', name: 'Kapten Lanun', category: 'kostum', price: 130, sprite: './assets/skins/costume_09.png' },
  { id: 'costume_10', name: 'Santai Pantai', category: 'kostum', price: 70, sprite: './assets/skins/costume_10.png' },

  // Sheet 2 & 3: 20 Streetwear Moden
  { id: 'street1_01', name: 'Cyber Pink', category: 'street', price: 85, sprite: './assets/skins/street1_01.png' },
  { id: 'street1_02', name: 'Neon Hijau', category: 'street', price: 85, sprite: './assets/skins/street1_02.png' },
  { id: 'street1_03', name: 'Jersey 77', category: 'street', price: 90, sprite: './assets/skins/street1_03.png' },
  { id: 'street1_04', name: 'Skater Oren', category: 'street', price: 90, sprite: './assets/skins/street1_04.png' },
  { id: 'street1_05', name: 'Tracksuit Ungu', category: 'street', price: 95, sprite: './assets/skins/street1_05.png' },
  { id: 'street1_06', name: 'Vest Biru', category: 'street', price: 80, sprite: './assets/skins/street1_06.png' },
  { id: 'street1_07', name: 'Pelumba Merah', category: 'street', price: 110, sprite: './assets/skins/street1_07.png' },
  { id: 'street1_08', name: 'Techwear Putih', category: 'street', price: 115, sprite: './assets/skins/street1_08.png' },
  { id: 'street1_09', name: 'Belang Kuning', category: 'street', price: 80, sprite: './assets/skins/street1_09.png' },
  { id: 'street1_10', name: 'Jaket Teal', category: 'street', price: 95, sprite: './assets/skins/street1_10.png' },
  { id: 'street2_01', name: 'Graffiti Hoodie', category: 'street', price: 110, sprite: './assets/skins/street2_01.png' },
  { id: 'street2_02', name: 'Taktikal Kargo', category: 'street', price: 100, sprite: './assets/skins/street2_02.png' },
  { id: 'street2_03', name: 'Pastel Lilac', category: 'street', price: 105, sprite: './assets/skins/street2_03.png' },
  { id: 'street2_04', name: 'Varsity Biru', category: 'street', price: 105, sprite: './assets/skins/street2_04.png' },
  { id: 'street2_05', name: 'Puffer Oren', category: 'street', price: 100, sprite: './assets/skins/street2_05.png' },
  { id: 'street2_06', name: 'Hoodie Magenta', category: 'street', price: 95, sprite: './assets/skins/street2_06.png' },
  { id: 'street2_07', name: 'Racer Putih', category: 'street', price: 115, sprite: './assets/skins/street2_07.png' },
  { id: 'street2_08', name: 'Beanie Mint', category: 'street', price: 100, sprite: './assets/skins/street2_08.png' },
  { id: 'street2_09', name: 'Tracksuit Coral', category: 'street', price: 95, sprite: './assets/skins/street2_09.png' },
  { id: 'street2_10', name: 'Cyber Hitam', category: 'street', price: 120, sprite: './assets/skins/street2_10.png' },

  // Sheet 4: 10 Collab Genshin x Kamen Rider
  { id: 'collab_01', name: 'Pengembara Emas', category: 'collab', price: 160, sprite: './assets/skins/collab_01.png' },
  { id: 'collab_02', name: 'Kot Merah Gelap', category: 'collab', price: 160, sprite: './assets/skins/collab_02.png' },
  { id: 'collab_03', name: 'Pendekar Angin', category: 'collab', price: 170, sprite: './assets/skins/collab_03.png' },
  { id: 'collab_04', name: 'Tuan Geo', category: 'collab', price: 170, sprite: './assets/skins/collab_04.png' },
  { id: 'collab_05', name: 'Panglima Fatui', category: 'collab', price: 170, sprite: './assets/skins/collab_05.png' },
  { id: 'collab_06', name: 'Rider Ichigo', category: 'collab', price: 180, sprite: './assets/skins/collab_06.png' },
  { id: 'collab_07', name: 'Rider Double W', category: 'collab', price: 190, sprite: './assets/skins/collab_07.png' },
  { id: 'collab_08', name: 'Rider Build', category: 'collab', price: 200, sprite: './assets/skins/collab_08.png' },
  { id: 'collab_09', name: 'Rider Ex-Aid', category: 'collab', price: 200, sprite: './assets/skins/collab_09.png' },
  { id: 'collab_10', name: 'Rider Geats', category: 'collab', price: 220, sprite: './assets/skins/collab_10.png' },
];

// Exact Menu from Kedai Makan mockup
export const FOOD_MENU: FoodItem[] = [
  { id: 'burger', name: 'BURGER', price: 15, hunger: 28, mood: 6, icon: 'food' },
  { id: 'ayam', name: 'AYAM GORENG', price: 20, hunger: 36, mood: 8, icon: 'food' },
  { id: 'ramen', name: 'RAMEN', price: 18, hunger: 32, mood: 7, icon: 'food' },
  { id: 'kentang', name: 'KENTANG', price: 10, hunger: 18, mood: 4, icon: 'food' },
  { id: 'soda', name: 'AIR SODA', price: 5, hunger: 10, mood: 5, icon: 'bath' },
  { id: 'donat', name: 'DONAT', price: 8, hunger: 14, mood: 7, icon: 'star' },
];

// Exact Items from Bilik Mandi mockup
export const BATH_ITEMS: BathItem[] = [
  { id: 'sabun', name: 'SABUN', hygiene: 24, mood: 4, kind: 'soap' },
  { id: 'air', name: 'AIR', hygiene: 22, mood: 5, kind: 'water' },
  { id: 'berus_gigi', name: 'BERUS GIGI', hygiene: 16, mood: 4, kind: 'brush' },
  { id: 'syampu', name: 'SYAMPU', hygiene: 26, mood: 6, kind: 'shampoo' },
  { id: 'tuala', name: 'TUALA', hygiene: 15, mood: 5, kind: 'towel' },
  { id: 'berus_badan', name: 'BERUS BADAN', hygiene: 20, mood: 4, kind: 'scrub' },
];

// Exact Jobs from Tempat Kerja mockup
export const REPAIR_JOBS: RepairJob[] = [
  { id: 'robot', name: 'ROBOT MINI', wage: 15, steps: 4, energyCost: 6, hygieneCost: 5 },
  { id: 'enjin', name: 'KOTAK ENJIN', wage: 25, steps: 6, energyCost: 10, hygieneCost: 8 },
  { id: 'gizmo', name: 'GIZMO ELEKTRIK', wage: 20, steps: 5, energyCost: 8, hygieneCost: 6 },
  { id: 'penjana', name: 'PENJANA KUASA', wage: 30, steps: 7, energyCost: 12, hygieneCost: 10 },
  { id: 'radio', name: 'RADIO LAMA', wage: 12, steps: 3, energyCost: 5, hygieneCost: 4 },
];

// 10 Pixel Mini-Games (including Congkak from mockup!)
export const GAMES: GameDef[] = [
  { id: 'dam-ular', name: 'DAM ULAR', desc: 'Snakes & Ladders Pixel vs X.Borg', price: 0, reward: 25 },
  { id: 'ttt', name: 'TIK-TAK-TO', desc: '3x3 Papan Keluli vs X.Borg', price: 0, reward: 15 },
  { id: 'congkak', name: 'CONGKAK', desc: 'Mancala Tradisional vs X.Borg', price: 0, reward: 30 },
  { id: 'carrom', name: 'KAROM', desc: 'Papan Karom Pixel vs X.Borg', price: 0, reward: 30 },
  { id: 'chess', name: 'CATUR', desc: 'Catur Penuh vs AI X.Borg', price: 50, reward: 40 },
  { id: 'connect4', name: 'EMPAT SEKATA', desc: '4 Cakera Sebaris vs X.Borg', price: 60, reward: 30 },
  { id: 'memory', name: 'PADAN KAD', desc: 'Cari Pasangan Pixel X.Borg', price: 80, reward: 25 },
  { id: 'rps', name: 'BATU GUNTING', desc: 'Pertarungan 3 Mata vs X.Borg', price: 90, reward: 25 },
  { id: 'flame-dodge', name: 'TANGKAP API', desc: 'Gerak X.Borg Elak Bom!', price: 120, reward: 35 },
  { id: 'g2048', name: '2048 FIRAGA', desc: 'Gabung Kuasa Hingga 256+', price: 150, reward: 40 },
];

export function getSkin(id: string): SkinDef {
  return SKINS.find((s) => s.id === id) ?? SKINS[0];
}
