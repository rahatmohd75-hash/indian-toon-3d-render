import * as THREE from 'three';
import { mulberry32, makeSignTexture, makePlasterPair, makeWoodPair } from './look_gpu.js';

export function addShadow(mesh, cast = true, recv = true) {
  mesh.castShadow = cast;
  mesh.receiveShadow = recv;
  return mesh;
}

export function buildPottedPlant(scale = 1.0, seed = 13) {
  const rng = mulberry32(seed), g = new THREE.Group();
  const potPts = [
    new THREE.Vector2(0, 0), new THREE.Vector2(0.11, 0), new THREE.Vector2(0.145, 0.21),
    new THREE.Vector2(0.16, 0.22), new THREE.Vector2(0.16, 0.26), new THREE.Vector2(0.135, 0.26), new THREE.Vector2(0.125, 0.22),
  ];
  g.add(addShadow(new THREE.Mesh(new THREE.LatheGeometry(potPts, 24), new THREE.MeshStandardMaterial({ color: '#b55635', roughness: 0.78 }))));
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.12, 0.04, 20), new THREE.MeshStandardMaterial({ color: '#3b2618', roughness: 0.95 }));
  soil.position.y = 0.22; g.add(soil);

  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.quadraticCurveTo(0.055, 0.09, 0.038, 0.21);
  leafShape.quadraticCurveTo(0.015, 0.28, 0, 0.31);
  leafShape.quadraticCurveTo(-0.015, 0.28, -0.038, 0.21);
  leafShape.quadraticCurveTo(-0.055, 0.09, 0, 0);
  const leafGeo = new THREE.ExtrudeGeometry(leafShape, { depth: 0.008, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 2 });
  const leafColors = ['#2e6e36', '#3d8242', '#265c2d', '#4b8f44'];
  for (let i = 0; i < 11; i++) {
    const ang = (i / 11) * Math.PI * 2 + rng() * 0.35;
    const leaf = addShadow(new THREE.Mesh(leafGeo, new THREE.MeshStandardMaterial({ color: leafColors[i % 4], roughness: 0.42 })));
    leaf.position.set(Math.cos(ang) * 0.035, 0.23, Math.sin(ang) * 0.035);
    leaf.rotation.order = 'YXZ'; leaf.rotation.y = ang; leaf.rotation.x = 0.28 + rng() * 0.62;
    leaf.scale.setScalar(0.72 + rng() * 0.55); g.add(leaf);
  }
  g.scale.setScalar(scale); return g;
}

export function buildSteelTiffin() {
  const g = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: '#d8dee2', metalness: 0.82, roughness: 0.22 });
  const bandMat = new THREE.MeshStandardMaterial({ color: '#1b3a2e', metalness: 0.25, roughness: 0.45 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#1c1d20', metalness: 0.35, roughness: 0.5 });
  for (let t = 0; t < 3; t++) {
    const tier = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.068, 28), steelMat));
    tier.position.y = 0.036 + t * 0.07; g.add(tier);
    const seam = new THREE.Mesh(new THREE.TorusGeometry(0.089, 0.005, 8, 28), bandMat);
    seam.rotation.x = Math.PI / 2; seam.position.y = 0.07 + t * 0.07; g.add(seam);
  }
  const lid = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.092, 0.022, 28), steelMat));
  lid.position.y = 0.222; g.add(lid);
  for (const sx of [-0.094, 0.094]) {
    const strap = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.23, 0.02), darkMat));
    strap.position.set(sx, 0.125, 0); g.add(strap);
  }
  const handle = addShadow(new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.008, 10, 20, Math.PI), darkMat));
  handle.position.y = 0.235; g.add(handle);
  return g;
}

export function buildChaiMug(color = '#6e3422') {
  const g = new THREE.Group();
  const mugMat = new THREE.MeshStandardMaterial({ color, roughness: 0.32, metalness: 0.05 });
  const body = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.046, 0.105, 24), mugMat));
  body.position.y = 0.0525; g.add(body);
  const chai = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.008, 20), new THREE.MeshStandardMaterial({ color: '#9c5a2c', roughness: 0.18 }));
  chai.position.y = 0.096; g.add(chai);
  const handle = addShadow(new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.008, 10, 18, Math.PI * 1.15), mugMat));
  handle.position.set(0.05, 0.054, 0); handle.rotation.z = -Math.PI / 2; g.add(handle);
  return g;
}

