/**
 * Particle Robot Animation — Enhanced
 *
 * Loop cycle (~24s):
 *   Phase 0 (0-4s):    Scattered particles drift
 *   Phase 1 (4-9s):    Particles cluster into loose cloud (proto-form)
 *   Phase 2 (9-14s):   Cloud tightens into full robot (front-facing)
 *   Phase 3 (14-16s):  Robot holds, breathes
 *   Phase 4 (16-18s):  Robot turns around (Y rotation, showing back)
 *   Phase 5 (18-22s):  Robot walks into distance
 *   Phase 6 (22-24s):  Disperses back to particles
 */
(function () {
  'use strict';

  const canvas = document.getElementById('ink-canvas');
  if (!canvas || typeof THREE === 'undefined') return;

  // --- Config ---
  const isMobile = window.innerWidth < 768;
  const COUNT = isMobile ? 2500 : 5000;
  const CYCLE = 24;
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
  // Shape generators
  // ==========================================
  function box(pts, cx, cy, cz, w, h, d, count) {
    for (let i = 0; i < count; i++) {
      pts.push(
        cx + (Math.random() - 0.5) * w,
        cy + (Math.random() - 0.5) * h,
        cz + (Math.random() - 0.5) * d
      );
    }
  }

  function sphere(pts, cx, cy, cz, r, count) {
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const rr = r * Math.cbrt(Math.random());
      pts.push(
        cx + rr * Math.sin(phi) * Math.cos(theta),
        cy + rr * Math.sin(phi) * Math.sin(theta),
        cz + rr * Math.cos(phi)
      );
    }
  }

  function cylinder(pts, cx, cy, cz, r, h, count) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const rr = r * Math.sqrt(Math.random());
      pts.push(
        cx + Math.cos(angle) * rr,
        cy + (Math.random() - 0.5) * h,
        cz + Math.sin(angle) * rr
      );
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

  // --- Loose cloud (proto-form: vaguely humanoid blob) ---
  function genCloud() {
    const pts = [];
    const s = isMobile ? 0.6 : 1;
    // Big loose ellipsoid for body area
    for (let i = 0; i < COUNT; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r = (3 + Math.random() * 7) * s;
      const x = r * Math.sin(phi) * Math.cos(theta) * 1.0;
      const y = r * Math.sin(phi) * Math.sin(theta) * 1.5 + 3 * s;
      const z = r * Math.cos(phi) * 0.6;
      pts.push(x, y, z);
    }
    return new Float32Array(pts);
  }

  // --- Full robot ---
  function genRobot() {
    const pts = [];
    const s = isMobile ? 0.7 : 1;
    const n = (frac) => Math.floor(COUNT * frac);

    // Head
    sphere(pts, 0, 9 * s, 0, 2 * s, n(0.14));
    // Eyes
    sphere(pts, -0.65 * s, 9.2 * s, 1.5 * s, 0.3 * s, n(0.02));
    sphere(pts, 0.65 * s, 9.2 * s, 1.5 * s, 0.3 * s, n(0.02));
    // Antenna
    cylinder(pts, 0, 11 * s, 0, 0.12 * s, 1.6 * s, n(0.012));
    sphere(pts, 0, 12 * s, 0, 0.3 * s, n(0.012));
    // Neck
    cylinder(pts, 0, 7.5 * s, 0, 0.6 * s, 1 * s, n(0.02));
    // Torso
    box(pts, 0, 4.5 * s, 0, 4.5 * s, 5.5 * s, 2.2 * s, n(0.24));
    // Chest core
    sphere(pts, 0, 5.2 * s, 1 * s, 0.7 * s, n(0.03));

    // Arms
    box(pts, -3.5 * s, 5.8 * s, 0, 1.3 * s, 3.2 * s, 1.3 * s, n(0.055));
    box(pts, -3.5 * s, 3.2 * s, 0, 1.1 * s, 2.8 * s, 1.1 * s, n(0.045));
    sphere(pts, -3.5 * s, 1.5 * s, 0, 0.6 * s, n(0.02));
    box(pts, 3.5 * s, 5.8 * s, 0, 1.3 * s, 3.2 * s, 1.3 * s, n(0.055));
    box(pts, 3.5 * s, 3.2 * s, 0, 1.1 * s, 2.8 * s, 1.1 * s, n(0.045));
    sphere(pts, 3.5 * s, 1.5 * s, 0, 0.6 * s, n(0.02));

    // Legs
    box(pts, -1.3 * s, 0.5 * s, 0, 1.5 * s, 3.2 * s, 1.5 * s, n(0.055));
    box(pts, -1.3 * s, -2.8 * s, 0, 1.3 * s, 3.2 * s, 1.3 * s, n(0.045));
    box(pts, -1.3 * s, -4.6 * s, 0.3 * s, 1.5 * s, 0.7 * s, 2.2 * s, n(0.02));
    box(pts, 1.3 * s, 0.5 * s, 0, 1.5 * s, 3.2 * s, 1.5 * s, n(0.055));
    box(pts, 1.3 * s, -2.8 * s, 0, 1.3 * s, 3.2 * s, 1.3 * s, n(0.045));
    box(pts, 1.3 * s, -4.6 * s, 0.3 * s, 1.5 * s, 0.7 * s, 2.2 * s, n(0.02));

    // Fill remaining
    while (pts.length < COUNT * 3) {
      sphere(pts, 0, 3 * s, 0, 6 * s, 1);
    }
    return new Float32Array(pts.slice(0, COUNT * 3));
  }

  const scattered = genScattered();
  const cloud = genCloud();
  const robot = genRobot();

  // ==========================================
  // Particles
  // ==========================================
  const positions = new Float32Array(COUNT * 3);
  const sizes = new Float32Array(COUNT);
  const opacities = new Float32Array(COUNT);

  for (let i = 0; i < COUNT; i++) {
    const i3 = i * 3;
    positions[i3] = scattered[i3];
    positions[i3 + 1] = scattered[i3 + 1];
    positions[i3 + 2] = scattered[i3 + 2];
    sizes[i] = 2.5 + Math.random() * 4.0;
    opacities[i] = 0.3 + Math.random() * 0.5;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute('aOpacity', new THREE.BufferAttribute(opacities, 1));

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
      uniform float uPixelRatio;
      void main() {
        vOpacity = aOpacity;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * uPixelRatio * (45.0 / -mvPosition.z);
        gl_PointSize = max(gl_PointSize, 1.5);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      varying float vOpacity;
      uniform float uBrightness;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float alpha = smoothstep(0.5, 0.05, d) * vOpacity;
        gl_FragColor = vec4(uBrightness, uBrightness, uBrightness, alpha);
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

  // Rotate point around Y axis
  function rotY(x, z, angle) {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    return [x * c + z * s, -x * s + z * c];
  }

  // ==========================================
  // Animation
  // ==========================================
  let time = 0;
  let prev = 0;

  // Phase boundaries (in seconds)
  const T = [0, 4, 9, 14, 16, 18, 22, 24];
  // T[0]-T[1]: scattered
  // T[1]-T[2]: scattered → cloud
  // T[2]-T[3]: cloud → robot
  // T[3]-T[4]: robot hold (breathe)
  // T[4]-T[5]: turn around
  // T[5]-T[6]: walk away
  // T[6]-T[7]: disperse → scattered

  function animate(ts) {
    requestAnimationFrame(animate);
    const dt = prev ? (ts - prev) / 1000 : 0.016;
    prev = ts;
    time += dt;

    const ct = time % CYCLE;
    const pos = geometry.attributes.position.array;

    // --- Determine blending weights ---
    let shapeBlend = 0; // 0=scattered, 0.5=cloud, 1=robot
    let turnAngle = 0;  // radians (0=front, PI=back)
    let walkZ = 0;
    let walkBobY = 0;
    let disperseAmt = 0;

    if (ct < T[1]) {
      // Phase 0: fully scattered
      shapeBlend = 0;
    } else if (ct < T[2]) {
      // Phase 1: scattered → cloud
      shapeBlend = ease((ct - T[1]) / (T[2] - T[1])) * 0.5;
    } else if (ct < T[3]) {
      // Phase 2: cloud → robot
      shapeBlend = 0.5 + ease((ct - T[2]) / (T[3] - T[2])) * 0.5;
    } else if (ct < T[4]) {
      // Phase 3: robot hold
      shapeBlend = 1;
    } else if (ct < T[5]) {
      // Phase 4: turn around
      shapeBlend = 1;
      turnAngle = ease((ct - T[4]) / (T[5] - T[4])) * Math.PI;
    } else if (ct < T[6]) {
      // Phase 5: walk away
      shapeBlend = 1;
      turnAngle = Math.PI;
      const wt = (ct - T[5]) / (T[6] - T[5]);
      walkZ = -ease(wt) * 120;
      walkBobY = Math.sin(wt * Math.PI * 10) * 0.25 * (1 - wt);
    } else {
      // Phase 6: disperse
      const dt2 = (ct - T[6]) / (T[7] - T[6]);
      shapeBlend = 1 - ease(dt2);
      turnAngle = Math.PI * (1 - ease(dt2));
      walkZ = -120 * (1 - ease(dt2));
      disperseAmt = ease(dt2);
    }

    // Lerp speed — slower for assembly, faster for disperse
    const lerpSpeed = shapeBlend < 0.5 ? 0.035 : 0.05;

    for (let i = 0; i < COUNT; i++) {
      const i3 = i * 3;

      // Blend between three shapes: scattered ↔ cloud ↔ robot
      let tx, ty, tz;
      if (shapeBlend <= 0.5) {
        const t = shapeBlend * 2; // 0~1 for scattered→cloud
        tx = scattered[i3] + (cloud[i3] - scattered[i3]) * t;
        ty = scattered[i3 + 1] + (cloud[i3 + 1] - scattered[i3 + 1]) * t;
        tz = scattered[i3 + 2] + (cloud[i3 + 2] - scattered[i3 + 2]) * t;
      } else {
        const t = (shapeBlend - 0.5) * 2; // 0~1 for cloud→robot
        tx = cloud[i3] + (robot[i3] - cloud[i3]) * t;
        ty = cloud[i3 + 1] + (robot[i3 + 1] - cloud[i3 + 1]) * t;
        tz = cloud[i3 + 2] + (robot[i3 + 2] - cloud[i3 + 2]) * t;
      }

      // Apply Y rotation (turn)
      if (turnAngle > 0.001) {
        const r = rotY(tx, tz, turnAngle);
        tx = r[0];
        tz = r[1];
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

      // Organic drift (stronger when scattered)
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

    // Brightness: darker when robot is formed
    const tb = shapeBlend > 0.7 ? 0.1 : 0.18;
    material.uniforms.uBrightness.value += (tb - material.uniforms.uBrightness.value) * 0.03;

    geometry.attributes.position.needsUpdate = true;
    renderer.render(scene, camera);
  }

  requestAnimationFrame(animate);
})();
