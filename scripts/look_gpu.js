import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { Pass } from 'three/examples/jsm/postprocessing/Pass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { BokehPass } from 'three/examples/jsm/postprocessing/BokehPass.js';

// Depth-preserving 2D character overlay pass:
// Re-populates the active renderTarget depth buffer from the 3D scene (colorWrite=false)
// then renders 2D characters cleanly with depthTest=true — ZERO GTAO quad box + 100% 3D occlusion!
class DepthOccludedCharPass extends Pass {
  constructor(worldScene, charScene, camera) {
    super();
    this.worldScene = worldScene;
    this.charScene = charScene;
    this.camera = camera;
    this.needsSwap = false;
    this.depthMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: true });
  }
  render(renderer, writeBuffer, readBuffer) {
    const prevTarget = renderer.getRenderTarget();
    const prevAutoClear = renderer.autoClear;
    const prevOverride = this.worldScene.overrideMaterial;
    const prevBg = this.worldScene.background;

    renderer.setRenderTarget(this.renderToScreen ? null : readBuffer);
    renderer.autoClear = false;
    renderer.clearDepth();

    // 1. Write exact 3D scene depth into readBuffer without touching color
    this.worldScene.background = null;
    this.worldScene.overrideMaterial = this.depthMat;
    renderer.render(this.worldScene, this.camera);
    this.worldScene.overrideMaterial = prevOverride;
    this.worldScene.background = prevBg;
    renderer.state.buffers.color.setMask(true);
    renderer.state.buffers.depth.setMask(true);

    // 2. Render 2D characters with full 3D depth occlusion!
    renderer.render(this.charScene, this.camera);

    renderer.state.buffers.color.setMask(true);
    renderer.state.buffers.depth.setMask(true);
    renderer.autoClear = prevAutoClear;
    renderer.setRenderTarget(prevTarget);
  }
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function initGpuRenderer(canvas, width = 1080, height = 1920) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true,
  });
  renderer.setSize(width, height, false);
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.98;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  return renderer;
}

export function attachEnvironment(renderer, scene, intensity = 0.44) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = intensity;
  return { pmrem, envTex };
}