// Upgraded soft amber desk lamp per STYLE_BIBLE.md (zero white-out blowout!)
export function buildDeskLamp() {
  const g = new THREE.Group();
  const brassMat = new THREE.MeshStandardMaterial({ color: '#d4a64a', metalness: 0.85, roughness: 0.26 });
  const basePts = [
    new THREE.Vector2(0, 0), new THREE.Vector2(0.095, 0), new THREE.Vector2(0.092, 0.018),
    new THREE.Vector2(0.065, 0.038), new THREE.Vector2(0.022, 0.052), new THREE.Vector2(0.016, 0.24), new THREE.Vector2(0.03, 0.255),
  ];
  g.add(addShadow(new THREE.Mesh(new THREE.LatheGeometry(basePts, 28), brassMat)));
  const shade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.082, 0.155, 0.19, 32, 1, true),
    new THREE.MeshStandardMaterial({ color: '#f7e1b5', emissive: '#ffae4a', emissiveIntensity: 0.82, roughness: 0.82, side: THREE.DoubleSide })
  );
  shade.position.y = 0.305; g.add(shade);
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.028, 16, 12),
    new THREE.MeshStandardMaterial({ color: '#fff3cf', emissive: '#ffc466', emissiveIntensity: 1.65 })
  );
  bulb.position.y = 0.275; g.add(bulb);
  const light = new THREE.PointLight('#ffb352', 2.1, 4.2, 1.9);
  light.position.set(0, 0.24, 0.04); light.castShadow = true; light.shadow.mapSize.set(1024, 1024); light.shadow.bias = -0.0005;
  g.add(light);
  return g;
}

// Upgraded curved ergonomic office chair (rounded cushioned backrest + armrests, NO flat box!)
export function buildOfficeChair(fabricHex = '#1f4a50') {
  const g = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({ color: '#24292e', metalness: 0.6, roughness: 0.35 });
  const cushionMat = new THREE.MeshStandardMaterial({ color: fabricHex, roughness: 0.82 });

  const stem = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.36, 16), metalMat));
  stem.position.y = 0.24; g.add(stem);

  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const arm = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.026, 0.28), metalMat));
    arm.position.set(Math.sin(a) * 0.14, 0.07, Math.cos(a) * 0.14); arm.rotation.y = a; g.add(arm);
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.022, 12), metalMat);
    wheel.rotation.z = Math.PI / 2; wheel.position.set(Math.sin(a) * 0.26, 0.028, Math.cos(a) * 0.26); g.add(wheel);
  }

  // Rounded beveled seat cushion
  const seatShape = new THREE.Shape();
  const sw = 0.25, sd = 0.24, r = 0.055;
  seatShape.moveTo(-sw + r, -sd); seatShape.lineTo(sw - r, -sd); seatShape.quadraticCurveTo(sw, -sd, sw, -sd + r);
  seatShape.lineTo(sw, sd - r); seatShape.quadraticCurveTo(sw, sd, sw - r, sd);
  seatShape.lineTo(-sw + r, sd); seatShape.quadraticCurveTo(-sw, sd, -sw, sd - r);
  seatShape.lineTo(-sw, -sd + r); seatShape.quadraticCurveTo(-sw, -sd, -sw + r, -sd);
  const seatGeo = new THREE.ExtrudeGeometry(seatShape, { depth: 0.055, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.018, bevelSegments: 4 });
  seatGeo.rotateX(Math.PI / 2);
  const seat = addShadow(new THREE.Mesh(seatGeo, cushionMat));
  seat.position.y = 0.48; g.add(seat);

  // Curved backrest spine + contoured rounded backrest cushion
  const spine = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.42, 0.032), metalMat));
  spine.position.set(0, 0.68, -0.255); spine.rotation.x = -0.08; g.add(spine);

  const backShape = new THREE.Shape();
  const bw = 0.23, bh = 0.22, br = 0.065;
  backShape.moveTo(-bw + br, -bh); backShape.lineTo(bw - br, -bh); backShape.quadraticCurveTo(bw, -bh, bw, -bh + br);
  backShape.lineTo(bw, bh - br); backShape.quadraticCurveTo(bw, bh, bw - br, bh);
  backShape.lineTo(-bw + br, bh); backShape.quadraticCurveTo(-bw, bh, -bw, bh - br);
  backShape.lineTo(-bw, -bh + br); backShape.quadraticCurveTo(-bw, -bh, -bw + br, -bh);
  const backGeo = new THREE.ExtrudeGeometry(backShape, { depth: 0.048, bevelEnabled: true, bevelThickness: 0.022, bevelSize: 0.022, bevelSegments: 4 });
  backGeo.center();
  const back = addShadow(new THREE.Mesh(backGeo, cushionMat));
  back.position.set(0, 0.85, -0.225); back.rotation.x = -0.10; g.add(back);

  // Side armrests
  for (const ax of [-0.26, 0.26]) {
    const post = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.19, 10), metalMat));
    post.position.set(ax, 0.56, -0.04); g.add(post);
    const pad = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.028, 0.26), metalMat));
    pad.position.set(ax, 0.66, -0.02); g.add(pad);
  }
  return g;
}

