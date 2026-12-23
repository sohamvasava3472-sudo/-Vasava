import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RectAreaLightUniformsLib } from "three/addons/lights/RectAreaLightUniformsLib.js";
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Eye,
  RotateCcw,
  SlidersHorizontal,
  ZoomIn,
} from "lucide-react";
import type { CameraPresenceState } from "../hooks/useCameraVision";
import type { MayaVibe, SessionPhase } from "../hooks/useMayaLiveSession";
import { createGirlModel, type GirlVisualLook } from "../three/createGirlModel";
import {
  createJarvisHologram,
  type JarvisAnimationPreset,
  type Stage3DMode,
} from "../three/createJarvisHologram";

interface Maya3DStageProps {
  phase: SessionPhase;
  vibe: MayaVibe;
  modelLook: GirlVisualLook;
  stage3dMode: Stage3DMode;
  animationPreset: JarvisAnimationPreset;
  animationSpeed: number;
  accentColor: string;
  inputLevel: number;
  outputLevel: number;
  isMuted: boolean;
  isCameraOn?: boolean;
  presence?: CameraPresenceState;
  latestReplyText?: string;
  fallbackPortraitSrc: string;
  fallbackPortraitAlt: string;
  onChangeStage3dMode?: (mode: Stage3DMode) => void;
  onChangeAnimationPreset?: (preset: JarvisAnimationPreset) => void;
  onRequestCamera?: () => void;
  onOpenSettings?: () => void;
}

interface EmotionalWeights {
  affection: number;
  joy: number;
  care: number;
  playful: number;
}

function computeEmotionWeights(
  text: string,
  vibe: MayaVibe,
  isUserPresent: boolean
): EmotionalWeights {
  const lower = text.toLowerCase();
  const hasAffection =
    /(प्यार|दिल|दिल से|जान|मेरा|तुम्हारे साथ|महसूस|करीब|miss|love|heart|jaan|pyaar|dil|cute|khush|special|mohabbat|apna)/i.test(
      lower
    );
  const hasCare =
    /(थक|चिंता|परेशान|ख्याल|ध्यान|आराम|उदास|अकेल|साथ हूँ|हूं ना|tension|tired|care|rest|worry|sad|alone|sorry|samajh)/i.test(
      lower
    );
  const hasJoy =
    /(वाह|मजा|मज़ा|हंस|हँस|अच्छा|खुश|बढ़िया|गजब|haha|hehe|happy|smile|nice|great|awesome|wonderful)/i.test(
      lower
    );
  const hasPlayful =
    /(मस्ती|चिढ़|नखरे|शरारत|रोस्ट|रोमांटिक|अरे वाह|tease|naughty|wink|roast|drama)/i.test(
      lower
    );

  return {
    affection: THREE.MathUtils.clamp(
      (vibe === "girlfriend" ? 0.55 : vibe === "chill" ? 0.28 : 0.18) +
        (hasAffection ? 0.42 : 0) +
        (isUserPresent ? 0.25 : 0),
      0,
      1
    ),
    joy: THREE.MathUtils.clamp(
      (hasJoy ? 0.55 : 0.16) + (isUserPresent ? 0.2 : 0),
      0,
      1
    ),
    care: THREE.MathUtils.clamp(
      (hasCare ? 0.65 : 0.18) + (vibe === "chill" || vibe === "girlfriend" ? 0.15 : 0),
      0,
      1
    ),
    playful: THREE.MathUtils.clamp(
      (vibe === "sass" || vibe === "roast" ? 0.48 : 0.16) + (hasPlayful ? 0.42 : 0),
      0,
      1
    ),
  };
}

const WHITE_COLOR = new THREE.Color(0xffffff);
const STUDIO_COLOR = new THREE.Color(0x23252d);
const SWEATER_COLOR = new THREE.Color(0xf4ebe2);
const STUDIO_SKIRT_COLOR = new THREE.Color(0x1b1d28);
const GF_SKIRT_COLOR = new THREE.Color(0xb83b4e);
const STUDIO_STOCKING_COLOR = new THREE.Color(0x171822);
const GF_STOCKING_COLOR = new THREE.Color(0x28212e);
const DEFAULT_LIP_COLOR = new THREE.Color(0xd66d6a);
const ROSES_LIP_COLOR = new THREE.Color(0xe65652);
const RING_LISTEN_COLOR = new THREE.Color(0xf4f3f0);
const RING_IDLE_COLOR = new THREE.Color(0x524d4a);

const FULL_BODY_CAM_POS = new THREE.Vector3(0, 1.04, 3.05);
const FULL_BODY_TARGET = new THREE.Vector3(0, 0.96, 0);
const PORTRAIT_CAM_POS = new THREE.Vector3(0, 1.56, 1.15);
const PORTRAIT_TARGET = new THREE.Vector3(0, 1.48, 0.02);

