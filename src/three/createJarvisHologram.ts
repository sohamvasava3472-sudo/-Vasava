import * as THREE from "three";

export type JarvisAnimationPreset =
  | "jarvis-orbit"
  | "pulse-wave"
  | "vortex-spin"
  | "levitate-calm";

export type Stage3DMode = "jarvis" | "hybrid" | "girl";

export interface JarvisHologramRig {
  root: THREE.Group;
  coreGroup: THREE.Group;
  eyesGroup: THREE.Group;
  innerCoreMesh: THREE.Mesh;
  wireShellMesh: THREE.Mesh;
  outerCageMesh: THREE.Mesh;
  ringsGroup: THREE.Group;
  gyroRings: THREE.Mesh[];
  dashedRings: THREE.LineLoop[];
  eqBarsGroup: THREE.Group;
  eqBars: THREE.Mesh[];
  particles: THREE.Points;
  haloPlane: THREE.Mesh;
  setAccentColor: (hex: string) => void;
  update: (params: {
    elapsed: number;
    delta: number;
    preset: JarvisAnimationPreset;
    speed: number;
    inputLevel: number;
    outputLevel: number;
    isSpeaking: boolean;
    isListening: boolean;
    pointerX: number;
    pointerY: number;
    presenceIntensity?: number;
    isUserPresent?: boolean;
    vibe?: string;
    reducedMotion: boolean;
    compactOverlay: boolean;
  }) => void;
  dispose: () => void;
}

function createRadialGlowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      4,
      size / 2,
      size / 2,
      size / 2
    );
    grad.addColorStop(0, "rgba(255,255,255,0.95)");
    grad.addColorStop(0.28, "rgba(255,255,255,0.45)");
    grad.addColorStop(0.65, "rgba(255,255,255,0.12)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHudCirclePoints(radius: number, segments = 96): THREE.BufferGeometry {
  const positions = new Float32Array(segments * 3);
  for (let i = 0; i < segments; i++) {
    const theta = (i / segments) * Math.PI * 2;
    positions[i * 3] = Math.cos(theta) * radius;
    positions[i * 3 + 1] = Math.sin(theta) * radius;
    positions[i * 3 + 2] = 0;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  return geo;
}

const _tmpColor = new THREE.Color();
const _secondaryColor = new THREE.Color();
const _warmSenseColor = new THREE.Color(0xff7fa8);
const _eyeIrisTint = new THREE.Color();

export function createJarvisHologram(initialColorHex: string): JarvisHologramRig {
  const root = new THREE.Group();
  root.position.set(0, 1.15, 0);

  const coreGroup = new THREE.Group();
  root.add(coreGroup);

  const primaryColor = new THREE.Color(initialColorHex);
  const accentSecondary = primaryColor.clone().offsetHSL(0.06, 0, 0.12);
  let storedPrimaryHex = initialColorHex;

  // 1. Floating Holographic Plasma Core (Icosahedron)
  const innerCoreGeo = new THREE.IcosahedronGeometry(0.18, 2);
  const innerCoreMat = new THREE.MeshStandardMaterial({
    color: primaryColor,
    emissive: primaryColor,
    emissiveIntensity: 1.35,
    roughness: 0.18,
    metalness: 0.75,
    transparent: true,
    opacity: 0.88,
  });
  const innerCoreMesh = new THREE.Mesh(innerCoreGeo, innerCoreMat);
  coreGroup.add(innerCoreMesh);

  // 2. Geodesic Wireframe Shell around Core
  const wireShellGeo = new THREE.IcosahedronGeometry(0.29, 1);
  const wireShellMat = new THREE.MeshBasicMaterial({
    color: accentSecondary,
    wireframe: true,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const wireShellMesh = new THREE.Mesh(wireShellGeo, wireShellMat);
  coreGroup.add(wireShellMesh);

  // 3. Outer Technical Dodecahedron Cage
  const outerCageGeo = new THREE.DodecahedronGeometry(0.41, 0);
  const outerCageMat = new THREE.MeshBasicMaterial({
    color: primaryColor,
    wireframe: true,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const outerCageMesh = new THREE.Mesh(outerCageGeo, outerCageMat);
  coreGroup.add(outerCageMesh);

  // 3B. Expressive 3D Holographic Eyes (mounted forward of wireShell so Mahi makes living eye contact)
  const eyesGroup = new THREE.Group();
  eyesGroup.position.set(0, 0.02, 0.315);
  root.add(eyesGroup);

  const eyeGeos: THREE.BufferGeometry[] = [];
  const eyeMats: THREE.Material[] = [];

  const eyeBackGeo = new THREE.CircleGeometry(0.056, 32);
  const eyeSocketGeo = new THREE.TorusGeometry(0.057, 0.0042, 10, 40);
  const irisRingGeo = new THREE.RingGeometry(0.019, 0.041, 32);
  const pupilCoreGeo = new THREE.SphereGeometry(0.017, 16, 12);
  const catchlightMainGeo = new THREE.CircleGeometry(0.007, 14);
  const catchlightSubGeo = new THREE.CircleGeometry(0.0034, 12);
  const lidShutterGeo = new THREE.CircleGeometry(0.058, 28, 0, Math.PI);
  const lidArchGeo = new THREE.TorusGeometry(0.058, 0.0052, 8, 28, Math.PI);
  const lowerLidGeo = new THREE.TorusGeometry(0.052, 0.0042, 8, 24, Math.PI * 0.76);
  const browGeo = new THREE.TorusGeometry(0.054, 0.0044, 8, 24, Math.PI * 0.56);

  eyeGeos.push(
    eyeBackGeo,
    eyeSocketGeo,
    irisRingGeo,
    pupilCoreGeo,
    catchlightMainGeo,
    catchlightSubGeo,
    lidShutterGeo,
    lidArchGeo,
    lowerLidGeo,
    browGeo
  );

  const eyeBackMat = new THREE.MeshBasicMaterial({
    color: 0x07070c,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  });
  const eyeSocketMat = new THREE.MeshBasicMaterial({
    color: primaryColor,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const irisMat = new THREE.MeshBasicMaterial({
    color: accentSecondary,
    transparent: true,
    opacity: 0.94,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const pupilMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.95,
  });
  const catchlightMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.98,
  });
  const lidShutterMat = new THREE.MeshBasicMaterial({
    color: 0x0c0c12,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
  });
  const lidArchMat = new THREE.MeshBasicMaterial({
    color: accentSecondary,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const browMat = new THREE.MeshBasicMaterial({
    color: primaryColor,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  eyeMats.push(
    eyeBackMat,
    eyeSocketMat,
    irisMat,
    pupilMat,
    catchlightMat,
    lidShutterMat,
    lidArchMat,
    browMat
  );

  interface HoloEyeUnit {
    side: -1 | 1;
    container: THREE.Group;
    pupilGroup: THREE.Group;
    pupilCore: THREE.Mesh;
    upperShutter: THREE.Mesh;
    upperArch: THREE.Mesh;
    lowerArch: THREE.Mesh;
    brow: THREE.Mesh;
  }

  const holoEyes: HoloEyeUnit[] = ([-1, 1] as const).map((side) => {
    const container = new THREE.Group();
    container.position.set(side * 0.088, 0.012, 0);
    container.rotation.y = side * 0.14;

    const back = new THREE.Mesh(eyeBackGeo, eyeBackMat);
    back.position.z = 0;
    container.add(back);

    const socket = new THREE.Mesh(eyeSocketGeo, eyeSocketMat);
    socket.position.z = 0.002;
    container.add(socket);

    const pupilGroup = new THREE.Group();
    pupilGroup.position.z = 0.006;
    container.add(pupilGroup);

    const iris = new THREE.Mesh(irisRingGeo, irisMat);
    pupilGroup.add(iris);

    const pupilCore = new THREE.Mesh(pupilCoreGeo, pupilMat);
    pupilCore.scale.set(1, 1, 0.4);
    pupilCore.position.z = 0.002;
    pupilGroup.add(pupilCore);

    const glintMain = new THREE.Mesh(catchlightMainGeo, catchlightMat);
    glintMain.position.set(0.011, 0.012, 0.01);
    pupilGroup.add(glintMain);

    const glintSub = new THREE.Mesh(catchlightSubGeo, catchlightMat);
    glintSub.position.set(-0.01, -0.011, 0.01);
    pupilGroup.add(glintSub);

    const upperShutter = new THREE.Mesh(lidShutterGeo, lidShutterMat);
    upperShutter.position.set(0, 0.056, 0.013);
    upperShutter.scale.set(1, 0.08, 1);
    container.add(upperShutter);

    const upperArch = new THREE.Mesh(lidArchGeo, lidArchMat);
    upperArch.position.set(0, 0.004, 0.015);
    container.add(upperArch);

    const lowerArch = new THREE.Mesh(lowerLidGeo, lidArchMat);
    lowerArch.position.set(0, -0.022, 0.014);
    lowerArch.rotation.z = Math.PI + Math.PI * 0.12;
    container.add(lowerArch);

    const brow = new THREE.Mesh(browGeo, browMat);
    brow.position.set(0, 0.068, 0.01);
    brow.rotation.z = Math.PI * 0.22;
    container.add(brow);

    eyesGroup.add(container);
    return {
      side,
      container,
      pupilGroup,
      pupilCore,
      upperShutter,
      upperArch,
      lowerArch,
      brow,
    };
  });

  let nextBlinkAt = 2.1;
  let blinkAmount = 0;

  // 4. Volumetric Radial Halo Glow Plane (Floating Mid-Air Projection)
  const glowTex = createRadialGlowTexture();
  const haloGeo = new THREE.PlaneGeometry(1.5, 1.5);
  const haloMat = new THREE.MeshBasicMaterial({
    map: glowTex,
    color: primaryColor,
    transparent: true,
    opacity: 0.32,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const haloPlane = new THREE.Mesh(haloGeo, haloMat);
  haloPlane.position.z = -0.1;
  root.add(haloPlane);

  // 5. Multi-Axis Gyroscopic Jarvis HUD Rings
  const ringsGroup = new THREE.Group();
  root.add(ringsGroup);

  const gyroSpecs = [
    { radius: 0.54, tube: 0.008, arc: Math.PI * 1.45, tiltX: 0.45, tiltY: 0.25 },
    { radius: 0.68, tube: 0.006, arc: Math.PI * 1.2, tiltX: -0.65, tiltY: 0.55 },
    { radius: 0.82, tube: 0.009, arc: Math.PI * 1.65, tiltX: 0.88, tiltY: -0.35 },
    { radius: 0.96, tube: 0.005, arc: Math.PI * 0.95, tiltX: -0.22, tiltY: 0.92 },
  ];

  const gyroRings: THREE.Mesh[] = [];
  const gyroMats: THREE.MeshBasicMaterial[] = [];
  const gyroGeos: THREE.TorusGeometry[] = [];

  for (const spec of gyroSpecs) {
    const geo = new THREE.TorusGeometry(spec.radius, spec.tube, 10, 96, spec.arc);
    const mat = new THREE.MeshBasicMaterial({
      color: primaryColor,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.set(spec.tiltX, spec.tiltY, 0);
    ringsGroup.add(mesh);
    gyroRings.push(mesh);
    gyroMats.push(mat);
    gyroGeos.push(geo);
  }

  // 6. Dashed Holographic Calibration Loops
  const dashedRings: THREE.LineLoop[] = [];
  const dashedGeos: THREE.BufferGeometry[] = [];
  const dashedMats: THREE.LineDashedMaterial[] = [];

  const dashedRadii = [0.61, 0.76, 1.05];
  for (let i = 0; i < dashedRadii.length; i++) {
    const geo = createHudCirclePoints(dashedRadii[i], 96);
    const mat = new THREE.LineDashedMaterial({
      color: accentSecondary,
      dashSize: 0.06 + i * 0.02,
      gapSize: 0.045,
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const loop = new THREE.LineLoop(geo, mat);
    loop.computeLineDistances();
    loop.rotation.set(i * 0.4 - 0.3, i * 0.5, 0);
    ringsGroup.add(loop);
    dashedRings.push(loop);
    dashedGeos.push(geo);
    dashedMats.push(mat);
  }

  // 7. Radial Voice-Reactive Audio Equalizer Bars (36 bars in a floating ring)
  const eqBarsGroup = new THREE.Group();
  root.add(eqBarsGroup);
  const barCount = 36;
  const eqBarGeo = new THREE.BoxGeometry(0.016, 0.08, 0.016);
  const eqBarMat = new THREE.MeshBasicMaterial({
    color: accentSecondary,
    transparent: true,
    opacity: 0.82,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const eqBars: THREE.Mesh[] = [];
  const eqRadius = 0.48;
  for (let i = 0; i < barCount; i++) {
    const angle = (i / barCount) * Math.PI * 2;
    const bar = new THREE.Mesh(eqBarGeo, eqBarMat);
    bar.position.set(Math.cos(angle) * eqRadius, Math.sin(angle) * eqRadius, 0);
    bar.rotation.z = angle - Math.PI / 2;
    eqBarsGroup.add(bar);
    eqBars.push(bar);
  }

  // 8. Floating Holographic Energy Particles Cloud
  const particleCount = 220;
  const particlePositions = new Float32Array(particleCount * 3);
  const baseAngles = new Float32Array(particleCount);
  const baseRadii = new Float32Array(particleCount);
  const baseHeights = new Float32Array(particleCount);

  for (let i = 0; i < particleCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const r = 0.42 + Math.random() * 0.72;
    baseAngles[i] = theta;
    baseRadii[i] = r;
    baseHeights[i] = Math.cos(phi) * r;
    particlePositions[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
    particlePositions[i * 3 + 1] = baseHeights[i];
    particlePositions[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
  }

  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute(
    "position",
    new THREE.BufferAttribute(particlePositions, 3)
  );
  const particleMat = new THREE.PointsMaterial({
    color: primaryColor,
    size: 0.022,
    map: glowTex,
    transparent: true,
    opacity: 0.75,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
  });
  const particles = new THREE.Points(particleGeo, particleMat);
  root.add(particles);

  const setAccentColor = (hex: string) => {
    storedPrimaryHex = hex;
    _tmpColor.set(hex);
    _secondaryColor.copy(_tmpColor).offsetHSL(0.05, 0, 0.14);

    innerCoreMat.color.copy(_tmpColor);
    innerCoreMat.emissive.copy(_tmpColor);
    wireShellMat.color.copy(_secondaryColor);
    outerCageMat.color.copy(_tmpColor);
    haloMat.color.copy(_tmpColor);
    eqBarMat.color.copy(_secondaryColor);
    particleMat.color.copy(_tmpColor);

    eyeSocketMat.color.copy(_tmpColor);
    irisMat.color.copy(_secondaryColor);
    lidArchMat.color.copy(_secondaryColor);
    browMat.color.copy(_tmpColor);

    for (const mat of gyroMats) {
      mat.color.copy(_tmpColor);
    }
    for (const mat of dashedMats) {
      mat.color.copy(_secondaryColor);
    }
  };

  const update: JarvisHologramRig["update"] = ({
    elapsed,
    delta,
    preset,
    speed,
    inputLevel,
    outputLevel,
    isSpeaking,
    isListening,
    pointerX,
    pointerY,
    presenceIntensity = 0,
    isUserPresent = false,
    vibe = "sass",
    reducedMotion,
    compactOverlay,
  }) => {
    const motion = reducedMotion ? 0.2 : speed;
    const senseWarmth = isUserPresent ? 0.18 + presenceIntensity * 0.22 : 0;
    const energy = isSpeaking
      ? Math.max(0.18, outputLevel * 1.35)
      : isListening
      ? Math.max(0.06, inputLevel * 0.95)
      : 0.04;

    // Position & scale when overlaid behind/around full-body 3D real human vs standalone Jarvis hologram
    const targetScale = compactOverlay ? 1.15 : 1.0 + (isUserPresent ? 0.04 : 0);
    const targetY = compactOverlay ? 0.98 : 1.05;
    const levitateY =
      preset === "levitate-calm"
        ? Math.sin(elapsed * 1.6 * motion) * 0.075
        : Math.sin(elapsed * 2.2 * motion) * 0.035;

    root.position.y = THREE.MathUtils.damp(
      root.position.y,
      targetY + levitateY,
      6,
      delta
    );
    root.scale.setScalar(
      THREE.MathUtils.damp(root.scale.x, targetScale, 6, delta)
    );

    // Responsive gaze tilt toward user camera presence or pointer
    root.rotation.y = THREE.MathUtils.damp(
      root.rotation.y,
      pointerX * 0.28,
      5,
      delta
    );
    root.rotation.x = THREE.MathUtils.damp(
      root.rotation.x,
      -pointerY * 0.16,
      5,
      delta
    );

    // Core & Holographic Eyes visibility: kept cleanly hidden in hybrid overlay so 3D girl's face stays clear
    coreGroup.visible = !compactOverlay;
    eyesGroup.visible = !compactOverlay;
    eqBarsGroup.visible = !compactOverlay;

    if (!compactOverlay) {
      // Gentle heartbeat pulse when Mahi senses the user or is in affectionate mood
      const heartbeat =
        isUserPresent || vibe === "girlfriend"
          ? Math.pow(Math.max(0, Math.sin(elapsed * 3.2)), 6) * 0.055
          : 0;
      const pulse =
        preset === "pulse-wave"
          ? 1 + energy * 0.45 + heartbeat + Math.sin(elapsed * 6.5 * motion) * 0.08
          : 1 + energy * 0.28 + heartbeat + Math.sin(elapsed * 3.0 * motion) * 0.03;

      innerCoreMesh.scale.setScalar(pulse);
      innerCoreMesh.rotation.y += delta * 0.9 * motion;
      innerCoreMesh.rotation.x += delta * 0.45 * motion;
      innerCoreMat.emissiveIntensity = 1.05 + energy * 1.85 + senseWarmth * 0.65;

      wireShellMesh.scale.setScalar(1 + energy * 0.22);
      wireShellMesh.rotation.y -= delta * 0.65 * motion;
      wireShellMesh.rotation.z += delta * 0.35 * motion;

      outerCageMesh.rotation.x += delta * 0.28 * motion;
      outerCageMesh.rotation.y += delta * 0.42 * motion;
      outerCageMat.opacity = 0.22 + energy * 0.36;

      // Expressive 3D Holographic Eyes Animation (blinking, pupillary dilation, gaze, happy smile eyes)
      if (elapsed >= nextBlinkAt) {
        blinkAmount = 1;
        nextBlinkAt = elapsed + (isUserPresent ? 2.4 : 3.2) + Math.random() * 2.2;
      }
      blinkAmount = THREE.MathUtils.damp(blinkAmount, 0, 18, delta);

      const isWarmMood = vibe === "girlfriend" || (isUserPresent && isSpeaking);
      const squintAmount = isWarmMood ? 0.32 + Math.min(0.24, outputLevel * 0.35) : 0;
      const attentivenessDilate =
        1 +
        (isUserPresent ? 0.14 + presenceIntensity * 0.2 : 0) +
        energy * 0.18;

      // Warm iris hue shift when sensing the user nearby
      _tmpColor.set(storedPrimaryHex);
      _secondaryColor.copy(_tmpColor).offsetHSL(0.05, 0, 0.14);
      if (isUserPresent || vibe === "girlfriend") {
        _eyeIrisTint
          .copy(_secondaryColor)
          .lerp(_warmSenseColor, vibe === "girlfriend" ? 0.42 : 0.24);
        irisMat.color.copy(_eyeIrisTint);
      } else {
        irisMat.color.copy(_secondaryColor);
      }

      const gazeOffsetX = THREE.MathUtils.clamp(pointerX * 0.017, -0.017, 0.017);
      const gazeOffsetY = THREE.MathUtils.clamp(pointerY * 0.013, -0.013, 0.013);

      for (let i = 0; i < holoEyes.length; i++) {
        const eye = holoEyes[i];
        eye.pupilGroup.position.x = THREE.MathUtils.damp(
          eye.pupilGroup.position.x,
          gazeOffsetX,
          10,
          delta
        );
        eye.pupilGroup.position.y = THREE.MathUtils.damp(
          eye.pupilGroup.position.y,
          gazeOffsetY,
          10,
          delta
        );
        eye.pupilCore.scale.set(
          attentivenessDilate,
          attentivenessDilate,
          0.4 * attentivenessDilate
        );

        // Eyelid closure on blink & happy lower cheek-lift
        const shutterScaleY = THREE.MathUtils.clamp(
          0.06 + blinkAmount * 0.96,
          0.06,
          1.05
        );
        eye.upperShutter.scale.y = shutterScaleY;
        eye.upperShutter.position.y = 0.056 - blinkAmount * 0.056;

        // Happy crescent curve when blinking or smiling warmly
        eye.upperArch.position.y = 0.005 - blinkAmount * 0.018 + (isUserPresent ? 0.004 : 0);
        eye.upperArch.scale.y = Math.max(0.28, 1 - blinkAmount * 0.72);

        eye.lowerArch.position.y = -0.022 + squintAmount * 0.018;
        eye.lowerArch.scale.y = 1 - squintAmount * 0.35;

        // Expressive brows react to mood & sensed presence
        const browLift =
          (isUserPresent ? 0.007 + presenceIntensity * 0.008 : 0) +
          energy * 0.008;
        eye.brow.position.y = THREE.MathUtils.damp(
          eye.brow.position.y,
          0.068 + browLift,
          8,
          delta
        );
        const browTilt =
          vibe === "sass" || vibe === "roast"
            ? eye.side * -0.14
            : vibe === "girlfriend" || isUserPresent
            ? eye.side * 0.11
            : 0;
        eye.brow.rotation.z = Math.PI * 0.22 + browTilt;
      }

      // Counter-rotate eyes slightly opposite to root tilt so Mahi holds gentle steady eye contact
      eyesGroup.position.y = 0.02 + Math.sin(elapsed * 2.1 * motion) * 0.006;
      eyesGroup.rotation.y = pointerX * 0.16;
      eyesGroup.rotation.x = -pointerY * 0.1;

      // Update 36 voice-reactive equalizer bars
      eqBarsGroup.rotation.z = elapsed * 0.32 * motion;
      for (let i = 0; i < eqBars.length; i++) {
        const wave =
          0.5 +
          0.5 *
            Math.sin(
              elapsed * (6.5 + (i % 5)) * motion + i * 0.55
            );
        const barScale =
          preset === "pulse-wave"
            ? 0.45 + energy * 2.4 * wave
            : 0.38 + energy * 1.75 * wave;
        eqBars[i].scale.y = barScale;
      }
    }

    // Gyroscopic Jarvis HUD Rings
    for (let i = 0; i < gyroRings.length; i++) {
      const ring = gyroRings[i];
      const dir = i % 2 === 0 ? 1 : -1;
      if (preset === "vortex-spin") {
        ring.rotation.z += delta * (1.2 + i * 0.35) * motion * dir;
        ring.rotation.x += delta * 0.55 * motion * dir;
        ring.rotation.y += delta * 0.42 * motion;
      } else if (preset === "levitate-calm") {
        ring.rotation.z += delta * (0.28 + i * 0.1) * motion * dir;
        ring.rotation.y += delta * 0.18 * motion * dir;
      } else if (preset === "pulse-wave") {
        ring.rotation.z += delta * (0.65 + i * 0.2) * motion * dir;
        const ringPulse = 1 + energy * 0.14 * Math.sin(elapsed * 5 + i);
        ring.scale.setScalar(ringPulse);
      } else {
        // jarvis-orbit
        ring.rotation.z += delta * (0.55 + i * 0.22) * motion * dir;
        ring.rotation.x += delta * 0.24 * motion * dir;
        ring.rotation.y += delta * 0.3 * motion;
      }
      if (preset !== "pulse-wave") {
        ring.scale.setScalar(1 + energy * 0.08 + senseWarmth * 0.06);
      }
      gyroMats[i].opacity = 0.48 + energy * 0.46 + senseWarmth * 0.16;
    }

    for (let i = 0; i < dashedRings.length; i++) {
      const loop = dashedRings[i];
      const dir = i % 2 === 0 ? -1 : 1;
      loop.rotation.z += delta * (0.35 + i * 0.14) * motion * dir;
      loop.rotation.y += delta * 0.18 * motion * dir;
      dashedMats[i].opacity = 0.34 + energy * 0.4;
    }

    // Particles vortex / orbit animation
    if (preset === "vortex-spin") {
      particles.rotation.y += delta * 0.95 * motion;
      particles.rotation.z += delta * 0.35 * motion;
    } else if (preset === "pulse-wave") {
      particles.rotation.y += delta * 0.42 * motion;
      particles.scale.setScalar(1 + energy * 0.18);
    } else {
      particles.rotation.y += delta * 0.32 * motion;
      particles.scale.setScalar(1 + energy * 0.08);
    }

    haloMat.opacity = 0.2 + energy * 0.35 + senseWarmth * 0.18;
    haloPlane.scale.setScalar(1 + energy * 0.25 + senseWarmth * 0.14);
  };

  const dispose = () => {
    innerCoreGeo.dispose();
    innerCoreMat.dispose();
    wireShellGeo.dispose();
    wireShellMat.dispose();
    outerCageGeo.dispose();
    outerCageMat.dispose();
    eyeGeos.forEach((g) => g.dispose());
    eyeMats.forEach((m) => m.dispose());
    glowTex.dispose();
    haloGeo.dispose();
    haloMat.dispose();
    gyroGeos.forEach((g) => g.dispose());
    gyroMats.forEach((m) => m.dispose());
    dashedGeos.forEach((g) => g.dispose());
    dashedMats.forEach((m) => m.dispose());
    eqBarGeo.dispose();
    eqBarMat.dispose();
    particleGeo.dispose();
    particleMat.dispose();
  };

  return {
    root,
    coreGroup,
    eyesGroup,
    innerCoreMesh,
    wireShellMesh,
    outerCageMesh,
    ringsGroup,
    gyroRings,
    dashedRings,
    eqBarsGroup,
    eqBars,
    particles,
    haloPlane,
    setAccentColor,
    update,
    dispose,
  };
}
