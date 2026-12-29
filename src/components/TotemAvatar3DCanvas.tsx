/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { Camera, ChevronDown, ChevronUp, Moon, Sparkles, Zap } from 'lucide-react';
import type { TotemAnimalId } from '../types';
import {
  buildCarvedPedestal,
  buildTotemCreature3D,
  createProceduralTexturePack,
  type PedestalRigHandles,
  type ProceduralTexturePack,
  type TotemRigHandles,
} from './three/totem3dBuilders';
import { useLanguage } from '../contexts/LanguageContext';

export type TotemAnimationMode = 'idle' | 'levelup' | 'dormant';
type CameraPresetId = 'hero' | 'front' | 'profile';

interface TotemAvatar3DCanvasProps {
  animalId: TotemAnimalId;
  stage: 1 | 2 | 3 | 4 | 5;
  accentColor: string;
  materialLabel: string;
  vitalityPercent: number;
  initialMode?: TotemAnimationMode;
  levelUpSignal?: number;
  onModeChange?: (mode: TotemAnimationMode) => void;
}

const STAGE_MODEL_SCALE: Record<1 | 2 | 3 | 4 | 5, number> = {
  1: 0.76,
  2: 0.86,
  3: 0.96,
  4: 1.06,
  5: 1.15,
};

const CAMERA_PRESETS: Record<CameraPresetId, { x: number; y: number; z: number }> = {
  hero: { x: 0.72, y: 1.48, z: 4.55 },
  front: { x: 0, y: 1.38, z: 4.5 },
  profile: { x: 3.45, y: 1.42, z: 2.85 },
};

// Reusable math objects pre-allocated outside render loop (Zero GC)
const _dummy = new THREE.Object3D();
const _targetColor = new THREE.Color();
const _mutedColor = new THREE.Color(0x6b655e);

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function disposeObjectTree(obj: THREE.Object3D) {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    const mat = mesh.material;
    if (Array.isArray(mat)) {
      mat.forEach((m) => m.dispose());
    } else if (mat) {
      mat.dispose();
    }
  });
}