export function buildNameplate(name = 'MR. VERMA', role = 'BRANCH MANAGER') {
  const g = new THREE.Group();
  const brassMat = new THREE.MeshStandardMaterial({ color: '#d9ad4e', metalness: 0.84, roughness: 0.26 });
  const darkWood = new THREE.MeshStandardMaterial({ color: '#241810', roughness: 0.48 });
  const base = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.016, 0.095), brassMat));
  base.position.y = 0.008; g.add(base);
  const tiltGroup = new THREE.Group();
  tiltGroup.position.set(0, 0.072, 0.005); tiltGroup.rotation.x = -0.32;
  tiltGroup.add(addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.128, 0.022), darkWood)));
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(0.365, 0.116),
    new THREE.MeshStandardMaterial({ map: makeSignTexture([name, role], '#1c1815', '#f4cb6e', '#e0b354', 512, 192), roughness: 0.26, metalness: 0.32 })
  );
  face.position.z = 0.0125; tiltGroup.add(face);
  g.add(tiltGroup);
  return g;
}

export function buildOfficeDesk(woodPair, width = 2.35, depth = 1.04, height = 0.78) {
  const g = new THREE.Group();
  const topMat = new THREE.MeshStandardMaterial({ map: woodPair.map, bumpMap: woodPair.bumpMap, bumpScale: 0.012, roughness: 0.44, metalness: 0.04 });
  const legMat = new THREE.MeshStandardMaterial({ color: '#1b2024', metalness: 0.45, roughness: 0.42 });
  const panelMat = new THREE.MeshStandardMaterial({ color: '#1a3f47', roughness: 0.62, metalness: 0.08 });
  const slatMat = new THREE.MeshStandardMaterial({ color: '#bfc7cc', metalness: 0.75, roughness: 0.28 });
  const top = addShadow(new THREE.Mesh(new THREE.BoxGeometry(width, 0.055, depth), topMat)); top.position.y = height - 0.0275; g.add(top);
  const apron = addShadow(new THREE.Mesh(new THREE.BoxGeometry(width - 0.14, 0.06, depth - 0.14), legMat)); apron.position.y = height - 0.08; g.add(apron);
  const lx = width / 2 - 0.09, lz = depth / 2 - 0.09;
  for (const sx of [-lx, lx]) for (const sz of [-lz, lz]) {
    const leg = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.052, height - 0.055, 0.052), legMat));
    leg.position.set(sx, (height - 0.055) / 2, sz); g.add(leg);
  }
  const mod = addShadow(new THREE.Mesh(new THREE.BoxGeometry(width - 0.22, 0.46, 0.032), panelMat));
  mod.position.set(0, height - 0.34, depth / 2 - 0.12); g.add(mod);
  for (let i = 0; i < 3; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(width - 0.48, 0.012, 0.012), slatMat);
    slat.position.set(0, height - 0.24 - i * 0.055, depth / 2 - 0.102); g.add(slat);
  }
  return g;
}


