import type { SceneId } from '../core/GameState';

export interface AssetEntry {
  id: string;
  url: string;
  priority: 'P0' | 'P1' | 'P2';
  shared?: boolean;
  targetHeight?: number;
  scenes?: SceneId[];
  notes: string;
}

/**
 * Optional drop-in GLB manifest.
 * Only assets listed under public/assets/models/manifest.json ("installed")
 * are fetched via GLTFLoader, avoiding 404 console errors when using procedural defaults.
 */
export const ASSET_MANIFEST: Record<string, AssetEntry> = {
  char_elliot: {
    id: 'char_elliot',
    url: './assets/models/char_elliot.glb',
    priority: 'P0',
    shared: true,
    targetHeight: 1.75,
    notes: 'Black hoodie silhouette (Mixamo-compatible). Embedded Idle/Walk/Run clips supported.',
  },
  anim_elliot_idle: {
    id: 'anim_elliot_idle',
    url: './assets/models/anim_elliot_idle.glb',
    priority: 'P0',
    shared: true,
    notes: 'Optional separate Mixamo Idle clip GLB.',
  },
  anim_elliot_walk: {
    id: 'anim_elliot_walk',
    url: './assets/models/anim_elliot_walk.glb',
    priority: 'P0',
    shared: true,
    notes: 'Optional separate Mixamo Walk clip GLB.',
  },
  anim_elliot_run: {
    id: 'anim_elliot_run',
    url: './assets/models/anim_elliot_run.glb',
    priority: 'P0',
    shared: true,
    notes: 'Optional separate Mixamo Run clip GLB.',
  },
  prop_aquarium: {
    id: 'prop_aquarium',
    url: './assets/models/prop_aquarium.glb',
    priority: 'P0',
    shared: true,
    targetHeight: 0.45,
    scenes: ['scene_apartment', 'scene_office', 'scene_server'],
    notes: 'Reused in Acts I, III, and IV.',
  },
  prop_desk_pc: {
    id: 'prop_desk_pc',
    url: './assets/models/prop_desk_pc.glb',
    priority: 'P0',
    targetHeight: 1.3,
    scenes: ['scene_apartment', 'scene_office'],
    notes: 'Desk, CRT/LCD monitor, keyboard, mouse.',
  },
  prop_kiosk: {
    id: 'prop_kiosk',
    url: './assets/models/prop_kiosk.glb',
    priority: 'P0',
    targetHeight: 2.05,
    scenes: ['scene_street'],
    notes: 'Mercer St amber utility kiosk.',
  },
  prop_server_rack: {
    id: 'prop_server_rack',
    url: './assets/models/prop_server_rack.glb',
    priority: 'P0',
    targetHeight: 2.35,
    scenes: ['scene_server'],
    notes: '42U dark steel server rack.',
  },
};
