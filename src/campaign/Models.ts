import * as T from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
const ids = [
  'mob_blue_lod',
  'mob_red_lod',
  'mob_blue',
  'mob_red',
  'mob_ice',
  'cannon_single',
  'cannon_triple',
  'cannon_nine',
  'cannon_pirate',
  'hero_gold',
  'hero_blue',
  'hero_red_titan',
  'boss_skeleton',
  'dragon_green',
  'mage_crimson',
  'boss_cleaver_flame',
  'enemy_brute',
  'road_tile',
  'fence_tile',
  'gate_frame',
  'pickup_panel',
  'upgrade_pedestal',
  'desert_rock',
  'projectile_gold',
  'vfx_ring',
];
export class Models {
  private files = new Map<string, GLTF>();
  async load() {
    const loader = new GLTFLoader();
    await Promise.all(
      ids.map(async (id) => {
        try {
          this.files.set(
            id,
            await loader.loadAsync(import.meta.env.BASE_URL + 'assets/models/' + id + '.glb'),
          );
        } catch (err) {
          throw new Error('モデルを読み込めませんでした (' + id + ')', { cause: err });
        }
      }),
    );
  }
  object(id: string) {
    return this.files.get(id)!.scene.clone(true);
  }
  clips(id: string) {
    return this.files.get(id)!.animations;
  }
  mesh(id: string): T.Mesh {
    let found: T.Mesh | undefined;
    this.files.get(id)!.scene.traverse((o) => {
      if (o instanceof T.Mesh && !found) found = o;
    });
    return found!;
  }
}