// ==================== INDIAN STREET / CHAI TAPRI / HOSPITAL PROPS ====================
export function buildChaiStallCounter(woodPair) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: '#2b4d52', roughness: 0.72 });
  const topMat = new THREE.MeshStandardMaterial({ map: woodPair.map, bumpMap: woodPair.bumpMap, bumpScale: 0.015, roughness: 0.6 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#d49a3a', roughness: 0.45, metalness: 0.3 });

  const body = addShadow(new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.75, 0.62), bodyMat));
  body.position.y = 0.375;
  g.add(body);

  const counter = addShadow(new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.055, 0.70), topMat));
  counter.position.y = 0.775;
  g.add(counter);

  const strip = new THREE.Mesh(new THREE.BoxGeometry(1.77, 0.045, 0.64), trimMat);
  strip.position.y = 0.62;
  g.add(strip);

  // Two roof support posts + angled tin canopy
  const postMat = new THREE.MeshStandardMaterial({ color: '#3b2d26', roughness: 0.75 });
  for (const x of [-0.82, 0.82]) {
    const post = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 2.25, 10), postMat));
    post.position.set(x, 1.125, -0.30);
    g.add(post);
  }
  const roof = addShadow(new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.05, 1.05), new THREE.MeshStandardMaterial({ color: '#6b3e2e', roughness: 0.7 })));
  roof.position.set(0, 2.24, -0.05);
  roof.rotation.x = 0.12;
  g.add(roof);
  return g;
}

export function buildTeaKettle() {
  const g = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: '#b8bec7', metalness: 0.78, roughness: 0.28 });
  const dark = new THREE.MeshStandardMaterial({ color: '#242228', roughness: 0.65 });

  const pot = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.115, 0.16, 18), metal));
  pot.position.y = 0.08;
  g.add(pot);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 0.025, 16), metal);
  lid.position.y = 0.17;
  g.add(lid);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 10), dark);
  knob.position.y = 0.195;
  g.add(knob);
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.022, 0.12, 10), metal);
  spout.position.set(0.10, 0.10, 0);
  spout.rotation.z = -0.75;
  g.add(spout);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.011, 8, 16, Math.PI), dark);
  handle.position.set(0, 0.16, 0);
  g.add(handle);
  return g;
}

export function buildStreetLamp() {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: '#2d333d', metalness: 0.5, roughness: 0.55 });
  const pole = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.065, 3.6, 12), poleMat));
  pole.position.y = 1.8;
  g.add(pole);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.05, 0.05), poleMat);
  arm.position.set(0.35, 3.55, 0);
  g.add(arm);
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 14, 14),
    new THREE.MeshStandardMaterial({ color: '#fff3d1', emissive: '#ffae48', emissiveIntensity: 0.85, roughness: 0.2 })
  );
  bulb.position.set(0.68, 3.45, 0);
  g.add(bulb);
  const light = new THREE.PointLight('#ffae48', 2.4, 7.5, 1.8);
  light.position.set(0.68, 3.30, 0);
  g.add(light);
  return g;
}

export function buildHospitalBench() {
  const g = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: '#8f9aa6', metalness: 0.65, roughness: 0.35 });
  const seat = addShadow(new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.06, 0.46), metal));
  seat.position.y = 0.44;
  g.add(seat);
  const back = addShadow(new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.42, 0.05), metal));
  back.position.set(0, 0.68, -0.21);
  back.rotation.x = -0.10;
  g.add(back);
  for (const x of [-0.78, 0.78]) {
    const leg = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.44, 0.42), metal));
    leg.position.set(x, 0.22, 0);
    g.add(leg);
  }
  return g;
}


