import * as THREE from 'three';
import { SUN_DATA } from '../data/solarData.js';
import { createRadialGlowTexture } from '../textures/proceduralTextures.js';

const SUN_VERTEX_SHADER = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vPosition;
  varying vec3 vViewDir;

  void main() {
    vPosition = position;
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vViewDir = normalize(-mvPosition.xyz);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const SUN_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  varying vec3 vNormal;
  varying vec3 vPosition;
  varying vec3 vViewDir;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(
        mix(hash(i + vec3(0, 0, 0)), hash(i + vec3(1, 0, 0)), f.x),
        mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x),
        f.y
      ),
      mix(
        mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x),
        mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x),
        f.y
      ),
      f.z
    );
  }

  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = p * 2.07 + vec3(1.7, 9.2, 4.3);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 p = normalize(vPosition) * 3.4;
    float t = uTime * 0.18;
    float n1 = fbm(p + vec3(t, -t * 0.6, t * 0.4));
    float n2 = fbm(p * 2.1 - vec3(t * 0.8, t * 0.5, -t * 0.7) + n1 * 1.4);
    float plasma = clamp(n1 * 0.5 + n2 * 0.65, 0.0, 1.0);

    vec3 cSpot = vec3(0.55, 0.11, 0.02);
    vec3 cMid = vec3(1.0, 0.45, 0.06);
    vec3 cBright = vec3(1.0, 0.86, 0.36);
    vec3 cHot = vec3(1.4, 1.25, 0.95);

    vec3 col = mix(cSpot, cMid, smoothstep(0.18, 0.48, plasma));
    col = mix(col, cBright, smoothstep(0.45, 0.76, plasma));
    col = mix(col, cHot, smoothstep(0.76, 0.98, plasma));

    // Limb glow / solar corona rim
    float ndotv = clamp(dot(normalize(vNormal), normalize(vViewDir)), 0.0, 1.0);
    float rim = pow(1.0 - ndotv, 2.4);
    col += vec3(1.1, 0.42, 0.08) * rim * 0.85;

    gl_FragColor = vec4(col, 1.0);
  }
`;

const STAR_VERTEX_SHADER = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute float aSpeed;
  varying vec3 vColor;
  varying float vTwinkle;
  uniform float uTime;

  void main() {
    vColor = color;
    vTwinkle = 0.68 + 0.32 * sin(uTime * aSpeed + aPhase);
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * (340.0 / max(120.0, -mvPosition.z));
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const STAR_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vTwinkle;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;

    float core = exp(-d * 9.5);
    float halo = smoothstep(0.5, 0.0, d) * 0.45;
    float alpha = (core + halo) * vTwinkle;

    gl_FragColor = vec4(vColor * (1.0 + core * 0.6), alpha);
  }
`;

function pickSpectralColor(rand) {
  // Realistic stellar population colors: O/B blue-white, A white, F/G yellow-white, K orange, M red-orange
  if (rand < 0.12) return new THREE.Color('#9bb8ff');
  if (rand < 0.34) return new THREE.Color('#cad8ff');
  if (rand < 0.62) return new THREE.Color('#f8f7ff');
  if (rand < 0.82) return new THREE.Color('#fff1d4');
  if (rand < 0.94) return new THREE.Color('#ffd09b');
  return new THREE.Color('#ffaa75');
}

