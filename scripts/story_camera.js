import * as THREE from 'three';

function clamp01(x) {
  return Math.max(0, Math.min(1, x));
}

function easeInOutCubic(x) {
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function easeOutExpo(x) {
  return x >= 1 ? 1 : 1 - Math.pow(2, -10 * x);
}

function easeOutQuart(x) {
  return 1 - Math.pow(1 - x, 4);
}

function easeInOutQuart(x) {
  return x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2;
}

function whipEase(x) {
  // Fast snappy whip acceleration in middle, cushioned landing
  if (x < 0.15) return (x / 0.15) * 0.06;
  if (x > 0.80) return 0.94 + ((x - 0.80) / 0.20) * 0.06;
  const k = (x - 0.15) / 0.65;
  return 0.06 + 0.88 * easeInOutQuart(k);
}

function pickEasing(shot) {
  if (shot.linear) return (x) => x;
  const e = shot.ease || shot.move;
  if (e === 'crashZoom' || e === 'snapZoom' || e === 'easeOutExpo') return easeOutExpo;
  if (e === 'whipPan' || e === 'whip') return whipEase;
  if (e === 'craneDown' || e === 'craneUp' || e === 'easeOutQuart') return easeOutQuart;
  if (e === 'orbitReveal' || e === 'lowAngleHero' || e === 'easeInOutQuart') return easeInOutQuart;
  return easeInOutCubic;
}

function coherentNoise(t, seed) {
  return (
    Math.sin(t * 27.3 + seed * 1.7) * 0.52 +
    Math.sin(t * 43.1 + seed * 3.1) * 0.31 +
    Math.sin(t * 67.7 + seed * 5.9) * 0.17
  );
}

/**
 * Multi-Scene Storytelling Switcher:
 * Toggle multiple 3D location sets cleanly by timestamp.
 */
export function createStorySceneManager(sceneDefs = [], worldScene = null) {
  let activeId = null;

  function applyAt(t) {
    let active = sceneDefs[sceneDefs.length - 1];
    for (let i = 0; i < sceneDefs.length; i++) {
      if (t >= sceneDefs[i].start && t < sceneDefs[i].end) {
        active = sceneDefs[i];
        break;
      }
    }
    for (const def of sceneDefs) {
      const isOn = def === active;
      if (def.worldGroup) def.worldGroup.visible = isOn;
      if (def.charGroup) def.charGroup.visible = isOn;
    }
    if (active && active.id !== activeId) {
      activeId = active.id;
      if (worldScene && active.bgTex !== undefined) {
        worldScene.background = active.bgTex;
      }
      if (typeof active.onEnter === 'function') {
        active.onEnter(t, t - active.start);
      }
    }
    return active;
  }

  return { applyAt };
}

/**
 * Cinema Camera Director v2.0 (Viral Short Grammar):
 * Supports:
 *  - Named viral camera moves (`move`: 'crashZoom', 'whipPan', 'topDownFlatlay',
 *    'lowAngleHero', 'dutchTension', 'orbitReveal', 'snapZoom', 'craneDown', 'craneUp')
 *  - Orbital arcs (`orbit: { center:[x,y,z], radius, startDeg, endDeg, fromY, toY }`)
 *  - THREE.CatmullRomCurve3 curved dollies (`path: [[x,y,z], ...]`) or eased linear dollies
 *  - Dynamic FOV punch (`fromFov`, `toFov`, or fixed `fov`)
 *  - Dutch-angle roll (`fromRoll`, `toRoll` in degrees) + subtle organic handheld drift (`drift`)
 *  - Squirrel Eiserloh Trauma^2 rotational camera shake (`opts.kicks: [{time, dur, strength}]`)
 *  - Soft transition flash triggers (`opts.flashes: [timeSec, ...]`, capped at 0.55)
 */
export function createCinemaDirector(camera, shots = [], opts = {}) {
  const _p = new THREE.Vector3();
  const _l = new THREE.Vector3();
  const curves = shots.map((s) =>
    s.path && s.path.length >= 3
      ? new THREE.CatmullRomCurve3(s.path.map((pt) => new THREE.Vector3(...pt)), false, 'centripetal', 0.5)
      : null
  );

  function applyAt(t, gradePass = null) {
    let idx = shots.length - 1;
    for (let i = 0; i < shots.length; i++) {
      if (t >= shots[i].start && t < shots[i].end) { idx = i; break; }
    }
    const shot = shots[idx];
    const dur = Math.max(0.001, shot.end - shot.start);
    const raw = clamp01((t - shot.start) / dur);
    const easeFn = pickEasing(shot);
    const u = easeFn(raw);

    if (shot.orbit) {
      const o = shot.orbit;
      const deg = o.startDeg + (o.endDeg - o.startDeg) * u;
      const rad = (deg * Math.PI) / 180;
      const r = o.fromRadius !== undefined
        ? o.fromRadius + ((o.toRadius ?? o.fromRadius) - o.fromRadius) * u
        : o.radius;
      const y = o.fromY !== undefined
        ? o.fromY + ((o.toY ?? o.fromY) - o.fromY) * u
        : (o.y ?? 1.4);
      _p.set(
        o.center[0] + Math.sin(rad) * r,
        y,
        o.center[2] + Math.cos(rad) * r
      );
    } else if (curves[idx]) {
      curves[idx].getPoint(u, _p);
    } else {
      const fp = shot.fromPos, tp = shot.toPos || fp;
      _p.set(
        fp[0] + (tp[0] - fp[0]) * u,
        fp[1] + (tp[1] - fp[1]) * u,
        fp[2] + (tp[2] - fp[2]) * u
      );
    }

    const fl = shot.fromLook || (shot.orbit ? shot.orbit.center : [0, 1, 0]);
    const tl = shot.toLook || fl;
    _l.set(
      fl[0] + (tl[0] - fl[0]) * u,
      fl[1] + (tl[1] - fl[1]) * u,
      fl[2] + (tl[2] - fl[2]) * u
    );

    // Subtle organic handheld micro-drift so no shot ever feels dead/robotic
    const drift = shot.drift ?? (shot.move === 'topDownFlatlay' ? 0.002 : 0.008);
    if (drift > 0) {
      _p.x += Math.sin(t * 2.3 + idx) * drift;
      _p.y += Math.cos(t * 1.9 + idx * 1.7) * drift * 0.7;
    }

    const f0 = shot.fromFov ?? shot.fov ?? 42;
    const f1 = shot.toFov ?? shot.fov ?? f0;
    camera.fov = f0 + (f1 - f0) * u;

    // Top-down flatlay needs safe up-vector when looking straight down
    if (shot.move === 'topDownFlatlay' || shot.up) {
      const upVec = shot.up || [0, 0, -1];
      camera.up.set(upVec[0], upVec[1], upVec[2]);
    } else {
      camera.up.set(0, 1, 0);
    }

    camera.position.copy(_p);
    camera.lookAt(_l);

    const defaultRoll = shot.move === 'dutchTension' ? -4.5 : 0;
    const rollFrom = ((shot.fromRoll ?? defaultRoll) * Math.PI) / 180;
    const rollTo = ((shot.toRoll ?? shot.fromRoll ?? defaultRoll) * Math.PI) / 180;
    let rollRad = rollFrom + (rollTo - rollFrom) * u;

    let trauma = 0;
    if (opts.kicks) {
      for (const k of opts.kicks) {
        const dt = t - k.time;
        if (dt >= 0 && dt < k.dur) trauma = Math.max(trauma, k.strength * (1 - dt / k.dur));
      }
    }
    const shake = trauma * trauma;
    if (shake > 0.001) {
      camera.rotateY(0.030 * shake * coherentNoise(t, 1));
      camera.rotateX(0.022 * shake * coherentNoise(t, 2));
      rollRad += 0.045 * shake * coherentNoise(t, 3);
    }
    if (Math.abs(rollRad) > 0.0001) camera.rotateZ(rollRad);

    if (gradePass && gradePass.uniforms && gradePass.uniforms.flashAmount) {
      let flash = 0;
      if (opts.flashes) {
        for (const flt of opts.flashes) {
          const dt = Math.abs(t - flt);
          if (dt < 0.09) flash = Math.max(flash, (1 - dt / 0.09) * 0.52);
        }
      }
      gradePass.uniforms.flashAmount.value = flash;
    }

    camera.updateProjectionMatrix();
    return { shot, idx, raw, u };
  }

  return { applyAt };
}
