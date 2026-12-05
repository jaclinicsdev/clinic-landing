import * as THREE from "three";
import { MeshSurfaceSampler } from "three/examples/jsm/math/MeshSurfaceSampler.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/**
 * Estado compartilhado com o GSAP. `progress` vai de 0 (cruz montada) a 1 (partículas espalhadas).
 * O ScrollTrigger escreve aqui; a cena lê a cada quadro e suaviza.
 */
export interface CrossSceneState {
  progress: number;
}

export type CrossLayout = "hero" | "banner";

export interface CrossSceneOptions {
  layout: CrossLayout;
  particles: number;
  reducedMotion: boolean;
}

export interface CrossScene {
  dispose: () => void;
}

const VERTEX = /* glsl */ `
  uniform float uProgress;
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uSize;
  attribute vec3 aEnd;
  attribute float aRand;
  varying float vAlpha;
  varying float vMix;

  void main() {
    float delay = aRand * 0.35;
    float t = clamp((uProgress - delay) / 0.65, 0.0, 1.0);
    t = t * t * (3.0 - 2.0 * t);

    vec3 pos = mix(position, aEnd, t);

    float ang = t * (1.2 + aRand * 2.2);
    float c = cos(ang);
    float s = sin(ang);
    pos.xz = mat2(c, -s, s, c) * pos.xz;

    pos += vec3(
      sin(uTime * 0.6 + aRand * 31.0),
      cos(uTime * 0.5 + aRand * 17.0),
      sin(uTime * 0.4 + aRand * 11.0)
    ) * (0.025 + t * 0.3);

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * (0.55 + aRand * 0.9) * uPixelRatio / -mv.z;

    vAlpha = 0.55 + 0.45 * sin(uTime * 1.8 + aRand * 40.0);
    vMix = t;
  }
`;

const FRAGMENT = /* glsl */ `
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  varying float vAlpha;
  varying float vMix;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float a = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(mix(uColorA, uColorB, vMix), a * vAlpha);
  }
`;

/** Cruz com cantos arredondados: cada vértice do polígono vira uma curva. */
function roundedCrossShape(halfArm: number, halfLength: number, radius: number) {
  const a = halfArm;
  const b = halfLength;
  const pts = [
    [-a, b], [a, b], [a, a], [b, a], [b, -a], [a, -a],
    [a, -b], [-a, -b], [-a, -a], [-b, -a], [-b, a], [-a, a],
  ].map(([x, y]) => new THREE.Vector2(x, y));

  const shape = new THREE.Shape();
  const n = pts.length;
  const along = (from: THREE.Vector2, to: THREE.Vector2) =>
    from.clone().add(to.clone().sub(from).normalize().multiplyScalar(radius));

  const first = along(pts[0], pts[n - 1]);
  shape.moveTo(first.x, first.y);
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    const next = pts[(i + 1) % n];
    const out = along(p, next);
    shape.quadraticCurveTo(p.x, p.y, out.x, out.y);
    const nextIn = along(next, p);
    shape.lineTo(nextIn.x, nextIn.y);
  }
  shape.closePath();
  return shape;
}

const smoothstep = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