export function createGpuComposer(renderer, scene, camera, width = 1080, height = 1920, opts = {}) {
  const rt = new THREE.WebGLRenderTarget(width, height, {
    type: THREE.HalfFloatType,
    samples: 4,
  });
  const composer = new EffectComposer(renderer, rt);
  composer.setSize(width, height);
  composer.addPass(new RenderPass(scene, camera));

  const gtaoPass = new GTAOPass(scene, camera, width, height);
  gtaoPass.output = GTAOPass.OUTPUT.Default;
  gtaoPass.updateGtaoMaterial({
    radius: opts.aoRadius ?? 0.36,
    distanceExponent: 1.7,
    thickness: 0.85,
    scale: opts.aoScale ?? 1.15,
    samples: 16,
    distanceFallOff: 1.0,
    screenSpaceRadius: false,
  });
  gtaoPass.updatePdMaterial({
    lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 10, radiusExponent: 2, rings: 2, samples: 16,
  });
  composer.addPass(gtaoPass);

  // Controlled Cinema Bloom per STYLE_BIBLE.md V7 (threshold 1.55 guarantees ZERO white-label/rice bloom; only real emitters glow)
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(width, height),
    opts.bloomStrength ?? 0.14,
    opts.bloomRadius ?? 0.42,
    opts.bloomThreshold ?? 1.55
  );
  composer.addPass(bloomPass);

  // Optional Depth of Field (BokehPass) — blurs 3D background softly while keeping 2D characters razor-sharp!
  let bokehPass = null;
  if (opts.dof) {
    bokehPass = new BokehPass(scene, camera, {
      focus: opts.dof.focus ?? 3.2,
      aperture: opts.dof.aperture ?? 0.00018,
      maxblur: opts.dof.maxblur ?? 0.006,
    });
    composer.addPass(bokehPass);
  }

  // Tone-map & sRGB-encode 3D world FIRST so 2D characters render crisp true #ffffff without ACES grey shift
  composer.addPass(new OutputPass());

  // Permanent 2D Character Overlay Pass (post-GTAO + post-OutputPass + exact 3D depth occlusion!)
  if (opts.charScene) {
    composer.addPass(new DepthOccludedCharPass(scene, opts.charScene, camera));
  }

  // Cinema Vignette + Soft Transition Flash Pass (capped at 0.80 so never pure white-out)
  const gradePass = new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      vignetteDarkness: { value: opts.vignetteDarkness ?? 0.34 },
      flashAmount: { value: 0.0 },
    },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform sampler2D tDiffuse;
      uniform float vignetteDarkness;
      uniform float flashAmount;
      varying vec2 vUv;
      void main() {
        vec4 col = texture2D(tDiffuse, vUv);
        float d = distance(vUv, vec2(0.5));
        float vig = 1.0 - smoothstep(0.36, 0.95, d);
        col.rgb *= mix(1.0 - vignetteDarkness, 1.0, vig);
        col.rgb = mix(col.rgb, vec3(1.0, 0.98, 0.94), clamp(flashAmount, 0.0, 0.80));
        gl_FragColor = col;
      }
    `,
  });
  composer.addPass(gradePass);

  return { composer, gtaoPass, bloomPass, bokehPass, gradePass };
}

// Natural Procedural Sky (5 moods + per-video skySeed)
export function buildNaturalSky(mood = 'morning', skySeed = 42) {
  const rng = mulberry32(skySeed);
  const W = 2048, H = 1024;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d');

  const palettes = {
    morning: ['#3e84c6', '#7eb5e6', '#d8eaf8', '#fff0d6'],
    noon: ['#2b6cb8', '#5fa2de', '#b8daf4', '#eaf4fc'],
    sunset: ['#2c386e', '#9c4c6b', '#e88856', '#ffd285'],
    dusk: ['#17203d', '#37406b', '#87576e', '#e29873'],
    night: ['#060b18', '#0d1730', '#182748', '#233454'],
  };
  const pal = palettes[mood] || palettes.morning;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0.0, pal[0]); g.addColorStop(0.35, pal[1]);
  g.addColorStop(0.72, pal[2]); g.addColorStop(1.0, pal[3]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  if (mood === 'night' || mood === 'dusk') {
    const starCount = mood === 'night' ? 320 : 90;
    for (let i = 0; i < starCount; i++) {
      const sx = rng() * W, sy = rng() * H * 0.58;
      const sr = 0.6 + rng() * 1.4;
      ctx.fillStyle = `rgba(255,250,235,${0.35 + rng() * 0.65})`;
      ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
    }
    if (mood === 'night') {
      const mx = W * (0.23 + rng() * 0.04), my = H * 0.36; // u~0.25 faces -Z camera
      const mg = ctx.createRadialGradient(mx, my, 18, mx, my, 95);
      mg.addColorStop(0, 'rgba(255,248,225,0.35)'); mg.addColorStop(1, 'rgba(255,248,225,0)');
      ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(mx, my, 95, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff9e8'; ctx.beginPath(); ctx.arc(mx, my, 24, 0, Math.PI * 2); ctx.fill();
    }
  } else if (mood === 'sunset') {
    const sx = W * (0.23 + rng() * 0.04), sy = H * 0.41; // u~0.25 faces -Z camera
    const sg = ctx.createRadialGradient(sx, sy, 12, sx, sy, 220);
    sg.addColorStop(0, 'rgba(255,245,205,0.92)');
    sg.addColorStop(0.3, 'rgba(255,190,110,0.45)');
    sg.addColorStop(1, 'rgba(255,140,80,0)');
    ctx.fillStyle = sg; ctx.fillRect(sx - 220, sy - 220, 440, 440);
  }

  const cloudCount = mood === 'night' ? 8 : 18;
  for (let i = 0; i < cloudCount; i++) {
    const cx = rng() * W, cy = H * (0.18 + rng() * 0.42);
    const puffs = 5 + Math.floor(rng() * 5);
    for (let p = 0; p < puffs; p++) {
      const px = cx + (p - puffs / 2) * (32 + rng() * 24);
      const py = cy + (rng() - 0.5) * 28;
      const rx = 44 + rng() * 58, ry = 22 + rng() * 28;
      const cg = ctx.createRadialGradient(px, py - ry * 0.2, 4, px, py, rx);
      const tint = mood === 'sunset' ? '255,214,172' : (mood === 'night' ? '45,65,98' : '255,252,246');
      cg.addColorStop(0, `rgba(${tint},${mood === 'night' ? 0.22 : 0.48})`);
      cg.addColorStop(1, `rgba(${tint},0)`);
      ctx.fillStyle = cg;
      ctx.save(); ctx.translate(px, py); ctx.scale(1, ry / rx);
      ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  return tex;
}

function finalizeTex(canvas, repeatX = 1, repeatY = 1, isColor = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 16;
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function makePlasterPair(baseHex = '#edd2a0', seed = 19, repeatX = 2.2, repeatY = 1.0) {
  const S = 1024, rng = mulberry32(seed);
  const cCol = document.createElement('canvas'); cCol.width = S; cCol.height = S; const ctx = cCol.getContext('2d');
  const cBump = document.createElement('canvas'); cBump.width = S; cBump.height = S; const btx = cBump.getContext('2d');
  ctx.fillStyle = baseHex; ctx.fillRect(0, 0, S, S);
  btx.fillStyle = '#808080'; btx.fillRect(0, 0, S, S);
  for (let i = 0; i < 420; i++) {
    const x = rng() * S, y = rng() * S, r = 24 + rng() * 95, warm = rng() > 0.5;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, warm ? 'rgba(255,244,218,0.065)' : 'rgba(138,94,48,0.055)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    btx.fillStyle = warm ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.035)';
    btx.beginPath(); btx.arc(x, y, r * 0.65, 0, Math.PI * 2); btx.fill();
  }
  for (let i = 0; i < 8000; i++) {
    const x = rng() * S, y = rng() * S, sz = 1 + rng() * 2.2, a = 0.03 + rng() * 0.04;
    ctx.fillStyle = rng() > 0.5 ? `rgba(255,250,235,${a})` : `rgba(110,75,38,${a})`; ctx.fillRect(x, y, sz, sz);
    btx.fillStyle = rng() > 0.5 ? 'rgba(210,210,210,0.12)' : 'rgba(55,55,55,0.12)'; btx.fillRect(x, y, sz, sz);
  }
  return { map: finalizeTex(cCol, repeatX, repeatY, true), bumpMap: finalizeTex(cBump, repeatX, repeatY, false) };
}

export function makeWoodPair(baseHex = '#d68534', darkHex = '#864310', vertical = false, planks = 5, seed = 31) {
  const S = 1024, rng = mulberry32(seed);
  const cCol = document.createElement('canvas'); cCol.width = S; cCol.height = S; const ctx = cCol.getContext('2d');
  const cBump = document.createElement('canvas'); cBump.width = S; cBump.height = S; const btx = cBump.getContext('2d');
  ctx.fillStyle = baseHex; ctx.fillRect(0, 0, S, S);
  btx.fillStyle = '#808080'; btx.fillRect(0, 0, S, S);
  const pw = S / planks;
  for (let p = 0; p < planks; p++) {
    const shift = (rng() - 0.5) * 0.12;
    ctx.fillStyle = shift > 0 ? `rgba(255,235,200,${shift})` : `rgba(45,20,5,${-shift})`;
    if (vertical) ctx.fillRect(p * pw, 0, pw, S); else ctx.fillRect(0, p * pw, S, pw);
  }
  for (let i = 0; i < 450; i++) {
    const pos = rng() * S, lw = 0.8 + rng() * 3.0;
    ctx.strokeStyle = rng() > 0.25 ? darkHex : '#ffe0b3';
    ctx.globalAlpha = 0.06 + rng() * 0.15; ctx.lineWidth = lw;
    btx.strokeStyle = rng() > 0.5 ? 'rgba(40,40,40,0.22)' : 'rgba(220,220,220,0.16)'; btx.lineWidth = lw;
    ctx.beginPath(); btx.beginPath();
    const wf = 0.004 + rng() * 0.008, wa = 2 + rng() * 7, ph = rng() * 6.28;
    for (let t = 0; t <= S; t += 16) {
      const off = Math.sin(t * wf + ph) * wa;
      const x = vertical ? pos + off : t, y = vertical ? t : pos + off;
      if (t === 0) { ctx.moveTo(x, y); btx.moveTo(x, y); } else { ctx.lineTo(x, y); btx.lineTo(x, y); }
    }
    ctx.stroke(); btx.stroke();
  }
  ctx.globalAlpha = 1.0;
  if (planks > 1) {
    for (let p = 1; p < planks; p++) {
      const g = p * pw;
      ctx.fillStyle = 'rgba(35,16,6,0.48)'; btx.fillStyle = 'rgba(12,12,12,0.85)';
      if (vertical) { ctx.fillRect(g - 1.5, 0, 3, S); btx.fillRect(g - 2, 0, 4, S); }
      else { ctx.fillRect(0, g - 1.5, S, 3); btx.fillRect(0, g - 2, S, 4); }
    }
  }
  return { map: finalizeTex(cCol, 1, 1, true), bumpMap: finalizeTex(cBump, 1, 1, false) };
}

export function makeTileFloorPair(repeatX = 5, repeatY = 5, seed = 41) {
  const S = 1024, rng = mulberry32(seed);
  const cCol = document.createElement('canvas'); cCol.width = S; cCol.height = S; const ctx = cCol.getContext('2d');
  const cBump = document.createElement('canvas'); cBump.width = S; cBump.height = S; const btx = cBump.getContext('2d');
  const cRough = document.createElement('canvas'); cRough.width = S; cRough.height = S; const rtx = cRough.getContext('2d');
  ctx.fillStyle = '#48453f'; ctx.fillRect(0, 0, S, S);
  btx.fillStyle = '#252525'; btx.fillRect(0, 0, S, S);
  rtx.fillStyle = '#e5e5e5'; rtx.fillRect(0, 0, S, S);
  const cells = 4, step = S / cells, grout = 7;
  for (let gx = 0; gx < cells; gx++) for (let gy = 0; gy < cells; gy++) {
    const x = gx * step + grout / 2, y = gy * step + grout / 2, w = step - grout;
    const tone = 136 + Math.floor((rng() - 0.5) * 18);
    ctx.fillStyle = `rgb(${tone + 5},${tone + 2},${tone - 5})`; ctx.fillRect(x, y, w, w);
    ctx.strokeStyle = 'rgba(255,255,245,0.14)'; ctx.lineWidth = 2; ctx.strokeRect(x + 1, y + 1, w - 2, w - 2);
    btx.fillStyle = '#d4d4d4'; btx.fillRect(x + 2, y + 2, w - 4, w - 4);
    const rv = 115 + Math.floor(rng() * 32); rtx.fillStyle = `rgb(${rv},${rv},${rv})`; rtx.fillRect(x, y, w, w);
  }
  return {
    map: finalizeTex(cCol, repeatX, repeatY, true),
    bumpMap: finalizeTex(cBump, repeatX, repeatY, false),
    roughnessMap: finalizeTex(cRough, repeatX, repeatY, false),
  };
}

export function makeSignTexture(lines = ['SHARMA TRADERS'], bg = '#1b353c', fg = '#f6e7c1', border = '#d4a952', W = 1024, H = 256) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const ctx = c.getContext('2d');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = border; ctx.lineWidth = 10; ctx.strokeRect(12, 12, W - 24, H - 24);
  ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (lines.length === 1) {
    ctx.font = 'bold 78px Georgia, serif'; ctx.fillText(lines[0], W / 2, H / 2);
  } else {
    ctx.font = 'bold 62px Georgia, serif'; ctx.fillText(lines[0], W / 2, H * 0.37);
    ctx.font = 'bold 34px Georgia, serif'; ctx.fillText(lines[1], W / 2, H * 0.72);
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 16;
  return tex;
}

/**
 * V7 Cinema Balanced Lighting Presets (hard-capped to prevent white-label bloom/over-exposure).
 * Moods: 'warm_interior' | 'cool_retail' | 'sunset_exterior' | 'night_exterior'
 */
export function setupBalancedLights(scene, mood = 'warm_interior', opts = {}) {
  const presets = {
    warm_interior: {
      hemi: ['#ffe9c2', '#3a2d24', 0.44],
      key: ['#ffd08a', 2.05, [-5.2, 4.8, 3.6]],
      practical: ['#ffaa44', 1.45, [0.35, 2.28, -0.85], 6.5],
      fill: ['#bfe0ff', 0.55, [-2.4, 1.7, 1.4], 7.0],
    },
    cool_retail: {
      hemi: ['#eef6ff', '#38424d', 0.48],
      key: ['#f4f8ff', 1.95, [-2.5, 5.2, 3.4]],
      practical: ['#ffffff', 1.10, [0.0, 2.65, -0.5], 7.5],
      fill: ['#d6e8ff', 0.45, [2.6, 1.8, 1.6], 7.0],
    },
    sunset_exterior: {
      hemi: ['#ffb87a', '#28253a', 0.50],
      key: ['#ff9955', 2.15, [-4.5, 2.8, -5.0]],
      practical: ['#ffaa44', 0.90, [1.2, 2.1, -0.8], 6.0],
      fill: ['#8fb3e8', 0.45, [3.2, 2.2, 3.0], 9.0],
    },
    night_exterior: {
      hemi: ['#2a3b58', '#141922', 0.32],
      key: ['#9bb8e8', 0.85, [-3.0, 5.5, 2.5]],
      practical: ['#ffae48', 2.00, [0.4, 2.4, -0.6], 7.5],
      fill: ['#4d6b99', 0.35, [2.5, 1.8, 2.2], 8.0],
    },
  };
  const p = presets[mood] || presets.warm_interior;
  const hemi = new THREE.HemisphereLight(p.hemi[0], p.hemi[1], opts.hemiIntensity ?? p.hemi[2]);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(p.key[0], opts.keyIntensity ?? p.key[1]);
  const kp = opts.keyPos || p.key[2];
  key.position.set(kp[0], kp[1], kp[2]);
  key.castShadow = true;
  key.shadow.mapSize.set(4096, 4096);
  key.shadow.camera.near = 0.5; key.shadow.camera.far = 22;
  key.shadow.camera.left = -4.5; key.shadow.camera.right = 4.5;
  key.shadow.camera.top = 4.5; key.shadow.camera.bottom = -4.5;
  key.shadow.bias = -0.00035;
  key.shadow.normalBias = 0.022;
  scene.add(key);

  const practical = new THREE.PointLight(p.practical[0], opts.practicalIntensity ?? p.practical[1], p.practical[3], 1.8);
  const pp = opts.practicalPos || p.practical[2];
  practical.position.set(pp[0], pp[1], pp[2]);
  scene.add(practical);

  const fill = new THREE.PointLight(p.fill[0], opts.fillIntensity ?? p.fill[1], p.fill[3], 1.6);
  const fp = opts.fillPos || p.fill[2];
  fill.position.set(fp[0], fp[1], fp[2]);
  scene.add(fill);

  return { hemi, key, practical, fill };
}
