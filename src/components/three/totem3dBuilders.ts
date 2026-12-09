/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as THREE from 'three';
import type { TotemAnimalId } from '../../types';

export interface TotemRigHandles {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftLimb?: THREE.Object3D;
  rightLimb?: THREE.Object3D;
  tailGroup?: THREE.Object3D;
  trunkGroup?: THREE.Object3D;
  leftEar?: THREE.Object3D;
  rightEar?: THREE.Object3D;
  beakJaw?: THREE.Object3D;
  tintableMaterials: THREE.MeshStandardMaterial[];
  baseColors: THREE.Color[];
}

export interface PedestalRigHandles {
  group: THREE.Group;
  auraRing: THREE.Mesh;
  auraGlowDisc: THREE.Mesh;
  waterRippleRings: THREE.Mesh[];
  stageStars: THREE.InstancedMesh;
}

export interface ProceduralTexturePack {
  woodMap: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  ebonyMap: THREE.CanvasTexture;
  ebonyBump: THREE.CanvasTexture;
  ivoryMap: THREE.CanvasTexture;
  ivoryBump: THREE.CanvasTexture;
  jadeMap: THREE.CanvasTexture;
  jadeBump: THREE.CanvasTexture;
  bronzeMap: THREE.CanvasTexture;
  bronzeBump: THREE.CanvasTexture;
  shadowMap: THREE.CanvasTexture;
  haloGlowMap: THREE.CanvasTexture;
  moteMap: THREE.CanvasTexture;
  dispose: () => void;
}

// ============================================================================
// 1. PROCEDURAL PBR TEXTURES (ALBEDO sRGB + LINEAR BUMP MAPS + GLOW SPRITES)
// ============================================================================

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function makeArtisanTexturePair(
  baseHex: string,
  streakHex: string,
  highlightHex: string,
  anisotropy: number,
  mode: 'wood' | 'ebony' | 'ivory' | 'bronze' | 'jade',
  seed: number
): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const size = 512;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');

  const rand = seededRand(seed);

  if (aCtx && bCtx) {
    aCtx.fillStyle = baseHex;
    aCtx.fillRect(0, 0, size, size);

    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);

    if (mode === 'wood' || mode === 'ebony') {
      // Cathedral wood grain + artisan chisel gouge marks
      for (let i = 0; i < 140; i++) {
        const y = (i / 140) * size;
        const amp = 6 + rand() * 14;
        const phase = rand() * Math.PI * 2;
        const isHi = i % 3 === 0;

        aCtx.strokeStyle = isHi ? highlightHex : streakHex;
        aCtx.globalAlpha = mode === 'ebony' ? 0.14 + rand() * 0.14 : 0.18 + rand() * 0.16;
        aCtx.lineWidth = 1 + rand() * 3.2;
        aCtx.beginPath();
        aCtx.moveTo(0, y);
        aCtx.bezierCurveTo(
          size * 0.33,
          y + Math.sin(phase) * amp,
          size * 0.66,
          y - Math.cos(phase) * amp,
          size,
          y
        );
        aCtx.stroke();

        bCtx.strokeStyle = isHi ? '#9e9e9e' : '#5e5e5e';
        bCtx.globalAlpha = 0.25;
        bCtx.lineWidth = 1.5 + rand() * 2;
        bCtx.beginPath();
        bCtx.moveTo(0, y);
        bCtx.bezierCurveTo(
          size * 0.33,
          y + Math.sin(phase) * amp,
          size * 0.66,
          y - Math.cos(phase) * amp,
          size,
          y
        );
        bCtx.stroke();
      }

      // Fine hand-carved gouge facets
      if (mode === 'ebony') {
        for (let g = 0; g < 220; g++) {
          const x = rand() * size;
          const y = rand() * size;
          const len = 14 + rand() * 28;
          const ang = (rand() - 0.5) * 0.35;
          bCtx.save();
          bCtx.translate(x, y);
          bCtx.rotate(ang);
          bCtx.fillStyle = rand() > 0.5 ? 'rgba(220,220,220,0.12)' : 'rgba(40,40,40,0.14)';
          bCtx.beginPath();
          bCtx.ellipse(0, 0, len, 3 + rand() * 3, 0, 0, Math.PI * 2);
          bCtx.fill();
          bCtx.restore();
        }
      }
    } else if (mode === 'bronze') {
      // Hammered bronze dimples + brushed patina highlights
      for (let i = 0; i < 320; i++) {
        const x = rand() * size;
        const y = rand() * size;
        const r = 4 + rand() * 14;
        const dark = rand() > 0.45;
        aCtx.fillStyle = dark ? streakHex : highlightHex;
        aCtx.globalAlpha = dark ? 0.08 : 0.09;
        aCtx.beginPath();
        aCtx.arc(x, y, r, 0, Math.PI * 2);
        aCtx.fill();

        const bGrad = bCtx.createRadialGradient(x, y, 1, x, y, r);
        bGrad.addColorStop(0, 'rgba(70,70,70,0.22)');
        bGrad.addColorStop(0.75, 'rgba(150,150,150,0.12)');
        bGrad.addColorStop(1, 'rgba(128,128,128,0)');
        bCtx.fillStyle = bGrad;
        bCtx.beginPath();
        bCtx.arc(x, y, r, 0, Math.PI * 2);
        bCtx.fill();
      }
      // Fine brushed lines
      for (let l = 0; l < 110; l++) {
        const y = rand() * size;
        aCtx.strokeStyle = l % 2 === 0 ? highlightHex : streakHex;
        aCtx.globalAlpha = 0.08;
        aCtx.lineWidth = 1;
        aCtx.beginPath();
        aCtx.moveTo(0, y);
        aCtx.lineTo(size, y + (rand() - 0.5) * 6);
        aCtx.stroke();
      }
    } else if (mode === 'jade') {
      // Mineral jadeite veining + deep translucent mottling
      for (let i = 0; i < 85; i++) {
        const x = rand() * size;
        const y = rand() * size;
        const r = 14 + rand() * 44;
        const grad = aCtx.createRadialGradient(x, y, 2, x, y, r);
        grad.addColorStop(0, i % 3 === 0 ? highlightHex : streakHex);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        aCtx.globalAlpha = 0.18;
        aCtx.fillStyle = grad;
        aCtx.beginPath();
        aCtx.arc(x, y, r, 0, Math.PI * 2);
        aCtx.fill();
      }
      // Mineral veins
      for (let v = 0; v < 26; v++) {
        aCtx.strokeStyle = highlightHex;
        aCtx.globalAlpha = 0.22;
        aCtx.lineWidth = 1.2 + rand() * 1.8;
        aCtx.beginPath();
        let vx = rand() * size;
        let vy = rand() * size;
        aCtx.moveTo(vx, vy);
        for (let s = 0; s < 5; s++) {
          vx += (rand() - 0.3) * 60;
          vy += (rand() - 0.5) * 45;
          aCtx.lineTo(vx, vy);
        }
        aCtx.stroke();
      }
    } else {
      // Vegetable Ivory Schreger cross-hatching + subtle warm patina
      for (let i = 0; i < 240; i++) {
        const x = rand() * size;
        const y = rand() * size;
        aCtx.strokeStyle = i % 2 === 0 ? highlightHex : streakHex;
        aCtx.globalAlpha = 0.14;
        aCtx.lineWidth = 1 + rand() * 1.5;
        aCtx.beginPath();
        aCtx.arc(x, y, 16 + rand() * 34, rand() * Math.PI, rand() * Math.PI + 1.2);
        aCtx.stroke();

        bCtx.strokeStyle = i % 2 === 0 ? '#969696' : '#6c6c6c';
        bCtx.globalAlpha = 0.12;
        bCtx.lineWidth = 1;
        bCtx.beginPath();
        bCtx.arc(x, y, 14 + rand() * 28, rand() * Math.PI, rand() * Math.PI + 1.1);
        bCtx.stroke();
      }
    }

    aCtx.globalAlpha = 1;
    bCtx.globalAlpha = 1;
  }

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = Math.max(1, anisotropy);
  map.needsUpdate = true;

  const bump = new THREE.CanvasTexture(bumpCanvas);
  // Linear NoColorSpace for bump/data textures
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.anisotropy = Math.max(1, anisotropy);
  bump.needsUpdate = true;

  return { map, bump };
}

