import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import './style.css';
import { SUN_DATA, PLANETS_DATA, COMET_DATA } from './data/solarData.js';
import { createSunSystem, createStarfieldAndNebula } from './scene/sunAndStars.js';
import { createSolarSystemObjects } from './scene/solarObjects.js';

const canvas = document.getElementById('solar-canvas');
const labelsLayer = document.getElementById('labels-layer');
const simClockEl = document.getElementById('sim-clock');
const simStatusEl = document.getElementById('sim-status');

const btnPlayPause = document.getElementById('btn-play-pause');
const speedSlider = document.getElementById('speed-slider');
const speedValueEl = document.getElementById('speed-value');
const btnOrbits = document.getElementById('btn-orbits');
const btnLabels = document.getElementById('btn-labels');
const btnBelts = document.getElementById('btn-belts');
const btnBloom = document.getElementById('btn-bloom');
const btnHud = document.getElementById('btn-hud');
const btnReset = document.getElementById('btn-reset');

const inspectorEl = document.getElementById('inspector');
const btnToggleInsp = document.getElementById('btn-toggle-insp');
const btnCloseInsp = document.getElementById('btn-close-insp');
const inspDot = document.getElementById('insp-dot');
const inspCategory = document.getElementById('insp-category');
const inspName = document.getElementById('insp-name');
const inspSubtitle = document.getElementById('insp-subtitle');
const inspDesc = document.getElementById('insp-desc');
const statDistance = document.getElementById('stat-distance');
const statPeriod = document.getElementById('stat-period');
const statDay = document.getElementById('stat-day');
const statRadius = document.getElementById('stat-radius');
const statTemp = document.getElementById('stat-temp');
const statMoons = document.getElementById('stat-moons');
const dockEl = document.getElementById('planet-dock');

// Renderer
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance'
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

// Scene & Camera
const scene = new THREE.Scene();
scene.background = new THREE.Color('#02040a');

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 1800);
const OVERVIEW_CAMERA_POS = new THREE.Vector3(0, 62, 138);
const OVERVIEW_TARGET = new THREE.Vector3(0, 0, 0);
camera.position.copy(OVERVIEW_CAMERA_POS);

// OrbitControls
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 2.4;
controls.maxDistance = 420;
controls.target.copy(OVERVIEW_TARGET);

// Post-processing with UnrealBloom
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.58, // strength
  0.46, // radius
  0.76  // threshold
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

// Build Scene Entities
const sunSystem = createSunSystem(scene);
const starSystem = createStarfieldAndNebula(scene);
const solarObjects = createSolarSystemObjects(scene);

// Registry of all focusable bodies
const allBodies = [
  {
    id: SUN_DATA.id,
    data: SUN_DATA,
    focusTarget: sunSystem.sunMesh,
    getWorldPosition: (target) => sunSystem.sunMesh.getWorldPosition(target)
  },
  ...solarObjects.bodies
];
const bodyById = new Map(allBodies.map((b) => [b.id, b]));
const clickableMeshes = [sunSystem.sunMesh, ...solarObjects.clickableMeshes];

// State
const state = {
  paused: false,
  timeScale: 1.0,
  simYears: 0,
  showOrbits: true,
  showLabels: true,
  showBelts: true,
  useBloom: true,
  focusedId: null,
  transitioning: false,
  transitionProgress: 0,
  camStartPos: new THREE.Vector3(),
  targetStartPos: new THREE.Vector3(),
  desiredOffset: new THREE.Vector3(),
  prevFocusPos: new THREE.Vector3()
};

// Build Floating Labels & Bottom Dock
const labelElements = new Map();
const dockButtons = new Map();

for (const body of allBodies) {
  const d = body.data;

  // Floating 3D Label
  const lbl = document.createElement('button');
  lbl.type = 'button';
  lbl.className = 'planet-label';
  lbl.innerHTML = `<span class="planet-label-dot" style="background:${d.color};box-shadow:0 0 8px ${d.color}"></span><span>${d.name}</span>`;
  lbl.addEventListener('click', (e) => {
    e.stopPropagation();
    focusBody(body.id);
  });
  labelsLayer.appendChild(lbl);
  labelElements.set(body.id, lbl);

  // Bottom Dock Item
  const dockBtn = document.createElement('button');
  dockBtn.type = 'button';
  dockBtn.className = 'dock-item';
  dockBtn.innerHTML = `<span class="dock-swatch" style="background:${d.color};box-shadow:0 0 6px ${d.color}"></span><span>${d.name}</span>`;
  dockBtn.addEventListener('click', () => focusBody(body.id));
  dockEl.appendChild(dockBtn);
  dockButtons.set(body.id, dockBtn);
}