// ==================== INDIAN HOME & HOSPITAL CORRIDOR PROPS ====================
export function buildIndianSofa(fabricHex = '#8a3b2c') {
  const g = new THREE.Group();
  const fab = new THREE.MeshStandardMaterial({ color: fabricHex, roughness: 0.85 });
  const wood = new THREE.MeshStandardMaterial({ color: '#4a2b18', roughness: 0.6 });
  const seat = addShadow(new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.24, 0.76), fab));
  seat.position.set(0, 0.34, 0); g.add(seat);
  const back = addShadow(new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.56, 0.18), fab));
  back.position.set(0, 0.70, -0.30); g.add(back);
  for (const ax of [-0.88, 0.88]) {
    const arm = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.44, 0.76), fab));
    arm.position.set(ax, 0.46, 0); g.add(arm);
  }
  for (const lx of [-0.82, 0.82]) for (const lz of [-0.30, 0.30]) {
    const leg = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.024, 0.22, 10), wood));
    leg.position.set(lx, 0.11, lz); g.add(leg);
  }
  return g;
}

export function buildCenterTable(woodPair) {
  const g = new THREE.Group();
  const topMat = new THREE.MeshStandardMaterial({ map: woodPair.map, bumpMap: woodPair.bumpMap, bumpScale: 0.01, roughness: 0.45 });
  const legMat = new THREE.MeshStandardMaterial({ color: '#3b2416', roughness: 0.55 });
  const top = addShadow(new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.045, 0.58), topMat));
  top.position.y = 0.42; g.add(top);
  for (const lx of [-0.44, 0.44]) for (const lz of [-0.22, 0.22]) {
    const leg = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.40, 0.045), legMat));
    leg.position.set(lx, 0.20, lz); g.add(leg);
  }
  return g;
}

export function buildHospitalSign(title = 'CITY HOSPITAL', subtitle = 'EMERGENCY • OPD') {
  const g = new THREE.Group();
  const frame = addShadow(new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.52, 0.07), new THREE.MeshStandardMaterial({ color: '#dde4ea', roughness: 0.4 })));
  g.add(frame);
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(1.56, 0.44),
    new THREE.MeshStandardMaterial({ map: makeSignTexture([title, subtitle], '#ffffff', '#124e78', '#c62828', 512, 160), roughness: 0.35 })
  );
  face.position.z = 0.038; g.add(face);
  return g;
}

// ==================== V7 GENERIC CINEMA BUILDING BLOCKS (ZERO COPY-PASTE, 3-LAYER DEPTH) ====================

export function makeMatteLabelTexture(bg, stripe, title, sub = '') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 320; const ctx = c.getContext('2d');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 256, 320);
  ctx.fillStyle = stripe; ctx.fillRect(0, 24, 256, 56);
  // Matte off-white cap (#e3dccb) prevents HDR white bloom
  ctx.fillStyle = '#e3dccb';
  ctx.fillRect(24, 108, 208, 124);
  ctx.strokeStyle = stripe; ctx.lineWidth = 6; ctx.strokeRect(24, 108, 208, 124);
  ctx.fillStyle = '#1f1c18'; ctx.font = 'bold 34px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(title, 128, 152);
  if (sub) {
    ctx.fillStyle = stripe; ctx.font = 'bold 22px sans-serif';
    ctx.fillText(sub, 128, 198);
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}

