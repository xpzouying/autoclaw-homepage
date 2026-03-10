/**
 * Digital Ink Particle System — Three.js
 * Simulates ink particles drifting in white space with mouse ripple interaction.
 */
(function () {
  'use strict';

  const canvas = document.getElementById('ink-canvas');
  if (!canvas || typeof THREE === 'undefined') return;

  // --- Config ---
  const isMobile = window.innerWidth < 768;
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PARTICLE_COUNT = isMobile ? 1800 : 4000;
  const SPREAD = 60;
  const DEPTH = 30;
  const BASE_SPEED = prefersReducedMotion ? 0.002 : 0.008;
  const MOUSE_RADIUS = 5;
  const MOUSE_STRENGTH = prefersReducedMotion ? 0.01 : 0.04;

  // --- Setup ---
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 200);
  camera.position.z = 40;

  // --- Particles ---
  const positions = new Float32Array(PARTICLE_COUNT * 3);
  const velocities = new Float32Array(PARTICLE_COUNT * 3);
  const sizes = new Float32Array(PARTICLE_COUNT);
  const opacities = new Float32Array(PARTICLE_COUNT);

  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const i3 = i * 3;
    positions[i3] = (Math.random() - 0.5) * SPREAD;
    positions[i3 + 1] = (Math.random() - 0.5) * SPREAD;
    positions[i3 + 2] = (Math.random() - 0.5) * DEPTH;

    // Slow vortex-like velocity
    const angle = Math.atan2(positions[i3 + 1], positions[i3]) + Math.PI * 0.5;
    const dist = Math.sqrt(positions[i3] ** 2 + positions[i3 + 1] ** 2);
    const speed = BASE_SPEED * (0.5 + Math.random() * 0.5);
    velocities[i3] = Math.cos(angle) * speed + (Math.random() - 0.5) * 0.002;
    velocities[i3 + 1] = Math.sin(angle) * speed + (Math.random() - 0.5) * 0.002;
    velocities[i3 + 2] = (Math.random() - 0.5) * 0.001;

    sizes[i] = 0.8 + Math.random() * 2.2;
    opacities[i] = 0.15 + Math.random() * 0.55;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute('aOpacity', new THREE.BufferAttribute(opacities, 1));

  // Custom shader for varying size & opacity
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uPixelRatio: { value: renderer.getPixelRatio() },
    },
    vertexShader: `
      attribute float aSize;
      attribute float aOpacity;
      varying float vOpacity;
      uniform float uPixelRatio;
      void main() {
        vOpacity = aOpacity;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * uPixelRatio * (20.0 / -mvPosition.z);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      varying float vOpacity;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float alpha = smoothstep(0.5, 0.15, d) * vOpacity;
        gl_FragColor = vec4(0.17, 0.17, 0.17, alpha);
      }
    `,
  });

  const points = new THREE.Points(geometry, material);
  scene.add(points);

  // --- Mouse ---
  const mouse = new THREE.Vector2(9999, 9999);
  const mouse3D = new THREE.Vector3(9999, 9999, 0);
  const raycaster = new THREE.Raycaster();
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);

  function onPointerMove(e) {
    mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(mouse, camera);
    const target = new THREE.Vector3();
    raycaster.ray.intersectPlane(plane, target);
    if (target) {
      mouse3D.copy(target);
    }
  }

  function onPointerLeave() {
    mouse3D.set(9999, 9999, 0);
  }

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerleave', onPointerLeave, { passive: true });

  // --- Resize ---
  function onResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  }
  window.addEventListener('resize', onResize, { passive: true });

  // --- Animation ---
  const halfSpread = SPREAD / 2;
  const halfDepth = DEPTH / 2;

  function animate() {
    requestAnimationFrame(animate);

    const pos = geometry.attributes.position.array;

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const i3 = i * 3;

      // Apply velocity
      pos[i3] += velocities[i3];
      pos[i3 + 1] += velocities[i3 + 1];
      pos[i3 + 2] += velocities[i3 + 2];

      // Mouse repulsion
      const dx = pos[i3] - mouse3D.x;
      const dy = pos[i3 + 1] - mouse3D.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < MOUSE_RADIUS && dist > 0.01) {
        const force = (1 - dist / MOUSE_RADIUS) * MOUSE_STRENGTH;
        pos[i3] += (dx / dist) * force;
        pos[i3 + 1] += (dy / dist) * force;
      }

      // Wrap around
      if (pos[i3] > halfSpread) pos[i3] = -halfSpread;
      if (pos[i3] < -halfSpread) pos[i3] = halfSpread;
      if (pos[i3 + 1] > halfSpread) pos[i3 + 1] = -halfSpread;
      if (pos[i3 + 1] < -halfSpread) pos[i3 + 1] = halfSpread;
      if (pos[i3 + 2] > halfDepth) pos[i3 + 2] = -halfDepth;
      if (pos[i3 + 2] < -halfDepth) pos[i3 + 2] = halfDepth;
    }

    geometry.attributes.position.needsUpdate = true;
    renderer.render(scene, camera);
  }

  animate();
})();