export function createCrossScene(
  canvas: HTMLCanvasElement,
  state: CrossSceneState,
  options: CrossSceneOptions,
): CrossScene {
  const { layout, particles, reducedMotion } = options;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.75);
  renderer.setPixelRatio(pixelRatio);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.9;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const envTexture = pmrem.fromScene(room, 0.04).texture;
  scene.environment = envTexture;

  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 0, layout === "hero" ? 12 : 13);

  scene.add(new THREE.AmbientLight(0xffffff, 0.35));
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(4, 6, 8);
  scene.add(key);
  const rim = new THREE.PointLight(0x22d3ee, 40, 30);
  rim.position.set(-5, -2, -4);
  scene.add(rim);

  const root = new THREE.Group();
  scene.add(root);
  const crossGroup = new THREE.Group();
  root.add(crossGroup);

  // Cruz sólida
  const shape = roundedCrossShape(0.62, 1.85, 0.22);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.62,
    bevelEnabled: true,
    bevelThickness: 0.18,
    bevelSize: 0.14,
    bevelSegments: 10,
    curveSegments: 10,
  });
  geometry.center();
  geometry.computeVertexNormals();

  const material = new THREE.MeshPhysicalMaterial({
    color: 0x0f7f92,
    metalness: 0.55,
    roughness: 0.14,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
    iridescence: 0.4,
    iridescenceIOR: 1.35,
    sheen: 0.5,
    sheenColor: new THREE.Color(0x9ff3ff),
    emissive: new THREE.Color(0x06303a),
    emissiveIntensity: 0.5,
    transparent: true,
  });
  const mesh = new THREE.Mesh(geometry, material);
  crossGroup.add(mesh);

  const edgesGeometry = new THREE.EdgesGeometry(geometry, 35);
  const edgesMaterial = new THREE.LineBasicMaterial({
    color: 0xbff6ff,
    transparent: true,
    opacity: 0.3,
  });
  const edges = new THREE.LineSegments(edgesGeometry, edgesMaterial);
  mesh.add(edges);

  // Órbitas
  const ringGeometry = new THREE.TorusGeometry(3.1, 0.012, 12, 220);
  const ringMaterial = new THREE.MeshBasicMaterial({
    color: 0x7fe3f2,
    transparent: true,
    opacity: 0.35,
    depthWrite: false,
  });
  const ringA = new THREE.Mesh(ringGeometry, ringMaterial);
  const ringB = new THREE.Mesh(ringGeometry, ringMaterial);
  ringA.rotation.set(Math.PI / 2.6, 0.2, 0);
  ringB.rotation.set(-Math.PI / 3.2, -0.5, 0.4);
  ringB.scale.setScalar(1.18);
  const rings = new THREE.Group();
  rings.add(ringA, ringB);
  root.add(rings);

  // Partículas: nascem sobre a superfície da cruz e se espalham num redemoinho.
  const sampler = new MeshSurfaceSampler(new THREE.Mesh(geometry)).build();
  const start = new Float32Array(particles * 3);
  const end = new Float32Array(particles * 3);
  const rand = new Float32Array(particles);
  const p = new THREE.Vector3();
  const nrm = new THREE.Vector3();
  for (let i = 0; i < particles; i++) {
    sampler.sample(p, nrm);
    p.addScaledVector(nrm, 0.04 + Math.random() * 0.14);
    start.set([p.x, p.y, p.z], i * 3);

    const r = 4.5 + Math.random() * 9;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    end.set(
      [
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.sin(phi) * Math.sin(theta) * 0.7,
        r * Math.cos(phi) - 2,
      ],
      i * 3,
    );
    rand[i] = Math.random();
  }
  const pointsGeometry = new THREE.BufferGeometry();
  pointsGeometry.setAttribute("position", new THREE.BufferAttribute(start, 3));
  pointsGeometry.setAttribute("aEnd", new THREE.BufferAttribute(end, 3));
  pointsGeometry.setAttribute("aRand", new THREE.BufferAttribute(rand, 1));

  const uniforms = {
    uProgress: { value: state.progress },
    uTime: { value: 0 },
    uPixelRatio: { value: pixelRatio },
    uSize: { value: 46 },
    uColorA: { value: new THREE.Color(0x9ff3ff) },
    uColorB: { value: new THREE.Color(0x2dd4bf) },
  };
  const pointsMaterial = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(pointsGeometry, pointsMaterial);
  points.frustumCulled = false;
  crossGroup.add(points);

  // Layout: no hero a cruz fica na coluna da direita; no banner, centralizada.
  let baseScale = 1;
  function resize() {
    const parent = canvas.parentElement;
    const width = parent?.clientWidth ?? canvas.clientWidth;
    const height = parent?.clientHeight ?? canvas.clientHeight;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    const visibleH = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const visibleW = visibleH * camera.aspect;

    if (layout === "hero") {
      if (width >= 1024) {
        root.position.set(visibleW * 0.24, visibleH * 0.1, 0);
        baseScale = 1;
      } else {
        root.position.set(visibleW * 0.18, visibleH * 0.3, -1);
        baseScale = 0.62;
      }
    } else {
      root.position.set(0, 0, 0);
      baseScale = width >= 768 ? 1.1 : 0.8;
    }
    if (reducedMotion) render(0);
  }

  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  function onPointerMove(e: PointerEvent) {
    pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
  }
  if (!reducedMotion) window.addEventListener("pointermove", onPointerMove, { passive: true });

  let smoothProgress = state.progress;
  function render(elapsed: number) {
    smoothProgress += (state.progress - smoothProgress) * 0.1;
    const prog = smoothProgress;
    pointer.x += (pointer.tx - pointer.x) * 0.05;
    pointer.y += (pointer.ty - pointer.y) * 0.05;

    crossGroup.rotation.y = elapsed * 0.22 + prog * Math.PI * 1.25 + pointer.x * 0.35;
    crossGroup.rotation.x = Math.sin(elapsed * 0.4) * 0.12 + prog * 0.55 + pointer.y * 0.2;
    crossGroup.position.y = Math.sin(elapsed * 0.8) * 0.08;

    const solid = 1 - smoothstep(0.12, 0.65, prog);
    mesh.scale.setScalar(1 - prog * 0.5);
    material.opacity = solid;
    edgesMaterial.opacity = 0.3 * solid;
    mesh.visible = solid > 0.01;

    rings.rotation.z = elapsed * 0.12;
    rings.rotation.y = elapsed * 0.08 + pointer.x * 0.2;
    rings.scale.setScalar(1 + prog * 1.4);
    ringMaterial.opacity = 0.35 * (1 - prog);
    rings.visible = ringMaterial.opacity > 0.01;

    root.scale.setScalar(baseScale);

    uniforms.uProgress.value = prog;
    uniforms.uTime.value = elapsed;
    renderer.render(scene, camera);
  }

  const resizeObserver = new ResizeObserver(resize);
  if (canvas.parentElement) resizeObserver.observe(canvas.parentElement);
  resize();

  // Só desenha enquanto o canvas está na tela.
  let visible = true;
  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
  });
  io.observe(canvas);

  const startedAt = performance.now();
  let frame = 0;
  function loop() {
    frame = requestAnimationFrame(loop);
    if (!visible || document.hidden) return;
    render(reducedMotion ? 0 : (performance.now() - startedAt) / 1000);
  }
  if (reducedMotion) render(0);
  else loop();

  return {
    dispose() {
      cancelAnimationFrame(frame);
      io.disconnect();
      resizeObserver.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      geometry.dispose();
      edgesGeometry.dispose();
      ringGeometry.dispose();
      pointsGeometry.dispose();
      material.dispose();
      edgesMaterial.dispose();
      ringMaterial.dispose();
      pointsMaterial.dispose();
      envTexture.dispose();
      pmrem.dispose();
      room.dispose?.();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
