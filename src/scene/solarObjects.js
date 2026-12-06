import * as THREE from 'three';
import { PLANETS_DATA, COMET_DATA } from '../data/solarData.js';
import {
  createPlanetTextures,
  createRingTexture,
  createRadialGlowTexture
} from '../textures/proceduralTextures.js';

const ATMOSPHERE_VERTEX = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewDir;

  void main() {
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const ATMOSPHERE_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uIntensity;
  varying vec3 vNormal;
  varying vec3 vViewDir;

  void main() {
    float ndotv = dot(normalize(vNormal), normalize(vViewDir));
    float rim = pow(clamp(0.65 - ndotv, 0.0, 1.0), 3.0);
    gl_FragColor = vec4(uColor, rim * uIntensity);
  }
`;

function createAtmosphereMesh(radius, colorHex, intensity) {
  const geo = new THREE.SphereGeometry(radius * 1.055, 48, 32);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uIntensity: { value: intensity }
    },
    vertexShader: ATMOSPHERE_VERTEX,
    fragmentShader: ATMOSPHERE_FRAGMENT,
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  return new THREE.Mesh(geo, mat);
}

function getEllipsePosition(semiMajorAxis, eccentricity, angle, target = new THREE.Vector3()) {
  const c = semiMajorAxis * eccentricity;
  const b = semiMajorAxis * Math.sqrt(1 - eccentricity * eccentricity);
  target.set(semiMajorAxis * Math.cos(angle) - c, 0, b * Math.sin(angle));
  return target;
}

function createOrbitLine(semiMajorAxis, eccentricity, colorHex, segments = 192, opacity = 0.28) {
  const points = [];
  for (let i = 0; i < segments; i++) {
    const theta = (i / segments) * Math.PI * 2;
    points.push(getEllipsePosition(semiMajorAxis, eccentricity, theta));
  }
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const material = new THREE.LineBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity
  });
  return new THREE.LineLoop(geometry, material);
}

function createRadialRingGeometry(innerRadius, outerRadius, thetaSegments = 128) {
  const geo = new THREE.RingGeometry(innerRadius, outerRadius, thetaSegments, 1);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const v3 = new THREE.Vector3();
  const span = outerRadius - innerRadius;

  for (let i = 0; i < pos.count; i++) {
    v3.fromBufferAttribute(pos, i);
    const r = v3.length();
    const u = Math.max(0, Math.min(1, (r - innerRadius) / span));
    uv.setXY(i, u, 0.5);
  }
  uv.needsUpdate = true;
  return geo;
}

function createAsteroidBelt(scene) {
  const count = 1600;
  const geo = new THREE.DodecahedronGeometry(0.14, 0);
  const mat = new THREE.MeshStandardMaterial({
    color: '#8f8479',
    roughness: 0.92,
    metalness: 0.12,
    flatShading: true
  });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.name = 'asteroidBelt';

  const asteroids = [];
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const radius = 38.2 + Math.random() * 7.8;
    const angle = Math.random() * Math.PI * 2;
    const y = (Math.random() - 0.5) * 1.9;
    const speed = (0.52 + Math.random() * 0.14) * (41 / radius);
    const scale = 0.45 + Math.pow(Math.random(), 2.2) * 1.9;
    const rot = new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    const rotSpeed = (Math.random() - 0.5) * 1.4;

    asteroids.push({ radius, angle, y, speed, scale, rot, rotSpeed });

    dummy.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
    dummy.rotation.copy(rot);
    dummy.scale.set(scale * (0.8 + Math.random() * 0.5), scale * 0.85, scale * (0.8 + Math.random() * 0.5));
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);

    const shade = 0.65 + Math.random() * 0.4;
    color.setRGB(0.56 * shade, 0.51 * shade, 0.46 * shade);
    mesh.setColorAt(i, color);
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

  scene.add(mesh);

  return {
    mesh,
    update(dt) {
      for (let i = 0; i < count; i++) {
        const a = asteroids[i];
        a.angle += a.speed * dt * 0.25;
        a.rot.x += a.rotSpeed * dt;
        a.rot.y += a.rotSpeed * 0.8 * dt;
        dummy.position.set(Math.cos(a.angle) * a.radius, a.y, Math.sin(a.angle) * a.radius);
        dummy.rotation.copy(a.rot);
        dummy.scale.setScalar(a.scale);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  };
}

function createKuiperBelt(scene) {
  const count = 2400;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const col = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const r = 117 + Math.random() * 32;
    const theta = Math.random() * Math.PI * 2;
    const y = (Math.random() - 0.5) * 6.5;

    positions[i * 3] = Math.cos(theta) * r;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = Math.sin(theta) * r;

    const icy = 0.55 + Math.random() * 0.45;
    col.setRGB(0.62 * icy, 0.74 * icy, 0.88 * icy);
    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.PointsMaterial({
    size: 0.42,
    vertexColors: true,
    transparent: true,
    opacity: 0.55,
    depthWrite: false
  });
  const points = new THREE.Points(geo, mat);
  points.name = 'kuiperBelt';
  scene.add(points);

  return {
    mesh: points,
    update(dt) {
      points.rotation.y += dt * 0.014;
    }
  };
}

function createComet(scene) {
  const orbitPlane = new THREE.Group();
  orbitPlane.rotation.z = THREE.MathUtils.degToRad(COMET_DATA.inclinationDeg);
  orbitPlane.rotation.y = THREE.MathUtils.degToRad(35);
  scene.add(orbitPlane);

  const orbitLine = createOrbitLine(
    COMET_DATA.semiMajorAxis,
    COMET_DATA.eccentricity,
    COMET_DATA.orbitColor,
    240,
    0.26
  );
  orbitPlane.add(orbitLine);

  const cometGroup = new THREE.Group();
  orbitPlane.add(cometGroup);

  const nucleusGeo = new THREE.DodecahedronGeometry(COMET_DATA.radius, 1);
  const nucleusMat = new THREE.MeshStandardMaterial({
    color: '#bfefff',
    emissive: '#3cb9e8',
    emissiveIntensity: 0.9,
    roughness: 0.7
  });
  const nucleus = new THREE.Mesh(nucleusGeo, nucleusMat);
  nucleus.userData = { bodyId: COMET_DATA.id, data: COMET_DATA, radius: COMET_DATA.radius * 3 };
  cometGroup.add(nucleus);

  const comaTex = createRadialGlowTexture([
    [0.0, 'rgba(215, 250, 255, 0.95)'],
    [0.32, 'rgba(105, 215, 255, 0.52)'],
    [1.0, 'rgba(35, 110, 200, 0.0)']
  ]);
  const coma = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: comaTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  );
  coma.scale.set(2.8, 2.8, 1);
  cometGroup.add(coma);

  // Dual tail pointing away from the Sun (ion tail + dust tail)
  const ionTailGeo = new THREE.ConeGeometry(0.95, 14, 24, 1, true);
  ionTailGeo.translate(0, 7, 0);
  ionTailGeo.rotateX(Math.PI / 2);
  const ionTailMat = new THREE.MeshBasicMaterial({
    color: '#7fe2ff',
    transparent: true,
    opacity: 0.34,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const ionTail = new THREE.Mesh(ionTailGeo, ionTailMat);
  cometGroup.add(ionTail);

  const dustTailGeo = new THREE.ConeGeometry(1.35, 10, 20, 1, true);
  dustTailGeo.translate(0, 5, 0);
  dustTailGeo.rotateX(Math.PI / 2);
  dustTailGeo.rotateY(0.16);
  const dustTailMat = new THREE.MeshBasicMaterial({
    color: '#ffe4b5',
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const dustTail = new THREE.Mesh(dustTailGeo, dustTailMat);
  cometGroup.add(dustTail);

  let angle = COMET_DATA.initialAngle;
  const worldPos = new THREE.Vector3();
  const awayFromSun = new THREE.Vector3();
  const localPos = new THREE.Vector3();

  return {
    id: COMET_DATA.id,
    data: COMET_DATA,
    focusTarget: nucleus,
    orbitLine,
    getWorldPosition(target) {
      return nucleus.getWorldPosition(target);
    },
    update(dt) {
      getEllipsePosition(COMET_DATA.semiMajorAxis, COMET_DATA.eccentricity, angle, localPos);
      cometGroup.position.copy(localPos);

      // Kepler-like angular speedup closer to the Sun
      cometGroup.getWorldPosition(worldPos);
      const dist = Math.max(8, worldPos.length());
      const speedFactor = Math.min(4.2, Math.pow(COMET_DATA.semiMajorAxis / dist, 1.35));
      angle += COMET_DATA.orbitalSpeed * speedFactor * dt * 0.25;

      // Orient tail directly away from the Sun
      awayFromSun.copy(worldPos).multiplyScalar(2);
      ionTail.lookAt(awayFromSun);
      dustTail.lookAt(awayFromSun);

      const tailStrength = Math.max(0.35, Math.min(1.6, 26 / dist));
      ionTail.scale.set(1, 1, tailStrength);
      dustTail.scale.set(1, 1, tailStrength * 0.85);
      ionTailMat.opacity = Math.min(0.45, 0.16 * tailStrength + 0.08);
      coma.scale.setScalar(2.1 + tailStrength * 1.1);
    }
  };
}

export function createSolarSystemObjects(scene) {
  const bodies = [];
  const clickableMeshes = [];
  const orbitLines = [];

  for (const pData of PLANETS_DATA) {
    // Inclined orbital plane
    const orbitPlane = new THREE.Group();
    orbitPlane.rotation.z = THREE.MathUtils.degToRad(pData.inclinationDeg);
    orbitPlane.rotation.y = THREE.MathUtils.degToRad((pData.initialAngle * 37) % 360);
    scene.add(orbitPlane);

    const orbitLine = createOrbitLine(pData.semiMajorAxis, pData.eccentricity, pData.orbitColor);
    orbitPlane.add(orbitLine);
    orbitLines.push(orbitLine);

    // Position carrier along ellipse
    const planetCarrier = new THREE.Group();
    orbitPlane.add(planetCarrier);

    // Axial tilt carrier
    const axialGroup = new THREE.Group();
    axialGroup.rotation.z = THREE.MathUtils.degToRad(pData.axialTiltDeg);
    planetCarrier.add(axialGroup);

    const textures = createPlanetTextures(pData.textureType);
    const sphereGeo = new THREE.SphereGeometry(pData.radius, 64, 48);

    const matOptions = {
      map: textures.map,
      roughness: pData.textureType === 'earth' ? 0.65 : 0.86,
      metalness: 0.04
    };

    const planetMat =
      pData.textureType === 'earth' && textures.specularMap
        ? new THREE.MeshPhongMaterial({
            map: textures.map,
            specularMap: textures.specularMap,
            specular: new THREE.Color('#6fb2ff'),
            shininess: 28
          })
        : new THREE.MeshStandardMaterial(matOptions);

    const planetMesh = new THREE.Mesh(sphereGeo, planetMat);
    planetMesh.userData = { bodyId: pData.id, data: pData, radius: pData.radius };
    axialGroup.add(planetMesh);
    clickableMeshes.push(planetMesh);

    // Optional Earth cloud sphere
    let cloudMesh = null;
    if (pData.hasClouds && textures.cloudsMap) {
      const cloudGeo = new THREE.SphereGeometry(pData.radius * 1.018, 48, 36);
      const cloudMat = new THREE.MeshStandardMaterial({
        map: textures.cloudsMap,
        transparent: true,
        opacity: 0.88,
        roughness: 0.9,
        depthWrite: false
      });
      cloudMesh = new THREE.Mesh(cloudGeo, cloudMat);
      axialGroup.add(cloudMesh);
    }

    // Optional Fresnel atmosphere halo
    if (pData.atmosphereColor) {
      const atmo = createAtmosphereMesh(pData.radius, pData.atmosphereColor, pData.atmosphereIntensity);
      axialGroup.add(atmo);
    }

    // Optional planetary ring system (Saturn / Uranus)
    if (pData.rings) {
      const ringGeo = createRadialRingGeometry(pData.rings.innerRadius, pData.rings.outerRadius, 160);
      const ringTex = createRingTexture(pData.rings.type);
      const ringMat = new THREE.MeshStandardMaterial({
        map: ringTex,
        transparent: true,
        side: THREE.DoubleSide,
        roughness: 0.85,
        depthWrite: false
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = Math.PI / 2;
      axialGroup.add(ringMesh);
    }

    // Moons orbiting the planet
    const moonControllers = [];
    if (pData.moons && pData.moons.length) {
      for (const mData of pData.moons) {
        const moonOrbitPlane = new THREE.Group();
        moonOrbitPlane.rotation.z = THREE.MathUtils.degToRad(mData.inclinationDeg);
        planetCarrier.add(moonOrbitPlane);

        const moonOrbitLine = createOrbitLine(mData.distance, 0, '#5a6882', 64, 0.16);
        moonOrbitPlane.add(moonOrbitLine);
        orbitLines.push(moonOrbitLine);

        const mTex = createPlanetTextures(mData.textureType || 'cratered');
        const moonGeo = new THREE.SphereGeometry(mData.radius, 24, 18);
        const moonMat = new THREE.MeshStandardMaterial({
          map: mTex.map,
          color: mData.color,
          roughness: 0.88
        });
        const moonMesh = new THREE.Mesh(moonGeo, moonMat);
        moonOrbitPlane.add(moonMesh);

        moonControllers.push({
          mesh: moonMesh,
          distance: mData.distance,
          speed: mData.speed,
          angle: Math.random() * Math.PI * 2
        });
      }
    }

    let angle = pData.initialAngle;
    const localPos = new THREE.Vector3();

    bodies.push({
      id: pData.id,
      data: pData,
      focusTarget: planetMesh,
      update(dt) {
        angle += pData.orbitalSpeed * dt * 0.24;
        getEllipsePosition(pData.semiMajorAxis, pData.eccentricity, angle, localPos);
        planetCarrier.position.copy(localPos);

        planetMesh.rotation.y += pData.rotationSpeed * dt;
        if (cloudMesh) {
          cloudMesh.rotation.y += pData.rotationSpeed * 1.18 * dt;
        }

        for (const m of moonControllers) {
          m.angle += m.speed * dt * 0.45;
          m.mesh.position.set(Math.cos(m.angle) * m.distance, 0, Math.sin(m.angle) * m.distance);
          m.mesh.rotation.y += 0.3 * dt;
        }
      },
      getWorldPosition(target) {
        return planetMesh.getWorldPosition(target);
      }
    });
  }

  const comet = createComet(scene);
  bodies.push(comet);
  clickableMeshes.push(comet.focusTarget);
  orbitLines.push(comet.orbitLine);

  const asteroidBelt = createAsteroidBelt(scene);
  const kuiperBelt = createKuiperBelt(scene);

  return {
    bodies,
    clickableMeshes,
    orbitLines,
    belts: [asteroidBelt.mesh, kuiperBelt.mesh],
    update(dt) {
      for (const b of bodies) b.update(dt);
      asteroidBelt.update(dt);
      kuiperBelt.update(dt);
    }
  };
}
