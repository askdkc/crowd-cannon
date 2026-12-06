import * as THREE from 'three';

export interface QualitySettings {
  dpr: number;
  shadows: boolean;
}

export class Renderer {
  readonly gl: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  quality: QualitySettings = { dpr: 1.75, shadows: true };
  private disposed = false;

  constructor(private host: HTMLElement) {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('webgl2', { antialias: true, alpha: false });
    if (!context) {
      this.gl = null as unknown as THREE.WebGLRenderer;
      this.camera = null as unknown as THREE.PerspectiveCamera;
      return;
    }
    this.gl = new THREE.WebGLRenderer({ canvas, context, antialias: true });
    this.gl.shadowMap.enabled = true;
    this.gl.shadowMap.type = THREE.PCFShadowMap;
    this.gl.outputColorSpace = THREE.SRGBColorSpace;

    this.scene.background = harborSky();
    this.scene.fog = new THREE.Fog('#3c525b', 31, 102);

    // Bright daylight like the reference: strong key light + cool sky fill,
    // no heavy fog so the road reads light grey at distance.
    this.camera = new THREE.PerspectiveCamera(38, 1, 0.1, 220);
    this.camera.position.set(1.65, 12.5, 11);
    this.camera.lookAt(0, 0, -10);

    const hemi = new THREE.HemisphereLight('#dbe9ff', '#3a4356', 1.15);
    this.scene.add(hemi);
    const dir = new THREE.DirectionalLight('#ffe1bd', 1.8);
    dir.position.set(-14, 26, 10);
    dir.castShadow = true;
    dir.shadow.mapSize.set(2048, 2048);
    dir.shadow.camera.left = -18;
    dir.shadow.camera.right = 18;
    dir.shadow.camera.top = 30;
    dir.shadow.camera.bottom = -30;
    dir.shadow.camera.near = 1;
    dir.shadow.camera.far = 80;
    this.scene.add(dir);

    host.appendChild(this.gl.domElement);
    this.resize();
    window.addEventListener('resize', this.resize);
  }

  get supported(): boolean {
    return this.gl !== null;
  }

  setQuality(q: QualitySettings): void {
    this.quality = q;
    if (!this.supported) return;
    this.gl.shadowMap.enabled = q.shadows;
    this.resize();
  }

  resize = (): void => {
    if (!this.supported) return;
    const w = this.host.clientWidth || 1;
    const h = this.host.clientHeight || 1;
    this.gl.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.quality.dpr));
    this.gl.setSize(w, h, false);
    this.camera.aspect = w / h;
    // Keep the near cannons and wall bases in frame on wide screens.
    this.camera.fov = Math.max(46, THREE.MathUtils.radToDeg(2 * Math.atan(0.36 / this.camera.aspect)));
    this.camera.updateProjectionMatrix();
  };

  render(alpha: number, cameraFollowX: number, destructionTime = 0): void {
    if (!this.supported || this.disposed) return;
    // Weak follow of the formation: 25% of player X, smoothed.
    const targetX = 1.65 + cameraFollowX * 0.5;
    this.camera.position.x += (targetX - this.camera.position.x) * (0.05 + alpha * 0.05);
    const focus = THREE.MathUtils.smoothstep(destructionTime, 0, 1.0);
    this.camera.position.y = 12.5 - focus * 2.2;
    this.camera.position.z = 11 - focus * 4.0;
    this.camera.lookAt(cameraFollowX * 0.1 * (1 - focus), focus * 1.4, -10 - focus * 4);
    this.gl.render(this.scene, this.camera);
  }

  // Converts screen-pixel horizontal movement to world X for drag input.
  worldPerPixel(): number {
    this.camera.updateMatrixWorld();
    const left = new THREE.Vector3(-1, 0, 0).project(this.camera);
    const right = new THREE.Vector3(1, 0, 0).project(this.camera);
    const pixelsPerUnit = ((right.x - left.x) * this.host.clientWidth) / 4;
    return 1 / Math.max(1, pixelsPerUnit);
  }

  dispose(): void {
    this.disposed = true;
    window.removeEventListener('resize', this.resize);
    this.gl?.dispose();
    this.gl?.domElement.remove();
  }
}
function harborSky(): THREE.DataTexture {
  const w = 384,
    h = 192,
    pixels = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const u = x / w,
        v = y / h,
        glow = Math.exp(-((u - 0.78) ** 2 * 7 + (v - 0.82) ** 2 * 28));
      const haze = Math.exp(-((v - 0.8) ** 2) * 13);
      const i = (y * w + x) * 4;
      pixels[i] = 36 + 19 * haze + 45 * glow;
      pixels[i + 1] = 53 + 20 * haze + 27 * glow;
      pixels[i + 2] = 64 + 15 * haze + 9 * glow;
      pixels[i + 3] = 255;
    }
  const texture = new THREE.DataTexture(pixels, w, h);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}
