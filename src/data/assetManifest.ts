export interface AssetEntry {
  id: string;
  url: string;
  priority: 'P0' | 'P1' | 'P2';
  shared?: boolean;
  notes: string;
}

/**
 * Optional drop-in GLB manifest.
 * When external CC0 / Mixamo GLBs are placed under public/assets/models/,
 * AssetLoader will automatically load them; otherwise it cleanly uses
 * modular procedural low-poly retro-realistic meshes without console errors.
 */
export const ASSET_MANIFEST: Record<string, AssetEntry> = {
  char_elliot: {
    id: 'char_elliot',
    url: './assets/models/char_elliot.glb',
    priority: 'P0',
    shared: true,
    notes: 'Black hoodie silhouette; procedural articulated rig fallback active until Mixamo GLB is added.',
  },
  prop_aquarium: {
    id: 'prop_aquarium',
    url: './assets/models/prop_aquarium.glb',
    priority: 'P0',
    shared: true,
    notes: 'Reused in Acts I, III, and IV with procedural Qwerty figure-eight swim.',
  },
  prop_desk_pc: {
    id: 'prop_desk_pc',
    url: './assets/models/prop_desk_pc.glb',
    priority: 'P0',
    notes: 'Desk, CRT/LCD monitor, keyboard, mouse.',
  },
  prop_kiosk: {
    id: 'prop_kiosk',
    url: './assets/models/prop_kiosk.glb',
    priority: 'P0',
    notes: 'Mercer St amber utility kiosk.',
  },
  prop_server_rack: {
    id: 'prop_server_rack',
    url: './assets/models/prop_server_rack.glb',
    priority: 'P0',
    notes: '42U dark steel server rack.',
  },
};