function makeRadialGlowTexture(
  stops: Array<[number, string]>,
  size = 256
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const half = size / 2;
    const grad = ctx.createRadialGradient(half, half, 2, half, half, half - 4);
    for (const [offset, color] of stops) {
      grad.addColorStop(offset, color);
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export function createProceduralTexturePack(maxAnisotropy: number): ProceduralTexturePack {
  const wood = makeArtisanTexturePair('#5d371d', '#2d1709', '#945b33', maxAnisotropy, 'wood', 101);
  const ebony = makeArtisanTexturePair('#241d1a', '#0c0908', '#4b3b32', maxAnisotropy, 'ebony', 202);
  const ivory = makeArtisanTexturePair('#efe3cb', '#c9ae85', '#fffaf0', maxAnisotropy, 'ivory', 303);
  const jade = makeArtisanTexturePair('#125c52', '#052b26', '#4fd1b5', maxAnisotropy, 'jade', 404);
  const bronze = makeArtisanTexturePair('#9e6635', '#4c2c12', '#eab376', maxAnisotropy, 'bronze', 505);

  const shadowMap = makeRadialGlowTexture([
    [0, 'rgba(0,0,0,0.74)'],
    [0.5, 'rgba(0,0,0,0.34)'],
    [1, 'rgba(0,0,0,0)'],
  ]);

  const haloGlowMap = makeRadialGlowTexture([
    [0, 'rgba(253,224,71,0.75)'],
    [0.35, 'rgba(245,158,11,0.34)'],
    [0.72, 'rgba(217,119,6,0.09)'],
    [1, 'rgba(0,0,0,0)'],
  ]);

  const moteMap = makeRadialGlowTexture(
    [
      [0, 'rgba(255,252,225,1)'],
      [0.35, 'rgba(253,224,71,0.85)'],
      [0.75, 'rgba(245,158,11,0.22)'],
      [1, 'rgba(0,0,0,0)'],
    ],
    128
  );

  return {
    woodMap: wood.map,
    woodBump: wood.bump,
    ebonyMap: ebony.map,
    ebonyBump: ebony.bump,
    ivoryMap: ivory.map,
    ivoryBump: ivory.bump,
    jadeMap: jade.map,
    jadeBump: jade.bump,
    bronzeMap: bronze.map,
    bronzeBump: bronze.bump,
    shadowMap,
    haloGlowMap,
    moteMap,
    dispose: () => {
      wood.map.dispose();
      wood.bump.dispose();
      ebony.map.dispose();
      ebony.bump.dispose();
      ivory.map.dispose();
      ivory.bump.dispose();
      jade.map.dispose();
      jade.bump.dispose();
      bronze.map.dispose();
      bronze.bump.dispose();
      shadowMap.dispose();
      haloGlowMap.dispose();
      moteMap.dispose();
    },
  };
}

// ============================================================================
// 2. ORGANIC SCULPTURAL GEOMETRY BUILDERS (LOFT, TAPERED TUBE, BEVELED EXTRUDE)
// ============================================================================

interface LoftRing {
  center: [number, number, number];
  rx: number;
  rz: number;
  tiltX?: number;
  ridgeAmp?: number;
  ridgeCount?: number;
}

function createSculptedLoftGeometry(
  rings: LoftRing[],
  radialSegments = 24
): THREE.BufferGeometry {
  const numRings = rings.length;
  const cols = radialSegments + 1;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r < numRings; r++) {
    const ring = rings[r];
    const v = r / Math.max(1, numRings - 1);
    const tiltX = ring.tiltX ?? 0;
    const cosT = Math.cos(tiltX);
    const sinT = Math.sin(tiltX);
    const ridgeAmp = ring.ridgeAmp ?? 0;
    const ridgeCount = ring.ridgeCount ?? 0;

    for (let c = 0; c <= radialSegments; c++) {
      const u = c / radialSegments;
      const theta = u * Math.PI * 2;
      const ridgeMod = ridgeAmp > 0 ? 1 + ridgeAmp * Math.cos(theta * ridgeCount) : 1;
      const lx = Math.cos(theta) * ring.rx * ridgeMod;
      const lz = Math.sin(theta) * ring.rz * ridgeMod;

      // Apply forward/back cross-section tilt around X
      const wy = -lz * sinT;
      const wz = lz * cosT;

      positions.push(ring.center[0] + lx, ring.center[1] + wy, ring.center[2] + wz);
      uvs.push(u, v);
    }
  }

  for (let r = 0; r < numRings - 1; r++) {
    for (let c = 0; c < radialSegments; c++) {
      const a = r * cols + c;
      const b = (r + 1) * cols + c;
      const cIdx = (r + 1) * cols + (c + 1);
      const d = r * cols + (c + 1);
      indices.push(a, d, b);
      indices.push(d, cIdx, b);
    }
  }

  // Cap bottom and top seamlessly at ring centers
  const bottomCenterIdx = positions.length / 3;
  positions.push(rings[0].center[0], rings[0].center[1], rings[0].center[2]);
  uvs.push(0.5, 0);
  for (let c = 0; c < radialSegments; c++) {
    indices.push(bottomCenterIdx, c, c + 1);
  }

  const topCenterIdx = positions.length / 3;
  const lastRing = rings[numRings - 1];
  const lastStart = (numRings - 1) * cols;
  positions.push(lastRing.center[0], lastRing.center[1], lastRing.center[2]);
  uvs.push(0.5, 1);
  for (let c = 0; c < radialSegments; c++) {
    indices.push(topCenterIdx, lastStart + c + 1, lastStart + c);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createTaperedTubeGeometry(
  curve: THREE.Curve<THREE.Vector3>,
  tubularSegments: number,
  radiusFn: (t: number) => number,
  radialSegments = 14
): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const cols = radialSegments + 1;
  const p = new THREE.Vector3();
  const vertex = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    curve.getPointAt(t, p);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const radius = Math.max(0.002, radiusFn(t));

    for (let j = 0; j <= radialSegments; j++) {
      const u = j / radialSegments;
      const vAng = u * Math.PI * 2;
      const sin = Math.sin(vAng);
      const cos = -Math.cos(vAng);
      vertex.x = p.x + radius * (cos * N.x + sin * B.x);
      vertex.y = p.y + radius * (cos * N.y + sin * B.y);
      vertex.z = p.z + radius * (cos * N.z + sin * B.z);
      positions.push(vertex.x, vertex.y, vertex.z);
      uvs.push(u, t);
    }
  }

  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * cols + j;
      const b = (i + 1) * cols + j;
      const c = (i + 1) * cols + (j + 1);
      const d = i * cols + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  // Cap start and end
  const startCenterIdx = positions.length / 3;
  const p0 = curve.getPointAt(0);
  positions.push(p0.x, p0.y, p0.z);
  uvs.push(0.5, 0);
  for (let j = 0; j < radialSegments; j++) {
    indices.push(startCenterIdx, j + 1, j);
  }

  const endCenterIdx = positions.length / 3;
  const p1 = curve.getPointAt(1);
  const lastRow = tubularSegments * cols;
  positions.push(p1.x, p1.y, p1.z);
  uvs.push(0.5, 1);
  for (let j = 0; j < radialSegments; j++) {
    indices.push(endCenterIdx, lastRow + j, lastRow + j + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createBeveledExtrusion(
  drawShape: (shape: THREE.Shape) => void,
  depth: number,
  bevelSize = 0.025,
  bevelThickness = 0.025,
  curveSegments = 16
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  drawShape(shape);
  const geo = new THREE.ExtrudeGeometry(shape, {
    steps: 2,
    depth,
    bevelEnabled: true,
    bevelThickness,
    bevelSize,
    bevelSegments: 4,
    curveSegments,
  });
  geo.translate(0, 0, -depth * 0.5);
  geo.computeVertexNormals();
  return geo;
}

function createLeatherbackCarapaceGeometry(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.58, 44, 30, 0, Math.PI * 2, 0, Math.PI * 0.56);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);

    // Normalize horizontal coords
    const nx = vx / 0.58;
    const nz = vz / 0.58;

    // Hydrodynamic teardrop width (wider front shoulders, tapered tail)
    const widthScale = 0.94 - nz * -0.18 - Math.max(0, -nz) * 0.34;
    const x = vx * widthScale;
    const z = vz * 1.44;

    // Sculpted 5 longitudinal Leatherback keels/ridges
    const rFactor = Math.max(0, 1 - nz * nz * 0.45);
    const k0 = Math.exp(-Math.pow(nx / 0.11, 2)) * 0.068;
    const k1 = Math.exp(-Math.pow((Math.abs(nx) - 0.38) / 0.1, 2)) * 0.056;
    const k2 = Math.exp(-Math.pow((Math.abs(nx) - 0.72) / 0.1, 2)) * 0.04;
    const ridgeLift = (k0 + k1 + k2) * rFactor;

    // Subtle organic osteoderm undulation + marginal flare
    const flare = vy < 0.06 ? (0.06 - vy) * 0.5 : 0;
    const y = vy * 0.56 + ridgeLift;
    pos.setXYZ(i, x * (1 + flare), y, z * (1 + flare * 0.5));
  }
  geo.computeVertexNormals();
  return geo;
}

// ============================================================================
// 3. CARVED GABON ROSEWOOD & HAMMERED BRONZE PEDESTAL (REFERENCE IMAGE 4)
// ============================================================================

export function buildCarvedPedestal(
  textures: ProceduralTexturePack,
  stage: 1 | 2 | 3 | 4 | 5,
  accentHex: string
): PedestalRigHandles {
  const group = new THREE.Group();

  const bronzeMat = new THREE.MeshPhysicalMaterial({
    map: textures.bronzeMap,
    bumpMap: textures.bronzeBump,
    bumpScale: 0.018,
    color: 0xd09255,
    metalness: 0.86,
    roughness: 0.28,
    anisotropy: 0.72,
    clearcoat: 0.25,
    clearcoatRoughness: 0.35,
  });

  const carvedWoodMat = new THREE.MeshPhysicalMaterial({
    map: textures.woodMap,
    bumpMap: textures.woodBump,
    bumpScale: 0.024,
    color: 0x6b3e20,
    metalness: 0.08,
    roughness: 0.62,
    clearcoat: 0.28,
    clearcoatRoughness: 0.44,
  });

  const darkTrimMat = new THREE.MeshPhysicalMaterial({
    map: textures.ebonyMap,
    bumpMap: textures.ebonyBump,
    bumpScale: 0.02,
    color: 0x2a1f19,
    metalness: 0.14,
    roughness: 0.45,
    clearcoat: 0.3,
  });

  const fernReliefMat = new THREE.MeshStandardMaterial({
    map: textures.bronzeMap,
    bumpMap: textures.bronzeBump,
    bumpScale: 0.015,
    color: 0x2e6f4a,
    metalness: 0.35,
    roughness: 0.42,
  });

  // Sculpted Lathe tiered pedestal plinth (sits flush below y = 0.0)
  const latheProfile = [
    new THREE.Vector2(0.0, -0.26),
    new THREE.Vector2(1.58, -0.26),
    new THREE.Vector2(1.56, -0.21),
    new THREE.Vector2(1.48, -0.17),
    new THREE.Vector2(1.44, -0.11),
    new THREE.Vector2(1.36, -0.07),
    new THREE.Vector2(1.32, -0.03),
    new THREE.Vector2(1.26, 0.01),
    new THREE.Vector2(1.18, 0.015),
    new THREE.Vector2(1.14, 0.0),
    new THREE.Vector2(0.0, 0.0),
  ];
  const plinthGeo = new THREE.LatheGeometry(latheProfile, 64);
  plinthGeo.computeVertexNormals();
  const plinthMesh = new THREE.Mesh(plinthGeo, carvedWoodMat);
  plinthMesh.castShadow = true;
  plinthMesh.receiveShadow = true;
  group.add(plinthMesh);

  // Hammered bronze top plate recessed slightly inside the wood rim
  const topBronzePlate = new THREE.Mesh(
    new THREE.CylinderGeometry(1.18, 1.2, 0.025, 56),
    bronzeMat
  );
  topBronzePlate.position.y = -0.002;
  topBronzePlate.receiveShadow = true;
  group.add(topBronzePlate);

  // Outer raised bronze collar & ebony bead ring
  const outerRim = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.048, 20, 72), bronzeMat);
  outerRim.rotation.x = Math.PI / 2;
  outerRim.position.y = 0.012;
  outerRim.castShadow = true;
  outerRim.receiveShadow = true;
  group.add(outerRim);

  const midCollar = new THREE.Mesh(new THREE.TorusGeometry(1.43, 0.026, 14, 64), darkTrimMat);
  midCollar.rotation.x = Math.PI / 2;
  midCollar.position.y = -0.11;
  group.add(midCollar);

  // Sculpted beveled Gabonese fern fronds wrapping symmetrically around the rim
  const leafGeo = createBeveledExtrusion(
    (s) => {
      s.moveTo(0, 0);
      s.quadraticCurveTo(0.11, 0.14, 0.07, 0.34);
      s.quadraticCurveTo(0.02, 0.44, 0, 0.49);
      s.quadraticCurveTo(-0.02, 0.44, -0.07, 0.34);
      s.quadraticCurveTo(-0.11, 0.14, 0, 0);
    },
    0.018,
    0.01,
    0.01,
    12
  );

  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    const frond = new THREE.Mesh(leafGeo, fernReliefMat);
    frond.position.set(Math.cos(angle) * 0.72, 0.016, Math.sin(angle) * 0.72);
    frond.rotation.x = -Math.PI / 2;
    frond.rotation.z = -angle + Math.PI / 2;
    frond.receiveShadow = true;
    group.add(frond);
  }

  // Soft radial contact shadow grounded on top plate
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.18, 2.18),
    new THREE.MeshBasicMaterial({
      map: textures.shadowMap,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.015;
  group.add(contactShadow);

  // Sacred Equatorial Golden Halo (layered bronze ring + soft atmospheric radial glow)
  const auraColor = new THREE.Color(accentHex);
  const auraRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.24, 0.028, 18, 72),
    new THREE.MeshStandardMaterial({
      color: auraColor,
      emissive: auraColor,
      emissiveIntensity: stage >= 3 ? 1.25 : 0.55,
      metalness: 0.65,
      roughness: 0.22,
      transparent: true,
      opacity: stage >= 2 ? 0.88 : 0.42,
    })
  );
  auraRing.position.set(0, 1.06, -0.52);
  group.add(auraRing);

  const auraGlowDisc = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 3.2),
    new THREE.MeshBasicMaterial({
      map: textures.haloGlowMap,
      color: auraColor,
      transparent: true,
      opacity: stage >= 4 ? 0.52 : 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  auraGlowDisc.position.set(0, 1.06, -0.55);
  group.add(auraGlowDisc);

  // Water ripple rings for Leatherback Turtle swim splash
  const waterRippleRings: THREE.Mesh[] = [];
  for (let i = 0; i < 2; i++) {
    const ripple = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.52, 56),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    ripple.rotation.x = -Math.PI / 2;
    ripple.position.y = 0.025 + i * 0.005;
    group.add(ripple);
    waterRippleRings.push(ripple);
  }

  // Sculpted 3D Star Gems orbiting upper halo (InstancedMesh, count = 5)
  const starGeo = createBeveledExtrusion(
    (s) => {
      const spikes = 4;
      for (let i = 0; i < spikes * 2; i++) {
        const rad = i % 2 === 0 ? 0.075 : 0.028;
        const a = (i / (spikes * 2)) * Math.PI * 2;
        if (i === 0) s.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else s.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      s.closePath();
    },
    0.024,
    0.008,
    0.008,
    4
  );
  const starMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.35,
    metalness: 0.7,
    roughness: 0.16,
  });
  const stageStars = new THREE.InstancedMesh(starGeo, starMat, 5);
  stageStars.frustumCulled = false;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 5; i++) {
    if (i < stage) {
      const angle = (i - (stage - 1) / 2) * 0.38;
      dummy.position.set(Math.sin(angle) * 1.34, 1.06 + Math.cos(angle) * 1.34, -0.5);
      dummy.rotation.set(0, 0, -angle);
      dummy.scale.setScalar(stage === 5 ? 1.15 : 0.92);
    } else {
      dummy.position.set(0, -10, 0);
      dummy.scale.setScalar(0.001);
    }
    dummy.updateMatrix();
    stageStars.setMatrixAt(i, dummy.matrix);
  }
  stageStars.instanceMatrix.needsUpdate = true;
  group.add(stageStars);

  return {
    group,
    auraRing,
    auraGlowDisc,
    waterRippleRings,
    stageStars,
  };
}

