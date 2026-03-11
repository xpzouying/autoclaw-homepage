/**
 * LEGO Brick Robot Animation
 *
 * Intro (first load only):
 *   Big Bang (0-3s): All bricks at center, explode outward
 *
 * Loop cycle (~26s):
 *   Phase 0 (0-4s):    Scattered bricks drift
 *   Phase 1 (4-9s):    Bricks cluster into loose cloud
 *   Phase 2 (9-14s):   Cloud assembles into LEGO robot
 *   Phase 3 (14-16s):  Robot holds, breathes
 *   Phase 4 (16-18s):  Robot turns around
 *   Phase 5 (18-23s):  Robot walks into distance (with arm/leg swing)
 *   Phase 6 (23-26s):  Disperses back to bricks
 */
(function () {
  'use strict';

  const canvas = document.getElementById('ink-canvas');
  if (!canvas || typeof THREE === 'undefined') return;

  // --- Config ---
  const isMobile = window.innerWidth < 768;
  const COUNT = isMobile ? 2500 : 5000;
  const CYCLE = 26;
  const BIG_BANG_DURATION = 3.0;
  const MOUSE_RADIUS = 4;
  const MOUSE_STRENGTH = 0.025;

  // --- Renderer ---
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 500);
  camera.position.set(0, 2, 40);
  camera.lookAt(0, 2, 0);

  // ==========================================
  // Body part IDs for limb animation
  // ==========================================
  // 0=body (head/torso/neck/misc)
  // 1=left upper arm, 2=left lower arm+hand
  // 3=right upper arm, 4=right lower arm+hand
  // 5=left upper leg, 6=left lower leg+foot
  // 7=right upper leg, 8=right lower leg+foot
  const bodyParts = new Uint8Array(COUNT);

  // ==========================================
  // Shape generators (with body part tagging)
  // ==========================================
  let _partIdx = 0; // tracks current write index for bodyParts

  function box(pts, cx, cy, cz, w, h, d, count, partId) {
    for (let i = 0; i < count; i++) {
      pts.push(
        cx + (Math.random() - 0.5) * w,
        cy + (Math.random() - 0.5) * h,
        cz + (Math.random() - 0.5) * d
      );
      bodyParts[_partIdx++] = partId || 0;
    }
  }

  function sphere(pts, cx, cy, cz, r, count, partId) {
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const rr = r * Math.cbrt(Math.random());
      pts.push(
        cx + rr * Math.sin(phi) * Math.cos(theta),
        cy + rr * Math.sin(phi) * Math.sin(theta),
        cz + rr * Math.cos(phi)
      );
      bodyParts[_partIdx++] = partId || 0;
    }
  }

  function cylinder(pts, cx, cy, cz, r, h, count, partId) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const rr = r * Math.sqrt(Math.random());
      pts.push(
        cx + Math.cos(angle) * rr,
        cy + (Math.random() - 0.5) * h,
        cz + Math.sin(angle) * rr
      );
      bodyParts[_partIdx++] = partId || 0;
    }
  }

  // --- Scattered ---
  function genScattered() {
    const a = new Float32Array(COUNT * 3);
    for (let i = 0; i < COUNT; i++) {
      a[i * 3] = (Math.random() - 0.5) * 55;
      a[i * 3 + 1] = (Math.random() - 0.5) * 40 + 3;
      a[i * 3 + 2] = (Math.random() - 0.5) * 30;
    }
    return a;
  }

  // --- Loose cloud ---
  function genCloud() {
    const pts = [];
    const s = isMobile ? 0.6 : 1;
    for (let i = 0; i < COUNT; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r = (3 + Math.random() * 7) * s;
      pts.push(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.sin(phi) * Math.sin(theta) * 1.5 + 3 * s,
        r * Math.cos(phi) * 0.6
      );
    }
    return new Float32Array(pts);
  }

  // --- Full LEGO robot (with body part tagging) ---
  function genRobot() {
    const pts = [];
    const s = isMobile ? 0.7 : 1;
    const n = (frac) => Math.floor(COUNT * frac);
    _partIdx = 0;

    // Head (0)
    sphere(pts, 0, 9 * s, 0, 2 * s, n(0.14), 0);
    // Eyes (0)
    sphere(pts, -0.65 * s, 9.2 * s, 1.5 * s, 0.3 * s, n(0.02), 0);
    sphere(pts, 0.65 * s, 9.2 * s, 1.5 * s, 0.3 * s, n(0.02), 0);
    // Antenna (0)
    cylinder(pts, 0, 11 * s, 0, 0.12 * s, 1.6 * s, n(0.012), 0);
    sphere(pts, 0, 12 * s, 0, 0.3 * s, n(0.012), 0);
    // Neck (0)
    cylinder(pts, 0, 7.5 * s, 0, 0.6 * s, 1 * s, n(0.02), 0);
    // Torso (0)
    box(pts, 0, 4.5 * s, 0, 4.5 * s, 5.5 * s, 2.2 * s, n(0.24), 0);
    // Chest core (0)
    sphere(pts, 0, 5.2 * s, 1 * s, 0.7 * s, n(0.03), 0);

    // Left arm: upper (1), lower+hand (2)
    box(pts, -3.5 * s, 5.8 * s, 0, 1.3 * s, 3.2 * s, 1.3 * s, n(0.055), 1);
    box(pts, -3.5 * s, 3.2 * s, 0, 1.1 * s, 2.8 * s, 1.1 * s, n(0.045), 2);
    sphere(pts, -3.5 * s, 1.5 * s, 0, 0.6 * s, n(0.02), 2);

    // Right arm: upper (3), lower+hand (4)
    box(pts, 3.5 * s, 5.8 * s, 0, 1.3 * s, 3.2 * s, 1.3 * s, n(0.055), 3);
    box(pts, 3.5 * s, 3.2 * s, 0, 1.1 * s, 2.8 * s, 1.1 * s, n(0.045), 4);
    sphere(pts, 3.5 * s, 1.5 * s, 0, 0.6 * s, n(0.02), 4);

    // Left leg: upper (5), lower+foot (6)
    box(pts, -1.3 * s, 0.5 * s, 0, 1.5 * s, 3.2 * s, 1.5 * s, n(0.055), 5);
    box(pts, -1.3 * s, -2.8 * s, 0, 1.3 * s, 3.2 * s, 1.3 * s, n(0.045), 6);
    box(pts, -1.3 * s, -4.6 * s, 0.3 * s, 1.5 * s, 0.7 * s, 2.2 * s, n(0.02), 6);

    // Right leg: upper (7), lower+foot (8)
    box(pts, 1.3 * s, 0.5 * s, 0, 1.5 * s, 3.2 * s, 1.5 * s, n(0.055), 7);
    box(pts, 1.3 * s, -2.8 * s, 0, 1.3 * s, 3.2 * s, 1.3 * s, n(0.045), 8);
    box(pts, 1.3 * s, -4.6 * s, 0.3 * s, 1.5 * s, 0.7 * s, 2.2 * s, n(0.02), 8);

    // Fill remaining (0)
    while (pts.length < COUNT * 3) {
      sphere(pts, 0, 3 * s, 0, 6 * s, 1, 0);
    }
    return new Float32Array(pts.slice(0, COUNT * 3));
  }

  // --- Big Bang origin (all at center) ---
  function genBigBangOrigin() {
    const a = new Float32Array(COUNT * 3);
    for (let i = 0; i < COUNT; i++) {
      // Tiny cluster at screen center
      a[i * 3] = (Math.random() - 0.5) * 0.3;
      a[i * 3 + 1] = 3 + (Math.random() - 0.5) * 0.3;
      a[i * 3 + 2] = (Math.random() - 0.5) * 0.3;
    }
    return a;
  }

  // --- Big Bang velocities (outward explosion) ---
  function genBigBangVelocities() {
    const v = new Float32Array(COUNT * 3);
    for (let i = 0; i < COUNT; i++) {
      const i3 = i * 3;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const speed = 8 + Math.random() * 25;
      v[i3] = Math.sin(phi) * Math.cos(theta) * speed;
      v[i3 + 1] = Math.sin(phi) * Math.sin(theta) * speed;
      v[i3 + 2] = Math.cos(phi) * speed * 0.5;
    }
    return v;
  }

  const scattered = genScattered();
  const cloud = genCloud();
  const robot = genRobot();
  const bbOrigin = genBigBangOrigin();
  const bbVelocities = genBigBangVelocities();

  // Pivot points for limb animation (in robot local coords)
  const s = isMobile ? 0.7 : 1;
  const SHOULDER_Y = 7 * s;    // shoulder pivot
  const HIP_Y = 2 * s;         // hip pivot
  const KNEE_Y = -1.2 * s;     // knee pivot
  const ELBOW_Y = 4.5 * s;     // elbow pivot
  const LEFT_ARM_X = -3.5 * s;
  const RIGHT_ARM_X = 3.5 * s;
  const LEFT_LEG_X = -1.3 * s;
  const RIGHT_LEG_X = 1.3 * s;

  // ==========================================
  // Particles
  // ==========================================
  const positions = new Float32Array(COUNT * 3);
  const sizes = new Float32Array(COUNT);
  const opacities = new Float32Array(COUNT);

  // Start at big bang origin
  for (let i = 0; i < COUNT; i++) {
    const i3 = i * 3;
    positions[i3] = bbOrigin[i3];
    positions[i3 + 1] = bbOrigin[i3 + 1];
    positions[i3 + 2] = bbOrigin[i3 + 2];
    sizes[i] = 2.5 + Math.random() * 4.0;
    opacities[i] = 0.3 + Math.random() * 0.5;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute('aOpacity', new THREE.BufferAttribute(opacities, 1));

  // LEGO brick shader — square particles with stud
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uPixelRatio: { value: renderer.getPixelRatio() },
      uBrightness: { value: 0.17 },
    },
    vertexShader: `
      attribute float aSize;
      attribute float aOpacity;
      varying float vOpacity;
      varying float vSize;
      uniform float uPixelRatio;
      void main() {
        vOpacity = aOpacity;
        vSize = aSize;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * uPixelRatio * (45.0 / -mvPosition.z);
        gl_PointSize = max(gl_PointSize, 1.5);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      varying float vOpacity;
      varying float vSize;
      uniform float uBrightness;
      void main() {
        vec2 uv = gl_PointCoord;

        // Square brick shape — discard outside with small margin for anti-alias
        float margin = 0.03;
        if (uv.x < margin || uv.x > 1.0 - margin || uv.y < margin || uv.y > 1.0 - margin) discard;

        // Brick base color
        float b = uBrightness;

        // Top edge highlight (3D bevel)
        float topLight = smoothstep(0.15, 0.0, uv.y) * 0.15;
        // Bottom/right shadow
        float shadow = smoothstep(0.85, 1.0, uv.y) * 0.08 + smoothstep(0.85, 1.0, uv.x) * 0.06;

        // Circular stud on top of brick
        vec2 studCenter = vec2(0.5, 0.38);
        float studDist = length(uv - studCenter);
        float studRing = smoothstep(0.18, 0.16, studDist) - smoothstep(0.13, 0.11, studDist);
        float studFill = smoothstep(0.16, 0.14, studDist);

        // Compose
        b = b + topLight - shadow + studRing * 0.12 + studFill * 0.04;

        // Border line
        float borderX = step(0.03, uv.x) * step(uv.x, 0.97);
        float borderY = step(0.03, uv.y) * step(uv.y, 0.97);
        float innerX = step(0.06, uv.x) * step(uv.x, 0.94);
        float innerY = step(0.06, uv.y) * step(uv.y, 0.94);
        float border = borderX * borderY - innerX * innerY;
        b -= border * 0.06;

        float alpha = vOpacity;
        gl_FragColor = vec4(b, b, b, alpha);
      }
    `,
  });

  const points = new THREE.Points(geometry, material);
  scene.add(points);

  // ==========================================
  // Mouse
  // ==========================================
  const mouse3D = new THREE.Vector3(9999, 9999, 0);
  const raycaster = new THREE.Raycaster();
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const mouseNDC = new THREE.Vector2(9999, 9999);

  canvas.addEventListener('pointermove', (e) => {
    mouseNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouseNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(mouseNDC, camera);
    const t = new THREE.Vector3();
    raycaster.ray.intersectPlane(plane, t);
    if (t) mouse3D.copy(t);
  }, { passive: true });

  canvas.addEventListener('pointerleave', () => {
    mouse3D.set(9999, 9999, 0);
  }, { passive: true });

  // ==========================================
  // Resize
  // ==========================================
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  }, { passive: true });

  // ==========================================
  // Helpers
  // ==========================================
  function ease(t) {
    t = Math.max(0, Math.min(1, t));
    return t * t * (3 - 2 * t);
  }

  function noise(x, y, t) {
    return Math.sin(x * 0.5 + t) * Math.cos(y * 0.3 + t * 0.7) * 0.5;
  }

  function rotY(x, z, angle) {
    const c = Math.cos(angle);
    const sn = Math.sin(angle);
    return [x * c + z * sn, -x * sn + z * c];
  }

  // Rotate point around X axis (for limb swing), relative to pivot
  function rotXAroundPivot(y, z, pivotY, angle) {
    const dy = y - pivotY;
    const c = Math.cos(angle);
    const sn = Math.sin(angle);
    return [pivotY + dy * c - z * sn, dy * sn + z * c];
  }

  // ==========================================
  // Animation state
  // ==========================================
  let time = 0;
  let prev = 0;
  let bigBangPhase = true;    // true during initial explosion
  let bigBangTime = 0;

  // Phase boundaries (in seconds)
  const T = [0, 4, 9, 14, 16, 18, 23, 26];

  function animate(ts) {
    requestAnimationFrame(animate);
    const dt = prev ? Math.min((ts - prev) / 1000, 0.05) : 0.016;
    prev = ts;

    const pos = geometry.attributes.position.array;

    // ==========================================
    // BIG BANG INTRO (first load only)
    // ==========================================
    if (bigBangPhase) {
      bigBangTime += dt;
      const t = bigBangTime / BIG_BANG_DURATION;

      if (t < 1) {
        // Explosion: apply velocity with deceleration
        const decel = 1 - ease(t);
        for (let i = 0; i < COUNT; i++) {
          const i3 = i * 3;
          pos[i3] += bbVelocities[i3] * dt * decel;
          pos[i3 + 1] += bbVelocities[i3 + 1] * dt * decel;
          pos[i3 + 2] += bbVelocities[i3 + 2] * dt * decel;
        }
        geometry.attributes.position.needsUpdate = true;
        renderer.render(scene, camera);
        return;
      } else {
        // Big bang done, copy current positions as new scattered targets
        for (let i = 0; i < COUNT * 3; i++) {
          scattered[i] = pos[i];
        }
        bigBangPhase = false;
        time = 0; // start main cycle
      }
    }

    // ==========================================
    // MAIN LOOP
    // ==========================================
    time += dt;
    const ct = time % CYCLE;

    // --- Determine animation state ---
    let shapeBlend = 0;
    let turnAngle = 0;
    let walkZ = 0;
    let walkBobY = 0;
    let disperseAmt = 0;
    let walkCycleT = 0; // 0~1 progress through walk for limb swing

    if (ct < T[1]) {
      shapeBlend = 0;
    } else if (ct < T[2]) {
      shapeBlend = ease((ct - T[1]) / (T[2] - T[1])) * 0.5;
    } else if (ct < T[3]) {
      shapeBlend = 0.5 + ease((ct - T[2]) / (T[3] - T[2])) * 0.5;
    } else if (ct < T[4]) {
      shapeBlend = 1;
    } else if (ct < T[5]) {
      shapeBlend = 1;
      turnAngle = ease((ct - T[4]) / (T[5] - T[4])) * Math.PI;
    } else if (ct < T[6]) {
      // Walk phase
      shapeBlend = 1;
      turnAngle = Math.PI;
      walkCycleT = (ct - T[5]) / (T[6] - T[5]);
      walkZ = -ease(walkCycleT) * 120;
      walkBobY = Math.sin(walkCycleT * Math.PI * 12) * 0.2 * (1 - walkCycleT * 0.7);
    } else {
      const dt2 = (ct - T[6]) / (T[7] - T[6]);
      shapeBlend = 1 - ease(dt2);
      turnAngle = Math.PI * (1 - ease(dt2));
      walkZ = -120 * (1 - ease(dt2));
      disperseAmt = ease(dt2);
    }

    // Limb swing angles (sinusoidal, arms opposite to same-side legs)
    const swingFreq = walkCycleT * Math.PI * 12; // same freq as bob
    const limbSwingAmount = shapeBlend > 0.9 ? 1 : 0;
    const armSwingL = Math.sin(swingFreq) * 0.45 * limbSwingAmount;
    const armSwingR = -Math.sin(swingFreq) * 0.45 * limbSwingAmount;
    const legSwingL = -Math.sin(swingFreq) * 0.4 * limbSwingAmount;
    const legSwingR = Math.sin(swingFreq) * 0.4 * limbSwingAmount;
    // Lower limbs swing extra (knee/elbow bend)
    const lowerLegSwingL = Math.max(0, -Math.sin(swingFreq) * 0.5) * limbSwingAmount;
    const lowerLegSwingR = Math.max(0, Math.sin(swingFreq) * 0.5) * limbSwingAmount;
    const lowerArmSwingL = Math.max(0, Math.sin(swingFreq) * 0.3) * limbSwingAmount;
    const lowerArmSwingR = Math.max(0, -Math.sin(swingFreq) * 0.3) * limbSwingAmount;

    const lerpSpeed = shapeBlend < 0.5 ? 0.035 : 0.05;

    for (let i = 0; i < COUNT; i++) {
      const i3 = i * 3;

      // Blend between shapes
      let tx, ty, tz;
      if (shapeBlend <= 0.5) {
        const bt = shapeBlend * 2;
        tx = scattered[i3] + (cloud[i3] - scattered[i3]) * bt;
        ty = scattered[i3 + 1] + (cloud[i3 + 1] - scattered[i3 + 1]) * bt;
        tz = scattered[i3 + 2] + (cloud[i3 + 2] - scattered[i3 + 2]) * bt;
      } else {
        const bt = (shapeBlend - 0.5) * 2;
        tx = cloud[i3] + (robot[i3] - cloud[i3]) * bt;
        ty = cloud[i3 + 1] + (robot[i3 + 1] - cloud[i3 + 1]) * bt;
        tz = cloud[i3 + 2] + (robot[i3 + 2] - cloud[i3 + 2]) * bt;
      }

      // Apply limb animation when robot is formed
      if (shapeBlend > 0.9 && walkCycleT > 0) {
        const part = bodyParts[i];

        if (part === 1) {
          // Left upper arm — swing at shoulder
          const r = rotXAroundPivot(ty, tz, SHOULDER_Y, armSwingL);
          ty = r[0]; tz = r[1];
        } else if (part === 2) {
          // Left lower arm — shoulder swing + elbow bend
          const r1 = rotXAroundPivot(ty, tz, SHOULDER_Y, armSwingL);
          const r2 = rotXAroundPivot(r1[0], r1[1], ELBOW_Y, -lowerArmSwingL);
          ty = r2[0]; tz = r2[1];
        } else if (part === 3) {
          // Right upper arm
          const r = rotXAroundPivot(ty, tz, SHOULDER_Y, armSwingR);
          ty = r[0]; tz = r[1];
        } else if (part === 4) {
          // Right lower arm
          const r1 = rotXAroundPivot(ty, tz, SHOULDER_Y, armSwingR);
          const r2 = rotXAroundPivot(r1[0], r1[1], ELBOW_Y, -lowerArmSwingR);
          ty = r2[0]; tz = r2[1];
        } else if (part === 5) {
          // Left upper leg — swing at hip
          const r = rotXAroundPivot(ty, tz, HIP_Y, legSwingL);
          ty = r[0]; tz = r[1];
        } else if (part === 6) {
          // Left lower leg — hip swing + knee bend
          const r1 = rotXAroundPivot(ty, tz, HIP_Y, legSwingL);
          const r2 = rotXAroundPivot(r1[0], r1[1], KNEE_Y, lowerLegSwingL);
          ty = r2[0]; tz = r2[1];
        } else if (part === 7) {
          // Right upper leg
          const r = rotXAroundPivot(ty, tz, HIP_Y, legSwingR);
          ty = r[0]; tz = r[1];
        } else if (part === 8) {
          // Right lower leg
          const r1 = rotXAroundPivot(ty, tz, HIP_Y, legSwingR);
          const r2 = rotXAroundPivot(r1[0], r1[1], KNEE_Y, lowerLegSwingR);
          ty = r2[0]; tz = r2[1];
        }
      }

      // Y rotation (turn)
      if (turnAngle > 0.001) {
        const r = rotY(tx, tz, turnAngle);
        tx = r[0]; tz = r[1];
      }

      // Walk offset
      tz += walkZ;
      ty += walkBobY;

      // Disperse push
      if (disperseAmt > 0) {
        const seed = i * 1.3717;
        tx += Math.sin(seed) * disperseAmt * 25;
        ty += Math.cos(seed * 0.7) * disperseAmt * 18;
        tz += Math.sin(seed * 1.3) * disperseAmt * 18;
      }

      // Organic drift (when scattered)
      const drift = Math.max(0, 1 - shapeBlend * 2);
      const nx = noise(pos[i3] * 0.08, pos[i3 + 1] * 0.08, time * 0.4 + i * 0.0005) * 0.2 * drift;
      const ny = noise(pos[i3 + 1] * 0.08, pos[i3] * 0.08, time * 0.35 + i * 0.0005) * 0.2 * drift;

      // Lerp
      pos[i3] += (tx + nx - pos[i3]) * lerpSpeed;
      pos[i3 + 1] += (ty + ny - pos[i3 + 1]) * lerpSpeed;
      pos[i3 + 2] += (tz - pos[i3 + 2]) * lerpSpeed;

      // Mouse repulsion
      if (walkZ > -30) {
        const dx = pos[i3] - mouse3D.x;
        const dy = pos[i3 + 1] - mouse3D.y;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d < MOUSE_RADIUS && d > 0.01) {
          const f = (1 - d / MOUSE_RADIUS) * MOUSE_STRENGTH;
          pos[i3] += (dx / d) * f;
          pos[i3 + 1] += (dy / d) * f;
        }
      }
    }

    // Brightness: darker when formed
    const tb = shapeBlend > 0.7 ? 0.1 : 0.18;
    material.uniforms.uBrightness.value += (tb - material.uniforms.uBrightness.value) * 0.03;

    geometry.attributes.position.needsUpdate = true;
    renderer.render(scene, camera);
  }

  requestAnimationFrame(animate);
})();
