import * as THREE from "three";

export type GirlVisualLook = "real" | "roses" | "studio" | "girlfriend";

export interface GirlRig {
  root: THREE.Group;
  lowerBodyGroup: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  ahoge: THREE.Mesh;
  leftEye: THREE.Group;
  rightEye: THREE.Group;
  leftUpperLid: THREE.Mesh;
  rightUpperLid: THREE.Mesh;
  leftLowerLid: THREE.Mesh;
  rightLowerLid: THREE.Mesh;
  leftPupil: THREE.Mesh;
  rightPupil: THREE.Mesh;
  leftBrow: THREE.Mesh;
  rightBrow: THREE.Mesh;
  upperLip: THREE.Mesh;
  lowerLip: THREE.Mesh;
  mouthCavity: THREE.Mesh;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftForearm: THREE.Group;
  rightForearm: THREE.Group;
  leftHand: THREE.Group;
  rightHand: THREE.Group;
  leftFingerClusters: THREE.Group[];
  rightFingerClusters: THREE.Group[];
  leftThumb: THREE.Group;
  rightThumb: THREE.Group;
  blushMat: THREE.MeshBasicMaterial;
  lipMat: THREE.MeshPhysicalMaterial;
  leftJhumka: THREE.Group;
  rightJhumka: THREE.Group;
  realLookAccessories: THREE.Group;
  realHairBack: THREE.Group;
  sareeLowerGroup: THREE.Group;
  sareePalluGroup: THREE.Group;
  casualLowerSkirt: THREE.Mesh;
  midriffMesh: THREE.Mesh;
  blouseHemTrim: THREE.Mesh;
  leftBangles: THREE.Group;
  rightBangles: THREE.Group;
  leftPayal: THREE.Group;
  rightPayal: THREE.Group;
  bareFootGroups: THREE.Group[];
  rosesBootGroups: THREE.Group[];
  rosesForearmSleeves: THREE.Group[];
  rosesPantsGroup: THREE.Group;
  rosesCoatGroup: THREE.Group;
  rosesHairBack: THREE.Group;
  rosesAccessories: THREE.Group;
  rosesBouquetGroup: THREE.Group;
  studioAccessories: THREE.Group;
  girlfriendAccessories: THREE.Group;
  studioHairBack: THREE.Group;
  girlfriendHairBack: THREE.Group;
  sweaterCollar: THREE.Group;
  studioCollar: THREE.Mesh;
  blouseCollarTrim: THREE.Group;
  skinMat: THREE.MeshPhysicalMaterial;
  midriffMat: THREE.MeshPhysicalMaterial;
  torsoMat: THREE.MeshPhysicalMaterial;
  sleeveMat: THREE.MeshPhysicalMaterial;
  skirtMat: THREE.MeshPhysicalMaterial;
  stockingMat: THREE.MeshPhysicalMaterial;
  sareeSilkMat: THREE.MeshPhysicalMaterial;
  blouseTexture: THREE.CanvasTexture;
  sareeTexture: THREE.CanvasTexture;
  palluTexture: THREE.CanvasTexture;
  rosesTurtleneckTexture: THREE.CanvasTexture;
  rosesCoatTexture: THREE.CanvasTexture;
  rosesPantsTexture: THREE.CanvasTexture;
  audioRing: THREE.Mesh;
  audioRingMat: THREE.MeshStandardMaterial;
  dispose: () => void;
}

function createFaceSkinTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  // Natural warm Indian wheatish-peach skin base with subtle tonal gradient
  const baseGrad = ctx.createLinearGradient(0, 0, 0, 512);
  baseGrad.addColorStop(0, "#f3c5ae");
  baseGrad.addColorStop(0.5, "#f5cab5");
  baseGrad.addColorStop(1, "#e7b198");
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle warm rosy undertone on front cheeks (UV front centered around u=0.25 or 0.5 depending on sphere phiStart)
  // Using soft noise & gentle pore warmth everywhere for realistic organic skin texture
  for (let i = 0; i < 1600; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    ctx.fillStyle =
      i % 2 === 0 ? "rgba(255, 224, 210, 0.045)" : "rgba(195, 128, 102, 0.035)";
    ctx.fillRect(x, y, 2, 2);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createHairStrandTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#261510";
  ctx.fillRect(0, 0, 256, 256);

  for (let x = 0; x < 256; x += 2) {
    const shade = Math.random();
    ctx.strokeStyle =
      shade > 0.65
        ? "rgba(92, 56, 40, 0.42)"
        : shade > 0.3
        ? "rgba(52, 29, 21, 0.5)"
        : "rgba(22, 11, 8, 0.55)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + 2, 85, x - 2, 170, x, 256);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 2);
  texture.needsUpdate = true;
  return texture;
}

function createRealisticIrisTexture(): THREE.CanvasTexture {
  const size = 512;
  const cx = size / 2;
  const cy = size / 2;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  // Rich warm dark hazel-espresso radial depth
  const bg = ctx.createRadialGradient(cx, cy, 24, cx, cy, 248);
  bg.addColorStop(0, "#0b0504");
  bg.addColorStop(0.24, "#241008");
  bg.addColorStop(0.46, "#693920");
  bg.addColorStop(0.68, "#4c2514");
  bg.addColorStop(0.88, "#29120a");
  bg.addColorStop(1, "#0d0605");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // Fine organic iris stroma radial fibers & light-catching honey flecks
  for (let i = 0; i < 180; i++) {
    const a = (i / 180) * Math.PI * 2 + Math.sin(i * 1.7) * 0.015;
    const innerR = 52 + (i % 5) * 4;
    const outerR = 216 - (i % 7) * 4;
    ctx.lineWidth = i % 3 === 0 ? 2.2 : 1.3;
    ctx.strokeStyle =
      i % 4 === 0
        ? "rgba(218, 152, 98, 0.34)"
        : i % 2 === 0
        ? "rgba(164, 98, 56, 0.28)"
        : "rgba(32, 13, 8, 0.44)";
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * innerR, cy + Math.sin(a) * innerR);
    ctx.quadraticCurveTo(
      cx + Math.cos(a + 0.025) * ((innerR + outerR) * 0.5),
      cy + Math.sin(a + 0.025) * ((innerR + outerR) * 0.5),
      cx + Math.cos(a) * outerR,
      cy + Math.sin(a) * outerR
    );
    ctx.stroke();
  }

  // Subtle iris stroma crypts near collarette
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const r = 104 + (i % 3) * 14;
    ctx.fillStyle = "rgba(18, 7, 4, 0.32)";
    ctx.beginPath();
    ctx.ellipse(
      cx + Math.cos(a) * r,
      cy + Math.sin(a) * r,
      8,
      4,
      a,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  // Warm amber collarette ring
  ctx.strokeStyle = "rgba(232, 174, 110, 0.34)";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, 108, 0.1 * Math.PI, 1.9 * Math.PI);
  ctx.stroke();

  // Soft dark limbal ring framing the iris
  ctx.strokeStyle = "rgba(14, 7, 6, 0.92)";
  ctx.lineWidth = 26;
  ctx.beginPath();
  ctx.arc(cx, cy, 240, 0, Math.PI * 2);
  ctx.stroke();

  // Inner pupil core backing (dynamic pupil mesh dilates on top)
  ctx.fillStyle = "#050202";
  ctx.beginPath();
  ctx.arc(cx, cy, 56, 0, Math.PI * 2);
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createHandPalmGeometry(): THREE.BufferGeometry {
  // Anatomical slender palm tapering from wrist (y=0) to slightly arched knuckle ridge (y=-0.036)
  const shape = new THREE.Shape();
  shape.moveTo(-0.0135, 0.0);
  shape.lineTo(0.0135, 0.0);
  shape.quadraticCurveTo(0.0195, -0.016, 0.0192, -0.034);
  shape.quadraticCurveTo(0.004, -0.038, -0.005, -0.0385);
  shape.quadraticCurveTo(-0.0195, -0.036, -0.0185, -0.019);
  shape.quadraticCurveTo(-0.0165, -0.007, -0.0135, 0.0);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.0075,
    bevelEnabled: true,
    bevelThickness: 0.0042,
    bevelSize: 0.0038,
    bevelSegments: 4,
    curveSegments: 12,
  });
  // Center palm along Z axis
  geo.translate(0, 0, -0.00375);
  geo.computeVertexNormals();
  return geo;
}

function createNaturalBlushTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;

  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 58);
  grad.addColorStop(0, "rgba(228, 108, 102, 0.30)");
  grad.addColorStop(0.55, "rgba(228, 108, 102, 0.12)");
  grad.addColorStop(1, "rgba(228, 108, 102, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createSareeBlouseTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  // Rich sky-blue / turquoise silk blouse matching user's reference palette
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, "#4ec4e8");
  grad.addColorStop(0.5, "#33aad4");
  grad.addColorStop(1, "#228eb8");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Fine woven silk sheen lines
  ctx.strokeStyle = "rgba(255, 255, 255, 0.065)";
  ctx.lineWidth = 1.2;
  for (let y = 0; y < 512; y += 5) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  // Subtle zari motifs scattered gently on silk blouse
  ctx.fillStyle = "rgba(245, 240, 224, 0.58)";
  for (let y = 40; y < 440; y += 54) {
    for (let x = 24; x < 512; x += 48) {
      const shift = (Math.floor(y / 54) % 2) * 24;
      ctx.beginPath();
      ctx.arc((x + shift) % 512, y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Ornate silver-gold zari border at bottom hem of blouse
  ctx.fillStyle = "#e7eef5";
  ctx.fillRect(0, 472, 512, 6);
  ctx.fillStyle = "#d9be7a";
  ctx.fillRect(0, 480, 512, 16);
  ctx.fillStyle = "#f4f8fc";
  ctx.fillRect(0, 498, 512, 5);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createSareeDrapedTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  // Luminous sky-teal Banarasi / Georgette silk saree with vertical drape shading
  const bg = ctx.createLinearGradient(0, 0, 0, 512);
  bg.addColorStop(0, "#3db7e0");
  bg.addColorStop(0.55, "#2b9ec9");
  bg.addColorStop(1, "#1e7da6");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle vertical pleated light/shadow bands
  for (let x = 0; x < 512; x += 28) {
    const foldGrad = ctx.createLinearGradient(x, 0, x + 28, 0);
    foldGrad.addColorStop(0, "rgba(0, 20, 35, 0.14)");
    foldGrad.addColorStop(0.45, "rgba(255, 255, 255, 0.10)");
    foldGrad.addColorStop(1, "rgba(0, 20, 35, 0.12)");
    ctx.fillStyle = foldGrad;
    ctx.fillRect(x, 0, 28, 512);
  }

  // Delicate silver-gold woven zari butis
  for (let y = 36; y < 430; y += 52) {
    for (let x = 22; x < 512; x += 52) {
      const shift = (Math.floor(y / 52) % 2) * 26;
      const cx = (x + shift) % 512;
      ctx.fillStyle = "rgba(248, 245, 232, 0.72)";
      ctx.beginPath();
      ctx.moveTo(cx, y - 5);
      ctx.lineTo(cx + 4, y);
      ctx.lineTo(cx, y + 5);
      ctx.lineTo(cx - 4, y);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Rich traditional Zari Saree Bottom Border (y = 436..512)
  ctx.fillStyle = "#e8d297";
  ctx.fillRect(0, 442, 512, 52);
  ctx.fillStyle = "#f7fafc";
  ctx.fillRect(0, 446, 512, 4);
  ctx.fillRect(0, 488, 512, 4);

  // Ornamental Zari paisley/diamond lattice along saree border
  ctx.fillStyle = "#1f7aa1";
  for (let x = 14; x < 512; x += 28) {
    ctx.beginPath();
    ctx.moveTo(x, 456);
    ctx.lineTo(x + 9, 468);
    ctx.lineTo(x, 480);
    ctx.lineTo(x - 9, 468);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#fff7dc";
    ctx.beginPath();
    ctx.arc(x, 468, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1f7aa1";
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createSareePalluTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  const bg = ctx.createLinearGradient(0, 0, 0, 512);
  bg.addColorStop(0, "#46bfe8");
  bg.addColorStop(0.72, "#2899c4");
  bg.addColorStop(1, "#1c7da6");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 512);

  // Pleated vertical sheen bands along the pallu length
  for (let u = 0; u < 512; u += 42) {
    const g = ctx.createLinearGradient(u, 0, u + 42, 0);
    g.addColorStop(0, "rgba(0, 22, 38, 0.16)");
    g.addColorStop(0.5, "rgba(255, 255, 255, 0.14)");
    g.addColorStop(1, "rgba(0, 22, 38, 0.16)");
    ctx.fillStyle = g;
    ctx.fillRect(u, 0, 42, 512);
  }

  // Ornate silver-gold Zari side borders along both edges of the pallu (left & right X)
  ctx.fillStyle = "#e8d297";
  ctx.fillRect(0, 0, 38, 512);
  ctx.fillRect(474, 0, 38, 512);

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(38, 0, 5, 512);
  ctx.fillRect(469, 0, 5, 512);

  for (let y = 16; y < 512; y += 28) {
    ctx.fillStyle = "#1f7aa1";
    ctx.beginPath();
    ctx.arc(19, y, 6, 0, Math.PI * 2);
    ctx.arc(493, y, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Grand zari pallu end band near bottom (v -> 1 => y ~ 435..512)
  ctx.fillStyle = "#e8d297";
  ctx.fillRect(0, 438, 512, 62);
  ctx.fillStyle = "#1b6f94";
  for (let x = 24; x < 512; x += 36) {
    ctx.beginPath();
    ctx.moveTo(x, 448);
    ctx.lineTo(x + 12, 469);
    ctx.lineTo(x, 490);
    ctx.lineTo(x - 12, 469);
    ctx.closePath();
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(128, 128, 16, 128, 128, 124);
  grad.addColorStop(0, "rgba(0, 0, 0, 0.65)");
  grad.addColorStop(0.55, "rgba(0, 0, 0, 0.28)");
  grad.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createRibbedTurtleneckTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, "#5c3f34");
  grad.addColorStop(0.5, "#4c3229");
  grad.addColorStop(1, "#3c261f");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Fine vertical sweater rib stripes
  for (let x = 0; x < 512; x += 8) {
    ctx.fillStyle = "rgba(255, 224, 206, 0.08)";
    ctx.fillRect(x, 0, 3, 512);
    ctx.fillStyle = "rgba(22, 10, 6, 0.22)";
    ctx.fillRect(x + 4, 0, 3, 512);
  }

  // Soft horizontal knit grain
  for (let y = 0; y < 512; y += 6) {
    ctx.fillStyle =
      y % 12 === 0 ? "rgba(255, 232, 220, 0.035)" : "rgba(18, 8, 5, 0.045)";
    ctx.fillRect(0, y, 512, 2);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createCreamCoatTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, "#f2e8dc");
  grad.addColorStop(0.6, "#e8dac9");
  grad.addColorStop(1, "#dccab6");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle wool coat weave
  for (let i = 0; i < 2400; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    ctx.fillStyle =
      i % 2 === 0 ? "rgba(255, 252, 246, 0.08)" : "rgba(155, 132, 110, 0.05)";
    ctx.fillRect(x, y, 2, 2);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createTailoredPantsTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, "#242731");
  grad.addColorStop(0.55, "#191b23");
  grad.addColorStop(1, "#121319");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle vertical tailored crease highlights
  for (let x = 0; x < 256; x += 16) {
    ctx.fillStyle = "rgba(255, 255, 255, 0.025)";
    ctx.fillRect(x, 0, 2, 256);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createRosePetalTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;

  const grad = ctx.createLinearGradient(0, 256, 0, 0);
  grad.addColorStop(0, "#6e0310");
  grad.addColorStop(0.42, "#c60d20");
  grad.addColorStop(0.82, "#ed1e32");
  grad.addColorStop(1, "#ff475a");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Fine radial petal veins
  ctx.strokeStyle = "rgba(255, 165, 175, 0.14)";
  ctx.lineWidth = 1.5;
  for (let i = -5; i <= 5; i++) {
    ctx.beginPath();
    ctx.moveTo(128 + i * 6, 256);
    ctx.quadraticCurveTo(128 + i * 14, 128, 128 + i * 22, 14);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createRoseLeafTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;

  const grad = ctx.createLinearGradient(0, 256, 0, 0);
  grad.addColorStop(0, "#1c4a21");
  grad.addColorStop(0.55, "#2b6b32");
  grad.addColorStop(1, "#3b8440");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Central rib & diagonal botanical leaf veins
  ctx.strokeStyle = "rgba(170, 224, 150, 0.34)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(128, 256);
  ctx.lineTo(128, 10);
  ctx.stroke();

  ctx.lineWidth = 1.6;
  for (let y = 40; y < 230; y += 34) {
    ctx.beginPath();
    ctx.moveTo(128, y);
    ctx.lineTo(38, y - 28);
    ctx.moveTo(128, y);
    ctx.lineTo(218, y - 28);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createRealisticHeadGeometry(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.115, 48, 40);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    x *= 0.83;
    y *= 1.15;
    z *= 0.96;

    // Realistic adult oval-heart jawline & chin
    if (y < 0.01) {
      const t = Math.min(1, (0.01 - y) / 0.13);
      const jawTaper = 1 - Math.pow(t, 1.38) * 0.44;
      x *= jawTaper;
      z *= 1 - t * 0.19;
      if (z > 0 && t > 0.5) {
        z += 0.010 * (t - 0.5);
      }
    }

    // Natural cheekbone fullness
    if (y > -0.052 && y < 0.018 && z > 0.03) {
      const cheek = Math.exp(-Math.pow((Math.abs(x) - 0.047) / 0.026, 2));
      z += cheek * 0.0075;
    }

    // Subtle anatomical eye socket recess
    if (y > -0.008 && y < 0.025 && z > 0.07) {
      const socket = Math.exp(-Math.pow((Math.abs(x) - 0.035) / 0.019, 2));
      z -= socket * 0.0045;
    }

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return geo;
}

function createPleatedSareeSkirtGeometry(): THREE.BufferGeometry {
  const profile = [
    new THREE.Vector2(0.172, 0.075), // just above ankles to reveal realistic feet & payal!
    new THREE.Vector2(0.184, 0.13),
    new THREE.Vector2(0.168, 0.30), // mid-calf drape
    new THREE.Vector2(0.155, 0.50), // knee contour
    new THREE.Vector2(0.160, 0.68), // thigh
    new THREE.Vector2(0.154, 0.80), // hip fullness
    new THREE.Vector2(0.126, 0.90), // tucked cleanly at waist
    new THREE.Vector2(0, 0.90),
  ];
  const geo = new THREE.LatheGeometry(profile, 64, Math.PI, Math.PI * 2);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const r = Math.hypot(x, z);
    if (r > 0.02) {
      const angle = Math.atan2(x, z);
      const tLower = THREE.MathUtils.clamp((0.88 - y) / 0.8, 0, 1);

      // Gentle vertical silk drape ripples + pronounced front center pleats
      const frontWeight = Math.exp(-Math.pow(angle / 0.42, 2));
      const silkRipple =
        Math.sin(angle * 16) * 0.0032 * tLower +
        Math.cos(angle * 7) * 0.0035 * tLower +
        frontWeight * Math.cos(angle * 32) * 0.0065 * tLower;

      const scale = (r + silkRipple) / r;
      x *= scale;
      z *= scale;

      // Subtle front ankle arch lift so both feet and toes are clearly visible!
      if (y < 0.14 && z > 0.04) {
        y += frontWeight * 0.014 * (1 - (y - 0.07) / 0.07);
      }
    }

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return geo;
}

function createSareePalluGeometry(): THREE.BufferGeometry {
  // Continuous draped ribbon sweeping from right hip -> across chest -> over left shoulder -> down back
  const spinePoints = [
    new THREE.Vector3(0.128, 0.015, 0.088), // tucked at right hip
    new THREE.Vector3(0.068, 0.105, 0.126), // diagonally across midriff
    new THREE.Vector3(-0.012, 0.215, 0.132), // crossing front chest
    new THREE.Vector3(-0.078, 0.335, 0.124), // rising toward left collarbone
    new THREE.Vector3(-0.114, 0.428, 0.074), // front shoulder edge
    new THREE.Vector3(-0.122, 0.456, -0.005), // top of left shoulder
    new THREE.Vector3(-0.128, 0.415, -0.078), // over back of shoulder
    new THREE.Vector3(-0.140, 0.275, -0.122), // cascading behind upper back
    new THREE.Vector3(-0.156, 0.085, -0.148), // flowing past waist
    new THREE.Vector3(-0.168, -0.145, -0.164), // hanging down toward back knee
    new THREE.Vector3(-0.175, -0.340, -0.172), // ornate pallu end
  ];
  const curve = new THREE.CatmullRomCurve3(spinePoints);

  const lengthSegs = 44;
  const widthSegs = 12;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const upRef = new THREE.Vector3(0, 1, 0);
  const sideRef = new THREE.Vector3(1, 0, 0);
  const tangent = new THREE.Vector3();
  const binormal = new THREE.Vector3();
  const normal = new THREE.Vector3();

  for (let i = 0; i <= lengthSegs; i++) {
    const v = i / lengthSegs;
    const center = curve.getPointAt(v);
    curve.getTangentAt(v, tangent).normalize();

    // Smoothly orient ribbon normal outward from body across chest and over shoulder
    if (v < 0.45) {
      binormal.crossVectors(tangent, new THREE.Vector3(0, 0, 1)).normalize();
    } else if (v < 0.62) {
      binormal.set(1, 0.15, 0).normalize();
    } else {
      binormal.crossVectors(tangent, new THREE.Vector3(0, 0, -1)).normalize();
    }
    normal.crossVectors(binormal, tangent).normalize();

    // Narrow pleated width over shoulder, wider flowing pallu on chest & trailing back
    const width =
      v < 0.25
        ? THREE.MathUtils.lerp(0.11, 0.145, v / 0.25)
        : v < 0.58
        ? THREE.MathUtils.lerp(0.145, 0.072, (v - 0.25) / 0.33)
        : THREE.MathUtils.lerp(0.072, 0.165, Math.min(1, (v - 0.58) / 0.42));

    for (let j = 0; j <= widthSegs; j++) {
      const u = j / widthSegs;
      const offset = (u - 0.5) * width;
      // Pleat corrugation across width for authentic silk folds
      const pleatWave = Math.sin(u * Math.PI * 5) * 0.0045;
      const curveCup = Math.cos((u - 0.5) * Math.PI) * 0.005;

      const px = center.x + binormal.x * offset + normal.x * (pleatWave + curveCup);
      const py = center.y + binormal.y * offset + normal.y * (pleatWave + curveCup);
      const pz = center.z + binormal.z * offset + normal.z * (pleatWave + curveCup);

      // Avoid any unused warning
      void upRef;
      void sideRef;

      positions.push(px, py, pz);
      uvs.push(u, 1 - v);
    }
  }

  for (let i = 0; i < lengthSegs; i++) {
    for (let j = 0; j < widthSegs; j++) {
      const a = i * (widthSegs + 1) + j;
      const b = a + 1;
      const c = a + (widthSegs + 1);
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createTaperedStrandGeometry(
  points: THREE.Vector3[],
  baseRadius: number,
  tipRadius: number,
  tubularSegments = 28,
  radialSegments = 10
): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  const geo = new THREE.TubeGeometry(curve, tubularSegments, baseRadius, radialSegments, false);
  const pos = geo.attributes.position;
  const ringVerts = radialSegments + 1;

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    const center = curve.getPointAt(t);
    const scale = THREE.MathUtils.lerp(1, tipRadius / baseRadius, Math.pow(t, 1.2));
    for (let j = 0; j < ringVerts; j++) {
      const idx = i * ringVerts + j;
      const vx = pos.getX(idx) - center.x;
      const vy = pos.getY(idx) - center.y;
      const vz = pos.getZ(idx) - center.z;
      pos.setXYZ(idx, center.x + vx * scale, center.y + vy * scale, center.z + vz * scale);
    }
  }

  geo.computeVertexNormals();
  return geo;
}

export function createGirlModel(maxAnisotropy = 4): GirlRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    t.anisotropy = maxAnisotropy;
    disposables.push(t);
    return t;
  };

  const skinTex = trackTex(createFaceSkinTexture());
  const hairTex = trackTex(createHairStrandTexture());
  const irisTex = trackTex(createRealisticIrisTexture());
  const blushTex = trackTex(createNaturalBlushTexture());
  const blouseTexture = trackTex(createSareeBlouseTexture());
  const sareeTexture = trackTex(createSareeDrapedTexture());
  const palluTexture = trackTex(createSareePalluTexture());
  const rosesTurtleneckTexture = trackTex(createRibbedTurtleneckTexture());
  const rosesCoatTexture = trackTex(createCreamCoatTexture());
  const rosesPantsTexture = trackTex(createTailoredPantsTexture());
  const rosePetalTexture = trackTex(createRosePetalTexture());
  const roseLeafTexture = trackTex(createRoseLeafTexture());
  const shadowTex = trackTex(createContactShadowTexture());

  const rosesCoatMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: rosesCoatTexture,
      roughness: 0.72,
      metalness: 0.02,
      sheen: 0.38,
      sheenColor: new THREE.Color(0xfff5ea),
      sheenRoughness: 0.65,
      side: THREE.DoubleSide,
    })
  );

  const rosesPantsMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: rosesPantsTexture,
      roughness: 0.62,
      metalness: 0.04,
      sheen: 0.25,
      sheenColor: new THREE.Color(0x52586b),
      sheenRoughness: 0.6,
    })
  );

  const roseBootMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x14151b,
      roughness: 0.36,
      metalness: 0.12,
      clearcoat: 0.28,
      clearcoatRoughness: 0.35,
    })
  );

  const rosePetalMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: rosePetalTexture,
      emissive: new THREE.Color(0x280206),
      emissiveIntensity: 0.32,
      roughness: 0.42,
      metalness: 0.02,
      sheen: 0.78,
      sheenColor: new THREE.Color(0xff5e6e),
      sheenRoughness: 0.35,
      side: THREE.DoubleSide,
    })
  );

  const roseLeafMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: roseLeafTexture,
      roughness: 0.48,
      metalness: 0.02,
      sheen: 0.35,
      sheenColor: new THREE.Color(0x63a85f),
      sheenRoughness: 0.5,
      side: THREE.DoubleSide,
    })
  );

  const roseStemMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2a612d,
      roughness: 0.58,
      metalness: 0.02,
    })
  );

  // Realistic PBR human skin (warm wheatish-peach with satin sheen & subtle moisture clearcoat)
  const skinMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: skinTex,
      roughness: 0.46,
      metalness: 0.0,
      sheen: 0.34,
      sheenColor: new THREE.Color(0xffd7c8),
      sheenRoughness: 0.65,
      clearcoat: 0.05,
      clearcoatRoughness: 0.45,
    })
  );

  // Midriff material (skin in "real" saree mode, matches top in casual modes)
  const midriffMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: skinTex,
      roughness: 0.46,
      metalness: 0.0,
      sheen: 0.34,
      sheenColor: new THREE.Color(0xffd7c8),
      sheenRoughness: 0.65,
    })
  );

  const nailMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf7d8d0,
      roughness: 0.22,
      clearcoat: 0.65,
      clearcoatRoughness: 0.15,
    })
  );

  // Multi-tone Chestnut-Espresso Realistic Hair
  const hairMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: hairTex,
      roughness: 0.38,
      metalness: 0.06,
      sheen: 0.48,
      sheenColor: new THREE.Color(0x825642),
      sheenRoughness: 0.38,
    })
  );

  const hairHighlightMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x704a3b,
      transparent: true,
      opacity: 0.22,
    })
  );

  // Saree Blouse / Upper Torso
  const torsoMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: blouseTexture,
      roughness: 0.56,
      metalness: 0.04,
      sheen: 0.48,
      sheenColor: new THREE.Color(0xb2ecff),
      sheenRoughness: 0.48,
    })
  );

  // Bare Arms in "real" saree mode (or sleeves in other modes)
  const sleeveMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: skinTex,
      roughness: 0.46,
      metalness: 0.0,
      sheen: 0.34,
      sheenColor: new THREE.Color(0xffd7c8),
      sheenRoughness: 0.65,
    })
  );

  // Flowing Silk Saree Lower Wrap & Pallu
  const sareeSilkMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: sareeTexture,
      roughness: 0.44,
      metalness: 0.05,
      sheen: 0.65,
      sheenColor: new THREE.Color(0xb8eeff),
      sheenRoughness: 0.38,
      side: THREE.DoubleSide,
    })
  );

  const sareePalluMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: palluTexture,
      roughness: 0.42,
      metalness: 0.06,
      sheen: 0.68,
      sheenColor: new THREE.Color(0xc2f2ff),
      sheenRoughness: 0.35,
      side: THREE.DoubleSide,
    })
  );

  const skirtMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x1b1d28,
      roughness: 0.72,
      metalness: 0.02,
      sheen: 0.3,
    })
  );

  // Bare Realistic Human Legs in "real" mode (skinTex) or stockings in studio/girlfriend
  const stockingMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: skinTex,
      roughness: 0.46,
      metalness: 0.0,
      sheen: 0.32,
      sheenColor: new THREE.Color(0xffd7c8),
      sheenRoughness: 0.65,
    })
  );

  const sandalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd0d6df,
      metalness: 0.78,
      roughness: 0.25,
    })
  );

  const oxidizedSilverMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc8ced8,
      metalness: 0.90,
      roughness: 0.22,
    })
  );

  const goldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf4cb72,
      metalness: 0.9,
      roughness: 0.18,
    })
  );

  const coralAccentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff5a36,
      metalness: 0.12,
      roughness: 0.35,
      emissive: new THREE.Color(0xff5a36),
      emissiveIntensity: 0.22,
    })
  );

  const zariTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe8d297,
      metalness: 0.72,
      roughness: 0.28,
    })
  );

  const bindiMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x161114,
      roughness: 0.22,
      metalness: 0.1,
    })
  );

  const headphoneShellMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1a1b24,
      metalness: 0.4,
      roughness: 0.3,
    })
  );

  const headphoneCushionMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x121319,
      roughness: 0.7,
    })
  );

  const brushedSteelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9aa0ad,
      metalness: 0.88,
      roughness: 0.22,
    })
  );

  const scleraMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf9f4ef,
      roughness: 0.14,
      clearcoat: 0.9,
      clearcoatRoughness: 0.08,
    })
  );

  const irisMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: irisTex,
      roughness: 0.16,
      clearcoat: 0.75,
      clearcoatRoughness: 0.12,
    })
  );

  const pupilMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x050202,
    })
  );

  const corneaMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.16,
      roughness: 0.02,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      ior: 1.38,
      depthWrite: false,
    })
  );

  const caruncleMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xdc8b85,
      roughness: 0.28,
      clearcoat: 0.55,
      clearcoatRoughness: 0.2,
    })
  );

  const creaseMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x7b4839,
      transparent: true,
      opacity: 0.26,
    })
  );

  const eyeGlossMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
    })
  );

  const lashMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x160e0d,
      roughness: 0.55,
    })
  );

  const lipMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xd66d6a,
      roughness: 0.30,
      clearcoat: 0.32,
      clearcoatRoughness: 0.28,
    })
  );

  const mouthCavityMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x4a1520,
    })
  );

  const tongueMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xdc6b77,
    })
  );

  const blushMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: blushTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );

  const plinthMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x191922,
      metalness: 0.65,
      roughness: 0.32,
    })
  );

  const audioRingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff5a36,
      metalness: 0.45,
      roughness: 0.25,
      emissive: new THREE.Color(0xff5a36),
      emissiveIntensity: 0.35,
    })
  );

  // Root assembly (grounded at Y = 0)
  const root = new THREE.Group();

  const shadowGeo = trackGeo(new THREE.PlaneGeometry(2.1, 2.1));
  const shadowPlaneMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    })
  );
  const shadowPlane = new THREE.Mesh(shadowGeo, shadowPlaneMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.005;
  root.add(shadowPlane);

  const plinthPoints = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.58, 0),
    new THREE.Vector2(0.56, 0.035),
    new THREE.Vector2(0.51, 0.055),
    new THREE.Vector2(0.49, 0.08),
    new THREE.Vector2(0, 0.08),
  ];
  const plinthGeo = trackGeo(new THREE.LatheGeometry(plinthPoints, 48));
  const plinth = new THREE.Mesh(plinthGeo, plinthMat);
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  root.add(plinth);

  const audioRingGeo = trackGeo(new THREE.TorusGeometry(0.60, 0.013, 16, 72));
  const audioRing = new THREE.Mesh(audioRingGeo, audioRingMat);
  audioRing.rotation.x = Math.PI / 2;
  audioRing.position.y = 0.05;
  root.add(audioRing);

  // =========================================================================
  // LOWER REAL HUMAN BODY (Y = 0.08 .. 0.98):
  // Sculpted Bare Feet + 5 Toes + Strappy Sandal + Silver Payal ->
  // Anatomical Legs -> Draped Silk Saree + Front Pleats
  // =========================================================================
  const lowerBodyGroup = new THREE.Group();
  lowerBodyGroup.position.y = 0.08;
  root.add(lowerBodyGroup);

  const legProfile = [
    new THREE.Vector2(0, 0.055),
    new THREE.Vector2(0.031, 0.055), // slim realistic ankle
    new THREE.Vector2(0.035, 0.11), // Achilles taper
    new THREE.Vector2(0.054, 0.29), // natural calf muscle curve
    new THREE.Vector2(0.044, 0.42), // slim below knee
    new THREE.Vector2(0.047, 0.47), // kneecap
    new THREE.Vector2(0.064, 0.63), // mid-thigh
    new THREE.Vector2(0.078, 0.78), // upper thigh
    new THREE.Vector2(0.082, 0.87),
    new THREE.Vector2(0, 0.87),
  ];
  const fullLegGeo = trackGeo(new THREE.LatheGeometry(legProfile, 28));

  // Foot geometry pieces (anatomical heel, arch/instep, forefoot ball, 5 individual toes + nails)
  const sandalSoleGeo = trackGeo(new THREE.CylinderGeometry(0.034, 0.036, 0.008, 22));
  const sandalHeelGeo = trackGeo(new THREE.CylinderGeometry(0.014, 0.011, 0.014, 14));
  const heelSphereGeo = trackGeo(new THREE.SphereGeometry(0.029, 16, 14));
  const instepGeo = trackGeo(new THREE.CapsuleGeometry(0.025, 0.055, 8, 16));
  const forefootGeo = trackGeo(new THREE.SphereGeometry(0.029, 16, 12));
  const toeSegGeo = trackGeo(new THREE.CapsuleGeometry(0.0048, 0.012, 6, 8));
  const bigToeGeo = trackGeo(new THREE.CapsuleGeometry(0.0072, 0.015, 6, 10));
  const toeNailGeo = trackGeo(new THREE.SphereGeometry(0.0045, 8, 8));
  const payalRingGeo = trackGeo(new THREE.TorusGeometry(0.0345, 0.0024, 8, 24));
  const payalBeadGeo = trackGeo(new THREE.SphereGeometry(0.0024, 8, 8));
  const sandalStrapGeo = trackGeo(new THREE.TorusGeometry(0.029, 0.0024, 8, 22));

  const payalGroups: THREE.Group[] = [];
  const bareFootGroups: THREE.Group[] = [];
  const rosesBootGroups: THREE.Group[] = [];

  const bootShaftGeo = trackGeo(new THREE.CylinderGeometry(0.036, 0.033, 0.095, 22));
  const bootFootGeo = trackGeo(new THREE.CapsuleGeometry(0.027, 0.068, 8, 16));
  const bootSoleGeo = trackGeo(new THREE.CylinderGeometry(0.035, 0.037, 0.011, 22));
  const bootHeelGeo = trackGeo(new THREE.CylinderGeometry(0.017, 0.015, 0.018, 14));

  ([-1, 1] as const).forEach((side) => {
    const legRoot = new THREE.Group();
    legRoot.position.set(side * 0.078, 0, 0);
    legRoot.rotation.y = side * 0.07; // graceful natural turnout
    legRoot.rotation.z = side * -0.01;

    const legMesh = new THREE.Mesh(fullLegGeo, stockingMat);
    legMesh.castShadow = true;
    legMesh.receiveShadow = true;
    legRoot.add(legMesh);

    // Silver Payal (Anklet with tiny ghungroo beads)
    const payalGroup = new THREE.Group();
    const payal = new THREE.Mesh(payalRingGeo, oxidizedSilverMat);
    payal.rotation.x = Math.PI / 2 + 0.08;
    payal.position.set(0, 0.068, 0);
    payalGroup.add(payal);

    for (let b = 0; b < 7; b++) {
      const ang = -0.8 + (b / 6) * 1.6;
      const bead = new THREE.Mesh(payalBeadGeo, oxidizedSilverMat);
      bead.position.set(Math.sin(ang) * 0.036, 0.063, Math.cos(ang) * 0.036);
      payalGroup.add(bead);
    }
    legRoot.add(payalGroup);
    payalGroups.push(payalGroup);

    // Realistic Sculpted Bare Foot + 5 Toes on Delicate Strappy Metallic Sandal
    const footGroup = new THREE.Group();

    // Delicate silver sandal sole & low block heel planted at Y = 0
    const sole = new THREE.Mesh(sandalSoleGeo, sandalMat);
    sole.position.set(0, 0.007, 0.044);
    sole.scale.set(0.92, 1, 2.25);
    sole.castShadow = true;
    footGroup.add(sole);

    const lowHeel = new THREE.Mesh(sandalHeelGeo, sandalMat);
    lowHeel.position.set(0, 0.007, -0.012);
    footGroup.add(lowHeel);

    // Anatomical bare heel & ankle transition
    const heelBall = new THREE.Mesh(heelSphereGeo, skinMat);
    heelBall.position.set(0, 0.030, -0.002);
    heelBall.scale.set(0.88, 0.92, 1.05);
    footGroup.add(heelBall);

    // Sculpted arched instep
    const instep = new THREE.Mesh(instepGeo, skinMat);
    instep.position.set(0, 0.025, 0.040);
    instep.rotation.x = Math.PI / 2 + 0.19;
    instep.scale.set(1.06, 1.0, 0.64);
    instep.castShadow = true;
    footGroup.add(instep);

    // Forefoot ball (metatarsal pad)
    const forefoot = new THREE.Mesh(forefootGeo, skinMat);
    forefoot.position.set(0, 0.018, 0.072);
    forefoot.scale.set(1.02, 0.45, 0.85);
    footGroup.add(forefoot);

    // Delicate silver sandal instep strap across forefoot
    const frontStrap = new THREE.Mesh(sandalStrapGeo, oxidizedSilverMat);
    frontStrap.rotation.x = Math.PI / 2 - 0.15;
    frontStrap.position.set(0, 0.020, 0.068);
    frontStrap.scale.set(1.06, 0.82, 1);
    footGroup.add(frontStrap);

    // 5 Individual Sculpted Toes (big toe toward inner medial side = -side!)
    for (let t = 0; t < 5; t++) {
      const isBig = t === 0;
      // Inner big toe sits at -side * 0.017, pinky at +side * 0.020
      const toeX = (-side) * (0.017 - t * 0.0092);
      const toeZ = 0.094 - t * 0.0036;
      const toeMesh = new THREE.Mesh(isBig ? bigToeGeo : toeSegGeo, skinMat);
      toeMesh.position.set(toeX, 0.016, toeZ);
      toeMesh.rotation.x = Math.PI / 2 + 0.08;
      toeMesh.scale.set(1, 1 - t * 0.10, 0.86);
      footGroup.add(toeMesh);

      const nail = new THREE.Mesh(toeNailGeo, nailMat);
      nail.position.set(toeX, 0.0205, toeZ + (isBig ? 0.008 : 0.0055));
      nail.scale.set(isBig ? 1.15 : 0.72, 0.35, 0.95);
      footGroup.add(nail);
    }

    legRoot.add(footGroup);
    bareFootGroups.push(footGroup);

    // Sleek Black Ankle Boot for Roses Look
    const bootGroup = new THREE.Group();
    bootGroup.visible = false;

    const bootShaft = new THREE.Mesh(bootShaftGeo, roseBootMat);
    bootShaft.position.set(0, 0.064, -0.002);
    bootShaft.castShadow = true;
    bootGroup.add(bootShaft);

    const bootFoot = new THREE.Mesh(bootFootGeo, roseBootMat);
    bootFoot.position.set(0, 0.026, 0.044);
    bootFoot.rotation.x = Math.PI / 2 + 0.12;
    bootFoot.scale.set(1.04, 1.05, 0.74);
    bootFoot.castShadow = true;
    bootGroup.add(bootFoot);

    const bootSole = new THREE.Mesh(bootSoleGeo, roseBootMat);
    bootSole.position.set(0, 0.006, 0.045);
    bootSole.scale.set(0.95, 1, 2.35);
    bootGroup.add(bootSole);

    const bootHeel = new THREE.Mesh(bootHeelGeo, roseBootMat);
    bootHeel.position.set(0, 0.009, -0.014);
    bootGroup.add(bootHeel);

    legRoot.add(bootGroup);
    rosesBootGroups.push(bootGroup);

    lowerBodyGroup.add(legRoot);
  });

  // Natural Pelvis Base
  const pelvisGeo = trackGeo(new THREE.SphereGeometry(0.125, 26, 20));
  const pelvis = new THREE.Mesh(pelvisGeo, stockingMat);
  pelvis.position.set(0, 0.83, 0);
  pelvis.scale.set(1.16, 0.72, 0.80);
  lowerBodyGroup.add(pelvis);

  // =========================================================================
  // REAL DRAPED INDIAN SILK SAREE LOWER WRAP + FRONT PLEATS + KAMARBANDH
  // =========================================================================
  const sareeLowerGroup = new THREE.Group();
  const sareeSkirtGeo = trackGeo(createPleatedSareeSkirtGeometry());
  const sareeSkirtMesh = new THREE.Mesh(sareeSkirtGeo, sareeSilkMat);
  sareeSkirtMesh.scale.set(1.14, 1, 0.78);
  sareeSkirtMesh.castShadow = true;
  sareeSkirtMesh.receiveShadow = true;
  sareeLowerGroup.add(sareeSkirtMesh);

  // 6 Distinct Overlapping 3D Front Center Pleats (Patli)
  for (let p = -2; p <= 3; p++) {
    const px = (p - 0.5) * 0.0155;
    const pleatPoints = [
      new THREE.Vector3(px * 0.85, 0.90, 0.104),
      new THREE.Vector3(px * 0.95, 0.68, 0.130),
      new THREE.Vector3(px * 1.05, 0.38, 0.136),
      new THREE.Vector3(px * 1.12, 0.082, 0.142),
    ];
    const pleatGeo = trackGeo(createTaperedStrandGeometry(pleatPoints, 0.012, 0.016, 24, 8));
    const pleatMesh = new THREE.Mesh(pleatGeo, sareeSilkMat);
    pleatMesh.scale.set(1.35, 1, 0.48);
    pleatMesh.castShadow = true;
    sareeLowerGroup.add(pleatMesh);
  }

  // Diagonal Hip Saree Tuck Fold & Delicate Silver Kamarbandh Waist Chain
  const waistDrapeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.136, 0.84, 0.055),
    new THREE.Vector3(0.065, 0.875, 0.105),
    new THREE.Vector3(-0.025, 0.892, 0.106),
    new THREE.Vector3(-0.125, 0.898, 0.055),
    new THREE.Vector3(-0.135, 0.895, -0.045),
    new THREE.Vector3(0.0, 0.892, -0.098),
    new THREE.Vector3(0.136, 0.875, -0.035),
    new THREE.Vector3(0.136, 0.84, 0.055),
  ]);
  const waistDrapeMesh = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(waistDrapeCurve, 44, 0.013, 10, true)),
    sareeSilkMat
  );
  sareeLowerGroup.add(waistDrapeMesh);

  const kamarbandhMesh = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.122, 0.0032, 8, 40)),
    oxidizedSilverMat
  );
  kamarbandhMesh.rotation.x = Math.PI / 2 - 0.06;
  kamarbandhMesh.position.set(0, 0.905, 0.005);
  kamarbandhMesh.scale.set(1.12, 0.80, 1);
  sareeLowerGroup.add(kamarbandhMesh);

  lowerBodyGroup.add(sareeLowerGroup);

  // Casual skirt alternative (visible in Studio / Girlfriend modes)
  const casualSkirtProfile = [
    new THREE.Vector2(0.20, 0.56),
    new THREE.Vector2(0.215, 0.57),
    new THREE.Vector2(0.185, 0.67),
    new THREE.Vector2(0.155, 0.78),
    new THREE.Vector2(0.126, 0.90),
    new THREE.Vector2(0, 0.90),
  ];
  const casualLowerSkirt = new THREE.Mesh(
    trackGeo(new THREE.LatheGeometry(casualSkirtProfile, 36)),
    skirtMat
  );
  casualLowerSkirt.scale.set(1.12, 1, 0.76);
  casualLowerSkirt.castShadow = true;
  casualLowerSkirt.receiveShadow = true;
  casualLowerSkirt.visible = false;
  lowerBodyGroup.add(casualLowerSkirt);

  // High-Waisted Belted Charcoal Trousers + Draped Cream Coat Tails (Roses Look)
  const rosesPantsGroup = new THREE.Group();
  rosesPantsGroup.visible = false;

  const trouserHipProfile = [
    new THREE.Vector2(0.142, 0.71),
    new THREE.Vector2(0.148, 0.81),
    new THREE.Vector2(0.130, 0.90),
    new THREE.Vector2(0.123, 0.94),
    new THREE.Vector2(0, 0.94),
  ];
  const trouserHipMesh = new THREE.Mesh(
    trackGeo(new THREE.LatheGeometry(trouserHipProfile, 36)),
    rosesPantsMat
  );
  trouserHipMesh.scale.set(1.13, 1, 0.76);
  trouserHipMesh.castShadow = true;
  trouserHipMesh.receiveShadow = true;
  rosesPantsGroup.add(trouserHipMesh);

  // Sleek Waistband Trim + Vertical Fly Placket + Metallic Silver Buttons
  const trouserWaistband = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.123, 0.0085, 10, 36)),
    rosesPantsMat
  );
  trouserWaistband.rotation.x = Math.PI / 2;
  trouserWaistband.position.set(0, 0.935, 0);
  trouserWaistband.scale.set(1.13, 0.76, 1);
  rosesPantsGroup.add(trouserWaistband);

  const flyPlacket = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.026, 0.145, 0.012)),
    rosesPantsMat
  );
  flyPlacket.position.set(-0.008, 0.855, 0.098);
  flyPlacket.rotation.x = -0.14;
  rosesPantsGroup.add(flyPlacket);

  const trouserBtnGeo = trackGeo(new THREE.CylinderGeometry(0.0068, 0.0068, 0.006, 16));
  [0.905, 0.848].forEach((btnY, idx) => {
    const btn = new THREE.Mesh(trouserBtnGeo, brushedSteelMat);
    btn.rotation.x = Math.PI / 2 - 0.14;
    btn.position.set(-0.012, btnY, idx === 0 ? 0.100 : 0.109);
    rosesPantsGroup.add(btn);
  });

  // Lower Draped Cream Coat Tails (open front slit leaving dark trousers visible)
  const coatLowerProfile = [
    new THREE.Vector2(0.210, 0.43),
    new THREE.Vector2(0.194, 0.58),
    new THREE.Vector2(0.174, 0.74),
    new THREE.Vector2(0.156, 0.90),
  ];
  const coatLowerGeo = trackGeo(
    new THREE.LatheGeometry(coatLowerProfile, 40, 0.56, Math.PI * 2 - 1.12)
  );
  const coatLowerMesh = new THREE.Mesh(coatLowerGeo, rosesCoatMat);
  coatLowerMesh.scale.set(1.17, 1, 0.80);
  coatLowerMesh.castShadow = true;
  coatLowerMesh.receiveShadow = true;
  rosesPantsGroup.add(coatLowerMesh);

  lowerBodyGroup.add(rosesPantsGroup);

  // =========================================================================
  // UPPER REAL HUMAN BODY (Waist Y = 0.98):
  // Bare Midriff (Skin) -> Fitted Zari Saree Blouse -> Draped Saree Pallu ->
  // Bare Arms + Articulated Multi-Jointed Hands -> Neck -> Proportional Head
  // =========================================================================
  const bodyGroup = new THREE.Group();
  bodyGroup.position.y = 0.98;
  root.add(bodyGroup);

  // Lower Torso / Midriff (Skin in Saree mode, matching top in Casual modes)
  const midriffProfile = [
    new THREE.Vector2(0, -0.02),
    new THREE.Vector2(0.118, 0.0),
    new THREE.Vector2(0.112, 0.07), // natural slim waist
    new THREE.Vector2(0.126, 0.16), // lower ribcage
    new THREE.Vector2(0.136, 0.215), // meets saree blouse hem
    new THREE.Vector2(0, 0.215),
  ];
  const midriffMesh = new THREE.Mesh(
    trackGeo(new THREE.LatheGeometry(midriffProfile, 40, Math.PI, Math.PI * 2)),
    midriffMat
  );
  midriffMesh.scale.set(1.11, 1, 0.72);
  midriffMesh.castShadow = true;
  midriffMesh.receiveShadow = true;
  bodyGroup.add(midriffMesh);

  // Fitted Saree Blouse / Upper Torso (y = 0.205 .. 0.47)
  const blouseProfile = [
    new THREE.Vector2(0, 0.205),
    new THREE.Vector2(0.137, 0.205), // blouse hem above midriff
    new THREE.Vector2(0.151, 0.28), // natural bust contour
    new THREE.Vector2(0.145, 0.37), // upper chest
    new THREE.Vector2(0.112, 0.44), // collarbone / sleeveless shoulder edge
    new THREE.Vector2(0.060, 0.47),
    new THREE.Vector2(0, 0.47),
  ];
  const torso = new THREE.Mesh(
    trackGeo(new THREE.LatheGeometry(blouseProfile, 44, Math.PI, Math.PI * 2)),
    torsoMat
  );
  torso.scale.set(1.12, 1, 0.72);
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyGroup.add(torso);

  // Zari hem band at bottom of blouse
  const blouseHemTrim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.138, 0.0055, 10, 40)),
    zariTrimMat
  );
  blouseHemTrim.rotation.x = Math.PI / 2;
  blouseHemTrim.position.set(0, 0.208, 0);
  blouseHemTrim.scale.set(1.12, 0.72, 1);
  bodyGroup.add(blouseHemTrim);

  // Natural Upper Chest / Collarbone Skin Opening
  const chestSkinGeo = trackGeo(
    new THREE.SphereGeometry(0.092, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.65)
  );
  const chestSkin = new THREE.Mesh(chestSkinGeo, skinMat);
  chestSkin.position.set(0, 0.415, 0.028);
  chestSkin.scale.set(1.06, 0.75, 0.85);
  bodyGroup.add(chestSkin);

  // Saree Blouse Zari Neckline Trim
  const blouseCollarTrim = new THREE.Group();
  const collarCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.072, 0.442, 0.048),
    new THREE.Vector3(-0.052, 0.388, 0.095),
    new THREE.Vector3(0, 0.355, 0.109),
    new THREE.Vector3(0.052, 0.388, 0.095),
    new THREE.Vector3(0.072, 0.442, 0.048),
  ]);
  blouseCollarTrim.add(
    new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(collarCurve, 28, 0.007, 8, false)),
      zariTrimMat
    )
  );
  bodyGroup.add(blouseCollarTrim);

  // Sweeping Draped Saree Pallu Across Chest & Over Left Shoulder
  const sareePalluGroup = new THREE.Group();
  const palluMesh = new THREE.Mesh(
    trackGeo(createSareePalluGeometry()),
    sareePalluMat
  );
  palluMesh.castShadow = true;
  palluMesh.receiveShadow = true;
  sareePalluGroup.add(palluMesh);

  // Ornate Zari Shoulder Brooch Pin securing the pallu at left shoulder
  const sareePin = new THREE.Mesh(
    trackGeo(new THREE.OctahedronGeometry(0.011, 0)),
    oxidizedSilverMat
  );
  sareePin.position.set(-0.118, 0.442, 0.052);
  sareePin.scale.set(1, 1.2, 0.4);
  sareePalluGroup.add(sareePin);
  bodyGroup.add(sareePalluGroup);

  // Studio & Girlfriend collar alternatives
  const studioCollarGeo = trackGeo(new THREE.TorusGeometry(0.078, 0.014, 12, 32));
  const studioCollar = new THREE.Mesh(studioCollarGeo, torsoMat);
  studioCollar.rotation.x = Math.PI / 2 + 0.14;
  studioCollar.position.set(0, 0.465, 0.012);
  studioCollar.scale.set(1.05, 0.85, 1);
  studioCollar.visible = false;
  bodyGroup.add(studioCollar);

  const sweaterCollar = new THREE.Group();
  sweaterCollar.visible = false;
  const knitCollarMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf4ebe2,
      roughness: 0.85,
    })
  );
  const knitCollarMesh = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.085, 0.022, 16, 36)),
    knitCollarMat
  );
  knitCollarMesh.rotation.x = Math.PI / 2 + 0.12;
  knitCollarMesh.position.set(0, 0.465, 0.012);
  knitCollarMesh.scale.set(1.06, 0.88, 1.12);
  sweaterCollar.add(knitCollarMesh);
  sweaterCollar.add(
    (() => {
      const k = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.016, 12, 10)),
        coralAccentMat
      );
      k.position.set(0, 0.405, 0.118);
      return k;
    })()
  );
  bodyGroup.add(sweaterCollar);

  // Ribbed Brown Turtleneck High Collar + Open Draped Cream Trench Coat + Lapels (Roses Look)
  const rosesCoatGroup = new THREE.Group();
  rosesCoatGroup.visible = false;

  const turtleneckMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: rosesTurtleneckTexture,
      roughness: 0.78,
      metalness: 0.02,
      sheen: 0.3,
      sheenColor: new THREE.Color(0x9a7566),
      sheenRoughness: 0.7,
    })
  );

  // Ribbed Turtleneck Upper Chest Cover & Tall Neck Collar
  const turtleneckChest = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.095, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.65)),
    turtleneckMat
  );
  turtleneckChest.position.set(0, 0.422, 0.025);
  turtleneckChest.scale.set(1.09, 0.79, 0.89);
  rosesCoatGroup.add(turtleneckChest);

  const turtleneckCollarProfile = [
    new THREE.Vector2(0.068, 0.445),
    new THREE.Vector2(0.056, 0.478),
    new THREE.Vector2(0.052, 0.515),
    new THREE.Vector2(0.054, 0.534),
    new THREE.Vector2(0.044, 0.534),
  ];
  const turtleneckCollar = new THREE.Mesh(
    trackGeo(new THREE.LatheGeometry(turtleneckCollarProfile, 30)),
    turtleneckMat
  );
  turtleneckCollar.position.set(0, 0, 0.006);
  turtleneckCollar.castShadow = true;
  rosesCoatGroup.add(turtleneckCollar);

  // Draped Cream Coat Upper Body Shell (open down the front V to showcase turtleneck & trousers)
  const coatUpperProfile = [
    new THREE.Vector2(0.156, 0.0),
    new THREE.Vector2(0.150, 0.08),
    new THREE.Vector2(0.164, 0.19),
    new THREE.Vector2(0.178, 0.29),
    new THREE.Vector2(0.172, 0.39),
    new THREE.Vector2(0.132, 0.455),
    new THREE.Vector2(0.088, 0.475),
  ];
  const coatUpperGeo = trackGeo(
    new THREE.LatheGeometry(coatUpperProfile, 42, 0.52, Math.PI * 2 - 1.04)
  );
  const coatUpperMesh = new THREE.Mesh(coatUpperGeo, rosesCoatMat);
  coatUpperMesh.scale.set(1.16, 1, 0.78);
  coatUpperMesh.castShadow = true;
  coatUpperMesh.receiveShadow = true;
  rosesCoatGroup.add(coatUpperMesh);

  // Tailored Wide Cream Trench Lapels (left & right)
  const lapelShape = new THREE.Shape();
  lapelShape.moveTo(0, 0);
  lapelShape.lineTo(0.064, -0.026);
  lapelShape.lineTo(0.044, -0.185);
  lapelShape.lineTo(0.022, -0.445);
  lapelShape.lineTo(-0.010, -0.455);
  lapelShape.lineTo(-0.012, -0.160);
  lapelShape.closePath();

  const lapelGeo = trackGeo(
    new THREE.ExtrudeGeometry(lapelShape, {
      depth: 0.011,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.003,
      bevelSegments: 2,
    })
  );

  ([-1, 1] as const).forEach((side) => {
    const lapel = new THREE.Mesh(lapelGeo, rosesCoatMat);
    lapel.position.set(side * 0.084, 0.455, 0.066);
    lapel.scale.set(side, 1, 1);
    lapel.rotation.y = side * -0.44;
    lapel.rotation.x = 0.09;
    lapel.rotation.z = side * -0.05;
    lapel.castShadow = true;
    rosesCoatGroup.add(lapel);
  });

  // Soft Cream Coat Collar Wrap Behind Neck
  const coatCollarCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.086, 0.455, 0.045),
    new THREE.Vector3(-0.096, 0.472, -0.022),
    new THREE.Vector3(0, 0.484, -0.066),
    new THREE.Vector3(0.096, 0.472, -0.022),
    new THREE.Vector3(0.086, 0.455, 0.045),
  ]);
  const coatCollarMesh = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(coatCollarCurve, 28, 0.018, 10, false)),
    rosesCoatMat
  );
  coatCollarMesh.castShadow = true;
  rosesCoatGroup.add(coatCollarMesh);

  bodyGroup.add(rosesCoatGroup);

  // =========================================================================
  // ARTICULATED REAL HUMAN ARMS, WRISTS, BANGLES & TWO-JOINT SCULPTED HANDS
  // =========================================================================
  const upperArmProfile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.042, 0.0),
    new THREE.Vector2(0.038, -0.09),
    new THREE.Vector2(0.035, -0.17),
    new THREE.Vector2(0.031, -0.24),
    new THREE.Vector2(0, -0.24),
  ];
  const upperArmGeo = trackGeo(new THREE.LatheGeometry(upperArmProfile, 22));
  const shoulderCapGeo = trackGeo(new THREE.SphereGeometry(0.042, 18, 14));

  const forearmProfile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.031, 0.0),
    new THREE.Vector2(0.033, -0.06),
    new THREE.Vector2(0.026, -0.15),
    new THREE.Vector2(0.021, -0.22), // slim feminine wrist
    new THREE.Vector2(0, -0.22),
  ];
  const forearmGeo = trackGeo(new THREE.LatheGeometry(forearmProfile, 22));
  const coatForearmProfile = [
    new THREE.Vector2(0, 0.01),
    new THREE.Vector2(0.041, 0.005),
    new THREE.Vector2(0.044, -0.07),
    new THREE.Vector2(0.039, -0.155),
    new THREE.Vector2(0.045, -0.175), // folded coat cuff flare
    new THREE.Vector2(0.043, -0.188),
    new THREE.Vector2(0, -0.188),
  ];
  const coatForearmGeo = trackGeo(new THREE.LatheGeometry(coatForearmProfile, 22));
  const coatCuffTrimGeo = trackGeo(new THREE.TorusGeometry(0.043, 0.0055, 8, 22));
  const bangleGeo = trackGeo(new THREE.TorusGeometry(0.0255, 0.0026, 8, 24));

  // Realistic multi-part anatomical hand geometries (beveled palm + 3-phalanx fingers + knuckles + nails + ring)
  const palmGeo = trackGeo(createHandPalmGeometry());
  const wristJointGeo = trackGeo(new THREE.SphereGeometry(0.0155, 14, 12));
  const thenarPadGeo = trackGeo(new THREE.SphereGeometry(0.0115, 14, 12));
  const hypothenarPadGeo = trackGeo(new THREE.SphereGeometry(0.0095, 12, 10));
  const dorsalArchGeo = trackGeo(new THREE.SphereGeometry(0.016, 14, 10));
  const knuckleGeo = trackGeo(new THREE.SphereGeometry(0.0044, 10, 8));
  const pipJointGeo = trackGeo(new THREE.SphereGeometry(0.0038, 10, 8));
  const phalanxProxGeo = trackGeo(new THREE.CapsuleGeometry(0.0039, 0.0115, 6, 10));
  const phalanxMidGeo = trackGeo(new THREE.CapsuleGeometry(0.0035, 0.0090, 6, 10));
  const phalanxDistGeo = trackGeo(new THREE.CapsuleGeometry(0.0031, 0.0075, 6, 10));
  const thumbProxGeo = trackGeo(new THREE.CapsuleGeometry(0.0046, 0.0115, 6, 10));
  const thumbDistGeo = trackGeo(new THREE.CapsuleGeometry(0.0039, 0.0095, 6, 10));
  const fingerNailGeo = trackGeo(new THREE.SphereGeometry(0.0031, 10, 8));
  const fingerRingGeo = trackGeo(new THREE.TorusGeometry(0.0044, 0.0009, 8, 18));

  const buildHumanArm = (side: -1 | 1) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.172, 0.415, -0.006);
    armPivot.rotation.z = side * 0.10;

    const shoulder = new THREE.Mesh(shoulderCapGeo, sleeveMat);
    shoulder.castShadow = true;
    armPivot.add(shoulder);

    const upperArm = new THREE.Mesh(upperArmGeo, sleeveMat);
    upperArm.castShadow = true;
    armPivot.add(upperArm);

    const forearmPivot = new THREE.Group();
    forearmPivot.position.set(0, -0.235, 0);
    forearmPivot.rotation.x = -0.22;

    const forearm = new THREE.Mesh(forearmGeo, skinMat);
    forearm.castShadow = true;
    forearmPivot.add(forearm);

    // Cream Coat Forearm Sleeve + Folded Cuff (visible in Roses look)
    const coatForearmGroup = new THREE.Group();
    coatForearmGroup.visible = false;
    const coatForearmMesh = new THREE.Mesh(coatForearmGeo, rosesCoatMat);
    coatForearmMesh.castShadow = true;
    coatForearmGroup.add(coatForearmMesh);

    const coatCuffRim = new THREE.Mesh(coatCuffTrimGeo, rosesCoatMat);
    coatCuffRim.rotation.x = Math.PI / 2;
    coatCuffRim.position.set(0, -0.176, 0);
    coatForearmGroup.add(coatCuffRim);
    forearmPivot.add(coatForearmGroup);

    // Stacked Oxidized Silver Bangles (Choodiyan)
    const banglesGroup = new THREE.Group();
    for (let b = 0; b < 7; b++) {
      const bangle = new THREE.Mesh(bangleGeo, oxidizedSilverMat);
      bangle.rotation.x = Math.PI / 2;
      bangle.position.set(0, -0.168 - b * 0.0065, 0);
      banglesGroup.add(bangle);
    }
    forearmPivot.add(banglesGroup);

    // Sculpted Anatomical Real Human Hand (Beveled Palm + Knuckles + 3-Phalanx Fingers + Nails)
    const handGroup = new THREE.Group();
    handGroup.position.set(0, -0.222, 0.004);
    // Natural slight inward supination so fingers & palm look graceful
    handGroup.rotation.y = side * -0.24;

    const wristJoint = new THREE.Mesh(wristJointGeo, skinMat);
    wristJoint.scale.set(1.02, 0.65, 0.72);
    handGroup.add(wristJoint);

    const palm = new THREE.Mesh(palmGeo, skinMat);
    palm.scale.set(side, 1, 1);
    palm.castShadow = true;
    handGroup.add(palm);

    // Subtle dorsal back-of-hand fullness
    const dorsalArch = new THREE.Mesh(dorsalArchGeo, skinMat);
    dorsalArch.position.set(0, -0.018, -0.0025);
    dorsalArch.scale.set(1.12, 1.0, 0.36);
    handGroup.add(dorsalArch);

    // Soft thumb muscle pad (thenar eminence) & pinky heel pad (hypothenar)
    const thenar = new THREE.Mesh(thenarPadGeo, skinMat);
    thenar.position.set(-side * 0.011, -0.013, 0.0042);
    thenar.scale.set(0.85, 1.15, 0.68);
    handGroup.add(thenar);

    const hypothenar = new THREE.Mesh(hypothenarPadGeo, skinMat);
    hypothenar.position.set(side * 0.012, -0.016, 0.0032);
    hypothenar.scale.set(0.68, 1.25, 0.64);
    handGroup.add(hypothenar);

    // 2-Segment Opposable Thumb with Nail
    const thumbPivot = new THREE.Group();
    thumbPivot.position.set(-side * 0.0175, -0.009, 0.0068);
    thumbPivot.rotation.z = side * 0.46;
    thumbPivot.rotation.x = -0.18;
    thumbPivot.userData.baseCurlZ = thumbPivot.rotation.z;
    thumbPivot.userData.baseCurlX = thumbPivot.rotation.x;

    const thumbProx = new THREE.Mesh(thumbProxGeo, skinMat);
    thumbProx.position.set(0, -0.008, 0);
    thumbPivot.add(thumbProx);

    const thumbJoint = new THREE.Mesh(pipJointGeo, skinMat);
    thumbJoint.position.set(0, -0.0155, 0);
    thumbPivot.add(thumbJoint);

    const thumbDistPivot = new THREE.Group();
    thumbDistPivot.position.set(0, -0.0155, 0);
    thumbDistPivot.rotation.z = side * -0.22;
    thumbDistPivot.rotation.x = -0.18;

    const thumbDist = new THREE.Mesh(thumbDistGeo, skinMat);
    thumbDist.position.set(0, -0.007, 0);
    thumbDistPivot.add(thumbDist);

    const thumbNail = new THREE.Mesh(fingerNailGeo, nailMat);
    thumbNail.position.set(-side * 0.0018, -0.0115, -0.0024);
    thumbNail.scale.set(0.92, 1.22, 0.42);
    thumbDistPivot.add(thumbNail);

    thumbPivot.add(thumbDistPivot);
    handGroup.add(thumbPivot);

    // 4 Tapered 3-Phalanx Fingers with Knuckles, Natural Inward Curl, Ring & Nails
    const fingerSpecs = [
      { name: "index", x: -side * 0.0138, y: -0.036, len: 0.98, splay: -side * 0.035, curl: 0.18, thick: 0.96 },
      { name: "middle", x: -side * 0.0046, y: -0.0375, len: 1.09, splay: 0, curl: 0.24, thick: 1.0 },
      { name: "ring", x: side * 0.0046, y: -0.0365, len: 1.00, splay: side * 0.025, curl: 0.30, thick: 0.95 },
      { name: "pinky", x: side * 0.0132, y: -0.034, len: 0.78, splay: side * 0.065, curl: 0.36, thick: 0.84 },
    ];

    const fingerClusters: THREE.Group[] = [];

    fingerSpecs.forEach((spec) => {
      // MCP Knuckle + Proximal Phalanx (negative rotation.x curls inward toward palm)
      const fBase = new THREE.Group();
      fBase.position.set(spec.x, spec.y, 0.0008);
      fBase.rotation.x = -spec.curl * 0.48;
      fBase.rotation.z = spec.splay;
      fBase.userData.baseCurl = fBase.rotation.x;
      fingerClusters.push(fBase);

      const knuckle = new THREE.Mesh(knuckleGeo, skinMat);
      knuckle.scale.setScalar(spec.thick);
      fBase.add(knuckle);

      const prox = new THREE.Mesh(phalanxProxGeo, skinMat);
      prox.position.set(0, -0.0095 * spec.len, 0);
      prox.scale.set(spec.thick, spec.len, spec.thick * 0.94);
      prox.castShadow = true;
      fBase.add(prox);

      if (spec.name === "ring") {
        const ring = new THREE.Mesh(fingerRingGeo, oxidizedSilverMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.set(0, -0.0125 * spec.len, 0);
        fBase.add(ring);
      }

      // PIP Joint + Middle Phalanx
      const fMidPivot = new THREE.Group();
      fMidPivot.position.set(0, -0.0185 * spec.len, 0);
      fMidPivot.rotation.x = -spec.curl * 0.72;
      fMidPivot.userData.baseCurl = fMidPivot.rotation.x;
      fingerClusters.push(fMidPivot);

      const pipJoint = new THREE.Mesh(pipJointGeo, skinMat);
      pipJoint.scale.setScalar(spec.thick * 0.96);
      fMidPivot.add(pipJoint);

      const mid = new THREE.Mesh(phalanxMidGeo, skinMat);
      mid.position.set(0, -0.0072 * spec.len, 0);
      mid.scale.set(spec.thick * 0.92, spec.len, spec.thick * 0.88);
      mid.castShadow = true;
      fMidPivot.add(mid);

      // DIP Joint + Distal Tip + Glossy Oval Nail
      const fTipPivot = new THREE.Group();
      fTipPivot.position.set(0, -0.014 * spec.len, 0);
      fTipPivot.rotation.x = -spec.curl * 0.62;
      fTipPivot.userData.baseCurl = fTipPivot.rotation.x;
      fingerClusters.push(fTipPivot);

      const dist = new THREE.Mesh(phalanxDistGeo, skinMat);
      dist.position.set(0, -0.0058 * spec.len, 0);
      dist.scale.set(spec.thick * 0.86, spec.len, spec.thick * 0.82);
      fTipPivot.add(dist);

      const nail = new THREE.Mesh(fingerNailGeo, nailMat);
      nail.position.set(0, -0.0095 * spec.len, -0.0024 * spec.thick);
      nail.scale.set(0.84 * spec.thick, 1.18, 0.36);
      fTipPivot.add(nail);

      fMidPivot.add(fTipPivot);
      fBase.add(fMidPivot);
      handGroup.add(fBase);
    });

    forearmPivot.add(handGroup);
    armPivot.add(forearmPivot);
    bodyGroup.add(armPivot);
    return { armPivot, forearmPivot, handGroup, banglesGroup, coatForearmGroup, fingerClusters, thumbPivot };
  };

  const leftArmRig = buildHumanArm(-1);
  const rightArmRig = buildHumanArm(1);
  const rosesForearmSleeves = [leftArmRig.coatForearmGroup, rightArmRig.coatForearmGroup];

  // Bouquet of 4 Blooming Red Roses Held Naturally in Left Hand (viewer's left side)
  const rosesBouquetGroup = new THREE.Group();
  rosesBouquetGroup.visible = false;
  rosesBouquetGroup.position.set(0.004, -0.018, 0.014);
  rosesBouquetGroup.rotation.set(0.06, 0, -0.08);

  const petalBaseGeo = trackGeo(
    new THREE.SphereGeometry(0.016, 12, 10, 0, Math.PI * 0.92, 0.18, Math.PI * 0.72)
  );
  const calyxConeGeo = trackGeo(new THREE.ConeGeometry(0.012, 0.018, 8));
  const sepalGeo = trackGeo(new THREE.ConeGeometry(0.0038, 0.016, 5));

  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.quadraticCurveTo(0.015, 0.014, 0.004, 0.036);
  leafShape.lineTo(0, 0.044);
  leafShape.lineTo(-0.004, 0.036);
  leafShape.quadraticCurveTo(-0.015, 0.014, 0, 0);
  const roseLeafGeo = trackGeo(new THREE.ShapeGeometry(leafShape, 8));

  const buildRoseBloom = (bloomScale: number) => {
    const flower = new THREE.Group();
    flower.scale.setScalar(bloomScale);

    // Green floral receptacle & sepals (oriented along +Z stem top)
    const calyx = new THREE.Mesh(calyxConeGeo, roseStemMat);
    calyx.rotation.x = Math.PI / 2;
    calyx.position.z = -0.005;
    flower.add(calyx);

    for (let s = 0; s < 5; s++) {
      const ang = (s / 5) * Math.PI * 2;
      const sepal = new THREE.Mesh(sepalGeo, roseLeafMat);
      sepal.position.set(Math.cos(ang) * 0.010, Math.sin(ang) * 0.010, 0.004);
      sepal.rotation.z = ang - Math.PI / 2;
      sepal.rotation.x = 0.85;
      flower.add(sepal);
    }

    // Center tight bud core
    const centerBud = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.0085, 12, 10)),
      rosePetalMat
    );
    centerBud.position.z = 0.012;
    centerBud.scale.set(0.85, 0.85, 1.35);
    flower.add(centerBud);

    // 3 Concentric Spiral Whorls of Cupped Crimson Petals
    const rings = [
      { count: 4, radius: 0.0065, z: 0.010, tilt: 0.34, scale: 0.72 },
      { count: 5, radius: 0.0105, z: 0.008, tilt: 0.58, scale: 0.94 },
      { count: 6, radius: 0.0135, z: 0.006, tilt: 0.86, scale: 1.14 },
    ];
    rings.forEach((ring, rIdx) => {
      for (let i = 0; i < ring.count; i++) {
        const ang = (i / ring.count) * Math.PI * 2 + rIdx * 0.55;
        const pHolder = new THREE.Group();
        pHolder.rotation.z = ang;
        const petal = new THREE.Mesh(petalBaseGeo, rosePetalMat);
        petal.position.set(ring.radius, 0, ring.z);
        petal.rotation.y = Math.PI / 2 - ring.tilt;
        petal.rotation.x = Math.PI / 2;
        petal.scale.set(ring.scale, ring.scale * 1.18, ring.scale);
        petal.castShadow = true;
        pHolder.add(petal);
        flower.add(pHolder);
      }
    });

    return flower;
  };

  const stemConfigs = [
    {
      // Tall upper-left rose
      pts: [
        new THREE.Vector3(-0.004, 0.008, -0.155),
        new THREE.Vector3(-0.002, 0.003, 0.0),
        new THREE.Vector3(-0.024, -0.008, 0.165),
        new THREE.Vector3(-0.048, -0.022, 0.325),
      ],
      bloomScale: 1.15,
      tiltX: 0.25,
      tiltY: 0.18,
    },
    {
      // Tall upper-center-right rose
      pts: [
        new THREE.Vector3(0.002, 0.010, -0.150),
        new THREE.Vector3(0.003, 0.004, 0.0),
        new THREE.Vector3(0.014, -0.012, 0.175),
        new THREE.Vector3(0.028, -0.028, 0.335),
      ],
      bloomScale: 1.24,
      tiltX: 0.28,
      tiltY: -0.12,
    },
    {
      // Mid-tier red rose
      pts: [
        new THREE.Vector3(-0.002, 0.006, -0.145),
        new THREE.Vector3(-0.003, 0.001, 0.0),
        new THREE.Vector3(-0.028, -0.018, 0.135),
        new THREE.Vector3(-0.044, -0.038, 0.245),
      ],
      bloomScale: 1.05,
      tiltX: 0.42,
      tiltY: 0.26,
    },
    {
      // Lower foreground rose bud
      pts: [
        new THREE.Vector3(0.004, 0.005, -0.140),
        new THREE.Vector3(0.001, -0.001, 0.0),
        new THREE.Vector3(-0.016, -0.024, 0.105),
        new THREE.Vector3(-0.036, -0.046, 0.185),
      ],
      bloomScale: 0.94,
      tiltX: 0.48,
      tiltY: 0.34,
    },
  ];

  stemConfigs.forEach((cfg, idx) => {
    const stemCurve = new THREE.CatmullRomCurve3(cfg.pts);
    const stemMesh = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(stemCurve, 24, 0.0036, 7, false)),
      roseStemMat
    );
    stemMesh.castShadow = true;
    rosesBouquetGroup.add(stemMesh);

    const tip = cfg.pts[cfg.pts.length - 1];
    const bloom = buildRoseBloom(cfg.bloomScale);
    bloom.position.copy(tip);
    bloom.rotation.set(cfg.tiltX, cfg.tiltY, idx * 0.4);
    rosesBouquetGroup.add(bloom);

    // Add 2 botanical rose leaves along each stem above the hand
    [0.62, 0.78].forEach((tVal, lIdx) => {
      const leafPos = stemCurve.getPointAt(tVal);
      const leaf = new THREE.Mesh(roseLeafGeo, roseLeafMat);
      leaf.position.copy(leafPos);
      const dir = (idx + lIdx) % 2 === 0 ? 1 : -1;
      leaf.rotation.set(0.55, dir * 0.45, dir * -0.85);
      leaf.scale.setScalar(0.85 + lIdx * 0.12);
      leaf.castShadow = true;
      rosesBouquetGroup.add(leaf);
    });
  });

  leftArmRig.handGroup.add(rosesBouquetGroup);

  // Slender Realistic Human Neck
  const neckGeo = trackGeo(new THREE.CylinderGeometry(0.043, 0.055, 0.15, 24));
  const neck = new THREE.Mesh(neckGeo, skinMat);
  neck.position.set(0, 0.515, 0.006);
  neck.castShadow = true;
  bodyGroup.add(neck);

  // =========================================================================
  // PROPORTIONAL REAL HUMAN HEAD (World Y = 1.66)
  // =========================================================================
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.68, 0.012);
  bodyGroup.add(headGroup);

  const headGeo = trackGeo(createRealisticHeadGeometry());
  const headMesh = new THREE.Mesh(headGeo, skinMat);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headGroup.add(headMesh);

  // Small Traditional Black Bindi Centered on Forehead
  const bindi = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(0.0040, 16)),
    bindiMat
  );
  bindi.position.set(0, 0.042, 0.109);
  headGroup.add(bindi);

  // Ears & Oxidized Silver Bell Jhumka Earrings
  const earGeo = trackGeo(new THREE.SphereGeometry(0.0185, 14, 12));
  const jhumkaStudGeo = trackGeo(new THREE.SphereGeometry(0.0062, 12, 10));
  const jhumkaBellProfile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.003, 0),
    new THREE.Vector2(0.0105, -0.008),
    new THREE.Vector2(0.0145, -0.018),
    new THREE.Vector2(0.0165, -0.024),
    new THREE.Vector2(0.004, -0.023),
    new THREE.Vector2(0, -0.021),
  ];
  const jhumkaBellGeo = trackGeo(new THREE.LatheGeometry(jhumkaBellProfile, 20));
  const jhumkaBeadGeo = trackGeo(new THREE.SphereGeometry(0.0021, 8, 8));

  const buildJhumka = (side: -1 | 1) => {
    const ear = new THREE.Mesh(earGeo, skinMat);
    ear.position.set(side * 0.095, -0.010, -0.006);
    ear.scale.set(0.42, 1.18, 0.72);
    headGroup.add(ear);

    const jhumkaPivot = new THREE.Group();
    jhumkaPivot.position.set(side * 0.099, -0.024, -0.003);

    jhumkaPivot.add(new THREE.Mesh(jhumkaStudGeo, oxidizedSilverMat));

    const bell = new THREE.Mesh(jhumkaBellGeo, oxidizedSilverMat);
    bell.position.set(0, -0.007, 0);
    bell.castShadow = true;
    jhumkaPivot.add(bell);

    for (let k = 0; k < 8; k++) {
      const ang = (k / 8) * Math.PI * 2;
      const bead = new THREE.Mesh(jhumkaBeadGeo, oxidizedSilverMat);
      bead.position.set(
        Math.cos(ang) * 0.015,
        -0.033,
        Math.sin(ang) * 0.015
      );
      jhumkaPivot.add(bead);
    }

    headGroup.add(jhumkaPivot);
    return jhumkaPivot;
  };

  const leftJhumka = buildJhumka(-1);
  const rightJhumka = buildJhumka(1);

  const realLookAccessories = new THREE.Group();
  realLookAccessories.add(bindi);
  headGroup.add(realLookAccessories);

  // Soft Natural Cheek Blush
  const blushGeo = trackGeo(new THREE.CircleGeometry(0.022, 20));
  [-1, 1].forEach((side) => {
    const blush = new THREE.Mesh(blushGeo, blushMat);
    blush.position.set(side * 0.046, -0.021, 0.093);
    blush.rotation.y = side * 0.42;
    blush.rotation.x = 0.08;
    headGroup.add(blush);
  });

  // Sculpted Realistic Human Nose Bridge + Delicate Tip
  const noseBridge = new THREE.Mesh(
    trackGeo(new THREE.CapsuleGeometry(0.0046, 0.023, 6, 10)),
    skinMat
  );
  noseBridge.position.set(0, -0.008, 0.106);
  noseBridge.rotation.x = -0.18;
  headGroup.add(noseBridge);

  const noseTip = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.0068, 14, 12)),
    skinMat
  );
  noseTip.position.set(0, -0.022, 0.111);
  noseTip.scale.set(1.12, 0.80, 1.0);
  headGroup.add(noseTip);

  // Lifelike Recessed Real Human Eyes (Sclera, High-Detail Iris, Dynamic Pupil, Wet Cornea, Caruncle & Eyelids)
  const buildHumanEye = (side: -1 | 1) => {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * 0.0345, 0.009, 0.091);
    eyeGroup.rotation.y = side * 0.17;

    // 1. Anatomical recessed eyeball sclera
    const scleraGeo = trackGeo(new THREE.SphereGeometry(0.0172, 28, 22));
    const sclera = new THREE.Mesh(scleraGeo, scleraMat);
    sclera.scale.set(1.06, 0.84, 0.72);
    eyeGroup.add(sclera);

    // 2. High-detail 512x512 dark hazel-brown iris
    const irisGeo = trackGeo(new THREE.CircleGeometry(0.0096, 36));
    const iris = new THREE.Mesh(irisGeo, irisMat);
    iris.position.set(0, -0.0004, 0.0119);
    iris.scale.set(0.98, 1.0, 1);
    eyeGroup.add(iris);

    // 3. Dynamic Pupil (scales smoothly with emotional warmth / focus)
    const pupilGeo = trackGeo(new THREE.CircleGeometry(0.0036, 24));
    const pupil = new THREE.Mesh(pupilGeo, pupilMat);
    pupil.position.set(0, -0.0004, 0.0122);
    eyeGroup.add(pupil);

    // 4. Glossy Clearcoat Wet Cornea Dome catching natural highlights
    const corneaGeo = trackGeo(
      new THREE.SphereGeometry(0.0102, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.44)
    );
    const cornea = new THREE.Mesh(corneaGeo, corneaMat);
    cornea.rotation.x = Math.PI / 2;
    cornea.position.set(0, -0.0004, 0.0068);
    eyeGroup.add(cornea);

    // Crisp tear-film catchlights
    const glintMain = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(0.0024, 14)),
      eyeGlossMat
    );
    glintMain.position.set(0.0036, 0.0042, 0.0132);
    eyeGroup.add(glintMain);

    const glintSub = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(0.0012, 10)),
      eyeGlossMat
    );
    glintSub.position.set(-0.0032, -0.0031, 0.0130);
    eyeGroup.add(glintSub);

    // 5. Inner Corner Tear Duct (Medial Caruncle)
    const caruncle = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.0028, 10, 8)),
      caruncleMat
    );
    caruncle.position.set(-side * 0.0158, -0.0022, 0.0054);
    caruncle.scale.set(1.15, 0.72, 0.7);
    eyeGroup.add(caruncle);

    // 6. Tapered Upper & Lower Eyelashes + Natural Upper Eyelid Crease
    const lashCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.0185, 0.0005, 0.0055),
      new THREE.Vector3(-0.008, 0.0112, 0.0115),
      new THREE.Vector3(0.008, 0.0115, 0.0115),
      new THREE.Vector3(0.0195, 0.002, 0.0045),
    ]);
    const lash = new THREE.Mesh(
      trackGeo(createTaperedStrandGeometry(lashCurve.points, 0.0021, 0.0008, 20, 8)),
      lashMat
    );
    eyeGroup.add(lash);

    const creaseCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.017, 0.006, 0.0045),
      new THREE.Vector3(-0.006, 0.0152, 0.0095),
      new THREE.Vector3(0.007, 0.0154, 0.0095),
      new THREE.Vector3(0.018, 0.007, 0.0035),
    ]);
    const crease = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(creaseCurve, 16, 0.0007, 6, false)),
      creaseMat
    );
    eyeGroup.add(crease);

    const lowerLashCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.014, -0.0102, 0.0065),
      new THREE.Vector3(0, -0.0124, 0.0102),
      new THREE.Vector3(0.014, -0.0102, 0.0065),
    ]);
    eyeGroup.add(
      new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(lowerLashCurve, 14, 0.0008, 6, false)),
        lashMat
      )
    );

    // 7. Movable Upper & Lower Eyelids (Blinking + Duchenne Smile Squint)
    const upperLidGeo = trackGeo(
      new THREE.SphereGeometry(0.0184, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.56)
    );
    const upperLid = new THREE.Mesh(upperLidGeo, skinMat);
    upperLid.scale.set(1.08, 0.86, 0.76);
    upperLid.rotation.x = -Math.PI * 0.44;
    eyeGroup.add(upperLid);

    const lowerLidGeo = trackGeo(
      new THREE.SphereGeometry(0.0181, 22, 14, 0, Math.PI * 2, Math.PI * 0.52, Math.PI * 0.46)
    );
    const lowerLid = new THREE.Mesh(lowerLidGeo, skinMat);
    lowerLid.scale.set(1.08, 0.86, 0.75);
    lowerLid.rotation.x = Math.PI * 0.44;
    eyeGroup.add(lowerLid);

    headGroup.add(eyeGroup);
    return { eyeGroup, upperLid, lowerLid, pupil };
  };

  const leftEyeRig = buildHumanEye(-1);
  const rightEyeRig = buildHumanEye(1);

  // Expressive Natural Arched Eyebrows
  const buildBrow = (side: -1 | 1) => {
    const browCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.019, -0.001, 0),
      new THREE.Vector3(0, 0.0045, 0.004),
      new THREE.Vector3(0.019, -0.002, -0.002),
    ]);
    const browGeo = trackGeo(
      createTaperedStrandGeometry(browCurve.points, 0.0023, 0.0011, 16, 6)
    );
    const brow = new THREE.Mesh(browGeo, hairMat);
    brow.position.set(side * 0.035, 0.032, 0.098);
    brow.rotation.y = side * 0.19;
    brow.scale.x = side;
    headGroup.add(brow);
    return brow;
  };
  const leftBrow = buildBrow(-1);
  const rightBrow = buildBrow(1);

  // Natural Soft Rose Lips & Mouth Lip-Sync Assembly
  const mouthCavityGeo = trackGeo(new THREE.CircleGeometry(0.013, 20));
  const mouthCavity = new THREE.Mesh(mouthCavityGeo, mouthCavityMat);
  mouthCavity.position.set(0, -0.056, 0.099);
  mouthCavity.scale.set(1.12, 0.10, 1);
  headGroup.add(mouthCavity);

  const tongue = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(0.0085, 14)),
    tongueMat
  );
  tongue.position.set(0, -0.004, 0.001);
  mouthCavity.add(tongue);

  const upperLipCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.019, 0.002, -0.003),
    new THREE.Vector3(-0.0055, 0.0038, 0.003),
    new THREE.Vector3(0, 0.0018, 0.004),
    new THREE.Vector3(0.0055, 0.0038, 0.003),
    new THREE.Vector3(0.019, 0.002, -0.003),
  ]);
  const upperLip = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(upperLipCurve, 18, 0.0030, 8, false)),
    lipMat
  );
  upperLip.position.set(0, -0.053, 0.101);
  headGroup.add(upperLip);

  const lowerLipCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.017, 0.0028, -0.003),
    new THREE.Vector3(0, -0.0032, 0.004),
    new THREE.Vector3(0.017, 0.0028, -0.003),
  ]);
  const lowerLip = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(lowerLipCurve, 18, 0.0036, 8, false)),
    lipMat
  );
  lowerLip.position.set(0, -0.058, 0.100);
  headGroup.add(lowerLip);

  // =========================================================================
  // LONG FLOWING DARK-BROWN WAVY HAIR
  // =========================================================================
  const hairCapGeo = trackGeo(
    new THREE.SphereGeometry(0.120, 36, 28, 0, Math.PI * 2, 0, Math.PI * 0.62)
  );
  const hairCap = new THREE.Mesh(hairCapGeo, hairMat);
  hairCap.position.set(0, 0.015, -0.006);
  hairCap.rotation.x = -0.22;
  hairCap.scale.set(0.87, 1.16, 1.0);
  hairCap.castShadow = true;
  headGroup.add(hairCap);

  const haloRingGeo = trackGeo(
    new THREE.TorusGeometry(0.098, 0.005, 8, 32, Math.PI * 0.68)
  );
  const haloRing = new THREE.Mesh(haloRingGeo, hairHighlightMat);
  haloRing.position.set(0, 0.070, 0.014);
  haloRing.rotation.set(Math.PI * 0.38, 0, Math.PI * 0.16);
  headGroup.add(haloRing);

  [-1, 1].forEach((side) => {
    const partSweepGeo = trackGeo(
      createTaperedStrandGeometry(
        [
          new THREE.Vector3(side * 0.008, 0.122, 0.044),
          new THREE.Vector3(side * 0.050, 0.092, 0.086),
          new THREE.Vector3(side * 0.092, 0.030, 0.076),
          new THREE.Vector3(side * 0.106, -0.045, 0.054),
          new THREE.Vector3(side * 0.115, -0.145, 0.046),
          new THREE.Vector3(side * 0.108, -0.260, 0.060),
        ],
        0.024,
        0.0065,
        30,
        10
      )
    );
    const sweep = new THREE.Mesh(partSweepGeo, hairMat);
    sweep.castShadow = true;
    headGroup.add(sweep);
  });

  const ahogeGeo = trackGeo(
    createTaperedStrandGeometry(
      [
        new THREE.Vector3(0.01, 0.130, 0.01),
        new THREE.Vector3(0.022, 0.144, 0.018),
        new THREE.Vector3(0.038, 0.140, 0.021),
      ],
      0.0048,
      0.0010
    )
  );
  const ahoge = new THREE.Mesh(ahogeGeo, hairMat);
  headGroup.add(ahoge);

  const realHairBack = new THREE.Group();
  for (let i = -3; i <= 3; i++) {
    const xOff = i * 0.032;
    const zBack = -0.072 + Math.abs(i) * 0.010;
    const waveGeo = trackGeo(
      createTaperedStrandGeometry(
        [
          new THREE.Vector3(xOff * 0.65, 0.08, -0.064),
          new THREE.Vector3(xOff * 1.10, -0.02, zBack - 0.022),
          new THREE.Vector3(xOff * 1.24, -0.16, zBack - 0.012),
          new THREE.Vector3(xOff * 1.18, -0.32, zBack + 0.010),
          new THREE.Vector3(xOff * 1.05, -0.45, zBack + 0.022),
        ],
        0.027,
        0.0055,
        30,
        10
      )
    );
    const strand = new THREE.Mesh(waveGeo, hairMat);
    strand.castShadow = true;
    realHairBack.add(strand);
  }

  // Flowing front chest hair wave over right shoulder (leaves left saree pallu crisp!)
  const chestWaveGeo = trackGeo(
    createTaperedStrandGeometry(
      [
        new THREE.Vector3(0.094, 0.02, 0.025),
        new THREE.Vector3(0.120, -0.10, 0.042),
        new THREE.Vector3(0.112, -0.23, 0.074),
        new THREE.Vector3(0.088, -0.35, 0.092),
        new THREE.Vector3(0.072, -0.44, 0.085),
      ],
      0.022,
      0.0045,
      28,
      10
    )
  );
  const chestWave = new THREE.Mesh(chestWaveGeo, hairMat);
  chestWave.castShadow = true;
  realHairBack.add(chestWave);
  headGroup.add(realHairBack);

  // Studio & Girlfriend hair options
  const studioHairBack = new THREE.Group();
  studioHairBack.visible = false;
  [-1, 1].forEach((side) => {
    const bun = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.050, 20, 16)),
      hairMat
    );
    bun.position.set(side * 0.094, 0.102, -0.060);
    bun.castShadow = true;
    studioHairBack.add(bun);
  });
  headGroup.add(studioHairBack);

  const girlfriendHairBack = new THREE.Group();
  girlfriendHairBack.visible = false;
  for (let i = -3; i <= 3; i++) {
    const xOff = i * 0.030;
    const strand = new THREE.Mesh(
      trackGeo(
        createTaperedStrandGeometry(
          [
            new THREE.Vector3(xOff * 0.7, 0.08, -0.064),
            new THREE.Vector3(xOff * 1.14, -0.05, -0.094 + Math.abs(i) * 0.01),
            new THREE.Vector3(xOff * 1.10, -0.22, -0.080 + Math.abs(i) * 0.015),
            new THREE.Vector3(xOff * 0.96, -0.34, -0.054 + Math.abs(i) * 0.012),
          ],
          0.024,
          0.0055
        )
      ),
      hairMat
    );
    strand.castShadow = true;
    girlfriendHairBack.add(strand);
  }
  headGroup.add(girlfriendHairBack);

  // Studio Headphones
  const studioAccessories = new THREE.Group();
  studioAccessories.visible = false;
  const headbandCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.115, 0.012, -0.006),
    new THREE.Vector3(-0.102, 0.102, -0.006),
    new THREE.Vector3(0, 0.144, -0.006),
    new THREE.Vector3(0.102, 0.102, -0.006),
    new THREE.Vector3(0.115, 0.012, -0.006),
  ]);
  studioAccessories.add(
    new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(headbandCurve, 36, 0.0095, 12, false)),
      headphoneShellMat
    )
  );
  [-1, 1].forEach((side) => {
    const yoke = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.0045, 0.0045, 0.026, 10)),
      brushedSteelMat
    );
    yoke.position.set(side * 0.117, 0.002, -0.006);
    studioAccessories.add(yoke);

    const cushion = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.030, 0.010, 14, 24)),
      headphoneCushionMat
    );
    cushion.position.set(side * 0.114, -0.008, -0.006);
    cushion.rotation.y = Math.PI / 2;
    studioAccessories.add(cushion);

    const cup = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.031, 0.033, 0.017, 24)),
      headphoneShellMat
    );
    cup.position.set(side * 0.125, -0.008, -0.006);
    cup.rotation.z = Math.PI / 2;
    studioAccessories.add(cup);

    const trim = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.025, 0.0024, 8, 24)),
      coralAccentMat
    );
    trim.position.set(side * 0.135, -0.008, -0.006);
    trim.rotation.y = Math.PI / 2;
    studioAccessories.add(trim);
  });
  headGroup.add(studioAccessories);

  // Girlfriend Hairpin
  const girlfriendAccessories = new THREE.Group();
  girlfriendAccessories.visible = false;
  const clip = new THREE.Mesh(
    trackGeo(new THREE.CapsuleGeometry(0.005, 0.026, 6, 10)),
    coralAccentMat
  );
  clip.position.set(-0.076, 0.066, 0.066);
  clip.rotation.set(0.25, -0.5, 1.15);
  girlfriendAccessories.add(clip);
  headGroup.add(girlfriendAccessories);

  // Roses Look: Voluminous Flowing Long Dark Hair + Delicate Silver Hoop Earrings
  const rosesHairBack = new THREE.Group();
  rosesHairBack.visible = false;
  for (let i = -4; i <= 4; i++) {
    const xOff = i * 0.028;
    const zBack = -0.072 + Math.abs(i) * 0.008;
    const waveGeo = trackGeo(
      createTaperedStrandGeometry(
        [
          new THREE.Vector3(xOff * 0.65, 0.09, -0.062),
          new THREE.Vector3(xOff * 1.12, -0.02, zBack - 0.022),
          new THREE.Vector3(xOff * 1.30, -0.17, zBack - 0.006),
          new THREE.Vector3(xOff * 1.24, -0.34, zBack + 0.024),
          new THREE.Vector3(xOff * 1.08, -0.49, zBack + 0.032),
        ],
        0.027,
        0.0052,
        30,
        10
      )
    );
    const strand = new THREE.Mesh(waveGeo, hairMat);
    strand.castShadow = true;
    rosesHairBack.add(strand);
  }
  // Dual Front Shoulder Hair Waves framing cheeks & spilling onto cream coat lapels
  [-1, 1].forEach((side) => {
    const frontWaveGeo = trackGeo(
      createTaperedStrandGeometry(
        [
          new THREE.Vector3(side * 0.095, 0.04, 0.024),
          new THREE.Vector3(side * 0.122, -0.09, 0.048),
          new THREE.Vector3(side * 0.118, -0.23, 0.078),
          new THREE.Vector3(side * 0.094, -0.37, 0.090),
          new THREE.Vector3(side * 0.078, -0.46, 0.078),
        ],
        0.023,
        0.0045,
        28,
        10
      )
    );
    const frontWave = new THREE.Mesh(frontWaveGeo, hairMat);
    frontWave.castShadow = true;
    rosesHairBack.add(frontWave);
  });
  headGroup.add(rosesHairBack);

  const rosesAccessories = new THREE.Group();
  rosesAccessories.visible = false;
  const silverHoopGeo = trackGeo(new THREE.TorusGeometry(0.0115, 0.0018, 10, 22));
  ([-1, 1] as const).forEach((side) => {
    const hoop = new THREE.Mesh(silverHoopGeo, oxidizedSilverMat);
    hoop.position.set(side * 0.098, -0.028, -0.002);
    hoop.rotation.y = Math.PI / 2 - side * 0.15;
    rosesAccessories.add(hoop);
  });
  headGroup.add(rosesAccessories);

  const dispose = () => {
    disposables.forEach((d) => d.dispose());
  };

  return {
    root,
    lowerBodyGroup,
    bodyGroup,
    headGroup,
    ahoge,
    leftEye: leftEyeRig.eyeGroup,
    rightEye: rightEyeRig.eyeGroup,
    leftUpperLid: leftEyeRig.upperLid,
    rightUpperLid: rightEyeRig.upperLid,
    leftLowerLid: leftEyeRig.lowerLid,
    rightLowerLid: rightEyeRig.lowerLid,
    leftPupil: leftEyeRig.pupil,
    rightPupil: rightEyeRig.pupil,
    leftBrow,
    rightBrow,
    upperLip,
    lowerLip,
    mouthCavity,
    leftArm: leftArmRig.armPivot,
    rightArm: rightArmRig.armPivot,
    leftForearm: leftArmRig.forearmPivot,
    rightForearm: rightArmRig.forearmPivot,
    leftHand: leftArmRig.handGroup,
    rightHand: rightArmRig.handGroup,
    leftFingerClusters: leftArmRig.fingerClusters,
    rightFingerClusters: rightArmRig.fingerClusters,
    leftThumb: leftArmRig.thumbPivot,
    rightThumb: rightArmRig.thumbPivot,
    blushMat,
    lipMat,
    leftJhumka,
    rightJhumka,
    realLookAccessories,
    realHairBack,
    sareeLowerGroup,
    sareePalluGroup,
    casualLowerSkirt,
    midriffMesh,
    blouseHemTrim,
    leftBangles: leftArmRig.banglesGroup,
    rightBangles: rightArmRig.banglesGroup,
    leftPayal: payalGroups[0],
    rightPayal: payalGroups[1],
    bareFootGroups,
    rosesBootGroups,
    rosesForearmSleeves,
    rosesPantsGroup,
    rosesCoatGroup,
    rosesHairBack,
    rosesAccessories,
    rosesBouquetGroup,
    studioAccessories,
    girlfriendAccessories,
    studioHairBack,
    girlfriendHairBack,
    sweaterCollar,
    studioCollar,
    blouseCollarTrim,
    skinMat,
    midriffMat,
    torsoMat,
    sleeveMat,
    skirtMat,
    stockingMat,
    sareeSilkMat,
    blouseTexture,
    sareeTexture,
    palluTexture,
    rosesTurtleneckTexture,
    rosesCoatTexture,
    rosesPantsTexture,
    audioRing,
    audioRingMat,
    dispose,
  };
}