export function buildCornerRoom(opts = {}) {
  const g = new THREE.Group();
  const wallHex = opts.wallColor ?? '#ebd3a4';
  const sideWallHex = opts.sideWallColor ?? '#e2c693';
  const dadoHex = opts.dadoColor ?? '#396356';
  const floorHex = opts.floorColor ?? '#c9b89d';
  const ceilingHex = opts.ceilingColor ?? '#d8c29d';
  const side = opts.sideWall ?? 'right'; // 'right' | 'left'
  const seed = opts.seed ?? 401;

  const plasterBack = makePlasterPair(wallHex, seed, 2.5, 1.2);
  const plasterSide = makePlasterPair(sideWallHex, seed + 1, 2.5, 1.2);
  const woodBeam = makeWoodPair('#8a4e22', '#47220a', false, 6, seed + 2);
  const beamMat = new THREE.MeshStandardMaterial({ ...woodBeam, roughness: 0.68 });

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 10),
    new THREE.MeshStandardMaterial({ color: floorHex, roughness: 0.48 })
  );
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  g.add(floor);

  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 3.6), new THREE.MeshStandardMaterial({ ...plasterBack, roughness: 0.86 }));
  backWall.position.set(0.4, 1.8, -2.05); backWall.receiveShadow = true;
  g.add(backWall);

  const sideWall = new THREE.Mesh(new THREE.PlaneGeometry(6.0, 3.6), new THREE.MeshStandardMaterial({ ...plasterSide, roughness: 0.88 }));
  if (side === 'right') {
    sideWall.rotation.y = -Math.PI / 2;
    sideWall.position.set(2.05, 1.8, 0.2);
  } else {
    sideWall.rotation.y = Math.PI / 2;
    sideWall.position.set(-2.05, 1.8, 0.2);
  }
  sideWall.receiveShadow = true;
  g.add(sideWall);

  if (dadoHex) {
    const dadoMat = new THREE.MeshStandardMaterial({ color: dadoHex, roughness: 0.74 });
    const dadoBack = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.95, 0.02), dadoMat);
    dadoBack.position.set(0.4, 0.475, -2.03); g.add(dadoBack);
    const dadoSide = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.95, 6.0), dadoMat);
    dadoSide.position.set(side === 'right' ? 2.03 : -2.03, 0.475, 0.2); g.add(dadoSide);
  }

  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(7, 7), new THREE.MeshStandardMaterial({ color: ceilingHex, roughness: 0.92 }));
  ceiling.rotation.x = Math.PI / 2; ceiling.position.set(0.2, 3.1, -0.2);
  g.add(ceiling);

  if (opts.beams !== false) {
    for (let bz = -1.6; bz <= 1.2; bz += 0.95) {
      const beam = addShadow(new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.14, 0.14), beamMat), true, false);
      beam.position.set(0.2, 3.02, bz); g.add(beam);
    }
  }

  if (opts.hangingLamp !== false) {
    const lx = opts.lampPos?.[0] ?? 0.35, ly = opts.lampPos?.[1] ?? 2.34, lz = opts.lampPos?.[2] ?? -0.85;
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 3.1 - ly - 0.08, 8), new THREE.MeshStandardMaterial({ color: '#1e1b18' }));
    cord.position.set(lx, (3.1 + ly + 0.08) / 2, lz); g.add(cord);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.10, 20, 1, true), new THREE.MeshStandardMaterial({ color: opts.shadeColor ?? '#215442', roughness: 0.35, metalness: 0.3, side: THREE.DoubleSide }));
    shade.position.set(lx, ly + 0.08, lz); g.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), new THREE.MeshStandardMaterial({ color: '#fff3cc', emissive: '#ffbb55', emissiveIntensity: 3.4 }));
    bulb.position.set(lx, ly, lz); g.add(bulb);
  }
  return g;
}

