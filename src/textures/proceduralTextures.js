import * as THREE from 'three';

function createRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Smooth 3D value noise for seamless spherical/cylindrical mapping
function hash3(ix, iy, iz) {
  let n = ix * 374761393 + iy * 668265263 + iz * 2147483647;
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(t) {
  return t * t * (3 - 2 * t);
}

function noise3(x, y, z) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const fx = smoothstep(x - ix);
  const fy = smoothstep(y - iy);
  const fz = smoothstep(z - iz);

  const c000 = hash3(ix, iy, iz);
  const c100 = hash3(ix + 1, iy, iz);
  const c010 = hash3(ix, iy + 1, iz);
  const c110 = hash3(ix + 1, iy + 1, iz);
  const c001 = hash3(ix, iy, iz + 1);
  const c101 = hash3(ix + 1, iy, iz + 1);
  const c011 = hash3(ix, iy + 1, iz + 1);
  const c111 = hash3(ix + 1, iy + 1, iz + 1);

  return lerp(
    lerp(lerp(c000, c100, fx), lerp(c010, c110, fx), fy),
    lerp(lerp(c001, c101, fx), lerp(c011, c111, fx), fy),
    fz
  );
}

function fbm3(x, y, z, octaves = 5) {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    value += amp * noise3(x * freq, y * freq, z * freq);
    freq *= 2.04;
    amp *= 0.5;
  }
  return value;
}

function sphereCoords(u, v) {
  const theta = u * Math.PI * 2;
  const phi = v * Math.PI;
  const sinPhi = Math.sin(phi);
  return [sinPhi * Math.cos(theta), Math.cos(phi), sinPhi * Math.sin(theta)];
}

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mixRgb(a, b, t) {
  const clamped = Math.max(0, Math.min(1, t));
  return [
    Math.round(a[0] + (b[0] - a[0]) * clamped),
    Math.round(a[1] + (b[1] - a[1]) * clamped),
    Math.round(a[2] + (b[2] - a[2]) * clamped)
  ];
}

