import { localText } from './Locale';
import * as THREE from 'three';
import { pilot, savePilot, selectedPilot, type Operator } from '../render/Pilot';

const profiles = {
  mica: [
    'Mica',
    'Vanguard / Squad leader',
    'Mica commands the launch rover. Steer her toward a barrier to open a supply lane, then catch its panels to reinforce the formation.',
  ],
  rook: [
    'Rook',
    'Crimson Legion / Assault ace',
    'Rook leads the Crimson Legion across Rubicon River Bridge. Look for his swept-back red hair and dark jacket. Switching pilots keeps the rover’s firepower and handling unchanged.',
  ],
};

// Expand the reverse faces by a small, constant screen-space distance.
// Eyes and lips sit on top of the sculpt and already have their own ink.
function pilotOutline(geometry: THREE.BufferGeometry) {
  const material = new THREE.ShaderMaterial({
    vertexColors: true,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: `
      attribute vec4 surface;
      varying vec3 ink;
      void main() {
        vec4 p = modelViewMatrix * vec4(position, 1.0);
        vec3 n = normalMatrix * normal;
        float width = surface.z == 3.0 ? .0024 : .0018;
        if (surface.z == 2.0 || (surface.z == 1.0 && abs(surface.x-.56)>.001)) width = 0.0;
        p.xy += n.xy*width*(-p.z);
        p.z -= .002;
        gl_Position = projectionMatrix * p;
        ink = color*.145 + vec3(.011,.006,.021);
      }
    `,
    fragmentShader: `
      varying vec3 ink;
      void main() {
        gl_FragColor = vec4(ink,1.);
        #include <colorspace_fragment>
      }
    `,
  });
  const outline = new THREE.Mesh(geometry, material);
  outline.renderOrder = 1;
  return outline;
}

export function setupGuide(dialog: HTMLDialogElement, setPilot: (kind: Operator) => void) {
  const host = document.getElementById('model-host')!;
  const framing = document.getElementById('pilot-framing')!;
  let portrait = true;
  let gl: THREE.WebGLRenderer | undefined;
  let unavailable = false;
  let angle = 0;
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(32, 1, 0.1, 30);
  const model = new THREE.Group();
  scene.add(model);
  const light = new THREE.DirectionalLight('#ffe6cf', 2.48);
  light.position.set(-3, 5.2, 5);
  light.target.position.set(0, 1.6, 0);
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  Object.assign(light.shadow.camera, { left: -1.85, right: 1.85, top: 1.9, bottom: -1.9, near: 3, far: 11 });
  light.shadow.camera.updateProjectionMatrix();
  light.shadow.normalBias = 0.004;
  light.shadow.bias = -0.0004;
  light.shadow.radius = 4;
  light.shadow.intensity = 0.64;
  scene.add(light.target);
  const rim = new THREE.DirectionalLight('#8bdcff', 4.4);
  rim.position.set(3, 3, -3);
  const bounce = new THREE.DirectionalLight('#ffcb8e', 3.1);
  bounce.position.set(-4, 2, -4);
  scene.add(rim, bounce);
  scene.add(light, new THREE.HemisphereLight('#e7f0ff', '#e9b2a3', 1.52));
  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(0.75, 0.84, 0.1, 50),
    new THREE.MeshStandardMaterial({ color: '#172441', metalness: 0.35, roughness: 0.53 }),
  );
  plinth.position.y = -0.06;
  plinth.receiveShadow = true;
  scene.add(plinth);
  const trim = new THREE.Mesh(
    new THREE.TorusGeometry(0.76, 0.008, 5, 80),
    new THREE.MeshBasicMaterial({ color: '#ffe5a7' }),
  );
  trim.rotation.x = Math.PI / 2;
  scene.add(trim);
  const footprints = new THREE.Group();
  scene.add(footprints);
  for (const side of [-1, 1]) {
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(1, 32),
      new THREE.MeshBasicMaterial({ color: 0x091116, transparent: true, opacity: 0.38 }),
    );
    shadow.scale.set(0.15, 0.256, 1);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(side * 0.215, -0.004, 0.04 + side * 0.1);
    footprints.add(shadow);
  }
  function draw() {
    if (!dialog.open || !gl) return;
    const w = host.clientWidth,
      h = host.clientHeight;
    camera.aspect = w / Math.max(h, 1);
    const distance = portrait ? Math.max(2.21, 1.95 / camera.aspect) : Math.max(6.56, 3.23 / camera.aspect);
    const lift = model.children[0]?.position.y ?? 0;
    camera.position.set(0, portrait ? 2.14 + lift : 1.81, distance);
    camera.lookAt(0, portrait ? 2.084 + lift : 1.5, 0);
    camera.updateProjectionMatrix();
    gl.setSize(w, h, false);
    model.rotation.y = angle;
    footprints.rotation.y = angle;
    gl.render(scene, camera);
  }
  function choose(kind: Operator) {
    model.clear();
    host.dataset.pilot = kind;
    const figure = pilot(kind);
    figure.receiveShadow = true;
    figure.add(pilotOutline(figure.geometry));
    model.add(figure);
    footprints.children[0].position.x = kind === 'mica' ? -0.14 : -0.21;
    footprints.children[1].position.x = kind === 'mica' ? 0.28 : 0.21;
    const [name, role, bio] = profiles[kind];
    document.getElementById('pilot-name')!.textContent = name;
    document.getElementById('pilot-role')!.textContent = localText(role);
    document.getElementById('pilot-bio')!.textContent = localText(bio);
    dialog
      .querySelectorAll<HTMLElement>('[data-operator]')
      .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.operator === kind)));
    angle = kind === 'mica' ? -0.48 : 0.45;
    draw();
  }
  const releaseModel = () =>
    model.traverse((n) => {
      if (n instanceof THREE.Mesh) {
        if (n.parent === model) n.geometry.dispose();
        n.material.dispose();
      }
    });
  for (const b of dialog.querySelectorAll<HTMLElement>('[data-operator]')) {
    b.onclick = () => {
      releaseModel();
      const kind = b.dataset.operator as Operator;
      savePilot(kind);
      setPilot(kind);
      choose(kind);
    };
  }
  framing.onclick = () => {
    portrait = !portrait;
    framing.textContent = localText(portrait ? 'Full body' : 'Portrait');
    draw();
  };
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
        gl.shadowMap.enabled = true;
        gl.shadowMap.type = THREE.PCFShadowMap;
        gl.setPixelRatio(Math.min(2, Math.max(1.5, devicePixelRatio)));
        host.appendChild(gl.domElement);
      } catch {
        unavailable = true;
        host.textContent = '3D preview requires WebGL 2.';
      }
    }
    if (!model.children.length) choose(selectedPilot());
    else draw();
  };
}