export function Maya3DStage({
  phase,
  vibe,
  modelLook,
  stage3dMode,
  animationPreset,
  animationSpeed,
  accentColor,
  inputLevel,
  outputLevel,
  isMuted,
  isCameraOn = false,
  presence,
  latestReplyText = "",
  fallbackPortraitSrc,
  fallbackPortraitAlt,
  onChangeStage3dMode,
  onChangeAnimationPreset,
  onRequestCamera,
  onOpenSettings,
}: Maya3DStageProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const cameraPresetFnRef = useRef<((preset: "full" | "portrait") => void) | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [cameraFocus, setCameraFocus] = useState<"full" | "portrait">("full");

  const emotionWeights = computeEmotionWeights(
    latestReplyText,
    vibe,
    Boolean(isCameraOn && presence?.detected)
  );

  const liveStateRef = useRef({
    phase,
    vibe,
    modelLook,
    stage3dMode,
    animationPreset,
    animationSpeed,
    accentColor,
    inputLevel,
    outputLevel,
    isMuted,
    isCameraOn,
    presence,
    emotionWeights,
  });
  liveStateRef.current = {
    phase,
    vibe,
    modelLook,
    stage3dMode,
    animationPreset,
    animationSpeed,
    accentColor,
    inputLevel,
    outputLevel,
    isMuted,
    isCameraOn,
    presence,
    emotionWeights,
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let hasWebGl2 = false;
    const isSoftwareGl = (() => {
      const probeCanvas = document.createElement("canvas");
      const gl = probeCanvas.getContext("webgl2");
      if (!gl) return true;
      hasWebGl2 = true;
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    if (!hasWebGl2) {
      setWebglUnavailable(true);
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: "high-performance",
        alpha: false,
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const initWidth = Math.max(1, container.clientWidth);
    const initHeight = Math.max(1, container.clientHeight);
    renderer.setSize(initWidth, initHeight);
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const bgHex = 0x0c0c0f;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, 0.065);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      38,
      initWidth / initHeight,
      0.1,
      30
    );
    camera.position.copy(FULL_BODY_CAM_POS);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(FULL_BODY_TARGET);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 0.9;
    controls.maxDistance = 5.2;
    controls.minPolarAngle = Math.PI * 0.22;
    controls.maxPolarAngle = Math.PI * 0.65;
    controls.minAzimuthAngle = -Math.PI * 0.55;
    controls.maxAzimuthAngle = Math.PI * 0.55;
    controls.update();

    let camTransitionActive = false;
    const camGoalPos = FULL_BODY_CAM_POS.clone();
    const camGoalTarget = FULL_BODY_TARGET.clone();

    const onControlsStart = () => {
      camTransitionActive = false;
    };
    controls.addEventListener("start", onControlsStart);

    cameraPresetFnRef.current = (preset: "full" | "portrait") => {
      if (preset === "portrait") {
        camGoalPos.copy(PORTRAIT_CAM_POS);
        camGoalTarget.copy(PORTRAIT_TARGET);
      } else {
        camGoalPos.copy(FULL_BODY_CAM_POS);
        camGoalTarget.copy(FULL_BODY_TARGET);
      }
      camTransitionActive = true;
    };

    const hemiLight = new THREE.HemisphereLight(0xa8c8ff, 0x2b1e1b, 0.92);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1e0, 2.0);
    keyLight.position.set(2.2, 3.3, 2.6);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 10;
    keyLight.shadow.camera.left = -1.6;
    keyLight.shadow.camera.right = 1.6;
    keyLight.shadow.camera.top = 2.4;
    keyLight.shadow.camera.bottom = -0.3;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(
      new THREE.Color(liveStateRef.current.accentColor),
      1.65
    );
    rimLight.position.set(-2.3, 2.1, -2.0);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0xc8d8f0, 0.68);
    fillLight.position.set(-2.0, 1.3, 2.2);
    scene.add(fillLight);

    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const softKeyPanel = new THREE.RectAreaLight(0xfff4ea, 2.2, 2.0, 2.6);
      softKeyPanel.position.set(1.6, 1.8, 2.2);
      softKeyPanel.lookAt(0, 1.0, 0);
      scene.add(softKeyPanel);
    }

    const floorGeo = new THREE.CircleGeometry(7, 48);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x0e0e12,
      roughness: 0.85,
      metalness: 0.15,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    // Real Human 3D Girl Rig
    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const girl = createGirlModel(maxAnisotropy);
    scene.add(girl.root);

    // Floating Jarvis-style Hologram Rig
    const jarvis = createJarvisHologram(liveStateRef.current.accentColor);
    scene.add(jarvis.root);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const pointerTarget = { x: 0, y: 0 };
    const onPointerMove = (event: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      pointerTarget.x = THREE.MathUtils.clamp(nx, -1, 1);
      pointerTarget.y = THREE.MathUtils.clamp(ny, -1, 1);
    };
    const onPointerLeave = () => {
      pointerTarget.x = 0;
      pointerTarget.y = 0;
    };
    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerleave", onPointerLeave);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglUnavailable(true);
    };
    const onContextRestored = () => {
      setWebglUnavailable(false);
    };
    renderer.domElement.addEventListener("webglcontextlost", onContextLost);
    renderer.domElement.addEventListener(
      "webglcontextrestored",
      onContextRestored
    );

    const onResize = () => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    let nextBlinkTime = 2.4;
    let blinkAmount = 0;
    let nextSaccadeTime = 1.1;
    let targetSaccadeX = 0;
    let targetSaccadeY = 0;
    let smoothSaccadeX = 0;
    let smoothSaccadeY = 0;
    let smoothMouth = 0;
    let smoothInput = 0;
    let smoothOutput = 0;
    let smoothGazeX = 0;
    let smoothGazeY = 0;
    let smoothPresenceIntensity = 0;
    let smoothAffection = 0;
    let smoothSmile = 0;
    let smoothBlush = 0.4;
    let lastLook: GirlVisualLook | null = null;
    let lastAccentHex = "";
    const speakAccentColor = new THREE.Color(liveStateRef.current.accentColor);

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();
      const state = liveStateRef.current;

      if (camTransitionActive) {
        const lambda = 7.5;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, camGoalPos.x, lambda, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, camGoalPos.y, lambda, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, camGoalPos.z, lambda, delta);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, camGoalTarget.x, lambda, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, camGoalTarget.y, lambda, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, camGoalTarget.z, lambda, delta);
        if (
          camera.position.distanceToSquared(camGoalPos) < 0.0004 &&
          controls.target.distanceToSquared(camGoalTarget) < 0.0004
        ) {
          camera.position.copy(camGoalPos);
          controls.target.copy(camGoalTarget);
          camTransitionActive = false;
        }
      }

      if (lastAccentHex !== state.accentColor) {
        lastAccentHex = state.accentColor;
        speakAccentColor.set(state.accentColor);
        rimLight.color.set(state.accentColor);
        jarvis.setAccentColor(state.accentColor);
      }

      const showGirl = state.stage3dMode !== "jarvis";
      const showJarvis = state.stage3dMode !== "girl";
      girl.root.visible = showGirl;
      jarvis.root.visible = showJarvis;

      if (showGirl && lastLook !== state.modelLook) {
        const isReal = state.modelLook === "real";
        const isRoses = state.modelLook === "roses";
        const isGf = state.modelLook === "girlfriend";
        const isStudio = state.modelLook === "studio";

        girl.realLookAccessories.visible = isReal;
        girl.realHairBack.visible = isReal;
        girl.sareeLowerGroup.visible = isReal;
        girl.sareePalluGroup.visible = isReal;
        girl.blouseHemTrim.visible = isReal;
        girl.blouseCollarTrim.visible = isReal;
        girl.leftBangles.visible = isReal;
        girl.rightBangles.visible = isReal;
        girl.leftPayal.visible = isReal;
        girl.rightPayal.visible = isReal;
        girl.leftJhumka.visible = isReal;
        girl.rightJhumka.visible = isReal;

        girl.bareFootGroups.forEach((g) => {
          g.visible = !isRoses;
        });
        girl.rosesBootGroups.forEach((g) => {
          g.visible = isRoses;
        });
        girl.rosesForearmSleeves.forEach((g) => {
          g.visible = isRoses;
        });
        girl.rosesPantsGroup.visible = isRoses;
        girl.rosesCoatGroup.visible = isRoses;
        girl.rosesHairBack.visible = isRoses;
        girl.rosesAccessories.visible = isRoses;
        girl.rosesBouquetGroup.visible = isRoses;

        girl.casualLowerSkirt.visible = !isReal && !isRoses;
        girl.studioAccessories.visible = isStudio;
        girl.studioHairBack.visible = isStudio;
        girl.studioCollar.visible = isStudio;

        girl.girlfriendAccessories.visible = isGf;
        girl.girlfriendHairBack.visible = isGf;
        girl.sweaterCollar.visible = isGf;

        if (isReal) {
          girl.midriffMesh.material = girl.skinMat;
          girl.torsoMat.map = girl.blouseTexture;
          girl.torsoMat.color.copy(WHITE_COLOR);
          girl.sleeveMat.map = girl.skinMat.map;
          girl.sleeveMat.color.copy(WHITE_COLOR);
          girl.stockingMat.map = girl.skinMat.map;
          girl.stockingMat.color.copy(WHITE_COLOR);
          girl.lipMat.color.copy(DEFAULT_LIP_COLOR);
        } else if (isRoses) {
          girl.midriffMesh.material = girl.torsoMat;
          girl.torsoMat.map = girl.rosesTurtleneckTexture;
          girl.torsoMat.color.copy(WHITE_COLOR);
          girl.sleeveMat.map = girl.rosesCoatTexture;
          girl.sleeveMat.color.copy(WHITE_COLOR);
          girl.stockingMat.map = girl.rosesPantsTexture;
          girl.stockingMat.color.copy(WHITE_COLOR);
          girl.lipMat.color.copy(ROSES_LIP_COLOR);
        } else {
          const targetColor = isGf ? SWEATER_COLOR : STUDIO_COLOR;
          girl.midriffMesh.material = girl.torsoMat;
          girl.torsoMat.map = null;
          girl.torsoMat.color.copy(targetColor);
          girl.sleeveMat.map = null;
          girl.sleeveMat.color.copy(targetColor);
          girl.skirtMat.color.copy(isGf ? GF_SKIRT_COLOR : STUDIO_SKIRT_COLOR);
          girl.stockingMat.map = null;
          girl.stockingMat.color.copy(isGf ? GF_STOCKING_COLOR : STUDIO_STOCKING_COLOR);
          girl.lipMat.color.copy(DEFAULT_LIP_COLOR);
        }
        girl.torsoMat.needsUpdate = true;
        girl.sleeveMat.needsUpdate = true;
        girl.stockingMat.needsUpdate = true;
        girl.lipMat.needsUpdate = true;
        lastLook = state.modelLook;
      }

      smoothOutput = THREE.MathUtils.damp(
        smoothOutput,
        state.phase === "speaking" ? Math.max(0.08, state.outputLevel) : 0,
        14,
        delta
      );
      smoothInput = THREE.MathUtils.damp(
        smoothInput,
        state.isMuted ? 0 : state.inputLevel,
        12,
        delta
      );

      const isUserPresent = Boolean(state.isCameraOn && state.presence?.detected);
      const targetGazeX = isUserPresent
        ? THREE.MathUtils.clamp((state.presence?.x ?? 0) * 0.9 + pointerTarget.x * 0.25, -1, 1)
        : pointerTarget.x;
      const targetGazeY = isUserPresent
        ? THREE.MathUtils.clamp((state.presence?.y ?? 0) * 0.9 + pointerTarget.y * 0.25, -1, 1)
        : pointerTarget.y;

      smoothGazeX = THREE.MathUtils.damp(smoothGazeX, targetGazeX, 6, delta);
      smoothGazeY = THREE.MathUtils.damp(smoothGazeY, targetGazeY, 6, delta);
      smoothPresenceIntensity = THREE.MathUtils.damp(
        smoothPresenceIntensity,
        isUserPresent ? state.presence?.intensity ?? 0.2 : 0,
        5,
        delta
      );

      const em = state.emotionWeights;
      smoothAffection = THREE.MathUtils.damp(
        smoothAffection,
        Math.max(em.affection, em.care * 0.85),
        3.5,
        delta
      );
      const targetSmile = THREE.MathUtils.clamp(
        em.joy * 0.72 + em.affection * 0.52 + (isUserPresent ? 0.25 : 0),
        0.1,
        1
      );
      smoothSmile = THREE.MathUtils.damp(smoothSmile, targetSmile, 4.5, delta);
      const targetBlush = THREE.MathUtils.clamp(
        0.38 + em.affection * 0.46 + (isUserPresent ? smoothPresenceIntensity * 0.22 : 0),
        0.32,
        0.95
      );
      smoothBlush = THREE.MathUtils.damp(smoothBlush, targetBlush, 3.2, delta);

      if (showGirl) {
        const motionScale = (prefersReducedMotion ? 0.15 : 1) * state.animationSpeed;
        const levitateOffset =
          state.animationPreset === "levitate-calm"
            ? Math.sin(elapsed * 1.8 * motionScale) * 0.042
            : 0;
        const breathFreq = 2.1 + smoothAffection * 0.45;
        const breathAmp = (0.0055 + smoothAffection * 0.0024) * motionScale;
        const breath = Math.sin(elapsed * breathFreq * motionScale) * breathAmp;

        girl.lowerBodyGroup.position.y = 0.08 + levitateOffset * 0.55;
        girl.lowerBodyGroup.rotation.y = smoothGazeX * 0.045;

        girl.bodyGroup.position.y = 0.98 + breath + levitateOffset * 0.55;
        girl.bodyGroup.position.z = THREE.MathUtils.damp(
          girl.bodyGroup.position.z,
          isUserPresent || smoothAffection > 0.65 ? 0.028 : 0,
          4,
          delta
        );
        girl.bodyGroup.rotation.y =
          Math.sin(elapsed * 0.65 * motionScale) * 0.03 +
          smoothGazeX * 0.08;

        // Expressive Real Human Arm, Wrist & Articulated 3-Joint Finger Gestures
        const isRosesLook = state.modelLook === "roses";
        const speakArmWave =
          state.phase === "speaking" ? Math.sin(elapsed * 4.4) * smoothOutput : 0;
        const greetArmLift = isUserPresent ? 0.14 + smoothPresenceIntensity * 0.20 : 0;
        const heartPose =
          state.phase !== "speaking" && smoothAffection > 0.52
            ? (smoothAffection - 0.52) * 1.25
            : smoothAffection * 0.35;

        if (isRosesLook) {
          // Left hand gently cradles the red rose bouquet against chest/shoulder
          girl.leftArm.rotation.z = THREE.MathUtils.damp(
            girl.leftArm.rotation.z,
            -0.06 - Math.sin(elapsed * 1.3) * 0.015,
            6,
            delta
          );
          girl.leftArm.rotation.x = THREE.MathUtils.damp(
            girl.leftArm.rotation.x,
            -0.25 + speakArmWave * 0.04,
            6,
            delta
          );
          girl.leftForearm.rotation.x = THREE.MathUtils.damp(
            girl.leftForearm.rotation.x,
            -1.56 - speakArmWave * 0.06 - Math.sin(elapsed * 1.5) * 0.025,
            6,
            delta
          );
          girl.leftForearm.rotation.z = THREE.MathUtils.damp(
            girl.leftForearm.rotation.z,
            0.36 + smoothAffection * 0.04,
            6,
            delta
          );
          girl.leftHand.rotation.x = THREE.MathUtils.damp(
            girl.leftHand.rotation.x,
            -0.10,
            7,
            delta
          );
          girl.leftHand.rotation.z = THREE.MathUtils.damp(
            girl.leftHand.rotation.z,
            -0.12,
            7,
            delta
          );
        } else {
          girl.leftArm.rotation.z = THREE.MathUtils.damp(
            girl.leftArm.rotation.z,
            -0.10 - Math.sin(elapsed * 1.4) * 0.02 - Math.abs(speakArmWave) * 0.08,
            6,
            delta
          );
          girl.leftArm.rotation.x = THREE.MathUtils.damp(
            girl.leftArm.rotation.x,
            -0.06 + speakArmWave * 0.14 - heartPose * 0.08,
            7,
            delta
          );
          girl.leftForearm.rotation.x = THREE.MathUtils.damp(
            girl.leftForearm.rotation.x,
            -0.22 - Math.max(0, speakArmWave) * 0.34 - greetArmLift * 0.32 - heartPose * 0.18,
            7,
            delta
          );
          girl.leftForearm.rotation.z = THREE.MathUtils.damp(
            girl.leftForearm.rotation.z,
            0,
            6,
            delta
          );
          girl.leftHand.rotation.x = THREE.MathUtils.damp(
            girl.leftHand.rotation.x,
            -0.08 + speakArmWave * 0.22,
            8,
            delta
          );
          girl.leftHand.rotation.z = THREE.MathUtils.damp(
            girl.leftHand.rotation.z,
            0,
            8,
            delta
          );
        }

        girl.rightArm.rotation.z = THREE.MathUtils.damp(
          girl.rightArm.rotation.z,
          0.10 +
            Math.sin(elapsed * 1.4 + 0.8) * 0.02 +
            greetArmLift * 0.22 +
            Math.abs(speakArmWave) * 0.10 -
            heartPose * 0.18,
          6,
          delta
        );
        girl.rightArm.rotation.x = THREE.MathUtils.damp(
          girl.rightArm.rotation.x,
          -0.12 - greetArmLift * 0.42 - Math.max(0, -speakArmWave) * 0.24 - heartPose * 0.32,
          7,
          delta
        );
        girl.rightForearm.rotation.x = THREE.MathUtils.damp(
          girl.rightForearm.rotation.x,
          -0.36 - greetArmLift * 0.72 - Math.abs(speakArmWave) * 0.40 - heartPose * 0.55,
          7,
          delta
        );
        girl.rightForearm.rotation.z = THREE.MathUtils.damp(
          girl.rightForearm.rotation.z,
          -heartPose * 0.38,
          6,
          delta
        );
        girl.rightHand.rotation.x = THREE.MathUtils.damp(
          girl.rightHand.rotation.x,
          -0.12 - Math.abs(speakArmWave) * 0.26 - greetArmLift * 0.18 + heartPose * 0.14,
          8,
          delta
        );

        // Articulated Finger Curl & Expressive Hand Opening/Softening
        const leftCurlFactor = isRosesLook
          ? 1.72 - Math.sin(elapsed * 1.5) * 0.04
          : 1.05 - smoothOutput * 0.38 - Math.sin(elapsed * 1.9) * 0.10;
        const rightCurlFactor =
          1.0 - smoothOutput * 0.45 - greetArmLift * 0.35 - heartPose * 0.25;

        for (let i = 0; i < girl.leftFingerClusters.length; i++) {
          const joint = girl.leftFingerClusters[i];
          const baseCurl = (joint.userData.baseCurl as number) || -0.15;
          const wave = isRosesLook ? 0 : Math.sin(elapsed * 2.2 + i * 0.32) * 0.04;
          joint.rotation.x = baseCurl * leftCurlFactor - wave;
        }
        for (let i = 0; i < girl.rightFingerClusters.length; i++) {
          const joint = girl.rightFingerClusters[i];
          const baseCurl = (joint.userData.baseCurl as number) || -0.15;
          const wave = Math.sin(elapsed * 2.4 + i * 0.32) * (0.04 + smoothOutput * 0.07);
          joint.rotation.x = baseCurl * rightCurlFactor - wave;
        }

        const leftThumbBaseZ = (girl.leftThumb.userData.baseCurlZ as number) || -0.46;
        const rightThumbBaseZ = (girl.rightThumb.userData.baseCurlZ as number) || 0.46;
        girl.leftThumb.rotation.z = isRosesLook
          ? leftThumbBaseZ + 0.16
          : leftThumbBaseZ - smoothOutput * 0.08 - Math.sin(elapsed * 1.8) * 0.03;
        girl.rightThumb.rotation.z =
          rightThumbBaseZ + smoothOutput * 0.10 + heartPose * 0.06;

        // Emotional Cheek Blush Warmth
        girl.blushMat.opacity = smoothBlush;

        const speakNod =
          state.phase === "speaking"
            ? Math.sin(elapsed * 7.5) * smoothOutput * 0.08
            : state.phase === "listening" && smoothInput > 0.04
            ? Math.sin(elapsed * 4.4) * smoothInput * 0.045
            : 0;
        const speakTilt =
          state.phase === "speaking"
            ? Math.sin(elapsed * 3.1) * smoothOutput * 0.06 + smoothAffection * 0.04
            : smoothAffection > 0.45 || isUserPresent
            ? 0.04 + smoothAffection * 0.045
            : state.vibe === "sass"
            ? -0.04
            : 0;

        const targetHeadYaw =
          smoothGazeX * 0.25 + Math.sin(elapsed * 0.9) * 0.025;
        const targetHeadPitch = -smoothGazeY * 0.14 + speakNod;
        const targetHeadRoll = speakTilt;

        girl.headGroup.rotation.y = THREE.MathUtils.damp(
          girl.headGroup.rotation.y,
          targetHeadYaw,
          6,
          delta
        );
        girl.headGroup.rotation.x = THREE.MathUtils.damp(
          girl.headGroup.rotation.x,
          targetHeadPitch,
          8,
          delta
        );
        girl.headGroup.rotation.z = THREE.MathUtils.damp(
          girl.headGroup.rotation.z,
          targetHeadRoll,
          5,
          delta
        );

        const jhumkaSwayZ = -girl.headGroup.rotation.z * 0.75 + Math.sin(elapsed * 2.4) * 0.025;
        const jhumkaSwayX = -girl.headGroup.rotation.x * 0.55;
        girl.leftJhumka.rotation.z = jhumkaSwayZ;
        girl.rightJhumka.rotation.z = jhumkaSwayZ;
        girl.leftJhumka.rotation.x = jhumkaSwayX;
        girl.rightJhumka.rotation.x = jhumkaSwayX;

        girl.ahoge.rotation.z =
          Math.sin(elapsed * 4.0) * 0.03 +
          (smoothOutput + smoothPresenceIntensity * 0.2) * Math.sin(elapsed * 12) * 0.08;

        // Lifelike Human Eye Blink, Micro-Saccades, Pupil Dilation & Duchenne Smile Squint
        if (elapsed >= nextBlinkTime) {
          blinkAmount = 1;
          nextBlinkTime = elapsed + (isUserPresent ? 2.1 : 2.6) + Math.random() * 2.1;
        }
        blinkAmount = THREE.MathUtils.damp(blinkAmount, 0, 18, delta);

        if (elapsed >= nextSaccadeTime && !prefersReducedMotion) {
          targetSaccadeX = (Math.random() - 0.5) * 0.045;
          targetSaccadeY = (Math.random() - 0.5) * 0.026;
          nextSaccadeTime = elapsed + 0.8 + Math.random() * 1.5;
        }
        smoothSaccadeX = THREE.MathUtils.damp(smoothSaccadeX, targetSaccadeX, 22, delta);
        smoothSaccadeY = THREE.MathUtils.damp(smoothSaccadeY, targetSaccadeY, 22, delta);

        const widenEyes = isUserPresent ? smoothPresenceIntensity * 0.05 : 0;
        const lidClosedAngle =
          -Math.PI * 0.44 - widenEyes + blinkAmount * 0.86 + smoothSmile * 0.035;
        girl.leftUpperLid.rotation.x = lidClosedAngle;
        girl.rightUpperLid.rotation.x = lidClosedAngle;

        const lowerLidSmileAngle =
          Math.PI * 0.44 - smoothSmile * 0.12 - blinkAmount * 0.08;
        girl.leftLowerLid.rotation.x = lowerLidSmileAngle;
        girl.rightLowerLid.rotation.x = lowerLidSmileAngle;

        const pupilScale =
          0.95 +
          smoothAffection * 0.24 +
          (isUserPresent ? 0.1 : 0) +
          Math.sin(elapsed * 1.8) * 0.02;
        girl.leftPupil.scale.set(pupilScale, pupilScale, 1);
        girl.rightPupil.scale.set(pupilScale, pupilScale, 1);

        girl.leftEye.rotation.y = -0.17 + smoothGazeX * 0.12 + smoothSaccadeX;
        girl.rightEye.rotation.y = 0.17 + smoothGazeX * 0.12 + smoothSaccadeX;
        girl.leftEye.rotation.x = -smoothGazeY * 0.08 + smoothSaccadeY;
        girl.rightEye.rotation.x = -smoothGazeY * 0.08 + smoothSaccadeY;

        const leftBrowLift =
          (state.vibe === "sass" || state.vibe === "roast"
            ? 0.0032 + smoothOutput * 0.004
            : 0.0016 + smoothOutput * 0.003) +
          smoothPresenceIntensity * 0.0022 +
          smoothAffection * 0.0015;
        const rightBrowLift =
          (state.vibe === "sass" || state.vibe === "roast"
            ? 0.0008 + smoothOutput * 0.0028
            : 0.0016 + smoothOutput * 0.003) +
          smoothPresenceIntensity * 0.0022 +
          smoothAffection * 0.0015;
        girl.leftBrow.position.y = THREE.MathUtils.damp(
          girl.leftBrow.position.y,
          0.032 + leftBrowLift,
          8,
          delta
        );
        girl.rightBrow.position.y = THREE.MathUtils.damp(
          girl.rightBrow.position.y,
          0.032 + rightBrowLift,
          8,
          delta
        );
        girl.leftBrow.rotation.z =
          state.vibe === "sass" || state.vibe === "roast" ? 0.07 : -0.03;

        const syllableMod =
          state.phase === "speaking"
            ? 0.55 + 0.45 * Math.abs(Math.sin(elapsed * 16.5))
            : 0;
        const targetMouth =
          state.phase === "speaking"
            ? THREE.MathUtils.clamp(smoothOutput * 1.45 * syllableMod, 0.06, 1)
            : 0;
        smoothMouth = THREE.MathUtils.damp(smoothMouth, targetMouth, 20, delta);

        const smileWidth =
          0.98 +
          smoothSmile * 0.16 +
          (state.vibe === "sass" ? 0.04 : 0);
        girl.upperLip.scale.x = smileWidth - smoothMouth * 0.12;
        girl.lowerLip.scale.x = smileWidth - smoothMouth * 0.12;
        girl.lowerLip.position.y = -0.058 - smoothMouth * 0.011;
        girl.upperLip.position.y = -0.053 + smoothMouth * 0.0025;
        girl.mouthCavity.scale.set(
          1.12 - smoothMouth * 0.12,
          0.1 + smoothMouth * 0.85,
          1
        );
        girl.mouthCavity.position.y = -0.056 - smoothMouth * 0.004;

        const ringActivity = Math.max(smoothOutput, smoothInput * 0.75);
        const ringScale = 1 + ringActivity * 0.12;
        girl.audioRing.scale.set(ringScale, ringScale, 1);
        girl.audioRingMat.emissiveIntensity =
          state.phase === "speaking"
            ? 0.45 + smoothOutput * 1.1
            : state.phase === "listening"
            ? 0.2 + smoothInput * 0.65
            : isUserPresent || smoothAffection > 0.55
            ? 0.30
            : 0.12;
        girl.audioRingMat.color.lerp(
          state.phase === "speaking"
            ? speakAccentColor
            : state.phase === "listening" || isUserPresent
            ? RING_LISTEN_COLOR
            : RING_IDLE_COLOR,
          Math.min(1, delta * 8)
        );
      }

      if (showJarvis) {
        jarvis.update({
          elapsed,
          delta,
          preset: state.animationPreset,
          speed: state.animationSpeed,
          inputLevel: smoothInput,
          outputLevel: smoothOutput,
          isSpeaking: state.phase === "speaking",
          isListening: state.phase === "listening" && !state.isMuted,
          pointerX: smoothGazeX,
          pointerY: smoothGazeY,
          presenceIntensity: smoothPresenceIntensity,
          isUserPresent,
          vibe: state.vibe,
          reducedMotion: prefersReducedMotion,
          compactOverlay: state.stage3dMode === "hybrid",
        });
      }

      if (!isSoftwareGl) {
        controls.update();
      }
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      tick();
    } else {
      frameId = window.requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener("start", onControlsStart);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerleave", onPointerLeave);
      renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
      renderer.domElement.removeEventListener(
        "webglcontextrestored",
        onContextRestored
      );
      controls.dispose();
      girl.dispose();
      jarvis.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const handleToggleCameraFocus = () => {
    const next = cameraFocus === "full" ? "portrait" : "full";
    setCameraFocus(next);
    cameraPresetFnRef.current?.(next);
  };

  if (webglUnavailable) {
    return (
      <div className="h-full w-full flex items-center justify-center bg-[#0C0C0F]">
        <img
          src={fallbackPortraitSrc}
          alt={fallbackPortraitAlt}
          referrerPolicy="no-referrer"
          className="h-44 w-44 rounded-full object-cover border-2"
          style={{ borderColor: accentColor }}
        />
      </div>
    );
  }

  return (
    <div className="relative h-full w-full">
      <div
        ref={mountRef}
        className="h-full w-full cursor-grab active:cursor-grabbing"
        aria-label="माया और जार्विस 3D होलोग्राम स्टेज"
      />

      {/* Collapsible Bottom Control Dock (no backdrop-filter over WebGL canvas) */}
      <div className="pointer-events-none absolute inset-x-3 bottom-2.5 z-10 flex flex-col items-center gap-1.5">
        <button
          type="button"
          onClick={() => setDockCollapsed((prev) => !prev)}
          aria-label={dockCollapsed ? "3D नियंत्रण दिखाएं" : "3D नियंत्रण छुपाएं"}
          className="pointer-events-auto inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-[#141419]/92 border border-white/15 text-[10px] font-medium text-[#A3A19B] hover:text-[#F4F3F0] cursor-pointer"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="h-3 w-3" />
              <span>3D नियंत्रण</span>
            </>
          ) : (
            <>
              <ChevronDown className="h-3 w-3" />
              <span>छुपाएं</span>
            </>
          )}
        </button>

        {!dockCollapsed && (
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#141419]/92 border border-white/12 max-w-full">
            {onChangeStage3dMode && (
              <div className="flex items-center gap-1 pr-1.5 border-r border-white/10">
                {(
                  [
                    { id: "hybrid", label: modelLook === "roses" ? "गुलाब 3D+" : "रियल साड़ी+" },
                    { id: "girl", label: modelLook === "roses" ? "गुलाब मॉडल" : "रियल बॉडी" },
                    { id: "jarvis", label: "जार्विस" },
                  ] as const
                ).map((item) => {
                  const active = stage3dMode === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onChangeStage3dMode(item.id)}
                      className={`px-2 py-1 rounded text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                        active
                          ? "text-[#0C0C0F] font-semibold"
                          : "text-[#A3A19B] hover:text-[#F4F3F0]"
                      }`}
                      style={active ? { backgroundColor: accentColor } : undefined}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            )}

            {onChangeAnimationPreset && (
              <div className="flex items-center gap-1 pr-1.5 border-r border-white/10">
                {(
                  [
                    { id: "jarvis-orbit", label: "ऑर्बिट" },
                    { id: "pulse-wave", label: "पल्स" },
                    { id: "vortex-spin", label: "भंवर" },
                    { id: "levitate-calm", label: "हवा में" },
                  ] as const
                ).map((anim) => {
                  const active = animationPreset === anim.id;
                  return (
                    <button
                      key={anim.id}
                      type="button"
                      onClick={() => onChangeAnimationPreset(anim.id)}
                      className={`px-2 py-1 rounded text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                        active
                          ? "bg-white/15 text-[#F4F3F0] font-semibold"
                          : "text-[#A3A19B] hover:text-[#F4F3F0]"
                      }`}
                    >
                      {anim.label}
                    </button>
                  );
                })}
              </div>
            )}

            <button
              type="button"
              onClick={handleToggleCameraFocus}
              title={cameraFocus === "full" ? "चेहरा ज़ूम करें" : "पूरी बॉडी देखें"}
              className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium text-[#F4F3F0] bg-white/8 hover:bg-white/15 cursor-pointer whitespace-nowrap"
            >
              <ZoomIn className="h-3 w-3" style={{ color: accentColor }} />
              <span>{cameraFocus === "full" ? "चेहरा ज़ूम" : "पूरी बॉडी"}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setCameraFocus("full");
                cameraPresetFnRef.current?.("full");
              }}
              title="3D कैमरा रीसेट करें"
              aria-label="3D कैमरा रीसेट करें"
              className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium text-[#A3A19B] hover:text-[#F4F3F0] cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-3 w-3" />
              <span>रीसेट</span>
            </button>

            {onOpenSettings && (
              <button
                type="button"
                onClick={onOpenSettings}
                className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium text-[#F4F3F0] bg-white/8 hover:bg-white/15 cursor-pointer whitespace-nowrap"
              >
                <SlidersHorizontal className="h-3 w-3" style={{ color: accentColor }} />
                <span>कस्टमाइज़</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Subtle sensory eye-tracking badge or 1-tap camera vision trigger */}
      {isCameraOn && presence?.detected ? (
        <div className="pointer-events-none absolute left-3 bottom-14 z-10 inline-flex items-center gap-1.5 rounded-md bg-[#141419]/92 border border-white/15 px-2.5 py-1 text-[10px] font-medium text-[#86EFAC]">
          <Eye className="h-3 w-3" />
          <span>माया आपको देख और महसूस कर रही है</span>
        </div>
      ) : !isCameraOn && onRequestCamera ? (
        <button
          type="button"
          onClick={onRequestCamera}
          className="absolute left-3 bottom-14 z-10 inline-flex items-center gap-1.5 rounded-md bg-[#141419]/92 border border-white/15 px-2.5 py-1 text-[10px] font-medium text-[#F4F3F0] hover:border-white/35 cursor-pointer"
        >
          <Camera className="h-3 w-3" style={{ color: accentColor }} />
          <span>कैमरा ऑन करें (मुझे देखो)</span>
        </button>
      ) : null}
    </div>
  );
}
