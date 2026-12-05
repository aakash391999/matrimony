import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { ChevronDown, ChevronUp, RotateCw, X } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';

interface VowelleRingAtelier3DProps {
  open: boolean;
  onClose: () => void;
}

type MetalFinishId = 'royal-gold' | 'rose-champagne' | 'platinum' | 'crimson-gold';
type GemId = 'diamond' | 'ruby' | 'emerald';
type CameraPresetId = 'hero' | 'crown' | 'macro' | 'profile';

interface FinishSpec {
  id: MetalFinishId;
  label: string;
  swatch: string;
  color: number;
  roughness: number;
  metalness: number;
  inlayColor: number;
}

interface GemSpec {
  id: GemId;
  label: string;
  swatch: string;
  color: number;
  attenuation: number;
  emissive: number;
}

const FINISH_SPECS: FinishSpec[] = [
  {
    id: 'royal-gold',
    label: '22K Gold',
    swatch: '#D4AF37',
    color: 0xd9b343,
    roughness: 0.16,
    metalness: 0.96,
    inlayColor: 0x8f0018,
  },
  {
    id: 'rose-champagne',
    label: 'Rose Gold',
    swatch: '#D89A8A',
    color: 0xe0a28f,
    roughness: 0.18,
    metalness: 0.94,
    inlayColor: 0x6b0b1f,
  },
  {
    id: 'platinum',
    label: 'Platinum',
    swatch: '#E5E7EB',
    color: 0xe7eaef,
    roughness: 0.13,
    metalness: 0.98,
    inlayColor: 0x9b001c,
  },
  {
    id: 'crimson-gold',
    label: 'Crimson Gold',
    swatch: '#B8001F',
    color: 0xb81a30,
    roughness: 0.24,
    metalness: 0.88,
    inlayColor: 0xd4af37,
  },
];

const GEM_SPECS: GemSpec[] = [
  {
    id: 'diamond',
    label: 'Diamond',
    swatch: '#F5FAFF',
    color: 0xf8fbff,
    attenuation: 0xddeeff,
    emissive: 0x161d2a,
  },
  {
    id: 'ruby',
    label: 'Burmese Ruby',
    swatch: '#C80828',
    color: 0xd80b2c,
    attenuation: 0x8f0018,
    emissive: 0x3b020c,
  },
  {
    id: 'emerald',
    label: 'Royal Emerald',
    swatch: '#0D7A52',
    color: 0x138c5e,
    attenuation: 0x064f33,
    emissive: 0x04281a,
  },
];

const CAMERA_PRESETS: Record<
  CameraPresetId,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  hero: { pos: [4.1, 2.85, 4.95], target: [0, 1.52, 0] },
  crown: { pos: [0.35, 4.9, 2.1], target: [0, 1.65, 0] },
  macro: { pos: [1.65, 2.75, 2.3], target: [0, 2.25, 0] },
  profile: { pos: [5.1, 1.72, 0.3], target: [0, 1.48, 0] },
};

// Pre-allocated module-level scratch math objects (zero GC inside animation loop)
const _scratchMat4 = new THREE.Matrix4();
const _scratchPos = new THREE.Vector3();
const _scratchQuat = new THREE.Quaternion();
const _scratchScale = new THREE.Vector3();
const _scratchEuler = new THREE.Euler();
const _scratchTargetPos = new THREE.Vector3();
const _scratchTargetLook = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createMarbleTextures(maxAnisotropy: number): {
  albedo: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  ctx.fillStyle = '#2A0B12';
  ctx.fillRect(0, 0, size, size);

  // Subtle dark burgundy-obsidian marble veining with gold mineral lines
  for (let i = 0; i < 34; i++) {
    ctx.beginPath();
    let x = (i / 34) * size;
    let y = 0;
    ctx.moveTo(x, y);
    while (y < size) {
      y += 28;
      x += Math.sin(y * 0.025 + i * 1.4) * 18 + (Math.cos(i * 2.1 + y * 0.01) * 8);
      ctx.lineTo(x, y);
    }
    const isGoldVein = i % 5 === 0;
    ctx.strokeStyle = isGoldVein
      ? 'rgba(212, 175, 55, 0.24)'
      : 'rgba(130, 32, 52, 0.28)';
    ctx.lineWidth = isGoldVein ? 1.6 : 3.2;
    ctx.stroke();
  }

  const albedo = new THREE.CanvasTexture(colorCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.wrapS = THREE.RepeatWrapping;
  albedo.wrapT = THREE.RepeatWrapping;
  albedo.anisotropy = maxAnisotropy;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rctx = roughCanvas.getContext('2d')!;
  rctx.fillStyle = '#707070';
  rctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 60; i++) {
    rctx.fillStyle = i % 2 === 0 ? 'rgba(165,165,165,0.18)' : 'rgba(55,55,55,0.18)';
    rctx.beginPath();
    rctx.arc(
      ((i * 89) % size),
      ((i * 137) % size),
      20 + (i % 45),
      0,
      Math.PI * 2
    );
    rctx.fill();
  }
  const roughness = new THREE.CanvasTexture(roughCanvas);
  roughness.wrapS = THREE.RepeatWrapping;
  roughness.wrapT = THREE.RepeatWrapping;
  roughness.anisotropy = maxAnisotropy;

  return { albedo, roughness };
}

function createRingEngravingTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#D9B343';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle brushed metal micro-lines
  for (let y = 0; y < canvas.height; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(255,244,210,0.08)' : 'rgba(90,62,12,0.08)';
    ctx.fillRect(0, y, canvas.width, 1);
  }

  ctx.fillStyle = 'rgba(72, 34, 8, 0.55)';
  ctx.font = '600 28px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PARINAY  ·  FOREVER  ·  PARINAY  ·  FOREVER', canvas.width / 2, canvas.height / 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 12, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(12, 2, 5, 0.72)');
  grad.addColorStop(0.55, 'rgba(18, 3, 7, 0.34)');
  grad.addColorStop(1, 'rgba(18, 3, 7, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a comfort-fit beveled ring band using LatheGeometry.
 */
function buildComfortBandGeometry(
  innerR: number,
  outerR: number,
  height: number,
  segments = 72
): THREE.LatheGeometry {
  const h = height / 2;
  const bevel = Math.min(0.035, (outerR - innerR) * 0.28);
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(innerR + bevel * 0.4, -h),
    new THREE.Vector2(outerR - bevel, -h),
    new THREE.Vector2(outerR, -h + bevel),
    new THREE.Vector2(outerR + 0.015, 0),
    new THREE.Vector2(outerR, h - bevel),
    new THREE.Vector2(outerR - bevel, h),
    new THREE.Vector2(innerR + bevel * 0.4, h),
    new THREE.Vector2(innerR, h - bevel * 0.8),
    new THREE.Vector2(innerR - 0.008, 0),
    new THREE.Vector2(innerR, -h + bevel * 0.8),
    new THREE.Vector2(innerR + bevel * 0.4, -h),
  ];
  const geo = new THREE.LatheGeometry(pts, segments);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates a brilliant-cut multi-faceted solitaire diamond geometry via LatheGeometry.
 */
function buildBrilliantGemGeometry(radius: number, height: number): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.001, -height * 0.58), // culet tip
    new THREE.Vector2(radius * 0.96, 0), // pavilion to girdle
    new THREE.Vector2(radius, height * 0.06), // girdle upper edge
    new THREE.Vector2(radius * 0.68, height * 0.34), // crown star facets
    new THREE.Vector2(radius * 0.52, height * 0.42), // table edge
    new THREE.Vector2(0.001, height * 0.42), // center of table
  ];
  const geo = new THREE.LatheGeometry(pts, 12);
  geo.computeVertexNormals();
  return geo;
}