// ============================================================================
// 4. MUSEUM-GRADE SCULPTED 3D CREATURES (ALL 6 GABON TOTEMS)
// ============================================================================

export function buildTotemCreature3D(
  animalId: TotemAnimalId,
  textures: ProceduralTexturePack
): TotemRigHandles {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  const headGroup = new THREE.Group();
  const tintableMaterials: THREE.MeshStandardMaterial[] = [];

  const trackMat = <T extends THREE.MeshStandardMaterial>(mat: T): T => {
    tintableMaterials.push(mat);
    return mat;
  };

  root.add(bodyGroup);

  let leftLimb: THREE.Object3D | undefined;
  let rightLimb: THREE.Object3D | undefined;
  let tailGroup: THREE.Object3D | undefined;
  let trunkGroup: THREE.Object3D | undefined;
  let leftEar: THREE.Object3D | undefined;
  let rightEar: THREE.Object3D | undefined;
  let beakJaw: THREE.Object3D | undefined;

  if (animalId === 'gorille_plaines') {
    // ── FLAGSHIP SCULPTED EBONY & BRONZE SILVERBACK GORILLA (Reference Image 4) ──
    const ebonyMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        map: textures.ebonyMap,
        bumpMap: textures.ebonyBump,
        bumpScale: 0.025,
        color: 0x352720,
        roughness: 0.44,
        metalness: 0.12,
        clearcoat: 0.34,
        clearcoatRoughness: 0.38,
      })
    );
    const silverbackMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        map: textures.ebonyMap,
        bumpMap: textures.ebonyBump,
        bumpScale: 0.02,
        color: 0xa8b3be,
        roughness: 0.36,
        metalness: 0.32,
        clearcoat: 0.25,
      })
    );
    const bronzeSkinMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        map: textures.bronzeMap,
        bumpMap: textures.bronzeBump,
        bumpScale: 0.015,
        color: 0x865635,
        roughness: 0.28,
        metalness: 0.62,
        anisotropy: 0.55,
      })
    );
    const eyeMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.85,
      roughness: 0.1,
    });

    // Organic continuous sculpted Gorilla torso (hips -> heavy belly -> wide muscular lats -> trapezius)
    const torsoGeo = createSculptedLoftGeometry(
      [
        { center: [0, 0.32, -0.34], rx: 0.28, rz: 0.24, tiltX: 0.35 },
        { center: [0, 0.52, -0.24], rx: 0.4, rz: 0.34, tiltX: 0.32 },
        { center: [0, 0.78, -0.08], rx: 0.48, rz: 0.4, tiltX: 0.24 },
        { center: [0, 1.02, 0.08], rx: 0.45, rz: 0.34, tiltX: 0.16 },
        { center: [0, 1.18, 0.16], rx: 0.28, rz: 0.24, tiltX: 0.1 },
      ],
      28
    );
    const torso = new THREE.Mesh(torsoGeo, ebonyMat);
    torso.castShadow = true;
    torso.receiveShadow = true;
    bodyGroup.add(torso);

    // Chiseled Silverback Mantle (sculpted beveled dorsal plate resting cleanly over upper back)
    const mantleGeo = createSculptedLoftGeometry(
      [
        { center: [0, 0.44, -0.34], rx: 0.26, rz: 0.16, tiltX: 0.34 },
        { center: [0, 0.68, -0.24], rx: 0.39, rz: 0.22, tiltX: 0.28 },
        { center: [0, 0.94, -0.1], rx: 0.41, rz: 0.2, tiltX: 0.18 },
        { center: [0, 1.1, 0.02], rx: 0.24, rz: 0.12, tiltX: 0.1 },
      ],
      22
    );
    const silverMantle = new THREE.Mesh(mantleGeo, silverbackMat);
    silverMantle.castShadow = true;
    bodyGroup.add(silverMantle);

    // Sculpted Bronze Pectoral Plates
    const pecGeo = createBeveledExtrusion(
      (s) => {
        s.moveTo(-0.34, -0.14);
        s.quadraticCurveTo(-0.2, 0.22, 0, 0.14);
        s.quadraticCurveTo(0.2, 0.22, 0.34, -0.14);
        s.quadraticCurveTo(0.18, -0.26, 0, -0.18);
        s.quadraticCurveTo(-0.18, -0.26, -0.34, -0.14);
      },
      0.11,
      0.04,
      0.04,
      16
    );
    const chestPlate = new THREE.Mesh(pecGeo, bronzeSkinMat);
    chestPlate.position.set(0, 0.88, 0.26);
    chestPlate.rotation.x = -0.22;
    chestPlate.castShadow = true;
    bodyGroup.add(chestPlate);

    // Sculpted Hind Legs + Rounded Plantigrade Feet
    [-1, 1].forEach((side) => {
      const thighGeo = createSculptedLoftGeometry(
        [
          { center: [side * 0.28, 0.12, -0.28], rx: 0.12, rz: 0.13 },
          { center: [side * 0.28, 0.28, -0.32], rx: 0.16, rz: 0.17 },
          { center: [side * 0.24, 0.46, -0.3], rx: 0.17, rz: 0.18 },
        ],
        18
      );
      const thigh = new THREE.Mesh(thighGeo, ebonyMat);
      thigh.castShadow = true;
      bodyGroup.add(thigh);

      const footGeo = createBeveledExtrusion(
        (s) => {
          s.moveTo(-0.11, -0.18);
          s.quadraticCurveTo(-0.13, 0.1, -0.07, 0.2);
          s.quadraticCurveTo(0, 0.24, 0.07, 0.2);
          s.quadraticCurveTo(0.13, 0.1, 0.11, -0.18);
          s.quadraticCurveTo(0, -0.22, -0.11, -0.18);
        },
        0.075,
        0.025,
        0.025,
        12
      );
      const foot = new THREE.Mesh(footGeo, bronzeSkinMat);
      foot.rotation.x = Math.PI / 2;
      foot.position.set(side * 0.28, 0.06, -0.22);
      foot.castShadow = true;
      bodyGroup.add(foot);
    });

    // Articulated Tapered Muscular Forelimbs with Sculpted Fists & Knuckles
    const buildArm = (side: -1 | 1) => {
      const armPivot = new THREE.Group();
      armPivot.position.set(side * 0.46, 1.0, 0.06);

      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(side * 0.11, -0.34, 0.08),
        new THREE.Vector3(side * 0.07, -0.66, 0.2),
        new THREE.Vector3(side * 0.02, -0.88, 0.24),
      ]);
      const armMesh = new THREE.Mesh(
        createTaperedTubeGeometry(
          armCurve,
          20,
          (t) => 0.175 - t * 0.045 + Math.sin(t * Math.PI) * 0.032,
          16
        ),
        ebonyMat
      );
      armMesh.castShadow = true;
      armPivot.add(armMesh);

      const fistGeo = createBeveledExtrusion(
        (s) => {
          s.moveTo(-0.1, -0.08);
          s.quadraticCurveTo(-0.13, 0.08, 0, 0.12);
          s.quadraticCurveTo(0.13, 0.08, 0.1, -0.08);
          s.quadraticCurveTo(0, -0.11, -0.1, -0.08);
        },
        0.13,
        0.035,
        0.035,
        12
      );
      const fist = new THREE.Mesh(fistGeo, bronzeSkinMat);
      fist.position.set(side * 0.02, -0.92, 0.26);
      fist.castShadow = true;
      armPivot.add(fist);

      return armPivot;
    };

    leftLimb = buildArm(-1);
    rightLimb = buildArm(1);
    bodyGroup.add(leftLimb, rightLimb);

    // Sculpted Gorilla Cranium, Sagittal Crest, Curved Brow Arch & Jaw
    headGroup.position.set(0, 1.27, 0.24);
    const craniumGeo = createSculptedLoftGeometry(
      [
        { center: [0, -0.2, 0.02], rx: 0.21, rz: 0.23 },
        { center: [0, -0.04, 0.01], rx: 0.26, rz: 0.27 },
        { center: [0, 0.12, -0.02], rx: 0.23, rz: 0.24 },
        { center: [0, 0.28, -0.05], rx: 0.11, rz: 0.17 },
      ],
      22
    );
    const cranium = new THREE.Mesh(craniumGeo, ebonyMat);
    cranium.castShadow = true;
    headGroup.add(cranium);

    // Sculpted curved brow arch (replaces BoxGeometry!)
    const browGeo = createBeveledExtrusion(
      (s) => {
        s.moveTo(-0.19, -0.02);
        s.quadraticCurveTo(-0.1, 0.055, 0, 0.025);
        s.quadraticCurveTo(0.1, 0.055, 0.19, -0.02);
        s.quadraticCurveTo(0.08, -0.04, 0, -0.02);
        s.quadraticCurveTo(-0.08, -0.04, -0.19, -0.02);
      },
      0.11,
      0.022,
      0.022,
      14
    );
    const brow = new THREE.Mesh(browGeo, bronzeSkinMat);
    brow.position.set(0, 0.09, 0.22);
    brow.castShadow = true;
    headGroup.add(brow);

    // Sculpted muzzle & prominent jaw
    const muzzleGeo = createSculptedLoftGeometry(
      [
        { center: [0, -0.18, 0.16], rx: 0.14, rz: 0.12 },
        { center: [0, -0.06, 0.19], rx: 0.17, rz: 0.15 },
        { center: [0, 0.04, 0.17], rx: 0.13, rz: 0.11 },
      ],
      18
    );
    const muzzle = new THREE.Mesh(muzzleGeo, bronzeSkinMat);
    muzzle.castShadow = true;
    headGroup.add(muzzle);

    // Recessed nostrils & expressive eyes
    [-1, 1].forEach((side) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 12), eyeMat);
      eye.position.set(side * 0.095, 0.045, 0.245);
      headGroup.add(eye);

      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), bronzeSkinMat);
      ear.scale.set(0.45, 1, 0.85);
      ear.position.set(side * 0.24, 0.03, -0.02);
      headGroup.add(ear);
    });
    bodyGroup.add(headGroup);
  } else if (animalId === 'tortue_luth') {
    // ── CARVED ATLANTIC JADE & COPPER-GOLD LEATHERBACK TURTLE (Reference Image 3 & 5) ──
    const jadeMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        map: textures.jadeMap,
        bumpMap: textures.jadeBump,
        bumpScale: 0.014,
        color: 0x1e7e6e,
        roughness: 0.22,
        metalness: 0.16,
        clearcoat: 0.85,
        clearcoatRoughness: 0.14,
      })
    );
    const ridgeGoldMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        map: textures.bronzeMap,
        bumpMap: textures.bronzeBump,
        bumpScale: 0.012,
        color: 0x5eead4,
        emissive: 0x0f766e,
        emissiveIntensity: 0.32,
        roughness: 0.22,
        metalness: 0.72,
        anisotropy: 0.6,
      })
    );
    const plastronMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        map: textures.ivoryMap,
        bumpMap: textures.ivoryBump,
        bumpScale: 0.014,
        color: 0xd6c39c,
        roughness: 0.42,
        metalness: 0.08,
        clearcoat: 0.35,
      })
    );

    bodyGroup.position.set(0, 0.46, 0);
    bodyGroup.rotation.x = -0.18;

    // Anatomical teardrop Leatherback shell with 5 sculpted dorsal ridges!
    const carapace = new THREE.Mesh(createLeatherbackCarapaceGeometry(), jadeMat);
    carapace.castShadow = true;
    carapace.receiveShadow = true;
    bodyGroup.add(carapace);

    const belly = new THREE.Mesh(
      createSculptedLoftGeometry(
        [
          { center: [0, -0.14, 0], rx: 0.38, rz: 0.56 },
          { center: [0, -0.02, 0], rx: 0.48, rz: 0.72 },
        ],
        24
      ),
      plastronMat
    );
    bodyGroup.add(belly);

    // 5 inlaid glowing teal/gold keel ribs tracing the dorsal ridges
    [-0.36, -0.19, 0, 0.19, 0.36].forEach((rx, idx) => {
      const centerBoost = 1 - Math.abs(idx - 2) * 0.16;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(rx * 0.78, 0.12 * centerBoost, 0.62 * centerBoost),
        new THREE.Vector3(rx * 1.02, 0.36 * centerBoost, 0.06),
        new THREE.Vector3(rx * 0.52, 0.12 * centerBoost, -0.76 * centerBoost),
      ]);
      const ridge = new THREE.Mesh(
        createTaperedTubeGeometry(curve, 22, (t) => 0.012 + Math.sin(t * Math.PI) * 0.015, 8),
        ridgeGoldMat
      );
      ridge.castShadow = true;
      bodyGroup.add(ridge);
    });

    // Sweeping Hydrofoil Fore-Flippers (extruded beveled airfoil blades!)
    const flipperGeo = createBeveledExtrusion(
      (s) => {
        s.moveTo(0, 0.04);
        s.quadraticCurveTo(0.32, 0.14, 0.78, -0.14);
        s.quadraticCurveTo(0.86, -0.22, 0.74, -0.26);
        s.quadraticCurveTo(0.38, -0.16, 0.02, -0.09);
        s.closePath();
      },
      0.036,
      0.016,
      0.016,
      18
    );

    const buildFlipper = (side: -1 | 1) => {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.42, -0.02, 0.32);
      const blade = new THREE.Mesh(flipperGeo, jadeMat);
      blade.scale.x = side;
      blade.rotation.x = Math.PI / 2 - 0.15;
      blade.rotation.z = side * -0.25;
      blade.castShadow = true;
      pivot.add(blade);
      return pivot;
    };

    leftLimb = buildFlipper(-1);
    rightLimb = buildFlipper(1);
    bodyGroup.add(leftLimb, rightLimb);

    // Sculpted Rear Paddles
    const rearPaddleGeo = createBeveledExtrusion(
      (s) => {
        s.moveTo(0, 0);
        s.quadraticCurveTo(0.18, 0.04, 0.28, -0.18);
        s.quadraticCurveTo(0.12, -0.24, -0.02, -0.08);
        s.closePath();
      },
      0.028,
      0.012,
      0.012,
      12
    );
    [-1, 1].forEach((side) => {
      const rear = new THREE.Mesh(rearPaddleGeo, jadeMat);
      rear.scale.x = side;
      rear.rotation.x = Math.PI / 2;
      rear.position.set(side * 0.22, -0.06, -0.68);
      rear.castShadow = true;
      bodyGroup.add(rear);
    });

    // Sculpted Turtle Neck & Beaked Head
    headGroup.position.set(0, 0.14, 0.76);
    const neck = new THREE.Mesh(
      createSculptedLoftGeometry(
        [
          { center: [0, -0.06, -0.16], rx: 0.14, rz: 0.13, tiltX: 0.4 },
          { center: [0, 0.01, -0.04], rx: 0.12, rz: 0.12, tiltX: 0.3 },
          { center: [0, 0.05, 0.08], rx: 0.13, rz: 0.16, tiltX: 0.1 },
        ],
        16
      ),
      jadeMat
    );
    headGroup.add(neck);

    const skull = new THREE.Mesh(
      createBeveledExtrusion(
        (s) => {
          s.moveTo(-0.11, -0.08);
          s.quadraticCurveTo(-0.13, 0.08, 0, 0.18);
          s.quadraticCurveTo(0.13, 0.08, 0.11, -0.08);
          s.closePath();
        },
        0.13,
        0.045,
        0.045,
        14
      ),
      jadeMat
    );
    skull.rotation.x = Math.PI / 2;
    skull.position.set(0, 0.05, 0.12);
    skull.castShadow = true;
    headGroup.add(skull);

    const eyeMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.55,
    });
    [-0.11, 0.11].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 10), eyeMat);
      eye.position.set(ex, 0.06, 0.16);
      headGroup.add(eye);
    });
    bodyGroup.add(headGroup);
  } else if (animalId === 'panthere_gabon') {
    // ── SLEEK SCULPTED EBONY & GOLD BLACK PANTHER ──
    const ebonyMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        map: textures.ebonyMap,
        bumpMap: textures.ebonyBump,
        bumpScale: 0.018,
        color: 0x1b1615,
        roughness: 0.28,
        metalness: 0.22,
        clearcoat: 0.45,
        clearcoatRoughness: 0.26,
      })
    );
    const goldInlayMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        map: textures.bronzeMap,
        bumpMap: textures.bronzeBump,
        bumpScale: 0.012,
        color: 0xf59e0b,
        roughness: 0.22,
        metalness: 0.85,
        anisotropy: 0.6,
      })
    );
    const eyeMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.0,
    });

    // Feline muscular arched torso (haunches -> tucked waist -> deep ribcage -> shoulder arch)
    const torso = new THREE.Mesh(
      createSculptedLoftGeometry(
        [
          { center: [0, 0.5, -0.48], rx: 0.16, rz: 0.18, tiltX: 0.25 },
          { center: [0, 0.56, -0.26], rx: 0.2, rz: 0.23, tiltX: 0.15 },
          { center: [0, 0.54, -0.02], rx: 0.17, rz: 0.2, tiltX: 0.05 },
          { center: [0, 0.62, 0.24], rx: 0.24, rz: 0.27, tiltX: -0.15 },
          { center: [0, 0.76, 0.42], rx: 0.16, rz: 0.17, tiltX: -0.35 },
        ],
        24
      ),
      ebonyMat
    );
    torso.castShadow = true;
    bodyGroup.add(torso);

    // 4 Tapered Muscular Limbs + Beveled Paws grounded at y=0
    const buildLeg = (lx: number, lz: number, curvePull: number) => {
      const legCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(lx, 0.56, lz),
        new THREE.Vector3(lx * 1.06, 0.3, lz + curvePull),
        new THREE.Vector3(lx, 0.06, lz + 0.04),
      ]);
      const leg = new THREE.Mesh(
        createTaperedTubeGeometry(legCurve, 14, (t) => 0.095 - t * 0.032, 12),
        ebonyMat
      );
      leg.castShadow = true;
      bodyGroup.add(leg);

      const paw = new THREE.Mesh(
        createBeveledExtrusion(
          (s) => {
            s.moveTo(-0.06, -0.07);
            s.quadraticCurveTo(-0.075, 0.07, 0, 0.1);
            s.quadraticCurveTo(0.075, 0.07, 0.06, -0.07);
            s.closePath();
          },
          0.045,
          0.015,
          0.015,
          10
        ),
        ebonyMat
      );
      paw.rotation.x = Math.PI / 2;
      paw.position.set(lx, 0.036, lz + 0.07);
      bodyGroup.add(paw);
    };

    buildLeg(-0.19, 0.28, 0.06);
    buildLeg(0.19, 0.28, 0.06);
    buildLeg(-0.18, -0.4, -0.1);
    buildLeg(0.18, -0.4, -0.1);

    // Graceful tapered S-curve tail
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.54, -0.5);
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.18, 0.04, -0.34),
      new THREE.Vector3(0.38, 0.28, -0.44),
      new THREE.Vector3(0.26, 0.54, -0.26),
    ]);
    const tailMesh = new THREE.Mesh(
      createTaperedTubeGeometry(tailCurve, 24, (t) => 0.055 * (1 - t * 0.62), 10),
      ebonyMat
    );
    tailMesh.castShadow = true;
    tailPivot.add(tailMesh);
    tailGroup = tailPivot;
    bodyGroup.add(tailPivot);

    // Angular Panther Skull, Cheekbones, Gold Brow Crest & Swept Ears
    headGroup.position.set(0, 0.9, 0.48);
    const skull = new THREE.Mesh(
      createSculptedLoftGeometry(
        [
          { center: [0, -0.12, -0.06], rx: 0.17, rz: 0.19 },
          { center: [0, 0.0, 0.02], rx: 0.21, rz: 0.23 },
          { center: [0, 0.14, -0.02], rx: 0.16, rz: 0.18 },
        ],
        20
      ),
      ebonyMat
    );
    skull.castShadow = true;
    headGroup.add(skull);

    const muzzle = new THREE.Mesh(
      createBeveledExtrusion(
        (s) => {
          s.moveTo(-0.08, -0.06);
          s.quadraticCurveTo(-0.09, 0.06, 0, 0.1);
          s.quadraticCurveTo(0.09, 0.06, 0.08, -0.06);
          s.closePath();
        },
        0.13,
        0.032,
        0.032,
        12
      ),
      ebonyMat
    );
    muzzle.rotation.x = Math.PI / 2;
    muzzle.position.set(0, -0.05, 0.17);
    headGroup.add(muzzle);

    // Carved gold tribal diamond inlaid on brow
    const foreheadGem = new THREE.Mesh(
      createBeveledExtrusion(
        (s) => {
          s.moveTo(0, 0.055);
          s.lineTo(0.035, 0);
          s.lineTo(0, -0.055);
          s.lineTo(-0.035, 0);
          s.closePath();
        },
        0.025,
        0.008,
        0.008,
        4
      ),
      goldInlayMat
    );
    foreheadGem.position.set(0, 0.11, 0.21);
    headGroup.add(foreheadGem);

    const earGeo = createBeveledExtrusion(
      (s) => {
        s.moveTo(-0.05, 0);
        s.quadraticCurveTo(0, 0.14, 0.05, 0);
        s.closePath();
      },
      0.03,
      0.01,
      0.01,
      8
    );
    [-1, 1].forEach((side) => {
      const ear = new THREE.Mesh(earGeo, ebonyMat);
      ear.position.set(side * 0.13, 0.14, -0.02);
      ear.rotation.z = side * -0.28;
      ear.rotation.y = side * 0.2;
      headGroup.add(ear);

      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 10), eyeMat);
      eye.scale.set(1.3, 0.72, 0.85);
      eye.position.set(side * 0.085, 0.04, 0.21);
      eye.rotation.z = side * -0.18;
      headGroup.add(eye);
    });
    bodyGroup.add(headGroup);
  } else if (animalId === 'elephant_foret') {
    // ── CARVED VEGETABLE IVORY & PADOUK FOREST ELEPHANT ──
    const ivoryMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        map: textures.ivoryMap,
        bumpMap: textures.ivoryBump,
        bumpScale: 0.016,
        color: 0xf4ead5,
        roughness: 0.3,
        metalness: 0.06,
        clearcoat: 0.45,
        clearcoatRoughness: 0.28,
        sheen: 0.25,
        sheenColor: new THREE.Color(0xfff7e6),
      })
    );
    const tuskGoldMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        map: textures.bronzeMap,
        bumpMap: textures.bronzeBump,
        bumpScale: 0.01,
        color: 0xe9c492,
        roughness: 0.22,
        metalness: 0.56,
        clearcoat: 0.4,
      })
    );
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x3b2313, roughness: 0.15 });

    // Sculpted Elephant body with high rounded shoulders & sloped back
    const torso = new THREE.Mesh(
      createSculptedLoftGeometry(
        [
          { center: [0, 0.64, -0.52], rx: 0.28, rz: 0.28, tiltX: 0.25 },
          { center: [0, 0.72, -0.24], rx: 0.42, rz: 0.44, tiltX: 0.1 },
          { center: [0, 0.74, 0.08], rx: 0.45, rz: 0.48 },
          { center: [0, 0.82, 0.34], rx: 0.38, rz: 0.4, tiltX: -0.15 },
        ],
        26
      ),
      ivoryMat
    );
    torso.castShadow = true;
    bodyGroup.add(torso);

    // 4 Tapered Columnar Legs with Bronze Toenail Trim
    [
      [-0.24, 0.24],
      [0.24, 0.24],
      [-0.24, -0.34],
      [0.24, -0.34],
    ].forEach(([lx, lz]) => {
      const legGeo = createSculptedLoftGeometry(
        [
          { center: [lx, 0.02, lz], rx: 0.135, rz: 0.145 },
          { center: [lx, 0.28, lz], rx: 0.115, rz: 0.12 },
          { center: [lx, 0.56, lz], rx: 0.14, rz: 0.145 },
        ],
        18
      );
      const leg = new THREE.Mesh(legGeo, ivoryMat);
      leg.castShadow = true;
      bodyGroup.add(leg);
    });

    headGroup.position.set(0, 0.98, 0.44);
    const cranium = new THREE.Mesh(
      createSculptedLoftGeometry(
        [
          { center: [0, -0.18, 0.02], rx: 0.24, rz: 0.24 },
          { center: [0, 0.02, 0.02], rx: 0.3, rz: 0.3 },
          { center: [0, 0.24, -0.02], rx: 0.22, rz: 0.22 },
        ],
        22
      ),
      ivoryMat
    );
    cranium.castShadow = true;
    headGroup.add(cranium);

    // Sculpted Rounded Gabon Forest Elephant Ears (ExtrudeGeometry with smooth bevel!)
    const earGeo = createBeveledExtrusion(
      (s) => {
        s.moveTo(0, 0.12);
        s.bezierCurveTo(0.28, 0.34, 0.46, 0.16, 0.42, -0.14);
        s.bezierCurveTo(0.38, -0.36, 0.12, -0.34, 0, -0.18);
        s.closePath();
      },
      0.038,
      0.018,
      0.018,
      16
    );
    const makeEar = (side: -1 | 1) => {
      const earPivot = new THREE.Group();
      earPivot.position.set(side * 0.24, 0.05, -0.06);
      const ear = new THREE.Mesh(earGeo, ivoryMat);
      ear.scale.x = side;
      ear.rotation.y = side * -0.45;
      ear.castShadow = true;
      earPivot.add(ear);
      return earPivot;
    };
    leftEar = makeEar(-1);
    rightEar = makeEar(1);
    headGroup.add(leftEar, rightEar);

    // Tapered Curved Ivory Tusks
    [-1, 1].forEach((side) => {
      const tuskCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.12, -0.1, 0.2),
        new THREE.Vector3(side * 0.22, -0.24, 0.42),
        new THREE.Vector3(side * 0.16, -0.12, 0.62),
      ]);
      const tusk = new THREE.Mesh(
        createTaperedTubeGeometry(tuskCurve, 18, (t) => 0.048 * (1 - t * 0.85), 12),
        tuskGoldMat
      );
      tusk.castShadow = true;
      headGroup.add(tusk);
    });

    // Articulated Tapered Ringed Trunk
    const trunkPivot = new THREE.Group();
    trunkPivot.position.set(0, -0.06, 0.24);
    const trunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, -0.25, 0.13),
      new THREE.Vector3(0, -0.48, 0.07),
      new THREE.Vector3(0, -0.5, 0.24),
    ]);
    const trunkMesh = new THREE.Mesh(
      createTaperedTubeGeometry(
        trunkCurve,
        24,
        (t) => (0.105 - t * 0.062) * (1 + 0.06 * Math.sin(t * 40)),
        14
      ),
      ivoryMat
    );
    trunkMesh.castShadow = true;
    trunkPivot.add(trunkMesh);
    trunkGroup = trunkPivot;
    headGroup.add(trunkPivot);

    [-0.16, 0.16].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 10), eyeMat);
      eye.position.set(ex, 0.06, 0.26);
      headGroup.add(eye);
    });
    bodyGroup.add(headGroup);
  } else if (animalId === 'calao_casque') {
    // ── MAHOGANY & GOLDEN-AMBER YELLOW-CASQUED HORNBILL ON CARVED BRANCH ──
    const mahoganyMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        map: textures.woodMap,
        bumpMap: textures.woodBump,
        bumpScale: 0.018,
        color: 0x853214,
        roughness: 0.4,
        metalness: 0.14,
        clearcoat: 0.35,
      })
    );
    const casqueGoldMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        map: textures.bronzeMap,
        bumpMap: textures.bronzeBump,
        bumpScale: 0.012,
        color: 0xfacc15,
        roughness: 0.24,
        metalness: 0.55,
        clearcoat: 0.45,
      })
    );
    const darkFeatherMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        map: textures.ebonyMap,
        bumpMap: textures.ebonyBump,
        bumpScale: 0.02,
        color: 0x262220,
        roughness: 0.46,
        metalness: 0.16,
        clearcoat: 0.28,
      })
    );
    const perchMat = new THREE.MeshStandardMaterial({
      map: textures.woodMap,
      bumpMap: textures.woodBump,
      bumpScale: 0.024,
      color: 0x4b2b16,
      roughness: 0.72,
    });

    // Carved rainforest perch branch
    const branchCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.56, 0.06, -0.05),
      new THREE.Vector3(0, 0.14, 0.04),
      new THREE.Vector3(0.56, 0.08, -0.06),
    ]);
    const branch = new THREE.Mesh(
      createTaperedTubeGeometry(branchCurve, 18, (t) => 0.055 + Math.sin(t * Math.PI) * 0.022, 12),
      perchMat
    );
    branch.castShadow = true;
    bodyGroup.add(branch);

    // Sculpted teardrop bird torso
    const torso = new THREE.Mesh(
      createSculptedLoftGeometry(
        [
          { center: [0, 0.32, -0.1], rx: 0.14, rz: 0.16, tiltX: 0.25 },
          { center: [0, 0.62, 0], rx: 0.3, rz: 0.31, tiltX: 0.18 },
          { center: [0, 0.92, 0.08], rx: 0.24, rz: 0.25, tiltX: 0.12 },
          { center: [0, 1.08, 0.12], rx: 0.14, rz: 0.15 },
        ],
        22
      ),
      mahoganyMat
    );
    torso.castShadow = true;
    bodyGroup.add(torso);

    // Layered beveled tail fan (replaces BoxGeometry!)
    const tailFanGeo = createBeveledExtrusion(
      (s) => {
        s.moveTo(-0.07, 0);
        s.lineTo(-0.18, -0.58);
        s.quadraticCurveTo(0, -0.66, 0.18, -0.58);
        s.lineTo(0.07, 0);
        s.closePath();
      },
      0.032,
      0.012,
      0.012,
      12
    );
    const tail = new THREE.Mesh(tailFanGeo, darkFeatherMat);
    tail.position.set(0, 0.42, -0.2);
    tail.rotation.x = 0.56;
    tail.castShadow = true;
    bodyGroup.add(tail);

    // Feet gripping branch
    [-0.11, 0.11].forEach((fx) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.036, 0.24, 12), casqueGoldMat);
      leg.position.set(fx, 0.22, 0.04);
      bodyGroup.add(leg);
    });

    // Sculpted Feathered Wings
    const wingGeo = createBeveledExtrusion(
      (s) => {
        s.moveTo(0, 0.12);
        s.bezierCurveTo(0.16, 0.06, 0.24, -0.24, 0.14, -0.58);
        s.quadraticCurveTo(0.02, -0.64, -0.04, -0.26);
        s.closePath();
      },
      0.045,
      0.016,
      0.016,
      14
    );
    const makeWing = (side: -1 | 1) => {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.25, 0.84, 0);
      const wing = new THREE.Mesh(wingGeo, darkFeatherMat);
      wing.rotation.y = side * (Math.PI / 2 - 0.18);
      wing.castShadow = true;
      pivot.add(wing);
      return pivot;
    };
    leftLimb = makeWing(-1);
    rightLimb = makeWing(1);
    bodyGroup.add(leftLimb, rightLimb);

    // Head + Curved Sculpted Golden Casque & Scimitar Bill
    headGroup.position.set(0, 1.15, 0.12);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 18), mahoganyMat);
    skull.castShadow = true;
    headGroup.add(skull);

    const casqueProfile = createBeveledExtrusion(
      (s) => {
        s.moveTo(-0.02, 0.04);
        s.quadraticCurveTo(0.14, 0.24, 0.36, 0.14);
        s.quadraticCurveTo(0.4, 0.05, 0.24, 0.03);
        s.lineTo(-0.02, 0.02);
        s.closePath();
      },
      0.085,
      0.02,
      0.02,
      14
    );
    const casque = new THREE.Mesh(casqueProfile, casqueGoldMat);
    casque.rotation.y = -Math.PI / 2;
    casque.position.set(0, 0.04, 0.05);
    casque.castShadow = true;
    headGroup.add(casque);

    const billCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.01, 0.12),
      new THREE.Vector3(0, -0.01, 0.36),
      new THREE.Vector3(0, -0.1, 0.56),
    ]);
    const beak = new THREE.Mesh(
      createTaperedTubeGeometry(billCurve, 18, (t) => 0.075 * (1 - t * 0.88), 12),
      casqueGoldMat
    );
    beak.castShadow = true;
    headGroup.add(beak);

    const cobaltEyeMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.4,
    });
    [-0.12, 0.12].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 10), cobaltEyeMat);
      eye.position.set(ex, 0.03, 0.1);
      headGroup.add(eye);
    });
    bodyGroup.add(headGroup);
  } else {
    // ── GABON AFRICAN GREY PARROT WITH CRIMSON TAIL FAN ON BRANCH ──
    const graniteGreyMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        map: textures.ivoryMap,
        bumpMap: textures.ivoryBump,
        bumpScale: 0.014,
        color: 0x9aa8b8,
        roughness: 0.42,
        metalness: 0.12,
        sheen: 0.3,
        sheenColor: new THREE.Color(0xe2e8f0),
      })
    );
    const wingSlateMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        map: textures.ivoryMap,
        bumpMap: textures.ivoryBump,
        bumpScale: 0.014,
        color: 0x64748b,
        roughness: 0.46,
        metalness: 0.12,
      })
    );
    const crimsonTailMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xe11d48,
        emissive: 0x881337,
        emissiveIntensity: 0.28,
        roughness: 0.32,
        clearcoat: 0.3,
      })
    );
    const beakMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        map: textures.ebonyMap,
        color: 0x111827,
        roughness: 0.22,
        metalness: 0.25,
        clearcoat: 0.55,
      })
    );
    const perchMat = new THREE.MeshStandardMaterial({
      map: textures.woodMap,
      bumpMap: textures.woodBump,
      bumpScale: 0.022,
      color: 0x4b2b16,
      roughness: 0.72,
    });

    const branchCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.52, 0.06, -0.05),
      new THREE.Vector3(0, 0.14, 0.04),
      new THREE.Vector3(0.52, 0.08, -0.06),
    ]);
    const branch = new THREE.Mesh(
      createTaperedTubeGeometry(branchCurve, 18, (t) => 0.05 + Math.sin(t * Math.PI) * 0.02, 12),
      perchMat
    );
    branch.castShadow = true;
    bodyGroup.add(branch);

    const torso = new THREE.Mesh(
      createSculptedLoftGeometry(
        [
          { center: [0, 0.32, -0.08], rx: 0.14, rz: 0.15, tiltX: 0.22 },
          { center: [0, 0.6, 0], rx: 0.29, rz: 0.3, tiltX: 0.16 },
          { center: [0, 0.9, 0.05], rx: 0.23, rz: 0.24, tiltX: 0.08 },
          { center: [0, 1.06, 0.08], rx: 0.15, rz: 0.16 },
        ],
        22
      ),
      graniteGreyMat
    );
    torso.castShadow = true;
    bodyGroup.add(torso);

    // Signature Crimson Ogooué Tail Fan (3 fanned beveled feathers)
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.38, -0.2);
    const featherGeo = createBeveledExtrusion(
      (s) => {
        s.moveTo(-0.045, 0);
        s.lineTo(-0.075, -0.52);
        s.quadraticCurveTo(0, -0.58, 0.075, -0.52);
        s.lineTo(0.045, 0);
        s.closePath();
      },
      0.022,
      0.008,
      0.008,
      10
    );
    [-0.18, 0, 0.18].forEach((rotZ) => {
      const feather = new THREE.Mesh(featherGeo, crimsonTailMat);
      feather.rotation.x = 0.56;
      feather.rotation.z = rotZ;
      feather.castShadow = true;
      tailPivot.add(feather);
    });
    tailGroup = tailPivot;
    bodyGroup.add(tailPivot);

    [-0.11, 0.11].forEach((fx) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.22, 10), beakMat);
      leg.position.set(fx, 0.22, 0.04);
      bodyGroup.add(leg);
    });

    const wingGeo = createBeveledExtrusion(
      (s) => {
        s.moveTo(0, 0.1);
        s.bezierCurveTo(0.15, 0.05, 0.22, -0.24, 0.12, -0.52);
        s.quadraticCurveTo(0.02, -0.58, -0.04, -0.24);
        s.closePath();
      },
      0.042,
      0.015,
      0.015,
      14
    );
    const makeWing = (side: -1 | 1) => {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.24, 0.82, 0);
      const wing = new THREE.Mesh(wingGeo, wingSlateMat);
      wing.rotation.y = side * (Math.PI / 2 - 0.18);
      wing.castShadow = true;
      pivot.add(wing);
      return pivot;
    };
    leftLimb = makeWing(-1);
    rightLimb = makeWing(1);
    bodyGroup.add(leftLimb, rightLimb);

    // Parrot Head + Hooked Upper Beak + Articulated Lower Jaw
    headGroup.position.set(0, 1.12, 0.08);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.2, 22, 18), graniteGreyMat);
    skull.castShadow = true;
    headGroup.add(skull);

    const upperHookCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.03, 0.16),
      new THREE.Vector3(0, 0.01, 0.29),
      new THREE.Vector3(0, -0.08, 0.31),
    ]);
    const upperBeak = new THREE.Mesh(
      createTaperedTubeGeometry(upperHookCurve, 14, (t) => 0.072 * (1 - t * 0.86), 10),
      beakMat
    );
    upperBeak.castShadow = true;
    headGroup.add(upperBeak);

    const lowerJaw = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.13, 10), beakMat);
    lowerJaw.rotation.x = Math.PI / 1.65;
    lowerJaw.position.set(0, -0.05, 0.18);
    beakJaw = lowerJaw;
    headGroup.add(lowerJaw);

    const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
    const pupilMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1 });
    [-0.135, 0.135].forEach((ex) => {
      const mask = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), eyeWhiteMat);
      mask.scale.set(0.45, 0.82, 0.92);
      mask.position.set(ex, 0.04, 0.12);
      headGroup.add(mask);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.023, 10, 10), pupilMat);
      pupil.position.set(ex * 1.07, 0.04, 0.14);
      headGroup.add(pupil);
    });
    bodyGroup.add(headGroup);
  }

  const baseColors = tintableMaterials.map((m) => m.color.clone());

  return {
    root,
    bodyGroup,
    headGroup,
    leftLimb,
    rightLimb,
    tailGroup,
    trunkGroup,
    leftEar,
    rightEar,
    beakJaw,
    tintableMaterials,
    baseColors,
  };
}