function updateInspector(data) {
  inspDot.style.background = data.color;
  inspDot.style.boxShadow = `0 0 8px ${data.color}`;
  inspCategory.textContent = data.category;
  inspName.textContent = data.name;
  inspSubtitle.textContent = data.subtitle;
  inspDesc.textContent = data.description;
  statDistance.textContent = data.stats.distance;
  statPeriod.textContent = data.stats.orbitalPeriod;
  statDay.textContent = data.stats.dayLength;
  statRadius.textContent = data.stats.radiusKm;
  statTemp.textContent = data.stats.surfaceTemp;
  statMoons.textContent = data.stats.moons;
  inspectorEl.classList.remove('hidden');
}

function setInspectorExpanded(expanded) {
  inspectorEl.classList.toggle('is-collapsed', !expanded);
  btnToggleInsp.textContent = expanded ? 'Hide Info' : 'Details';
  btnToggleInsp.classList.toggle('active', expanded);
}

function syncSelectionUI(selectedId) {
  for (const [id, btn] of dockButtons.entries()) {
    btn.classList.toggle('active', id === selectedId);
  }
  for (const [id, lbl] of labelElements.entries()) {
    lbl.classList.toggle('is-selected', id === selectedId);
  }
}

function focusBody(id) {
  const body = bodyById.get(id);
  if (!body) return;

  state.focusedId = id;
  state.transitioning = true;
  state.transitionProgress = 0;
  state.camStartPos.copy(camera.position);
  state.targetStartPos.copy(controls.target);

  const worldPos = new THREE.Vector3();
  body.getWorldPosition(worldPos);
  state.prevFocusPos.copy(worldPos);

  const r = body.data.radius || 1;
  const dist = id === 'sun' ? 24 : id === 'comet' ? 9 : Math.max(4.6, r * 4.8 + 1.8);
  const viewDir = new THREE.Vector3(0.62, 0.36, 0.72).normalize();
  state.desiredOffset.copy(viewDir).multiplyScalar(dist);

  controls.minDistance = id === 'sun' ? 9.5 : Math.max(1.4, r * 1.65);

  updateInspector(body.data);
  syncSelectionUI(id);
}

function resetOverview() {
  state.focusedId = null;
  state.transitioning = true;
  state.transitionProgress = 0;
  state.camStartPos.copy(camera.position);
  state.targetStartPos.copy(controls.target);
  controls.minDistance = 2.4;

  inspectorEl.classList.add('hidden');
  syncSelectionUI(null);
}

// Pointer Raycasting for clicking 3D celestial bodies
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let pointerDownPos = { x: 0, y: 0 };

canvas.addEventListener('pointerdown', (e) => {
  pointerDownPos = { x: e.clientX, y: e.clientY };
});

canvas.addEventListener('pointerup', (e) => {
  const dx = e.clientX - pointerDownPos.x;
  const dy = e.clientY - pointerDownPos.y;
  if (Math.hypot(dx, dy) > 5) return; // Ignore orbit drags

  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;

  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(clickableMeshes, false);
  if (hits.length > 0 && hits[0].object.userData.bodyId) {
    focusBody(hits[0].object.userData.bodyId);
  }
});

// HUD Actions
function togglePause() {
  state.paused = !state.paused;
  btnPlayPause.textContent = state.paused ? 'Play' : 'Pause';
  btnPlayPause.classList.toggle('active', state.paused);
  simStatusEl.textContent = state.paused ? 'Paused' : 'Live Orbit';
}

btnPlayPause.addEventListener('click', togglePause);

speedSlider.addEventListener('input', () => {
  state.timeScale = parseFloat(speedSlider.value);
  speedValueEl.textContent = `${state.timeScale.toFixed(1)}x`;
});

btnOrbits.addEventListener('click', () => {
  state.showOrbits = !state.showOrbits;
  btnOrbits.classList.toggle('active', state.showOrbits);
  for (const line of solarObjects.orbitLines) {
    line.visible = state.showOrbits;
  }
});

btnLabels.addEventListener('click', () => {
  state.showLabels = !state.showLabels;
  btnLabels.classList.toggle('active', state.showLabels);
  labelsLayer.classList.toggle('is-hidden', !state.showLabels);
});

btnBelts.addEventListener('click', () => {
  state.showBelts = !state.showBelts;
  btnBelts.classList.toggle('active', state.showBelts);
  for (const belt of solarObjects.belts) {
    belt.visible = state.showBelts;
  }
});

btnBloom.addEventListener('click', () => {
  state.useBloom = !state.useBloom;
  btnBloom.classList.toggle('active', state.useBloom);
});

btnHud.addEventListener('click', () => {
  const hidden = document.body.classList.toggle('ui-hidden');
  btnHud.textContent = hidden ? 'Show UI' : 'Hide UI';
  btnHud.classList.toggle('active', hidden);
});

btnToggleInsp.addEventListener('click', () => {
  const isCollapsed = inspectorEl.classList.contains('is-collapsed');
  setInspectorExpanded(isCollapsed);
});