export const VowelleRingAtelier3D: React.FC<VowelleRingAtelier3DProps> = ({
  open,
  onClose,
}) => {
  const { t } = useLanguage();
  const canvasMountRef = useRef<HTMLDivElement | null>(null);

  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [explodeAmount, setExplodeAmount] = useState(0);
  const [finishId, setFinishId] = useState<MetalFinishId>('royal-gold');
  const [gemId, setGemId] = useState<GemId>('diamond');
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('hero');
  const [autoOrbit, setAutoOrbit] = useState(true);

  // Refs synced to Three.js render loop without tearing down WebGL context
  const explodeTargetRef = useRef(0);
  const finishRef = useRef<MetalFinishId>('royal-gold');
  const gemRef = useRef<GemId>('diamond');
  const autoOrbitRef = useRef(true);
  const cameraGoalRef = useRef<{
    pos: [number, number, number];
    target: [number, number, number];
  } | null>(null);

  useEffect(() => {
    explodeTargetRef.current = explodeAmount;
  }, [explodeAmount]);

  useEffect(() => {
    finishRef.current = finishId;
  }, [finishId]);

  useEffect(() => {
    gemRef.current = gemId;
  }, [gemId]);

  useEffect(() => {
    autoOrbitRef.current = autoOrbit;
  }, [autoOrbit]);

  // Keyboard shortcuts: Escape closes modal, H toggles controls dock
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, open]);

  // Initialize Three.js WebGL scene once when opened
  useEffect(() => {
    if (!open) return;
    const container = canvasMountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    if (isSoftwareGl) {
      autoOrbitRef.current = false;
      setAutoOrbit(false);
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    const bgHex = 0x160308;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, 0.085);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 80);
    camera.position.set(...CAMERA_PRESETS.hero.pos);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    // Studio RoomEnvironment reflections on every device
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmrem.dispose();

    // OrbitControls with smooth exponential damping
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS.hero.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.0;
    controls.maxDistance = 8.8;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.minPolarAngle = 0.2;
    controls.update();

    const cancelCameraGoal = () => {
      cameraGoalRef.current = null;
    };
    controls.addEventListener('start', cancelCameraGoal);

    // --- 3-Point Warm/Cool Studio Lighting + Softboxes ---
    const hemiLight = new THREE.HemisphereLight(0xd9e4ff, 0x3b0914, 0.85);
    hemiLight.position.set(0, 12, 0);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 2.5);
    keyLight.position.set(4.5, 7.5, 4.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 20;
    keyLight.shadow.camera.left = -4.5;
    keyLight.shadow.camera.right = 4.5;
    keyLight.shadow.camera.top = 4.5;
    keyLight.shadow.camera.bottom = -4.5;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0xe53253, 12, 16, 1.8);
    rimLight.position.set(-4.2, 3.2, -3.5);
    scene.add(rimLight);

    const goldAccentLight = new THREE.PointLight(0xf6d57a, 9, 14, 1.8);
    goldAccentLight.position.set(3.4, 2.2, -3.2);
    scene.add(goldAccentLight);

    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const softboxTop = new THREE.RectAreaLight(0xfff5e4, 2.6, 5.5, 2.5);
      softboxTop.position.set(0, 5.6, 2.2);
      softboxTop.lookAt(0, 1.4, 0);
      scene.add(softboxTop);
    }

    // --- Procedural Textures ---
    const marbleMaps = createMarbleTextures(maxAniso);
    const engravingTex = createRingEngravingTexture(maxAniso);
    const contactShadowTex = createContactShadowTexture();

    // --- Materials ---
    const studioFloorMat = new THREE.MeshStandardMaterial({
      color: 0x140307,
      roughness: 0.92,
      metalness: 0.02,
    });

    const marbleMat = new THREE.MeshStandardMaterial({
      map: marbleMaps.albedo,
      roughnessMap: marbleMaps.roughness,
      roughness: 0.42,
      metalness: 0.06,
    });

    const pedestalGoldMat = new THREE.MeshPhysicalMaterial({
      color: 0xd4af37,
      metalness: 0.95,
      roughness: 0.2,
      anisotropy: 0.75,
    });

    const velvetMat = new THREE.MeshPhysicalMaterial({
      color: 0x4b0010,
      roughness: 0.94,
      metalness: 0.01,
      sheen: 0.72,
      sheenRoughness: 0.58,
      sheenColor: new THREE.Color(0xb80028),
    });

    const primaryMetalMat = new THREE.MeshPhysicalMaterial({
      color: FINISH_SPECS[0].color,
      map: engravingTex,
      metalness: FINISH_SPECS[0].metalness,
      roughness: FINISH_SPECS[0].roughness,
      anisotropy: 0.8,
      clearcoat: 0.25,
    });

    const inlayMat = new THREE.MeshPhysicalMaterial({
      color: FINISH_SPECS[0].inlayColor,
      metalness: 0.25,
      roughness: 0.42,
      clearcoat: 0.85,
      clearcoatRoughness: 0.14,
    });

    const prongMetalMat = new THREE.MeshPhysicalMaterial({
      color: FINISH_SPECS[0].color,
      metalness: 0.96,
      roughness: 0.12,
    });

    const solitaireGemMat = new THREE.MeshPhysicalMaterial({
      color: GEM_SPECS[0].color,
      emissive: GEM_SPECS[0].emissive,
      emissiveIntensity: 0.35,
      metalness: 0.05,
      roughness: 0.03,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      ior: 2.4,
      thickness: 1.4,
      transmission: isSoftwareGl ? 0 : 0.92,
      transparent: true,
      opacity: isSoftwareGl ? 0.9 : 1.0,
      attenuationColor: new THREE.Color(GEM_SPECS[0].attenuation),
      attenuationDistance: 1.2,
      flatShading: true,
    });

    const paveGemMat = new THREE.MeshPhysicalMaterial({
      color: 0xf9fcff,
      emissive: 0x2a241c,
      emissiveIntensity: 0.4,
      metalness: 0.12,
      roughness: 0.05,
      clearcoat: 1.0,
      flatShading: true,
    });

    // --- Studio Floor & Grounding Contact Shadow ---
    const floorGeo = new THREE.CircleGeometry(24, 64);
    const floorMesh = new THREE.Mesh(floorGeo, studioFloorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = 0;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const contactShadowGeo = new THREE.PlaneGeometry(4.6, 4.6);
    const contactShadowMat = new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    });
    const contactShadowMesh = new THREE.Mesh(contactShadowGeo, contactShadowMat);
    contactShadowMesh.rotation.x = -Math.PI / 2;
    contactShadowMesh.position.y = 0.006;
    scene.add(contactShadowMesh);

    // =========================================================================
    // COMPOSITE ASSEMBLY 1: ROYAL CRIMSON VELVET & MARBLE PEDESTAL (5 PARTS)
    // Pivoted flush at bottom-center on ground Y = 0
    // =========================================================================
    const pedestalGroup = new THREE.Group();
    pedestalGroup.position.set(0, 0, 0);

    // Part 1: Stepped Marble Base
    const basePts = [
      new THREE.Vector2(0.001, 0),
      new THREE.Vector2(1.78, 0),
      new THREE.Vector2(1.78, 0.16),
      new THREE.Vector2(1.66, 0.24),
      new THREE.Vector2(1.52, 0.26),
      new THREE.Vector2(1.48, 0.52),
      new THREE.Vector2(1.38, 0.58),
      new THREE.Vector2(0.001, 0.58),
    ];
    const marbleBaseGeo = new THREE.LatheGeometry(basePts, 64);
    const marbleBaseMesh = new THREE.Mesh(marbleBaseGeo, marbleMat);
    marbleBaseMesh.castShadow = true;
    marbleBaseMesh.receiveShadow = true;
    pedestalGroup.add(marbleBaseMesh);

    // Part 2: Fluted Champagne-Gold Trim Collar
    const collarPts = [
      new THREE.Vector2(1.36, 0.55),
      new THREE.Vector2(1.46, 0.58),
      new THREE.Vector2(1.46, 0.67),
      new THREE.Vector2(1.34, 0.72),
      new THREE.Vector2(1.28, 0.66),
    ];
    const collarGeo = new THREE.LatheGeometry(collarPts, 64);
    const collarMesh = new THREE.Mesh(collarGeo, pedestalGoldMat);
    collarMesh.castShadow = true;
    pedestalGroup.add(collarMesh);

    // Part 3: Tufted Crimson Velvet Cushion
    const cushionPts = [
      new THREE.Vector2(0.001, 0.64),
      new THREE.Vector2(1.31, 0.64),
      new THREE.Vector2(1.33, 0.76),
      new THREE.Vector2(1.22, 0.94),
      new THREE.Vector2(0.86, 1.07),
      new THREE.Vector2(0.42, 1.11),
      new THREE.Vector2(0.001, 1.12),
    ];
    const cushionGeo = new THREE.LatheGeometry(cushionPts, 64);
    const cushionMesh = new THREE.Mesh(cushionGeo, velvetMat);
    cushionMesh.castShadow = true;
    cushionMesh.receiveShadow = true;
    pedestalGroup.add(cushionMesh);

    // Part 4: Braided Gold Cord Accent
    const cordGeo = new THREE.TorusGeometry(1.33, 0.028, 16, 72);
    const cordMesh = new THREE.Mesh(cordGeo, pedestalGoldMat);
    cordMesh.rotation.x = Math.PI / 2;
    cordMesh.position.y = 0.71;
    pedestalGroup.add(cordMesh);

    // Part 5: Lower Plinth Gold Inlay Ring
    const lowerTrimGeo = new THREE.TorusGeometry(1.72, 0.018, 12, 72);
    const lowerTrimMesh = new THREE.Mesh(lowerTrimGeo, pedestalGoldMat);
    lowerTrimMesh.rotation.x = Math.PI / 2;
    lowerTrimMesh.position.y = 0.2;
    pedestalGroup.add(lowerTrimMesh);

    scene.add(pedestalGroup);

    // =========================================================================
    // COMPOSITE ASSEMBLY 2: ROYAL SOLITAIRE VOW RING (6 PARTS)
    // =========================================================================
    const ringsShowcaseGroup = new THREE.Group();
    ringsShowcaseGroup.position.set(0, 1.56, 0);
    scene.add(ringsShowcaseGroup);

    const solitaireRingGroup = new THREE.Group();
    solitaireRingGroup.position.set(-0.22, 0.14, 0.06);
    solitaireRingGroup.rotation.set(0.18, 0.32, -0.14);
    ringsShowcaseGroup.add(solitaireRingGroup);

    // Part 1: Primary Comfort-Fit Beveled Band
    const mainBandGeo = buildComfortBandGeometry(0.58, 0.71, 0.26, 72);
    const mainBandMesh = new THREE.Mesh(mainBandGeo, primaryMetalMat);
    mainBandMesh.rotation.x = Math.PI / 2;
    mainBandMesh.castShadow = true;
    mainBandMesh.receiveShadow = true;
    solitaireRingGroup.add(mainBandMesh);

    // Part 2: Recessed Crimson-Enamel / Contrasting Center Inlay
    const inlayBandGeo = buildComfortBandGeometry(0.7, 0.722, 0.09, 72);
    const inlayBandMesh = new THREE.Mesh(inlayBandGeo, inlayMat);
    inlayBandMesh.rotation.x = Math.PI / 2;
    solitaireRingGroup.add(inlayBandMesh);

    // Part 3: Milgrain Beaded Collar (InstancedMesh of 48 micro gold beads)
    const beadCount = 48;
    const beadGeo = new THREE.SphereGeometry(0.016, 10, 10);
    const milgrainInstanced = new THREE.InstancedMesh(beadGeo, prongMetalMat, beadCount);
    for (let i = 0; i < beadCount; i++) {
      const side = i < 24 ? 1 : -1;
      const idx = i % 24;
      const angle = (idx / 24) * Math.PI * 2;
      _scratchPos.set(Math.cos(angle) * 0.718, Math.sin(angle) * 0.718, side * 0.064);
      _scratchQuat.identity();
      _scratchScale.set(1, 1, 1);
      _scratchMat4.compose(_scratchPos, _scratchQuat, _scratchScale);
      milgrainInstanced.setMatrixAt(i, _scratchMat4);
    }
    milgrainInstanced.instanceMatrix.needsUpdate = true;
    milgrainInstanced.computeBoundingSphere();
    solitaireRingGroup.add(milgrainInstanced);

    // Part 4: Lotus Gallery Collar & Setting Base (movable for exploded view)
    const crownGroup = new THREE.Group();
    crownGroup.position.set(0, 0.72, 0);
    solitaireRingGroup.add(crownGroup);

    const galleryGeo = new THREE.TorusGeometry(0.17, 0.026, 14, 42);
    const galleryMesh = new THREE.Mesh(galleryGeo, prongMetalMat);
    galleryMesh.rotation.x = Math.PI / 2;
    galleryMesh.position.y = 0.06;
    crownGroup.add(galleryMesh);

    // Part 5: 6 Curved Cathedral Prongs via TubeGeometry
    const prongGroup = new THREE.Group();
    crownGroup.add(prongGroup);
    const prongGeometries: THREE.TubeGeometry[] = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(cos * 0.12, -0.02, sin * 0.12),
        new THREE.Vector3(cos * 0.21, 0.14, sin * 0.21),
        new THREE.Vector3(cos * 0.255, 0.3, sin * 0.255),
        new THREE.Vector3(cos * 0.19, 0.365, sin * 0.19),
      ]);
      const pGeo = new THREE.TubeGeometry(curve, 16, 0.019, 8, false);
      prongGeometries.push(pGeo);
      const pMesh = new THREE.Mesh(pGeo, prongMetalMat);
      pMesh.castShadow = true;
      prongGroup.add(pMesh);
    }

    // Part 6: Multi-Faceted Solitaire Center Gemstone (movable independently for exploded view)
    const gemGeo = buildBrilliantGemGeometry(0.245, 0.34);
    const solitaireGemMesh = new THREE.Mesh(gemGeo, solitaireGemMat);
    solitaireGemMesh.position.set(0, 0.24, 0);
    solitaireGemMesh.castShadow = true;
    crownGroup.add(solitaireGemMesh);

    // =========================================================================
    // COMPOSITE ASSEMBLY 3: COMPANION ETERNITY BAND (2 PARTS)
    // =========================================================================
    const companionRingGroup = new THREE.Group();
    companionRingGroup.position.set(0.42, -0.06, -0.14);
    companionRingGroup.rotation.set(1.18, -0.35, 0.42);
    ringsShowcaseGroup.add(companionRingGroup);

    const compBandGeo = buildComfortBandGeometry(0.55, 0.66, 0.19, 64);
    const compBandMesh = new THREE.Mesh(compBandGeo, primaryMetalMat);
    compBandMesh.rotation.x = Math.PI / 2;
    compBandMesh.castShadow = true;
    compBandMesh.receiveShadow = true;
    companionRingGroup.add(compBandMesh);

    // 24 Pavé Faceted Gems around the Companion Eternity Band (InstancedMesh)
    const paveCount = 24;
    const paveGeo = new THREE.OctahedronGeometry(0.036, 0);
    const paveInstanced = new THREE.InstancedMesh(paveGeo, paveGemMat, paveCount);
    for (let i = 0; i < paveCount; i++) {
      const angle = (i / paveCount) * Math.PI * 2;
      _scratchPos.set(Math.cos(angle) * 0.668, Math.sin(angle) * 0.668, 0);
      _scratchEuler.set(0, 0, angle);
      _scratchQuat.setFromEuler(_scratchEuler);
      _scratchScale.set(0.85, 0.85, 1.1);
      _scratchMat4.compose(_scratchPos, _scratchQuat, _scratchScale);
      paveInstanced.setMatrixAt(i, _scratchMat4);
    }
    paveInstanced.instanceMatrix.needsUpdate = true;
    paveInstanced.computeBoundingSphere();
    companionRingGroup.add(paveInstanced);

    // =========================================================================
    // AMBIENT ORBITING FILIGREE GOLD & CRIMSON SHIMMER MOTES (InstancedMesh)
    // =========================================================================
    const moteCount = 44;
    const moteGeo = new THREE.OctahedronGeometry(0.024, 0);
    const moteMat = new THREE.MeshStandardMaterial({
      color: 0xf4d47c,
      metalness: 0.9,
      roughness: 0.22,
      emissive: 0x5c2e0a,
      emissiveIntensity: 0.45,
    });
    const moteInstanced = new THREE.InstancedMesh(moteGeo, moteMat, moteCount);
    moteInstanced.frustumCulled = false;
    const moteSeeds = Array.from({ length: moteCount }, (_, i) => ({
      radius: 1.55 + (i % 7) * 0.34,
      speed: 0.14 + (i % 5) * 0.055,
      phase: (i / moteCount) * Math.PI * 2,
      baseY: 0.45 + ((i * 37) % 100) * 0.025,
      scale: 0.65 + (i % 4) * 0.22,
    }));
    const moteColor = new THREE.Color();
    for (let i = 0; i < moteCount; i++) {
      moteColor.setHex(i % 3 === 0 ? 0xd93855 : 0xe8c468);
      moteInstanced.setColorAt(i, moteColor);
    }
    if (moteInstanced.instanceColor) {
      moteInstanced.instanceColor.needsUpdate = true;
    }
    scene.add(moteInstanced);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Track current damped state
    let currentExplode = 0;
    let appliedFinish: MetalFinishId = 'royal-gold';
    let appliedGem: GemId = 'diamond';

    const startTimeMs = performance.now();
    let lastTimeMs = startTimeMs;
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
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
      const nowMs = performance.now();
      const delta = Math.min((nowMs - lastTimeMs) / 1000, 0.08);
      lastTimeMs = nowMs;
      const elapsed = (nowMs - startTimeMs) / 1000;

      // Apply finish changes seamlessly without recreating materials
      if (appliedFinish !== finishRef.current) {
        appliedFinish = finishRef.current;
        const spec = FINISH_SPECS.find((f) => f.id === appliedFinish) ?? FINISH_SPECS[0];
        primaryMetalMat.color.setHex(spec.color);
        primaryMetalMat.roughness = spec.roughness;
        primaryMetalMat.metalness = spec.metalness;
        prongMetalMat.color.setHex(spec.color);
        inlayMat.color.setHex(spec.inlayColor);
      }

      // Apply gemstone changes seamlessly
      if (appliedGem !== gemRef.current) {
        appliedGem = gemRef.current;
        const spec = GEM_SPECS.find((g) => g.id === appliedGem) ?? GEM_SPECS[0];
        solitaireGemMat.color.setHex(spec.color);
        solitaireGemMat.attenuationColor.setHex(spec.attenuation);
        solitaireGemMat.emissive.setHex(spec.emissive);
      }

      // Smoothly damp Exploded Craftsmanship View
      currentExplode = THREE.MathUtils.damp(
        currentExplode,
        explodeTargetRef.current,
        6.5,
        delta
      );

      // Apply balanced vertical & lateral explosion so every component stays cleanly framed
      ringsShowcaseGroup.position.y = 1.54 + currentExplode * 0.12;
      solitaireRingGroup.position.y = 0.12 + currentExplode * 0.08;
      crownGroup.position.y = 0.72 + currentExplode * 0.25;
      solitaireGemMesh.position.y = 0.24 + currentExplode * 0.34;
      milgrainInstanced.position.z = currentExplode * 0.14;
      inlayBandMesh.scale.setScalar(1 + currentExplode * 0.08);
      companionRingGroup.position.set(
        0.42 + currentExplode * 0.56,
        -0.06 + currentExplode * 0.1,
        -0.14 - currentExplode * 0.24
      );

      // Gentle luxury presentation rotation
      if (autoOrbitRef.current) {
        ringsShowcaseGroup.rotation.y += delta * 0.24;
      }

      // Update ambient filigree motes (zero GC)
      for (let i = 0; i < moteCount; i++) {
        const s = moteSeeds[i];
        const angle = s.phase + elapsed * s.speed;
        _scratchPos.set(
          Math.cos(angle) * s.radius,
          s.baseY + Math.sin(elapsed * 0.9 + s.phase) * 0.16,
          Math.sin(angle) * s.radius
        );
        _scratchEuler.set(elapsed * 0.6 + i, angle, elapsed * 0.4);
        _scratchQuat.setFromEuler(_scratchEuler);
        _scratchScale.setScalar(s.scale);
        _scratchMat4.compose(_scratchPos, _scratchQuat, _scratchScale);
        moteInstanced.setMatrixAt(i, _scratchMat4);
      }
      moteInstanced.instanceMatrix.needsUpdate = true;

      // Smoothly damp scripted camera preset transitions
      const goal = cameraGoalRef.current;
      if (goal) {
        _scratchTargetPos.set(...goal.pos);
        _scratchTargetLook.set(...goal.target);
        const factor = 1 - Math.exp(-5.5 * delta);
        camera.position.lerp(_scratchTargetPos, factor);
        controls.target.lerp(_scratchTargetLook, factor);
        if (
          camera.position.distanceToSquared(_scratchTargetPos) < 0.0008 &&
          controls.target.distanceToSquared(_scratchTargetLook) < 0.0008
        ) {
          cameraGoalRef.current = null;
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

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('start', cancelCameraGoal);
      controls.dispose();

      // Dispose all geometries, materials, and procedural textures cleanly
      floorGeo.dispose();
      contactShadowGeo.dispose();
      marbleBaseGeo.dispose();
      collarGeo.dispose();
      cushionGeo.dispose();
      cordGeo.dispose();
      lowerTrimGeo.dispose();
      mainBandGeo.dispose();
      inlayBandGeo.dispose();
      beadGeo.dispose();
      galleryGeo.dispose();
      prongGeometries.forEach((g) => g.dispose());
      gemGeo.dispose();
      compBandGeo.dispose();
      paveGeo.dispose();
      moteGeo.dispose();

      studioFloorMat.dispose();
      marbleMat.dispose();
      pedestalGoldMat.dispose();
      velvetMat.dispose();
      primaryMetalMat.dispose();
      inlayMat.dispose();
      prongMetalMat.dispose();
      solitaireGemMat.dispose();
      paveGemMat.dispose();
      contactShadowMat.dispose();
      moteMat.dispose();

      marbleMaps.albedo.dispose();
      marbleMaps.roughness.dispose();
      engravingTex.dispose();
      contactShadowTex.dispose();
      envRT.dispose();

      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [open]);

  const handleSelectCameraPreset = (preset: CameraPresetId) => {
    setCameraPreset(preset);
    cameraGoalRef.current = CAMERA_PRESETS[preset];
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 w-screen h-screen bg-[#180409] overflow-hidden select-none"
      role="dialog"
      aria-modal="true"
      aria-label="PARINAY 3D Royal Vow Atelier"
    >
      {/* Isolated Full-Bleed WebGL Canvas Container */}
      <div ref={canvasMountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Minimal Top-Left Title Badge (Zero center occlusion, no backdrop-filter over WebGL) */}
      <div className="fixed top-4 left-4 right-4 z-20 flex items-center justify-between pointer-events-none">
        <div
          className="pointer-events-auto px-4 py-2.5 rounded-xl border border-[#D4AF37]/35"
          style={{ backgroundColor: 'rgba(26, 5, 10, 0.9)' }}
        >
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
            {t('atelier.eyebrow')}
          </p>
          <h2 className="font-editorial text-base sm:text-lg text-[#FFFDFD] leading-tight">
            PARINAY · Royal Vow Atelier
          </h2>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label={t('atelier.close')}
          className="pointer-events-auto min-h-[44px] px-4 rounded-full border border-[#D4AF37]/45 text-[#FFFDFD] hover:text-[#E5C55C] text-xs font-medium inline-flex items-center gap-2 transition-colors cursor-pointer"
          style={{ backgroundColor: 'rgba(26, 5, 10, 0.92)' }}
        >
          <X className="w-4 h-4 text-[#D4AF37]" />
          <span className="hidden sm:inline">{t('atelier.close')}</span>
        </button>
      </div>

      {/* Unified Collapsible Bottom Control Dock (<= 15% viewport, solid rgba surface) */}
      <div
        className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-20 w-[min(1060px,95vw)] transition-transform duration-300 ${
          dockCollapsed ? 'translate-y-[calc(100%-36px)]' : 'translate-y-0'
        }`}
      >
        {/* Collapse / Expand Toggle Handle */}
        <div className="flex justify-center mb-1.5">
          <button
            type="button"
            onClick={() => setDockCollapsed((prev) => !prev)}
            className="min-h-[34px] px-4 rounded-full border border-[#D4AF37]/40 text-[#FBF0D1] text-[11px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
            style={{ backgroundColor: 'rgba(26, 5, 10, 0.94)' }}
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>{t('atelier.showControls')} (H)</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>{t('atelier.hideControls')} (H)</span>
              </>
            )}
          </button>
        </div>

        {/* Single Compact Horizontal Control Dock */}
        <div
          className="rounded-2xl border border-[#D4AF37]/35 px-4 py-2.5 text-[#FFFDFD] shadow-[0_18px_48px_rgba(0,0,0,0.55)]"
          style={{ backgroundColor: 'rgba(26, 5, 10, 0.94)' }}
        >
          <div className="flex flex-wrap lg:flex-nowrap items-center justify-between gap-x-4 gap-y-2.5">
            {/* Exploded View Slider */}
            <div className="flex items-center gap-2.5 min-w-[170px]">
              <label
                htmlFor="atelier-explode"
                className="text-[11px] font-medium text-[#E5C55C] whitespace-nowrap"
              >
                {t('atelier.explodedView')}
              </label>
              <input
                id="atelier-explode"
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={explodeAmount}
                onChange={(e) => setExplodeAmount(Number(e.target.value))}
                className="w-24 sm:w-28 accent-[#D4AF37] cursor-pointer"
              />
            </div>

            {/* Metal Finishes */}
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-[#E8D5D9] hidden md:inline">
                {t('atelier.finish')}:
              </span>
              <div className="flex items-center gap-1.5">
                {FINISH_SPECS.map((spec) => (
                  <button
                    key={spec.id}
                    type="button"
                    onClick={() => setFinishId(spec.id)}
                    title={spec.label}
                    aria-label={spec.label}
                    aria-pressed={finishId === spec.id}
                    className={`w-7 h-7 rounded-full border-2 transition-transform cursor-pointer ${
                      finishId === spec.id
                        ? 'border-[#FFFDFD] scale-110'
                        : 'border-[#D4AF37]/35 hover:scale-105'
                    }`}
                    style={{ backgroundColor: spec.swatch }}
                  />
                ))}
              </div>
            </div>

            {/* Gemstone Swatches */}
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-[#E8D5D9] hidden md:inline">
                {t('atelier.gemstone')}:
              </span>
              <div className="flex items-center gap-1.5">
                {GEM_SPECS.map((spec) => (
                  <button
                    key={spec.id}
                    type="button"
                    onClick={() => setGemId(spec.id)}
                    title={spec.label}
                    aria-label={spec.label}
                    aria-pressed={gemId === spec.id}
                    className={`w-7 h-7 rounded-full border-2 transition-transform cursor-pointer ${
                      gemId === spec.id
                        ? 'border-[#D4AF37] scale-110'
                        : 'border-white/30 hover:scale-105'
                    }`}
                    style={{ backgroundColor: spec.swatch }}
                  />
                ))}
              </div>
            </div>

            {/* Camera Presets */}
            <div className="flex items-center gap-1">
              {(
                [
                  ['hero', t('atelier.camHero')],
                  ['crown', t('atelier.camCrown')],
                  ['macro', t('atelier.camMacro')],
                  ['profile', t('atelier.camProfile')],
                ] as const
              ).map(([presetKey, label]) => (
                <button
                  key={presetKey}
                  type="button"
                  onClick={() => handleSelectCameraPreset(presetKey)}
                  className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                    cameraPreset === presetKey
                      ? 'bg-[#B8001F] text-[#FFFDFD]'
                      : 'bg-[#310A13] text-[#E8D5D9] hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Auto-Orbit Toggle */}
            <button
              type="button"
              onClick={() => setAutoOrbit((prev) => !prev)}
              aria-pressed={autoOrbit}
              className={`min-h-[34px] px-3 rounded-lg text-[11px] font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                autoOrbit
                  ? 'bg-[#D4AF37] text-[#240A0E]'
                  : 'bg-[#310A13] text-[#E8D5D9] hover:text-white'
              }`}
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t('atelier.autoOrbit')}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