export function buildPackedShelf(opts = {}) {
  const width = opts.width ?? 3.2;
  const tiers = opts.tiers ?? 5;
  const depth = opts.depth ?? 0.38;
  const seed = opts.seed ?? 501;
  const rng = mulberry32(seed);
  const g = new THREE.Group();

  const framePair = makeWoodPair(opts.frameColor ?? '#9c5a28', '#52280b', false, 6, seed);
  const plankPair = makeWoodPair(opts.plankColor ?? '#b87439', '#6b3b12', false, 5, seed + 1);
  const frameMat = opts.metalFrame
    ? new THREE.MeshStandardMaterial({ color: opts.frameColor ?? '#3b424c', roughness: 0.38, metalness: 0.55 })
    : new THREE.MeshStandardMaterial({ ...framePair, roughness: 0.65 });
  const plankMat = opts.metalFrame
    ? new THREE.MeshStandardMaterial({ color: opts.plankColor ?? '#d2d6dc', roughness: 0.45, metalness: 0.25 })
    : new THREE.MeshStandardMaterial({ ...plankPair, roughness: 0.62 });

  const posts = 4;
  for (let p = 0; p < posts; p++) {
    const px = -width / 2 + p * (width / (posts - 1));
    const post = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.055, 2.45, depth), frameMat));
    post.position.set(px, 1.225, 0); g.add(post);
  }

  const itemSpecs = opts.items || [
    { bg: '#d93829', stripe: '#f4b942', title: 'PACK A', sub: '100g' },
    { bg: '#1d6f42', stripe: '#e8c547', title: 'PACK B', sub: 'PURE' },
    { bg: '#24578a', stripe: '#e3dccb', title: 'BOX C', sub: 'FRESH' },
    { bg: '#e07a22', stripe: '#7a2515', title: 'ITEM D', sub: '500g' },
  ];
  const texPool = itemSpecs.map((it) => makeMatteLabelTexture(it.bg, it.stripe, it.title, it.sub || ''));
  const jarColors = opts.jarColors || ['#e8b923', '#c8281e', '#5a8f29', '#8c5327', '#dfd4bc', '#d97224'];

  for (let t = 0; t < tiers; t++) {
    const y = 0.38 + t * 0.44;
    const plank = addShadow(new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, 0.036, depth), plankMat));
    plank.position.set(0, y, 0); g.add(plank);

    let curX = -width / 2 + 0.14;
    while (curX < width / 2 - 0.24) {
      const pick = rng();
      if (pick < 0.58) {
        const bw = 0.13 + rng() * 0.08, bh = 0.20 + rng() * 0.13, bd = 0.14 + rng() * 0.06;
        const tex = texPool[Math.floor(rng() * texPool.length)];
        const box = addShadow(new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.78 })), true, false);
        box.position.set(curX + bw / 2, y + 0.018 + bh / 2, (rng() - 0.5) * 0.06);
        box.rotation.y = (rng() - 0.5) * 0.14;
        g.add(box);
        curX += bw + 0.025;
      } else if (pick < 0.84) {
        const jr = 0.060 + rng() * 0.018, jh = 0.19 + rng() * 0.07;
        const jg = new THREE.Group();
        const fill = new THREE.Mesh(new THREE.CylinderGeometry(jr * 0.88, jr * 0.88, jh * 0.80, 12), new THREE.MeshStandardMaterial({ color: jarColors[Math.floor(rng() * jarColors.length)], roughness: 0.72 }));
        fill.position.y = jh * 0.42; jg.add(fill);
        const glass = new THREE.Mesh(new THREE.CylinderGeometry(jr, jr, jh, 14), new THREE.MeshStandardMaterial({ color: '#e8e4dc', roughness: 0.14, metalness: 0.10, transparent: true, opacity: 0.34 }));
        glass.position.y = jh / 2; jg.add(glass);
        const lid = new THREE.Mesh(new THREE.CylinderGeometry(jr * 0.96, jr * 0.96, 0.036, 14), new THREE.MeshStandardMaterial({ color: rng() > 0.5 ? '#b8251e' : '#c9972e', roughness: 0.38, metalness: 0.35 }));
        lid.position.y = jh + 0.015; jg.add(lid);
        jg.position.set(curX + jr, y + 0.018, (rng() - 0.5) * 0.05);
        g.add(jg);
        curX += jr * 2 + 0.03;
      } else {
        const tw = 0.16, th = 0.25, td = 0.15;
        const tin = addShadow(new THREE.Mesh(new THREE.BoxGeometry(tw, th, td), new THREE.MeshStandardMaterial({ color: rng() > 0.5 ? '#d49d24' : '#2f7a4d', roughness: 0.36, metalness: 0.50 })), true, false);
        tin.position.set(curX + tw / 2, y + 0.018 + th / 2, 0); g.add(tin);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.025, 10), new THREE.MeshStandardMaterial({ color: '#c4261d', roughness: 0.45 }));
        cap.position.set(curX + tw / 2 + 0.03, y + 0.018 + th + 0.012, 0.02); g.add(cap);
        curX += tw + 0.035;
      }
    }
  }
  return g;
}