btnReset.addEventListener('click', resetOverview);
btnCloseInsp.addEventListener('click', resetOverview);

window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') return;
  if (e.code === 'Space') {
    e.preventDefault();
    togglePause();
  } else if (e.key === 'r' || e.key === 'R' || e.key === 'Escape') {
    resetOverview();
  } else if (e.key === 'o' || e.key === 'O') {
    btnOrbits.click();
  } else if (e.key === 'l' || e.key === 'L') {
    btnLabels.click();
  } else if (e.key === 'b' || e.key === 'B') {
    btnBelts.click();
  } else if (e.key === 'h' || e.key === 'H') {
    btnHud.click();
  } else if (e.key >= '0' && e.key <= '9') {
    const idx = parseInt(e.key, 10);
    if (allBodies[idx]) focusBody(allBodies[idx].id);
  }
});

// Resize Handler
window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  composer.setSize(w, h);
  bloomPass.setSize(w, h);
});

// Label 3D -> 2D Projection
const projVec = new THREE.Vector3();
const bodyWorldPos = new THREE.Vector3();
const deltaFocus = new THREE.Vector3();

function updateProjectedLabels() {
  if (!state.showLabels) return;
  const w = window.innerWidth;
  const h = window.innerHeight;

  for (const body of allBodies) {
    const el = labelElements.get(body.id);
    if (!el) continue;

    if (body.id === state.focusedId) {
      el.style.opacity = '0';
      el.style.pointerEvents = 'none';
      continue;
    }

    body.getWorldPosition(bodyWorldPos);
    bodyWorldPos.y += (body.data.radius || 0.5) * 1.25 + 0.55;
    projVec.copy(bodyWorldPos).project(camera);

    if (projVec.z > 1 || projVec.z < -1) {
      el.style.opacity = '0';
      el.style.pointerEvents = 'none';
      continue;
    }

    const x = (projVec.x * 0.5 + 0.5) * w;
    const y = (-projVec.y * 0.5 + 0.5) * h;

    if (x < -40 || x > w + 40 || y < 20 || y > h - 20) {
      el.style.opacity = '0';
      el.style.pointerEvents = 'none';
      continue;
    }

    el.style.opacity = '1';
    el.style.pointerEvents = 'auto';
    el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`;
  }
}

// Main Animation Loop
const clock = new THREE.Clock();
let elapsedReal = 0;

function animate() {
  requestAnimationFrame(animate);

  const rawDt = Math.min(clock.getDelta(), 0.05);
  elapsedReal += rawDt;

  const simDt = state.paused ? 0 : rawDt * state.timeScale;
  // Earth orbital speed is 0.95 * 0.24 rad/s -> 1 Earth year = 2*PI / (0.95 * 0.24) ~ 27.56 sim seconds
  state.simYears += (simDt * 0.95 * 0.24) / (Math.PI * 2);
  simClockEl.textContent = state.simYears.toFixed(2);

  // Update simulation systems
  sunSystem.update(elapsedReal, rawDt);
  starSystem.update(elapsedReal, rawDt);
  if (simDt !== 0) {
    solarObjects.update(simDt);
  }

  // Camera Focus Tracking & Smooth Fly-To
  if (state.focusedId) {
    const body = bodyById.get(state.focusedId);
    if (body) {
      body.getWorldPosition(bodyWorldPos);

      if (state.transitioning) {
        state.transitionProgress = Math.min(1, state.transitionProgress + rawDt * 1.65);
        const t = 1 - Math.pow(1 - state.transitionProgress, 3); // Ease-out cubic

        const desiredCamPos = bodyWorldPos.clone().add(state.desiredOffset);
        camera.position.lerpVectors(state.camStartPos, desiredCamPos, t);
        controls.target.lerpVectors(state.targetStartPos, bodyWorldPos, t);

        if (state.transitionProgress >= 1) {
          state.transitioning = false;
        }
      } else {
        // Carry camera and target smoothly along the planet's orbital motion
        deltaFocus.subVectors(bodyWorldPos, state.prevFocusPos);
        camera.position.add(deltaFocus);
        controls.target.add(deltaFocus);
      }
      state.prevFocusPos.copy(bodyWorldPos);
    }
  } else if (state.transitioning) {
    state.transitionProgress = Math.min(1, state.transitionProgress + rawDt * 1.45);
    const t = 1 - Math.pow(1 - state.transitionProgress, 3);
    camera.position.lerpVectors(state.camStartPos, OVERVIEW_CAMERA_POS, t);
    controls.target.lerpVectors(state.targetStartPos, OVERVIEW_TARGET, t);
    if (state.transitionProgress >= 1) {
      state.transitioning = false;
    }
  }

  controls.update();
  updateProjectedLabels();

  if (state.useBloom) {
    composer.render();
  } else {
    renderer.render(scene, camera);
  }
}

animate();