function createStarLayer({ count, minRadius, maxRadius, galacticBand = false, baseSize = 1.6 }) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);
  const speeds = new Float32Array(count);

  const tiltQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.95, 0.35, 0.42));
  const vec = new THREE.Vector3();

  for (let i = 0; i < count; i++) {
    const r = minRadius + Math.random() * (maxRadius - minRadius);
    const theta = Math.random() * Math.PI * 2;
    let y;
    if (galacticBand) {
      // Gaussian-like concentration near galactic equator
      const u = (Math.random() + Math.random() + Math.random()) / 3 - 0.5;
      y = u * 0.42;
    } else {
      y = Math.random() * 2 - 1;
    }
    const sinPhi = Math.sqrt(Math.max(0, 1 - y * y));
    vec.set(sinPhi * Math.cos(theta) * r, y * r, sinPhi * Math.sin(theta) * r);
    if (galacticBand) {
      vec.applyQuaternion(tiltQuat);
    }

    positions[i * 3] = vec.x;
    positions[i * 3 + 1] = vec.y;
    positions[i * 3 + 2] = vec.z;

    const col = pickSpectralColor(Math.random());
    const brightness = galacticBand ? 0.55 + Math.random() * 0.45 : 0.7 + Math.random() * 0.3;
    colors[i * 3] = col.r * brightness;
    colors[i * 3 + 1] = col.g * brightness;
    colors[i * 3 + 2] = col.b * brightness;

    sizes[i] = baseSize * (0.65 + Math.pow(Math.random(), 2.2) * 2.8);
    phases[i] = Math.random() * Math.PI * 2;
    speeds[i] = 0.8 + Math.random() * 2.4;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geometry.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));

  const material = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: STAR_VERTEX_SHADER,
    fragmentShader: STAR_FRAGMENT_SHADER,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });

  return new THREE.Points(geometry, material);
}

export function createSunSystem(scene) {
  const sunGroup = new THREE.Group();
  sunGroup.name = 'sunGroup';

  const sunGeo = new THREE.SphereGeometry(SUN_DATA.radius, 64, 64);
  const sunMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: SUN_VERTEX_SHADER,
    fragmentShader: SUN_FRAGMENT_SHADER
  });

  const sunMesh = new THREE.Mesh(sunGeo, sunMat);
  sunMesh.userData = { bodyId: 'sun', data: SUN_DATA, radius: SUN_DATA.radius };
  sunGroup.add(sunMesh);

  // Inner and outer additive corona sprites
  const innerCoronaTex = createRadialGlowTexture([
    [0.0, 'rgba(255, 240, 195, 0.95)'],
    [0.24, 'rgba(255, 175, 70, 0.65)'],
    [0.55, 'rgba(255, 95, 20, 0.22)'],
    [1.0, 'rgba(255, 50, 0, 0.0)']
  ]);
  const innerCorona = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: innerCoronaTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  );
  innerCorona.scale.set(SUN_DATA.radius * 4.4, SUN_DATA.radius * 4.4, 1);
  sunGroup.add(innerCorona);

  const outerCoronaTex = createRadialGlowTexture([
    [0.0, 'rgba(255, 185, 90, 0.35)'],
    [0.35, 'rgba(255, 110, 35, 0.14)'],
    [1.0, 'rgba(255, 60, 10, 0.0)']
  ]);
  const outerCorona = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: outerCoronaTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  );
  outerCorona.scale.set(SUN_DATA.radius * 8.5, SUN_DATA.radius * 8.5, 1);
  sunGroup.add(outerCorona);

  // Sunlight illuminating all planets
  const sunLight = new THREE.PointLight('#fff4de', 3.4, 0, 0.14);
  sunGroup.add(sunLight);

  // Subtle ambient and hemisphere fill so night sides retain moody silhouette detail
  const ambient = new THREE.AmbientLight('#1f2c48', 0.45);
  const hemi = new THREE.HemisphereLight('#334c7d', '#140f1e', 0.35);
  scene.add(ambient, hemi);
  scene.add(sunGroup);

  return {
    sunGroup,
    sunMesh,
    update(simTime, dt) {
      sunMat.uniforms.uTime.value += dt;
      sunMesh.rotation.y += SUN_DATA.rotationSpeed * dt;
      const pulse = 1 + Math.sin(simTime * 1.4) * 0.025;
      innerCorona.scale.setScalar(SUN_DATA.radius * 4.4 * pulse);
    }
  };
}