export function buildShopCounter(opts = {}) {
  const width = opts.width ?? 2.15;
  const height = opts.height ?? 0.74; // Ideal 0.72-0.75m so 1.70-1.72m Hero stands cleanly from waist up
  const depth = opts.depth ?? 0.68;
  const seed = opts.seed ?? 305;
  const g = new THREE.Group();
  const topPair = makeWoodPair(opts.topColor ?? '#b87439', '#6b3b12', false, 5, seed);
  const trimPair = makeWoodPair(opts.trimColor ?? '#9c5a28', '#52280b', false, 6, seed + 1);
  const bodyMat = new THREE.MeshStandardMaterial({ color: opts.bodyColor ?? '#3a6657', roughness: 0.76 });
  const topMat = new THREE.MeshStandardMaterial({ ...topPair, roughness: 0.62 });
  const trimMat = new THREE.MeshStandardMaterial({ ...trimPair, roughness: 0.65 });

  const body = addShadow(new THREE.Mesh(new THREE.BoxGeometry(width, height - 0.04, depth), bodyMat));
  body.position.y = (height - 0.04) / 2; g.add(body);
  for (let i = -1; i <= 1; i++) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(width * 0.27, height * 0.70, 0.03), trimMat);
    panel.position.set(i * (width * 0.31), height * 0.48, depth / 2); g.add(panel);
  }
  const top = addShadow(new THREE.Mesh(new THREE.BoxGeometry(width + 0.12, 0.055, depth + 0.10), topMat));
  top.position.y = height - 0.015; g.add(top);
  return g;
}

export function buildOrganicSack(opts = {}) {
  const grainHex = opts.grainColor ?? '#dfd7c4';
  const scaleY = opts.scaleY ?? 1.0;
  const sackHex = opts.sackColor ?? '#b99361';
  const rateText = opts.rateText ?? null;
  const g = new THREE.Group();

  // Procedural woven jute texture
  const S = 256, rng = mulberry32(opts.seed ?? 77);
  const c = document.createElement('canvas'); c.width = S; c.height = S; const ctx = c.getContext('2d');
  ctx.fillStyle = sackHex; ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < S; i += 4) {
    ctx.fillStyle = i % 8 === 0 ? 'rgba(90,58,25,0.22)' : 'rgba(235,208,162,0.16)';
    ctx.fillRect(0, i, S, 2); ctx.fillRect(i, 0, 2, S);
  }
  for (let i = 0; i < 1200; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(70,45,18,0.14)' : 'rgba(245,224,185,0.13)';
    ctx.fillRect(rng() * S, rng() * S, 2, 2);
  }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(2, 2);
  const sackMat = new THREE.MeshStandardMaterial({ map, roughness: 0.94 });

  const pts = [
    new THREE.Vector2(0.0, 0.0), new THREE.Vector2(0.25, 0.0),
    new THREE.Vector2(0.30, 0.16 * scaleY), new THREE.Vector2(0.28, 0.38 * scaleY),
    new THREE.Vector2(0.24, 0.56 * scaleY), new THREE.Vector2(0.27, 0.60 * scaleY),
    new THREE.Vector2(0.23, 0.62 * scaleY),
  ];
  const body = addShadow(new THREE.Mesh(new THREE.LatheGeometry(pts, 24), sackMat));
  g.add(body);
  const grain = new THREE.Mesh(
    new THREE.SphereGeometry(0.235, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
    new THREE.MeshStandardMaterial({ color: grainHex, roughness: 0.88 })
  );
  grain.scale.set(1, 0.46, 1); grain.position.y = 0.55 * scaleY; g.add(grain);

  if (rateText) {
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.18, 6), new THREE.MeshStandardMaterial({ color: '#5c3a1e', roughness: 0.8 }));
    stick.position.set(0.04, 0.64 * scaleY, 0.06); stick.rotation.z = -0.14; g.add(stick);
    const rc = document.createElement('canvas'); rc.width = 256; rc.height = 160; const rtx = rc.getContext('2d');
    rtx.fillStyle = '#e5dcc6'; rtx.fillRect(0, 0, 256, 160);
    rtx.strokeStyle = '#a83226'; rtx.lineWidth = 10; rtx.strokeRect(10, 10, 236, 140);
    rtx.fillStyle = '#1c1814'; rtx.font = 'bold 64px Georgia, serif'; rtx.textAlign = 'center'; rtx.textBaseline = 'middle';
    rtx.fillText(rateText, 128, 86);
    const rtex = new THREE.CanvasTexture(rc); rtex.colorSpace = THREE.SRGBColorSpace;
    const card = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.11, 0.008), new THREE.MeshStandardMaterial({ map: rtex, roughness: 0.86 })), true, false);
    card.position.set(0.055, 0.74 * scaleY, 0.065); card.rotation.set(-0.08, -0.35, -0.10); g.add(card);
  }
  return g;
}