export const TotemAvatar3DCanvas: React.FC<TotemAvatar3DCanvasProps> = ({
  animalId,
  stage,
  accentColor,
  materialLabel,
  vitalityPercent,
  initialMode = 'idle',
  levelUpSignal = 0,
  onModeChange,
}) => {
  const { tr } = useLanguage();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [animMode, setAnimMode] = useState<TotemAnimationMode>(initialMode);
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('hero');
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [webglReady, setWebglReady] = useState(true);

  const stateRef = useRef<{
    animalId: TotemAnimalId;
    stage: 1 | 2 | 3 | 4 | 5;
    accentColor: string;
    mode: TotemAnimationMode;
    levelUpElapsed: number;
    idleCycleElapsed: number;
    userDragging: boolean;
    rebuildRequested: boolean;
    cameraPreset: CameraPresetId;
    cameraGoal: { x: number; y: number; z: number } | null;
  }>({
    animalId,
    stage,
    accentColor,
    mode: initialMode,
    levelUpElapsed: 0,
    idleCycleElapsed: 0,
    userDragging: false,
    rebuildRequested: false,
    cameraPreset: 'hero',
    cameraGoal: null,
  });

  useEffect(() => {
    setAnimMode(initialMode);
    stateRef.current.mode = initialMode;
  }, [initialMode]);

  useEffect(() => {
    const prevAnimal = stateRef.current.animalId;
    const prevStage = stateRef.current.stage;
    const prevAccent = stateRef.current.accentColor;
    stateRef.current.animalId = animalId;
    stateRef.current.stage = stage;
    stateRef.current.accentColor = accentColor;
    if (prevAnimal !== animalId || prevStage !== stage || prevAccent !== accentColor) {
      stateRef.current.rebuildRequested = true;
    }
  }, [animalId, stage, accentColor]);

  useEffect(() => {
    if (levelUpSignal > 0) {
      stateRef.current.mode = 'levelup';
      stateRef.current.levelUpElapsed = 0;
      setAnimMode('levelup');
    }
  }, [levelUpSignal]);

  const handleSelectMode = (next: TotemAnimationMode) => {
    setAnimMode(next);
    stateRef.current.mode = next;
    if (next === 'levelup') {
      stateRef.current.levelUpElapsed = 0;
    } else if (next === 'idle') {
      stateRef.current.idleCycleElapsed = 0;
    }
    onModeChange?.(next);
  };

  const handleSelectCameraPreset = (preset: CameraPresetId) => {
    setCameraPreset(preset);
    stateRef.current.cameraPreset = preset;
    stateRef.current.cameraGoal = { ...CAMERA_PRESETS[preset] };
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglReady(false);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.22;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x000000, 0);

    const initW = Math.max(240, container.clientWidth || 360);
    const initH = Math.max(260, container.clientHeight || 340);
    renderer.setSize(initW, initH);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.replaceChildren();
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x0a1610, 0.048);

    // 31° museum portrait lens reduces wide-angle distortion
    const camera = new THREE.PerspectiveCamera(31, initW / initH, 0.1, 40);
    camera.position.set(
      CAMERA_PRESETS.hero.x,
      CAMERA_PRESETS.hero.y,
      CAMERA_PRESETS.hero.z
    );

    // Mandatory studio environment map via RoomEnvironment
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    // 3-Point Warm/Cool Gallery Rig + Emerald Forest Bounce + GPU Studio Softboxes
    const hemiLight = new THREE.HemisphereLight(0xa7f3d0, 0x2d190b, 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.35);
    keyLight.position.set(3.2, 5.4, 3.8);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = isSoftwareGl ? 512 : 2048;
    keyLight.shadow.mapSize.height = isSoftwareGl ? 512 : 2048;
    keyLight.shadow.camera.left = -2.4;
    keyLight.shadow.camera.right = 2.4;
    keyLight.shadow.camera.top = 2.4;
    keyLight.shadow.camera.bottom = -2.4;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 14;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.02;
    keyLight.shadow.radius = 3.5;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x6ee7b7, 0.65);
    fillLight.position.set(-3.4, 2.1, 2.8);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xfbbf24, 1.55);
    rimLight.position.set(-2.8, 2.8, -3.2);
    scene.add(rimLight);

    const auraPointLight = new THREE.PointLight(0xfbbf24, 1.65, 7, 2);
    auraPointLight.position.set(0, 1.08, -0.52);
    scene.add(auraPointLight);

    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const warmSoftbox = new THREE.RectAreaLight(0xfff4dc, 2.4, 2.8, 1.8);
      warmSoftbox.position.set(2.8, 3.2, 3.0);
      warmSoftbox.lookAt(0, 0.75, 0);
      scene.add(warmSoftbox);

      const coolEdgeBox = new THREE.RectAreaLight(0x5eead4, 1.3, 2.2, 1.8);
      coolEdgeBox.position.set(-3.0, 2.0, -2.2);
      coolEdgeBox.lookAt(0, 0.75, 0);
      scene.add(coolEdgeBox);
    }

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableZoom = true;
    controls.minDistance = 2.8;
    controls.maxDistance = 6.2;
    controls.minPolarAngle = Math.PI * 0.2;
    controls.maxPolarAngle = Math.PI * 0.51;
    controls.target.set(0, 0.68, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.addEventListener('start', () => {
      stateRef.current.userDragging = true;
      stateRef.current.cameraGoal = null;
    });
    controls.addEventListener('end', () => {
      stateRef.current.userDragging = false;
    });

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const textures: ProceduralTexturePack = createProceduralTexturePack(maxAnisotropy);

    const stageGroup = new THREE.Group();
    scene.add(stageGroup);

    let pedestalRig: PedestalRigHandles | null = null;
    let creatureRig: TotemRigHandles | null = null;

    // Ambient Forest Fireflies / Golden Pollen Motes
    const MOTE_COUNT = 28;
    const motePositions = new Float32Array(MOTE_COUNT * 3);
    const moteSeeds = Array.from({ length: MOTE_COUNT }, (_, i) => ({
      angle: i * 1.37,
      radius: 0.7 + (i % 7) * 0.22,
      speed: 0.14 + (i % 5) * 0.05,
      phase: i * 0.43,
    }));
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
    const moteMat = new THREE.PointsMaterial({
      map: textures.moteMap,
      size: 0.14,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const forestMotes = new THREE.Points(moteGeo, moteMat);
    scene.add(forestMotes);

    // Level-Up Energy Egg Shell
    const energyShellMat = new THREE.MeshPhysicalMaterial({
      color: 0xfde047,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.5,
      transparent: true,
      opacity: 0,
      roughness: 0.12,
      metalness: 0.3,
      clearcoat: 1.0,
      depthWrite: false,
    });
    const energyShell = new THREE.Mesh(new THREE.IcosahedronGeometry(1.18, 2), energyShellMat);
    energyShell.position.set(0, 0.85, 0);
    energyShell.visible = false;
    scene.add(energyShell);

    // Level-Up Golden Light-Seed Particles (InstancedMesh, count = 42)
    const SEED_COUNT = 42;
    const seedMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.92,
    });
    const seedParticles = new THREE.InstancedMesh(
      new THREE.OctahedronGeometry(0.036, 0),
      seedMat,
      SEED_COUNT
    );
    seedParticles.frustumCulled = false;
    seedParticles.visible = false;
    scene.add(seedParticles);

    const seedAngles = Array.from({ length: SEED_COUNT }, (_, i) => (i * 2.39996) % (Math.PI * 2));
    const seedSpeeds = Array.from({ length: SEED_COUNT }, (_, i) => 0.7 + (i % 5) * 0.28);

    // Dormant Forest Leaves / Dust Particles (InstancedMesh, count = 24)
    const LEAF_COUNT = 24;
    const leafMat = new THREE.MeshStandardMaterial({
      color: 0xa16207,
      roughness: 0.85,
      metalness: 0.05,
    });
    const leafGeo = new THREE.BoxGeometry(0.09, 0.01, 0.045);
    const dormantLeaves = new THREE.InstancedMesh(leafGeo, leafMat, LEAF_COUNT);
    dormantLeaves.frustumCulled = false;
    dormantLeaves.visible = false;
    scene.add(dormantLeaves);

    const rebuildSubject = () => {
      while (stageGroup.children.length > 0) {
        const child = stageGroup.children[0];
        stageGroup.remove(child);
        disposeObjectTree(child);
      }
      pedestalRig = buildCarvedPedestal(
        textures,
        stateRef.current.stage,
        stateRef.current.accentColor
      );
      creatureRig = buildTotemCreature3D(stateRef.current.animalId, textures);
      const scale = STAGE_MODEL_SCALE[stateRef.current.stage];
      creatureRig.root.scale.setScalar(scale);
      stageGroup.add(pedestalRig.group);
      stageGroup.add(creatureRig.root);
      auraPointLight.color.set(stateRef.current.accentColor);
      stateRef.current.rebuildRequested = false;

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }
    };

    rebuildSubject();

    // Handle Resize
    const resizeObserver = new ResizeObserver(() => {
      if (!mountRef.current) return;
      const w = Math.max(220, mountRef.current.clientWidth);
      const h = Math.max(240, mountRef.current.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let currentDampDormant = stateRef.current.mode === 'dormant' ? 1 : 0;

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 6);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 6);
    }

    const tick = () => {
      if (disposed) return;
      const delta = Math.min(0.08, clock.getDelta());
      const elapsed = clock.getElapsedTime();

      if (stateRef.current.rebuildRequested) {
        rebuildSubject();
      }

      const mode = stateRef.current.mode;
      const aId = stateRef.current.animalId;
      const baseScale = STAGE_MODEL_SCALE[stateRef.current.stage];

      // Smooth damped camera preset transition (yields immediately on OrbitControls drag)
      if (stateRef.current.cameraGoal && !stateRef.current.userDragging) {
        const g = stateRef.current.cameraGoal;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, g.x, 5.5, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, g.y, 5.5, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, g.z, 5.5, delta);
        if (
          Math.abs(camera.position.x - g.x) < 0.02 &&
          Math.abs(camera.position.y - g.y) < 0.02 &&
          Math.abs(camera.position.z - g.z) < 0.02
        ) {
          stateRef.current.cameraGoal = null;
        }
      }

      // Smooth dormant transition factor (0 = awake, 1 = sleeping)
      const targetDormant = mode === 'dormant' ? 1 : 0;
      currentDampDormant = THREE.MathUtils.damp(currentDampDormant, targetDormant, 4.5, delta);

      // Update gentle firefly dust motes around sanctuary pedestal
      const posAttr = moteGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < MOTE_COUNT; i++) {
        const m = moteSeeds[i];
        const ang = m.angle + elapsed * m.speed;
        const yLoop = ((elapsed * 0.14 + m.phase) % 2.1) + 0.08;
        posAttr.setXYZ(
          i,
          Math.cos(ang) * m.radius,
          yLoop,
          Math.sin(ang) * m.radius - 0.15
        );
      }
      posAttr.needsUpdate = true;
      moteMat.opacity = (1 - currentDampDormant * 0.85) * 0.82;

      if (creatureRig && pedestalRig) {
        // Gentle turntable sway when user isn't dragging
        if (!stateRef.current.userDragging && mode !== 'dormant') {
          stageGroup.rotation.y = Math.sin(elapsed * 0.42) * 0.26;
        }

        let rootScaleMul = 1;
        let bodyYOffset = 0;
        let bodyPitch = 0;
        let headYaw = 0;
        let headPitch = 0;
        let leftLimbRotX = 0;
        let rightLimbRotX = 0;
        let leftLimbRotZ = 0;
        let rightLimbRotZ = 0;
        let trunkPitch = 0;
        let earFlap = 0;
        let tailYaw = 0;
        let jawOpen = 0;
        let rippleProgress = 0;

        if (mode === 'dormant') {
          bodyYOffset = -0.14;
          bodyPitch = 0.22;
          headPitch = 0.42 + Math.sin(elapsed * 1.1) * 0.03;
          headYaw = 0.08;
        } else if (mode === 'levelup') {
          stateRef.current.levelUpElapsed += delta;
          const t = stateRef.current.levelUpElapsed;

          if (t < 0.85) {
            const vib = Math.sin(t * 48) * 0.032;
            creatureRig.root.position.x = vib;
            energyShell.visible = true;
            energyShellMat.opacity = Math.min(0.42, t * 0.55);
            energyShell.scale.setScalar(0.85 + t * 0.35);
            energyShell.rotation.y += delta * 2.5;
            seedParticles.visible = false;
          } else if (t < 2.65) {
            const burstT = t - 0.85;
            creatureRig.root.position.x = 0;
            energyShellMat.opacity = Math.max(0, 0.42 - burstT * 1.1);
            energyShell.scale.setScalar(1.15 + burstT * 0.85);
            if (energyShellMat.opacity <= 0.01) energyShell.visible = false;

            rootScaleMul = 1 + Math.sin(Math.min(1, burstT / 0.9) * Math.PI) * 0.16;
            bodyYOffset = Math.sin(Math.min(1, burstT / 1.1) * Math.PI) * 0.22;

            seedParticles.visible = true;
            for (let i = 0; i < SEED_COUNT; i++) {
              const ang = seedAngles[i] + burstT * 1.6;
              const spd = seedSpeeds[i];
              const radius = 0.35 + burstT * 1.15 * spd;
              const y = 0.45 + burstT * 1.45 * spd;
              _dummy.position.set(Math.cos(ang) * radius, y, Math.sin(ang) * radius);
              _dummy.rotation.set(burstT * 3, ang, 0);
              const s = Math.max(0.01, 1.25 - burstT * 0.58);
              _dummy.scale.setScalar(s);
              _dummy.updateMatrix();
              seedParticles.setMatrixAt(i, _dummy.matrix);
            }
            seedParticles.instanceMatrix.needsUpdate = true;

            if (!stateRef.current.userDragging && !stateRef.current.cameraGoal) {
              camera.position.z = THREE.MathUtils.damp(camera.position.z, 3.85, 3.5, delta);
            }
          } else {
            energyShell.visible = false;
            seedParticles.visible = false;
            creatureRig.root.position.x = 0;
            stateRef.current.mode = 'idle';
            stateRef.current.idleCycleElapsed = 0;
            setAnimMode('idle');
            onModeChange?.('idle');
          }
        } else {
          energyShell.visible = false;
          seedParticles.visible = false;
          creatureRig.root.position.x = 0;
          if (!stateRef.current.userDragging && !stateRef.current.cameraGoal) {
            const targetZ = CAMERA_PRESETS[stateRef.current.cameraPreset].z;
            camera.position.z = THREE.MathUtils.damp(camera.position.z, targetZ, 2.5, delta);
          }

          stateRef.current.idleCycleElapsed = (stateRef.current.idleCycleElapsed + delta) % 7.5;
          const cyc = stateRef.current.idleCycleElapsed;
          const breath = Math.sin(elapsed * 2.1) * 0.022;
          bodyYOffset = breath;

          const inAction = cyc < 3.4;
          const p = inAction ? cyc / 3.4 : 0;

          if (aId === 'gorille_plaines') {
            headYaw = Math.sin(elapsed * 1.2) * 0.16;
            if (inAction) {
              const beat = Math.sin(p * Math.PI * 6);
              const lift = Math.sin(p * Math.PI);
              bodyYOffset += lift * 0.08;
              bodyPitch = -lift * 0.16;
              leftLimbRotX = -lift * (0.95 + beat * 0.24);
              rightLimbRotX = -lift * (0.95 - beat * 0.24);
              leftLimbRotZ = lift * 0.26;
              rightLimbRotZ = -lift * 0.26;
            }
          } else if (aId === 'tortue_luth') {
            if (inAction) {
              const swimArc = Math.sin(Math.min(1, p * 1.35) * Math.PI);
              bodyYOffset += swimArc * 0.36;
              bodyPitch = -swimArc * 0.14;
              leftLimbRotZ = Math.sin(p * Math.PI * 4) * 0.42;
              rightLimbRotZ = -Math.sin(p * Math.PI * 4) * 0.42;
              if (p > 0.55) {
                rippleProgress = (p - 0.55) / 0.45;
              }
            } else {
              leftLimbRotZ = Math.sin(elapsed * 1.8) * 0.1;
              rightLimbRotZ = -Math.sin(elapsed * 1.8) * 0.1;
            }
          } else if (aId === 'panthere_gabon') {
            tailYaw = Math.sin(elapsed * 2.6) * 0.35;
            headYaw = Math.sin(elapsed * 1.1) * 0.22;
            if (inAction) {
              const crouch = Math.sin(p * Math.PI);
              bodyYOffset -= crouch * 0.08;
              bodyPitch = crouch * 0.12;
            }
          } else if (aId === 'elephant_foret') {
            earFlap = Math.sin(elapsed * 1.9) * 0.12;
            if (inAction) {
              const salute = Math.sin(p * Math.PI);
              trunkPitch = -salute * 0.72;
              earFlap += salute * 0.28;
              headPitch = -salute * 0.12;
            }
          } else if (aId === 'calao_casque') {
            headYaw = Math.sin(elapsed * 1.7) * 0.28;
            if (inAction) {
              const hop = Math.abs(Math.sin(p * Math.PI * 2)) * 0.18;
              bodyYOffset += hop;
              leftLimbRotZ = Math.sin(p * Math.PI * 4) * 0.35;
              rightLimbRotZ = -Math.sin(p * Math.PI * 4) * 0.35;
            }
          } else {
            headYaw = Math.sin(elapsed * 1.8) * 0.32;
            if (inAction) {
              const callWave = Math.sin(p * Math.PI);
              leftLimbRotZ = callWave * 0.24;
              rightLimbRotZ = -callWave * 0.24;
              jawOpen = Math.max(0, Math.sin(p * Math.PI * 3)) * 0.35;
            }
          }
        }

        creatureRig.root.scale.setScalar(baseScale * rootScaleMul);
        const baseY = aId === 'tortue_luth' ? 0.46 : 0;
        creatureRig.bodyGroup.position.y = THREE.MathUtils.damp(
          creatureRig.bodyGroup.position.y,
          baseY + bodyYOffset,
          9,
          delta
        );
        creatureRig.bodyGroup.rotation.x = THREE.MathUtils.damp(
          creatureRig.bodyGroup.rotation.x,
          (aId === 'tortue_luth' ? -0.18 : 0) + bodyPitch,
          8,
          delta
        );
        creatureRig.headGroup.rotation.y = THREE.MathUtils.damp(
          creatureRig.headGroup.rotation.y,
          headYaw,
          8,
          delta
        );
        creatureRig.headGroup.rotation.x = THREE.MathUtils.damp(
          creatureRig.headGroup.rotation.x,
          headPitch,
          8,
          delta
        );

        if (creatureRig.leftLimb) {
          creatureRig.leftLimb.rotation.x = THREE.MathUtils.damp(
            creatureRig.leftLimb.rotation.x,
            leftLimbRotX,
            10,
            delta
          );
          creatureRig.leftLimb.rotation.z = THREE.MathUtils.damp(
            creatureRig.leftLimb.rotation.z,
            leftLimbRotZ,
            10,
            delta
          );
        }
        if (creatureRig.rightLimb) {
          creatureRig.rightLimb.rotation.x = THREE.MathUtils.damp(
            creatureRig.rightLimb.rotation.x,
            rightLimbRotX,
            10,
            delta
          );
          creatureRig.rightLimb.rotation.z = THREE.MathUtils.damp(
            creatureRig.rightLimb.rotation.z,
            rightLimbRotZ,
            10,
            delta
          );
        }
        if (creatureRig.tailGroup) {
          creatureRig.tailGroup.rotation.y = tailYaw;
        }
        if (creatureRig.trunkGroup) {
          creatureRig.trunkGroup.rotation.x = THREE.MathUtils.damp(
            creatureRig.trunkGroup.rotation.x,
            trunkPitch,
            8,
            delta
          );
        }
        if (creatureRig.leftEar && creatureRig.rightEar) {
          creatureRig.leftEar.rotation.y = -earFlap;
          creatureRig.rightEar.rotation.y = earFlap;
        }
        if (creatureRig.beakJaw) {
          creatureRig.beakJaw.rotation.x = Math.PI / 1.65 + jawOpen;
        }

        for (let i = 0; i < creatureRig.tintableMaterials.length; i++) {
          const mat = creatureRig.tintableMaterials[i];
          _targetColor.copy(creatureRig.baseColors[i]).lerp(_mutedColor, currentDampDormant * 0.55);
          mat.color.copy(_targetColor);
        }

        // Aura ring & soft radial glow disc modulation
        const auraMat = pedestalRig.auraRing.material as THREE.MeshStandardMaterial;
        const glowMat = pedestalRig.auraGlowDisc.material as THREE.MeshBasicMaterial;
        const activeAuraFactor = 1 - currentDampDormant;
        const pulse = 1 + Math.sin(elapsed * 2.2) * 0.1;
        auraMat.emissiveIntensity =
          (stateRef.current.stage >= 3 ? 1.25 : 0.55) * activeAuraFactor * pulse;
        auraMat.opacity = (stateRef.current.stage >= 2 ? 0.88 : 0.42) * activeAuraFactor + 0.08;
        glowMat.opacity = (stateRef.current.stage >= 4 ? 0.55 : 0.3) * activeAuraFactor * pulse;
        auraPointLight.intensity = 1.65 * activeAuraFactor * pulse;

        for (let i = 0; i < pedestalRig.waterRippleRings.length; i++) {
          const ring = pedestalRig.waterRippleRings[i];
          const rMat = ring.material as THREE.MeshBasicMaterial;
          if (rippleProgress > 0) {
            const pOffset = (rippleProgress + i * 0.25) % 1;
            ring.scale.setScalar(0.8 + pOffset * 1.9);
            rMat.opacity = Math.max(0, (1 - pOffset) * 0.65);
          } else {
            rMat.opacity = 0;
          }
        }

        if (currentDampDormant > 0.08) {
          dormantLeaves.visible = true;
          for (let i = 0; i < LEAF_COUNT; i++) {
            const angle = i * 1.1 + elapsed * 0.35;
            const fallProgress = (elapsed * 0.22 + i * 0.17) % 1;
            const y = 1.85 - fallProgress * 1.78;
            const rad = 0.25 + (i % 6) * 0.16;
            _dummy.position.set(Math.cos(angle) * rad, y, Math.sin(angle) * rad);
            _dummy.rotation.set(elapsed + i, angle, Math.sin(elapsed + i) * 0.5);
            _dummy.scale.setScalar(currentDampDormant);
            _dummy.updateMatrix();
            dormantLeaves.setMatrixAt(i, _dummy.matrix);
          }
          dormantLeaves.instanceMatrix.needsUpdate = true;
        } else {
          dormantLeaves.visible = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.dispose();
      disposeObjectTree(scene);
      textures.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (!webglReady) {
    return (
      <div className="w-full h-[325px] sm:h-[375px] rounded-2xl bg-black/30 border border-white/10 flex flex-col items-center justify-center p-4 text-center text-xs text-slate-300">
        <span>
          {tr(
            'Aperçu 3D interactif indisponible sur ce navigateur.',
            'Interactive 3D view unavailable on this browser.',
            'العرض ثلاثي الأبعاد غير متاح في هذا المتصفح.'
          )}
        </span>
      </div>
    );
  }

  return (
    <div
      className="relative w-full h-[325px] sm:h-[375px] rounded-2xl overflow-hidden border border-amber-500/25 select-none shadow-inner"
      style={{
        background:
          'radial-gradient(circle at 50% 42%, rgba(28, 66, 46, 0.72) 0%, rgba(12, 24, 18, 0.92) 62%, rgba(7, 12, 9, 0.98) 100%)',
      }}
    >
      {/* Dedicated isolated WebGL mount (zero sibling React HUD elements inside mountRef) */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Top Static Spec Strip (No pulsating dots, no backdrop-filter over WebGL) */}
      <div className="pointer-events-none absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 text-[10px]">
        <span className="px-2.5 py-1 rounded-lg bg-[#0d1410]/85 border border-white/15 text-stone-200 font-semibold truncate">
          {materialLabel}
        </span>
        <span
          className={`px-2.5 py-1 rounded-lg bg-[#0d1410]/85 border font-mono font-bold tabular-nums shrink-0 ${
            animMode === 'dormant'
              ? 'border-amber-500/40 text-amber-300'
              : 'border-emerald-500/40 text-emerald-300'
          }`}
        >
          {animMode === 'dormant'
            ? tr(`Endormi · Vitalité ${vitalityPercent}%`, `Dormant · Vitality ${vitalityPercent}%`, `خامل · الحيوية ${vitalityPercent}%`)
            : tr(`Vitalité ${vitalityPercent}% · 3D`, `Vitality ${vitalityPercent}% · 3D`, `الحيوية ${vitalityPercent}% · 3D`)}
        </span>
      </div>

      {/* Collapsible Bottom Control Dock (Animations + Camera Angle Presets, Zero Viewport Occlusion) */}
      <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex flex-col items-center max-w-[96%]">
        <button
          type="button"
          onClick={() => setDockCollapsed((v) => !v)}
          aria-label={
            dockCollapsed
              ? tr('Afficher les contrôles 3D', 'Show 3D controls', 'إظهار عناصر التحكم')
              : tr('Masquer les contrôles 3D', 'Hide 3D controls', 'إخفاء عناصر التحكم')
          }
          className="px-2.5 py-0.5 rounded-t-lg bg-[#0d1410]/90 border border-b-0 border-white/15 text-[10px] font-bold text-stone-300 hover:text-white flex items-center gap-1"
        >
          {dockCollapsed ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          <span>{dockCollapsed ? tr('Atelier 3D', '3D Controls', 'التحكم 3D') : tr('Masquer', 'Hide', 'إخفاء')}</span>
        </button>

        {!dockCollapsed && (
          <div className="rounded-xl bg-[#0d1410]/92 border border-white/15 p-1 flex flex-wrap items-center justify-center gap-1 shadow-lg">
            <button
              type="button"
              onClick={() => handleSelectMode('idle')}
              className={`min-h-[34px] px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition ${
                animMode === 'idle'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'text-stone-200 hover:bg-white/10'
              }`}
            >
              <Sparkles className="w-3 h-3" />
              <span>{tr('Vie', 'Idle', 'نشط')}</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectMode('levelup')}
              className={`min-h-[34px] px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition ${
                animMode === 'levelup'
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-stone-200 hover:bg-white/10'
              }`}
            >
              <Zap className="w-3 h-3" />
              <span>{tr('Évolution', 'Level Up', 'ترقية')}</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectMode('dormant')}
              className={`min-h-[34px] px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition ${
                animMode === 'dormant'
                  ? 'bg-stone-500 text-white'
                  : 'text-stone-200 hover:bg-white/10'
              }`}
            >
              <Moon className="w-3 h-3" />
              <span>{tr('Endormi', 'Dormant', 'نائم')}</span>
            </button>

            <span aria-hidden="true" className="w-px h-5 bg-white/15 mx-0.5 hidden sm:inline-block" />

            <div className="flex items-center gap-0.5 text-[10px]">
              <Camera className="w-3 h-3 text-amber-300/80 mx-1 hidden sm:inline-block" />
              {(
                [
                  { id: 'hero', label: '3/4' },
                  { id: 'front', label: tr('Face', 'Front', 'أمام') },
                  { id: 'profile', label: tr('Profil', 'Side', 'جانب') },
                ] as Array<{ id: CameraPresetId; label: string }>
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelectCameraPreset(p.id)}
                  className={`min-h-[32px] px-2 py-1 rounded-lg font-bold transition ${
                    cameraPreset === p.id
                      ? 'bg-white/20 text-amber-200'
                      : 'text-stone-300 hover:bg-white/10'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
