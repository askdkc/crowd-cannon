import { localText } from './Locale';
import * as THREE from 'three';
import { armorMaterial, makeOperator, type Operator } from '../render/Characters';

const profiles = {
  mica: [
    'Mica',
    'Vanguard / Squad leader',
    'Mica commands the launch rover. Steer her toward a barrier to open a supply lane, then catch its panels to reinforce the formation.',
  ],
  rook: [
    'Rook',
    'Crimson Legion / Assault ace',
    'Rook leads the legion across Rubicon River Bridge. His heavy armor absorbs volleys. Move into his lane with a reinforced squad, then pull away before he reaches the rover.',
  ],
};

export function setupGuide(dialog: HTMLDialogElement) {
  const host = document.getElementById('model-host')!;
  let gl: THREE.WebGLRenderer | undefined;
  let unavailable = false,
    angle = 0.16;
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(32, 1, 0.1, 30);
  camera.position.set(0.12, 1.62, 5.5);
  camera.lookAt(0, 1.35, 0);
  const model = new THREE.Group();
  scene.add(model);
  const light = new THREE.DirectionalLight('#fff1d6', 1.75);
  light.position.set(-3, 5, 4);
  scene.add(light, new THREE.HemisphereLight('#e3f6ff', '#a3a2a0', 1.45));
  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(0.75, 0.84, 0.1, 50),
    new THREE.MeshStandardMaterial({ color: '#354e53' }),
  );
  plinth.position.y = -0.06;
  scene.add(plinth);
  const trim = new THREE.Mesh(
    new THREE.TorusGeometry(0.76, 0.008, 5, 80),
    new THREE.MeshBasicMaterial({ color: '#82c5b3' }),
  );
  trim.rotation.x = Math.PI / 2;
  scene.add(trim);
  function draw() {
    if (!dialog.open || !gl) return;
    const w = host.clientWidth,
      h = host.clientHeight;
    camera.aspect = w / Math.max(h, 1);
    camera.updateProjectionMatrix();
    gl.setSize(w, h, false);
    model.rotation.y = angle;
    gl.render(scene, camera);
  }
  function choose(kind: Operator) {
    model.clear();
    model.add(new THREE.Mesh(makeOperator(kind), armorMaterial));
    const [name, role, bio] = profiles[kind];
    document.getElementById('pilot-name')!.textContent = name;
    document.getElementById('pilot-role')!.textContent = localText(role);
    document.getElementById('pilot-bio')!.textContent = localText(bio);
    dialog
      .querySelectorAll<HTMLElement>('[data-operator]')
      .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.operator === kind)));
    angle = 0.16;
    draw();
  }
  const releaseModel = () =>
    model.traverse((n) => {
      if (n instanceof THREE.Mesh) n.geometry.dispose();
    });
  for (const b of dialog.querySelectorAll<HTMLElement>('[data-operator]')) {
    b.onclick = () => {
      releaseModel();
      choose(b.dataset.operator as Operator);
    };
  }
  new ResizeObserver(draw).observe(host);
  let lastX = 0;
  host.onpointerdown = (e) => {
    host.setPointerCapture(e.pointerId);
    lastX = e.clientX;
  };
  host.onpointermove = (e) => {
    if (!host.hasPointerCapture(e.pointerId)) return;
    angle += (e.clientX - lastX) * 0.012;
    lastX = e.clientX;
    draw();
  };
  host.onkeydown = (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      angle += (e.key === 'ArrowRight' ? 1 : -1) * 0.15;
      draw();
    }
  };
  return () => {
    dialog.showModal();
    if (!gl && !unavailable) {
      try {
        gl = new THREE.WebGLRenderer({ alpha: true, antialias: true });
        gl.setPixelRatio(Math.min(devicePixelRatio, 1.75));
        host.appendChild(gl.domElement);
      } catch {
        unavailable = true;
        host.textContent = '3D preview requires WebGL 2.';
      }
    }
    if (!model.children.length) choose('mica');
    else draw();
  };
}