export function createStarfieldAndNebula(scene) {
  const deepStars = createStarLayer({
    count: 5500,
    minRadius: 360,
    maxRadius: 680,
    galacticBand: false,
    baseSize: 1.75
  });
  const milkyWayStars = createStarLayer({
    count: 4200,
    minRadius: 380,
    maxRadius: 650,
    galacticBand: true,
    baseSize: 1.35
  });
  scene.add(deepStars, milkyWayStars);

  // Soft distant nebula sprites distributed along the tilted galactic plane
  const nebulaGroup = new THREE.Group();
  const nebulaPalettes = [
    [
      [0.0, 'rgba(72, 128, 255, 0.11)'],
      [0.45, 'rgba(42, 74, 175, 0.05)'],
      [1.0, 'rgba(10, 20, 60, 0.0)']
    ],
    [
      [0.0, 'rgba(155, 92, 220, 0.09)'],
      [0.5, 'rgba(85, 45, 145, 0.04)'],
      [1.0, 'rgba(15, 10, 40, 0.0)']
    ],
    [
      [0.0, 'rgba(65, 185, 215, 0.09)'],
      [0.5, 'rgba(28, 95, 130, 0.04)'],
      [1.0, 'rgba(10, 25, 45, 0.0)']
    ]
  ];
  const nebulaTextures = nebulaPalettes.map((stops) => createRadialGlowTexture(stops));
  const tiltQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.95, 0.35, 0.42));

  for (let i = 0; i < 24; i++) {
    const tex = nebulaTextures[i % nebulaTextures.length];
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    const angle = (i / 24) * Math.PI * 2 + Math.random() * 0.3;
    const dist = 390 + Math.random() * 110;
    const pos = new THREE.Vector3(Math.cos(angle) * dist, (Math.random() - 0.5) * 70, Math.sin(angle) * dist);
    pos.applyQuaternion(tiltQuat);
    sprite.position.copy(pos);
    const scale = 150 + Math.random() * 150;
    sprite.scale.set(scale, scale * 0.7, 1);
    nebulaGroup.add(sprite);
  }
  scene.add(nebulaGroup);

  // Shooting star pool
  const shootingStars = [];
  for (let i = 0; i < 4; i++) {
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
    const mat = new THREE.LineBasicMaterial({
      color: '#d8f1ff',
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending
    });
    const line = new THREE.Line(geom, mat);
    scene.add(line);
    shootingStars.push({
      line,
      active: false,
      timer: 1.5 + Math.random() * 5,
      age: 0,
      duration: 0.85,
      origin: new THREE.Vector3(),
      velocity: new THREE.Vector3()
    });
  }

  function spawnShootingStar(s) {
    const r = 240 + Math.random() * 110;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    s.origin.set(
      r * Math.sin(phi) * Math.cos(theta),
      r * Math.cos(phi),
      r * Math.sin(phi) * Math.sin(theta)
    );
    const tangent = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5)
      .cross(s.origin)
      .normalize();
    s.velocity.copy(tangent).multiplyScalar(170 + Math.random() * 120);
    s.age = 0;
    s.duration = 0.65 + Math.random() * 0.55;
    s.active = true;
  }

  return {
    update(elapsed, dt) {
      deepStars.material.uniforms.uTime.value = elapsed;
      milkyWayStars.material.uniforms.uTime.value = elapsed;
      deepStars.rotation.y += dt * 0.002;
      milkyWayStars.rotation.y += dt * 0.002;

      for (const s of shootingStars) {
        if (!s.active) {
          s.timer -= dt;
          if (s.timer <= 0) {
            spawnShootingStar(s);
          }
          continue;
        }
        s.age += dt;
        const p = s.age / s.duration;
        if (p >= 1) {
          s.active = false;
          s.line.material.opacity = 0;
          s.timer = 2.5 + Math.random() * 6.5;
          continue;
        }
        const head = s.origin.clone().addScaledVector(s.velocity, s.age);
        const tail = head.clone().addScaledVector(s.velocity, -0.14);
        const posArr = s.line.geometry.attributes.position.array;
        posArr[0] = tail.x;
        posArr[1] = tail.y;
        posArr[2] = tail.z;
        posArr[3] = head.x;
        posArr[4] = head.y;
        posArr[5] = head.z;
        s.line.geometry.attributes.position.needsUpdate = true;
        s.line.material.opacity = Math.sin(p * Math.PI) * 0.9;
      }
    }
  };
}