function makeCanvasTexture(width, height, painter, srgb = true) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  painter(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function drawCraters(ctx, width, height, rng, count, darkColor, rimColor) {
  for (let i = 0; i < count; i++) {
    const x = rng() * width;
    const y = (0.12 + rng() * 0.76) * height;
    const r = 1.5 + Math.pow(rng(), 2.6) * (width * 0.032);
    const drawAt = (cx) => {
      ctx.beginPath();
      ctx.arc(cx, y, r, 0, Math.PI * 2);
      ctx.fillStyle = darkColor;
      ctx.fill();
      ctx.lineWidth = Math.max(0.8, r * 0.16);
      ctx.strokeStyle = rimColor;
      ctx.stroke();
    };
    drawAt(x);
    if (x < r * 2) drawAt(x + width);
    if (x > width - r * 2) drawAt(x - width);
  }
}

export function createPlanetTextures(type) {
  const w = 512;
  const h = 256;

  if (type === 'mercury') {
    const map = makeCanvasTexture(w, h, (ctx) => {
      const img = ctx.createImageData(w, h);
      const cDark = hexToRgb('#59524c');
      const cMid = hexToRgb('#948b83');
      const cBright = hexToRgb('#bfb7af');
      for (let y = 0; y < h; y++) {
        const v = y / h;
        for (let x = 0; x < w; x++) {
          const u = x / w;
          const [sx, sy, sz] = sphereCoords(u, v);
          const n = fbm3(sx * 3.8 + 11, sy * 3.8 + 4, sz * 3.8 + 7, 5);
          const col = n < 0.48 ? mixRgb(cDark, cMid, n / 0.48) : mixRgb(cMid, cBright, (n - 0.48) / 0.52);
          const idx = (y * w + x) * 4;
          img.data[idx] = col[0];
          img.data[idx + 1] = col[1];
          img.data[idx + 2] = col[2];
          img.data[idx + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
      drawCraters(ctx, w, h, createRng(101), 190, 'rgba(42,38,35,0.45)', 'rgba(220,212,202,0.28)');
    });
    return { map };
  }

  if (type === 'venus') {
    const map = makeCanvasTexture(w, h, (ctx) => {
      const img = ctx.createImageData(w, h);
      const cDeep = hexToRgb('#a6753b');
      const cMid = hexToRgb('#dfaf65');
      const cCream = hexToRgb('#f7dca1');
      for (let y = 0; y < h; y++) {
        const v = y / h;
        const latBand = Math.sin(v * Math.PI * 10) * 0.12;
        for (let x = 0; x < w; x++) {
          const u = x / w;
          const [sx, sy, sz] = sphereCoords(u, v);
          const swirl = fbm3(sx * 2.5 + 3, sy * 5.2 + 9, sz * 2.5 + 1, 5);
          const val = Math.max(0, Math.min(1, swirl + latBand));
          const col = val < 0.5 ? mixRgb(cDeep, cMid, val * 2) : mixRgb(cMid, cCream, (val - 0.5) * 2);
          const idx = (y * w + x) * 4;
          img.data[idx] = col[0];
          img.data[idx + 1] = col[1];
          img.data[idx + 2] = col[2];
          img.data[idx + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
    });
    return { map };
  }

  if (type === 'earth') {
    let specularCanvas = null;
    const map = makeCanvasTexture(w, h, (ctx) => {
      const img = ctx.createImageData(w, h);
      specularCanvas = document.createElement('canvas');
      specularCanvas.width = w;
      specularCanvas.height = h;
      const sCtx = specularCanvas.getContext('2d');
      const sImg = sCtx.createImageData(w, h);

      const cDeepOcean = hexToRgb('#0b2c5e');
      const cOcean = hexToRgb('#16549a');
      const cCoast = hexToRgb('#2a7bb8');
      const cForest = hexToRgb('#2d6b3c');
      const cPlains = hexToRgb('#598245');
      const cDesert = hexToRgb('#b69d6a');
      const cIce = hexToRgb('#eef5fb');

      for (let y = 0; y < h; y++) {
        const v = y / h;
        const lat = Math.abs(v - 0.5) * 2;
        for (let x = 0; x < w; x++) {
          const u = x / w;
          const [sx, sy, sz] = sphereCoords(u, v);
          const elev = fbm3(sx * 2.4 + 21, sy * 2.4 + 13, sz * 2.4 + 5, 6);
          const moisture = fbm3(sx * 4.2 + 50, sy * 4.2 + 2, sz * 4.2 + 19, 4);
          const idx = (y * w + x) * 4;

          let col;
          let spec = 0;
          if (lat > 0.84 - elev * 0.08) {
            col = cIce;
            spec = 40;
          } else if (elev < 0.51) {
            const depth = elev / 0.51;
            col = depth < 0.65 ? mixRgb(cDeepOcean, cOcean, depth / 0.65) : mixRgb(cOcean, cCoast, (depth - 0.65) / 0.35);
            spec = 195;
          } else {
            const hNorm = Math.min(1, (elev - 0.51) / 0.3);
            if (moisture < 0.42 && lat < 0.55) {
              col = mixRgb(cDesert, cPlains, moisture / 0.42);
            } else {
              col = mixRgb(cForest, cPlains, hNorm);
            }
            if (hNorm > 0.78) {
              col = mixRgb(col, cIce, (hNorm - 0.78) / 0.22);
            }
            spec = 16;
          }

          img.data[idx] = col[0];
          img.data[idx + 1] = col[1];
          img.data[idx + 2] = col[2];
          img.data[idx + 3] = 255;

          sImg.data[idx] = spec;
          sImg.data[idx + 1] = spec;
          sImg.data[idx + 2] = spec;
          sImg.data[idx + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
      sCtx.putImageData(sImg, 0, 0);
    });

    const specularMap = new THREE.CanvasTexture(specularCanvas);
    specularMap.wrapS = THREE.RepeatWrapping;
    specularMap.wrapT = THREE.ClampToEdgeWrapping;
    specularMap.needsUpdate = true;

    const cloudsMap = makeCanvasTexture(w, h, (ctx) => {
      const img = ctx.createImageData(w, h);
      for (let y = 0; y < h; y++) {
        const v = y / h;
        for (let x = 0; x < w; x++) {
          const u = x / w;
          const [sx, sy, sz] = sphereCoords(u, v);
          const c = fbm3(sx * 3.3 + 91, sy * 3.7 + 44, sz * 3.3 + 12, 5);
          const alpha = c > 0.5 ? Math.min(255, Math.round(((c - 0.5) / 0.35) * 235)) : 0;
          const idx = (y * w + x) * 4;
          img.data[idx] = 255;
          img.data[idx + 1] = 255;
          img.data[idx + 2] = 255;
          img.data[idx + 3] = alpha;
        }
      }
      ctx.putImageData(img, 0, 0);
    });

    return { map, specularMap, cloudsMap };
  }

  if (type === 'mars') {
    const map = makeCanvasTexture(w, h, (ctx) => {
      const img = ctx.createImageData(w, h);
      const cBasalt = hexToRgb('#6c3622');
      const cRust = hexToRgb('#be5631');
      const cDust = hexToRgb('#e28b5a');
      const cIce = hexToRgb('#f3ece8');
      for (let y = 0; y < h; y++) {
        const v = y / h;
        const lat = Math.abs(v - 0.5) * 2;
        for (let x = 0; x < w; x++) {
          const u = x / w;
          const [sx, sy, sz] = sphereCoords(u, v);
          const n = fbm3(sx * 3.0 + 33, sy * 3.0 + 18, sz * 3.0 + 7, 5);
          let col = n < 0.45 ? mixRgb(cBasalt, cRust, n / 0.45) : mixRgb(cRust, cDust, (n - 0.45) / 0.55);
          if (lat > 0.9 - n * 0.05) {
            col = mixRgb(col, cIce, 0.85);
          }
          const idx = (y * w + x) * 4;
          img.data[idx] = col[0];
          img.data[idx + 1] = col[1];
          img.data[idx + 2] = col[2];
          img.data[idx + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
      drawCraters(ctx, w, h, createRng(404), 95, 'rgba(72,30,18,0.34)', 'rgba(235,160,115,0.2)');
    });
    return { map };
  }

  if (type === 'jupiter') {
    const map = makeCanvasTexture(w, h, (ctx) => {
      const img = ctx.createImageData(w, h);
      const palette = [
        hexToRgb('#8a6144'),
        hexToRgb('#c89c6c'),
        hexToRgb('#ecdcc3'),
        hexToRgb('#b66a42'),
        hexToRgb('#d9be97'),
        hexToRgb('#725847')
      ];
      for (let y = 0; y < h; y++) {
        const v = y / h;
        for (let x = 0; x < w; x++) {
          const u = x / w;
          const [sx, sy, sz] = sphereCoords(u, v);
          const turb = fbm3(sx * 4.5 + 10, sy * 12.0 + 3, sz * 4.5 + 14, 5);
          const bandPos = ((v * 6.5 + (turb - 0.5) * 0.45) % 1 + 1) % 1;
          const scaled = bandPos * (palette.length - 1);
          const i0 = Math.floor(scaled);
          const i1 = (i0 + 1) % palette.length;
          let col = mixRgb(palette[i0], palette[i1], scaled - i0);

          // Great Red Spot around v ~ 0.62, u ~ 0.35
          const du = (u - 0.35) * 2.2;
          const dv = (v - 0.62) * 5.6;
          const dist = Math.sqrt(du * du + dv * dv);
          if (dist < 0.24) {
            const spotMix = 1 - dist / 0.24;
            const spotCol = hexToRgb('#c94d2e');
            col = mixRgb(col, spotCol, Math.pow(spotMix, 0.7) * 0.85);
          }

          const idx = (y * w + x) * 4;
          img.data[idx] = col[0];
          img.data[idx + 1] = col[1];
          img.data[idx + 2] = col[2];
          img.data[idx + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
    });
    return { map };
  }

  if (type === 'saturn') {
    const map = makeCanvasTexture(w, h, (ctx) => {
      const img = ctx.createImageData(w, h);
      const cDark = hexToRgb('#a68f63');
      const cMid = hexToRgb('#dec692');
      const cLight = hexToRgb('#f5e5ba');
      for (let y = 0; y < h; y++) {
        const v = y / h;
        for (let x = 0; x < w; x++) {
          const u = x / w;
          const [sx, sy, sz] = sphereCoords(u, v);
          const turb = fbm3(sx * 2.2 + 5, sy * 10.5 + 8, sz * 2.2 + 2, 4);
          const band = 0.5 + 0.5 * Math.sin(v * Math.PI * 16 + (turb - 0.5) * 2.4);
          const col = band < 0.5 ? mixRgb(cDark, cMid, band * 2) : mixRgb(cMid, cLight, (band - 0.5) * 2);
          const idx = (y * w + x) * 4;
          img.data[idx] = col[0];
          img.data[idx + 1] = col[1];
          img.data[idx + 2] = col[2];
          img.data[idx + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
    });
    return { map };
  }

  if (type === 'uranus') {
    const map = makeCanvasTexture(w, h, (ctx) => {
      const img = ctx.createImageData(w, h);
      const cDeep = hexToRgb('#59bac7');
      const cLight = hexToRgb('#a9f1f5');
      for (let y = 0; y < h; y++) {
        const v = y / h;
        const band = 0.5 + 0.5 * Math.cos(v * Math.PI * 5);
        for (let x = 0; x < w; x++) {
          const u = x / w;
          const [sx, sy, sz] = sphereCoords(u, v);
          const n = fbm3(sx * 2 + 1, sy * 5 + 3, sz * 2 + 9, 3);
          const col = mixRgb(cDeep, cLight, Math.min(1, Math.max(0, band * 0.65 + n * 0.35)));
          const idx = (y * w + x) * 4;
          img.data[idx] = col[0];
          img.data[idx + 1] = col[1];
          img.data[idx + 2] = col[2];
          img.data[idx + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
    });
    return { map };
  }

  if (type === 'neptune') {
    const map = makeCanvasTexture(w, h, (ctx) => {
      const img = ctx.createImageData(w, h);
      const cDeep = hexToRgb('#1f3e9c');
      const cMid = hexToRgb('#3566dc');
      const cStreak = hexToRgb('#9cc6ff');
      for (let y = 0; y < h; y++) {
        const v = y / h;
        for (let x = 0; x < w; x++) {
          const u = x / w;
          const [sx, sy, sz] = sphereCoords(u, v);
          const n = fbm3(sx * 3.0 + 7, sy * 11.0 + 4, sz * 3.0 + 19, 5);
          const band = 0.5 + 0.5 * Math.sin(v * Math.PI * 10 + n * 2.5);
          let col = mixRgb(cDeep, cMid, band);
          if (n > 0.68) {
            col = mixRgb(col, cStreak, Math.min(1, (n - 0.68) * 4));
          }
          const idx = (y * w + x) * 4;
          img.data[idx] = col[0];
          img.data[idx + 1] = col[1];
          img.data[idx + 2] = col[2];
          img.data[idx + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
    });
    return { map };
  }

  if (type === 'pluto' || type === 'titan' || type === 'io' || type === 'ice' || type === 'cratered') {
    const map = makeCanvasTexture(256, 128, (ctx, cw, ch) => {
      const img = ctx.createImageData(cw, ch);
      const palettes = {
        pluto: [hexToRgb('#6a5143'), hexToRgb('#b69b84'), hexToRgb('#ead9c9')],
        titan: [hexToRgb('#a6682c'), hexToRgb('#d89648'), hexToRgb('#efc178')],
        io: [hexToRgb('#8a4b1f'), hexToRgb('#d9b844'), hexToRgb('#f5e57a')],
        ice: [hexToRgb('#98aebf'), hexToRgb('#cbdbe6'), hexToRgb('#f4f9ff')],
        cratered: [hexToRgb('#62605d'), hexToRgb('#97948f'), hexToRgb('#c5c1ba')]
      };
      const [c0, c1, c2] = palettes[type];
      for (let y = 0; y < ch; y++) {
        const v = y / ch;
        for (let x = 0; x < cw; x++) {
          const u = x / cw;
          const [sx, sy, sz] = sphereCoords(u, v);
          const n = fbm3(sx * 3.5 + 15, sy * 3.5 + 9, sz * 3.5 + 22, 4);
          const col = n < 0.5 ? mixRgb(c0, c1, n * 2) : mixRgb(c1, c2, (n - 0.5) * 2);
          const idx = (y * cw + x) * 4;
          img.data[idx] = col[0];
          img.data[idx + 1] = col[1];
          img.data[idx + 2] = col[2];
          img.data[idx + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
      if (type === 'cratered' || type === 'pluto') {
        drawCraters(ctx, cw, ch, createRng(707), 75, 'rgba(35,32,30,0.4)', 'rgba(235,230,220,0.22)');
      }
    });
    return { map };
  }

  return { map: null };
}

export function createRingTexture(type = 'saturn') {
  const size = 512;
  const rng = createRng(type === 'saturn' ? 808 : 909);
  return makeCanvasTexture(size, 32, (ctx, cw, ch) => {
    for (let x = 0; x < cw; x++) {
      const t = x / cw; // 0 = inner edge, 1 = outer edge
      let alpha = 0;
      let color = '#e4cf9d';

      if (type === 'saturn') {
        const fine = 0.72 + 0.28 * Math.sin(t * 210) * Math.cos(t * 67) + (rng() - 0.5) * 0.14;
        if (t < 0.12) {
          // C Ring (faint dusky inner)
          alpha = 0.22 * (t / 0.12) * fine;
          color = '#9d8c74';
        } else if (t < 0.56) {
          // B Ring (bright dense)
          alpha = 0.88 * fine;
          color = t > 0.35 ? '#f1dfbc' : '#dec798';
        } else if (t < 0.63) {
          // Cassini Division (dark gap)
          alpha = 0.04;
          color = '#554d42';
        } else if (t < 0.93) {
          // A Ring
          alpha = 0.62 * fine;
          color = '#d9c59d';
          if (t > 0.82 && t < 0.845) alpha = 0.08; // Encke gap
        } else if (t > 0.96 && t < 0.985) {
          // F Ring
          alpha = 0.38;
          color = '#e6d7b6';
        }
      } else {
        // Uranus subtle icy charcoal-cyan rings
        const ringBand = Math.sin(t * 75);
        alpha = ringBand > 0.35 ? 0.28 * (1 - Math.abs(t - 0.5) * 1.4) : 0.03;
        color = '#9ed5df';
      }

      ctx.fillStyle = color;
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.fillRect(x, 0, 1, ch);
    }
    ctx.globalAlpha = 1;
  });
}

export function createRadialGlowTexture(stops) {
  const size = 256;
  return makeCanvasTexture(size, size, (ctx) => {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    for (const [offset, color] of stops) {
      grad.addColorStop(offset, color);
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  });
}
