import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import {
  MaterialFinish,
  MOTION_PRESETS,
  MotionPresetId,
  POLYTOPE_MAP,
  PolytopeDefinition,
  PolytopeId,
  ProjectionMode,
  RenderMode,
  RotationAngles,
  RotationPlane,
  transformAndProjectPolytope,
} from '../math/polytopes';
import {
  createContactShadowTexture,
  createSoftParticleTexture,
  createStageFloorTexture,
} from './textures';
import {
  createVolumetricSystem,
  MAX_VOL_EDGES,
  MAX_VOL_NODES,
  VolumetricSystem,
} from './volumetricBeams';

export interface SceneSettings {
  polytopeId: PolytopeId;
  renderMode: RenderMode;
  isPlaying: boolean;
  speed: number;
  preset: MotionPresetId;
  projectionMode: ProjectionMode;
  cameraW: number;
  cameraV: number;
  showEdges: boolean;
  showFaces: boolean;
  showVertices: boolean;
  showPulses: boolean;
  showStage: boolean;
  finish: MaterialFinish;
  selectedCell: number | null;
  strutThickness: number;
  glow: number;
  volumetricThick: number;
}

export interface InspectedVertex {
  index: number;
  dimension: 4 | 5;
  x: number;
  y: number;
  z: number;
  w: number;
  v: number;
  baseCoords: [number, number, number, number, number];
}

export interface TesseractSceneCallbacks {
  onAnglesSample?: (angles: RotationAngles) => void;
  onVertexHover?: (vertex: InspectedVertex | null) => void;
  onVertexSelect?: (vertex: InspectedVertex | null) => void;
  onContextLost?: (lost: boolean) => void;
}

interface FinishPalette {
  bg: number;
  fog: number;
  strutNear: THREE.Color;
  strutFar: THREE.Color;
  strutV: THREE.Color;
  strutHighlight: THREE.Color;
  strutDim: THREE.Color;
  vertexNear: THREE.Color;
  vertexFar: THREE.Color;
  vertexHighlight: THREE.Color;
  vertexDim: THREE.Color;
  faceNear: THREE.Color;
  faceFar: THREE.Color;
  faceV: THREE.Color;
  faceHighlight: THREE.Color;
  strutMetalness: number;
  strutRoughness: number;
  vertexMetalness: number;
  vertexRoughness: number;
  faceOpacitySculpted: number;
  faceOpacityVolumetric: number;
  ringColor: number;
  ringHighlight: number;
  accentLightColor: number;
  paletteModeIndex: number;
}

const FINISH_PALETTES: Record<MaterialFinish, FinishPalette> = {
  spectrum: {
    bg: 0x070912,
    fog: 0x070912,
    strutNear: new THREE.Color('#f7cb75'),
    strutFar: new THREE.Color('#5a98ff'),
    strutV: new THREE.Color('#d27eff'),
    strutHighlight: new THREE.Color('#fff5d8'),
    strutDim: new THREE.Color('#2d364a'),
    vertexNear: new THREE.Color('#ffdfa0'),
    vertexFar: new THREE.Color('#74b0ff'),
    vertexHighlight: new THREE.Color('#ffffff'),
    vertexDim: new THREE.Color('#39455c'),
    faceNear: new THREE.Color('#e8a45c'),
    faceFar: new THREE.Color('#3e78d4'),
    faceV: new THREE.Color('#9e64e6'),
    faceHighlight: new THREE.Color('#ffdb8a'),
    strutMetalness: 0.78,
    strutRoughness: 0.25,
    vertexMetalness: 0.88,
    vertexRoughness: 0.16,
    faceOpacitySculpted: 0.18,
    faceOpacityVolumetric: 0.085,
    ringColor: 0x9bb2d4,
    ringHighlight: 0xf7cf86,
    accentLightColor: 0xebd19b,
    paletteModeIndex: 0,
  },
  brass: {
    bg: 0x090c12,
    fog: 0x090c12,
    strutNear: new THREE.Color('#efd49b'),
    strutFar: new THREE.Color('#8a7148'),
    strutV: new THREE.Color('#e89984'),
    strutHighlight: new THREE.Color('#fff0cc'),
    strutDim: new THREE.Color('#3c3a3a'),
    vertexNear: new THREE.Color('#f7e4b5'),
    vertexFar: new THREE.Color('#9c7f4d'),
    vertexHighlight: new THREE.Color('#fff6de'),
    vertexDim: new THREE.Color('#4a4642'),
    faceNear: new THREE.Color('#e0b974'),
    faceFar: new THREE.Color('#426696'),
    faceV: new THREE.Color('#b87464'),
    faceHighlight: new THREE.Color('#f2cd82'),
    strutMetalness: 0.92,
    strutRoughness: 0.22,
    vertexMetalness: 0.95,
    vertexRoughness: 0.14,
    faceOpacitySculpted: 0.16,
    faceOpacityVolumetric: 0.08,
    ringColor: 0x7c8ea8,
    ringHighlight: 0xf4ce83,
    accentLightColor: 0xf5d69a,
    paletteModeIndex: 1,
  },
  titanium: {
    bg: 0x080b10,
    fog: 0x080b10,
    strutNear: new THREE.Color('#e2eaf5'),
    strutFar: new THREE.Color('#647692'),
    strutV: new THREE.Color('#a4a6f2'),
    strutHighlight: new THREE.Color('#ffffff'),
    strutDim: new THREE.Color('#343c48'),
    vertexNear: new THREE.Color('#f2f6fc'),
    vertexFar: new THREE.Color('#7084a0'),
    vertexHighlight: new THREE.Color('#ffffff'),
    vertexDim: new THREE.Color('#3d4756'),
    faceNear: new THREE.Color('#a2bde0'),
    faceFar: new THREE.Color('#324663'),
    faceV: new THREE.Color('#787ac2'),
    faceHighlight: new THREE.Color('#c8e0ff'),
    strutMetalness: 0.94,
    strutRoughness: 0.19,
    vertexMetalness: 0.96,
    vertexRoughness: 0.12,
    faceOpacitySculpted: 0.15,
    faceOpacityVolumetric: 0.075,
    ringColor: 0x8ea4c2,
    ringHighlight: 0xc2d9f5,
    accentLightColor: 0xaecbf2,
    paletteModeIndex: 2,
  },
  cobalt: {
    bg: 0x060a12,
    fog: 0x060a12,
    strutNear: new THREE.Color('#ffb54a'),
    strutFar: new THREE.Color('#2c8cf5'),
    strutV: new THREE.Color('#34e8c4'),
    strutHighlight: new THREE.Color('#fff0c8'),
    strutDim: new THREE.Color('#243146'),
    vertexNear: new THREE.Color('#ffd38a'),
    vertexFar: new THREE.Color('#56a8ff'),
    vertexHighlight: new THREE.Color('#ffffff'),
    vertexDim: new THREE.Color('#2f3f58'),
    faceNear: new THREE.Color('#ff9d3b'),
    faceFar: new THREE.Color('#1f6fd6'),
    faceV: new THREE.Color('#1fc9aa'),
    faceHighlight: new THREE.Color('#ffd175'),
    strutMetalness: 0.84,
    strutRoughness: 0.24,
    vertexMetalness: 0.92,
    vertexRoughness: 0.16,
    faceOpacitySculpted: 0.17,
    faceOpacityVolumetric: 0.09,
    ringColor: 0x5c96cc,
    ringHighlight: 0xffc668,
    accentLightColor: 0x8bc4ff,
    paletteModeIndex: 3,
  },
};

const MAX_FACE_TRIS = 220;

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createStrutGeometry(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, -0.5),
    new THREE.Vector2(0.88, -0.5),
    new THREE.Vector2(1.24, -0.46),
    new THREE.Vector2(1.24, -0.41),
    new THREE.Vector2(0.92, -0.37),
    new THREE.Vector2(0.82, -0.18),
    new THREE.Vector2(1.0, 0.0),
    new THREE.Vector2(0.82, 0.18),
    new THREE.Vector2(0.92, 0.37),
    new THREE.Vector2(1.24, 0.41),
    new THREE.Vector2(1.24, 0.46),
    new THREE.Vector2(0.88, 0.5),
    new THREE.Vector2(0.0, 0.5),
  ];
  const geo = new THREE.LatheGeometry(pts, 12);
  geo.computeVertexNormals();
  return geo;
}

// Reusable scratch math objects (zero per-frame GC)
const _upY = new THREE.Vector3(0, 1, 0);
const _pA = new THREE.Vector3();
const _pB = new THREE.Vector3();
const _mid = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _scale = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _mat4 = new THREE.Matrix4();
const _color = new THREE.Color();
const _colorV = new THREE.Color();
const _e1 = new THREE.Vector3();
const _e2 = new THREE.Vector3();
const _n = new THREE.Vector3();
const _pointerNdc = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();
const _proj = new THREE.Vector3();

export class TesseractSceneController {
  private container: HTMLElement;
  private callbacks: TesseractSceneCallbacks;
  private settings: SceneSettings;
  private polytope: PolytopeDefinition;
  private angles: RotationAngles;

  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private envRT: THREE.WebGLRenderTarget | null = null;

  // Lights
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private corePointLight: THREE.PointLight;
  private softboxes: THREE.RectAreaLight[] = [];

  // Sculpted PBR structure (pooled for up to 128 edges / 48 vertices / 220 face tris)
  private sculptedGroup: THREE.Group;
  private strutMesh: THREE.InstancedMesh;
  private strutMaterial: THREE.MeshPhysicalMaterial;
  private vertexMesh: THREE.InstancedMesh;
  private vertexMaterial: THREE.MeshPhysicalMaterial;
  private ringMesh: THREE.InstancedMesh;
  private ringMaterial: THREE.MeshStandardMaterial;

  // Shared dynamic faces (used in Sculpted AND optionally as translucent crystal in Volumetric!)
  private faceGeometry: THREE.BufferGeometry;
  private faceMaterialSculpted: THREE.MeshPhysicalMaterial;
  private faceMaterialVolumetric: THREE.MeshBasicMaterial;
  private faceMesh: THREE.Mesh;

  private highlightFaceGeometry: THREE.BufferGeometry;
  private highlightFaceMaterial: THREE.MeshPhysicalMaterial;
  private highlightFaceMesh: THREE.Mesh;

  // Volumetric GPU instanced beams + star-nodes + nebula backdrop
  private volumetric: VolumetricSystem;

  // Stage & subtle cosmic reference guides
  private stageGroup: THREE.Group;
  private floorMesh: THREE.Mesh;
  private contactShadowMesh: THREE.Mesh;
  private stageRingMesh: THREE.Mesh;
  private orbitalRingOuter: THREE.Mesh;
  private orbitalRingInner: THREE.Mesh;
  private dustPoints: THREE.Points;

  // Math buffers (pre-allocated)
  private verts5D = new Float32Array(MAX_VOL_NODES * 5);
  private verts3D = new Float32Array(MAX_VOL_NODES * 3);
  private depthW = new Float32Array(MAX_VOL_NODES);
  private depthV = new Float32Array(MAX_VOL_NODES);
  private facePositions = new Float32Array(MAX_FACE_TRIS * 3 * 3);
  private faceNormals = new Float32Array(MAX_FACE_TRIS * 3 * 3);
  private faceColors = new Float32Array(MAX_FACE_TRIS * 3 * 3);
  private highlightPositions = new Float32Array(MAX_FACE_TRIS * 3 * 3);
  private highlightNormals = new Float32Array(MAX_FACE_TRIS * 3 * 3);

  // Damped animation state
  private perspBlend = 1;
  private smoothCameraW = 3.0;
  private smoothCameraV = 3.4;
  private smoothScale = 1.56;
  private hoverVertexIndex: number | null = null;
  private selectedVertexIndex: number | null = null;
  private lastHoverEmit = 0;
  private lastAnglesEmit = 0;
  private lastRaycastTime = 0;
  private disposed = false;
  private contextLost = false;
  private frameId = 0;
  private lastTimeMs = 0;
  private elapsedTime = 0;
  private cellEdgeSet = new Set<number>();
  private cellVertexSet = new Set<number>();
  private cellFaceSet = new Set<number>();
  private pointerDownPos = { x: 0, y: 0 };

  private texturesToDispose: THREE.Texture[] = [];
  private geometriesToDispose: THREE.BufferGeometry[] = [];
  private materialsToDispose: THREE.Material[] = [];

  private readonly defaultCamPos = new THREE.Vector3(3.1, 1.8, 4.9);
  private cameraTransitionActive = false;

  constructor(
    container: HTMLElement,
    initialAngles: RotationAngles,
    initialSettings: SceneSettings,
    callbacks: TesseractSceneCallbacks = {},
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.settings = { ...initialSettings };
    this.polytope = POLYTOPE_MAP[initialSettings.polytopeId];
    this.angles = { ...initialAngles };
    this.perspBlend = initialSettings.projectionMode === 'perspective' ? 1 : 0;
    this.smoothCameraW = initialSettings.cameraW;
    this.smoothCameraV = initialSettings.cameraV;
    this.smoothScale = this.polytope.baseScale;

    this.isSoftwareGl = detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.outline = 'none';

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    this.renderer.setSize(width, height);
    container.appendChild(this.renderer.domElement);

    const palette = FINISH_PALETTES[this.settings.finish];
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(palette.bg);
    this.scene.fog = new THREE.FogExp2(palette.fog, 0.048);

    // Mandatory studio environment map
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.envRT = pmrem.fromScene(roomEnv, 0.04);
    this.scene.environment = this.envRT.texture;
    roomEnv.dispose();
    pmrem.dispose();

    // Camera & OrbitControls
    this.camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 80);
    this.camera.position.copy(this.defaultCamPos);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.enablePan = false;
    this.controls.minDistance = 2.6;
    this.controls.maxDistance = 14;
    this.controls.target.set(0, -0.05, 0);
    this.controls.addEventListener('start', () => {
      this.cameraTransitionActive = false;
    });

    // Studio 3-point warm/cool lighting
    this.hemiLight = new THREE.HemisphereLight(0x95b6e8, 0x1b1e28, 0.78);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xffe7c2, 2.35);
    this.keyLight.position.set(5.5, 7.2, 5.0);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 22;
    this.keyLight.shadow.camera.left = -4.5;
    this.keyLight.shadow.camera.right = 4.5;
    this.keyLight.shadow.camera.top = 4.5;
    this.keyLight.shadow.camera.bottom = -4.5;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0xb8d4f8, 1.38);
    this.rimLight.position.set(-5.5, 3.8, -5.8);
    this.scene.add(this.rimLight);

    this.corePointLight = new THREE.PointLight(palette.accentLightColor, 1.85, 10, 1.8);
    this.corePointLight.position.set(0, 0.25, 0);
    this.scene.add(this.corePointLight);

    if (!this.isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const box1 = new THREE.RectAreaLight(0xfff0d6, 3.5, 4.5, 2.2);
      box1.position.set(4.5, 4.2, 3.0);
      box1.lookAt(0, 0, 0);
      this.scene.add(box1);
      const box2 = new THREE.RectAreaLight(0xaac8f0, 2.6, 5.0, 2.5);
      box2.position.set(-4.8, 2.5, -3.2);
      box2.lookAt(0, 0, 0);
      this.scene.add(box2);
      this.softboxes.push(box1, box2);
    }

    // 1. Volumetric Instanced System
    this.volumetric = createVolumetricSystem();
    this.volumetric.backdropMaterial.uniforms.uAspect.value = width / height;
    this.scene.add(this.volumetric.group);

    // 2. Sculpted PBR Group
    this.sculptedGroup = new THREE.Group();
    this.scene.add(this.sculptedGroup);

    const strutGeo = createStrutGeometry();
    this.strutMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      metalness: palette.strutMetalness,
      roughness: palette.strutRoughness,
      clearcoat: 0.45,
      clearcoatRoughness: 0.18,
    });
    this.strutMesh = new THREE.InstancedMesh(strutGeo, this.strutMaterial, MAX_VOL_EDGES);
    this.strutMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.strutMesh.frustumCulled = false;
    this.strutMesh.castShadow = !this.isSoftwareGl;
    this.strutMesh.renderOrder = 3;
    this.sculptedGroup.add(this.strutMesh);
    this.geometriesToDispose.push(strutGeo);
    this.materialsToDispose.push(this.strutMaterial);

    const vertexGeo = new THREE.IcosahedronGeometry(1, 2);
    this.vertexMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      metalness: palette.vertexMetalness,
      roughness: palette.vertexRoughness,
      clearcoat: 0.9,
      clearcoatRoughness: 0.1,
    });
    this.vertexMesh = new THREE.InstancedMesh(vertexGeo, this.vertexMaterial, MAX_VOL_NODES);
    this.vertexMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.vertexMesh.frustumCulled = false;
    this.vertexMesh.castShadow = !this.isSoftwareGl;
    this.vertexMesh.renderOrder = 4;
    this.sculptedGroup.add(this.vertexMesh);
    this.geometriesToDispose.push(vertexGeo);
    this.materialsToDispose.push(this.vertexMaterial);

    const ringGeo = new THREE.TorusGeometry(1.48, 0.085, 8, 28);
    this.ringMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      metalness: 0.9,
      roughness: 0.28,
      transparent: true,
      opacity: 0.52,
    });
    this.ringMesh = new THREE.InstancedMesh(ringGeo, this.ringMaterial, MAX_VOL_NODES);
    this.ringMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.ringMesh.frustumCulled = false;
    this.ringMesh.renderOrder = 4;
    this.sculptedGroup.add(this.ringMesh);
    this.geometriesToDispose.push(ringGeo);
    this.materialsToDispose.push(this.ringMaterial);

    // 3. Shared Dynamic Faces (crystal additive tint in volumetric, optical PBR in sculpted)
    this.faceGeometry = new THREE.BufferGeometry();
    this.faceGeometry.setAttribute(
      'position',
      new THREE.BufferAttribute(this.facePositions, 3).setUsage(THREE.DynamicDrawUsage),
    );
    this.faceGeometry.setAttribute(
      'normal',
      new THREE.BufferAttribute(this.faceNormals, 3).setUsage(THREE.DynamicDrawUsage),
    );
    this.faceGeometry.setAttribute(
      'color',
      new THREE.BufferAttribute(this.faceColors, 3).setUsage(THREE.DynamicDrawUsage),
    );
    this.faceMaterialSculpted = new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      metalness: 0.16,
      roughness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      transparent: true,
      opacity: palette.faceOpacitySculpted,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.faceMaterialVolumetric = new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: palette.faceOpacityVolumetric,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
      depthTest: false,
      toneMapped: false,
    });
    this.faceMesh = new THREE.Mesh(this.faceGeometry, this.faceMaterialVolumetric);
    this.faceMesh.frustumCulled = false;
    this.faceMesh.renderOrder = 1;
    this.scene.add(this.faceMesh);
    this.geometriesToDispose.push(this.faceGeometry);
    this.materialsToDispose.push(this.faceMaterialSculpted, this.faceMaterialVolumetric);

    // 4. Highlighted Cell Faces Overlay
    this.highlightFaceGeometry = new THREE.BufferGeometry();
    this.highlightFaceGeometry.setAttribute(
      'position',
      new THREE.BufferAttribute(this.highlightPositions, 3).setUsage(THREE.DynamicDrawUsage),
    );
    this.highlightFaceGeometry.setAttribute(
      'normal',
      new THREE.BufferAttribute(this.highlightNormals, 3).setUsage(THREE.DynamicDrawUsage),
    );
    this.highlightFaceMaterial = new THREE.MeshPhysicalMaterial({
      color: palette.faceHighlight,
      emissive: palette.faceHighlight,
      emissiveIntensity: 0.25,
      metalness: 0.22,
      roughness: 0.16,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.highlightFaceMesh = new THREE.Mesh(
      this.highlightFaceGeometry,
      this.highlightFaceMaterial,
    );
    this.highlightFaceMesh.frustumCulled = false;
    this.highlightFaceMesh.visible = false;
    this.highlightFaceMesh.renderOrder = 1;
    this.scene.add(this.highlightFaceMesh);
    this.geometriesToDispose.push(this.highlightFaceGeometry);
    this.materialsToDispose.push(this.highlightFaceMaterial);

    // 5. Grounded Optical Stage + Fine Orbital Reference Rings
    this.stageGroup = new THREE.Group();
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();

    const floorTex = createStageFloorTexture(maxAniso);
    const floorGeo = new THREE.PlaneGeometry(9.2, 9.2);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.65,
      metalness: 0.35,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    this.floorMesh = new THREE.Mesh(floorGeo, floorMat);
    this.floorMesh.rotation.x = -Math.PI / 2;
    this.floorMesh.position.y = -2.55;
    this.floorMesh.receiveShadow = !this.isSoftwareGl;
    this.stageGroup.add(this.floorMesh);

    const shadowTex = createContactShadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(5.6, 5.6);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    this.contactShadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    this.contactShadowMesh.rotation.x = -Math.PI / 2;
    this.contactShadowMesh.position.y = -2.54;
    this.stageGroup.add(this.contactShadowMesh);

    const stageRingGeo = new THREE.TorusGeometry(3.35, 0.011, 8, 96);
    const stageRingMat = new THREE.MeshStandardMaterial({
      color: 0xb79964,
      metalness: 0.9,
      roughness: 0.35,
      transparent: true,
      opacity: 0.32,
    });
    this.stageRingMesh = new THREE.Mesh(stageRingGeo, stageRingMat);
    this.stageRingMesh.rotation.x = Math.PI / 2;
    this.stageRingMesh.position.y = -2.54;
    this.stageGroup.add(this.stageRingMesh);

    // Delicate floating gyroscopic orbital reference rings
    const outerOrbGeo = new THREE.TorusGeometry(2.72, 0.0055, 8, 128);
    const outerOrbMat = new THREE.MeshBasicMaterial({
      color: 0x9ab4e0,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.orbitalRingOuter = new THREE.Mesh(outerOrbGeo, outerOrbMat);
    this.orbitalRingOuter.rotation.set(Math.PI * 0.42, 0.2, 0);
    this.stageGroup.add(this.orbitalRingOuter);

    const innerOrbGeo = new THREE.TorusGeometry(2.38, 0.0045, 8, 128);
    const innerOrbMat = new THREE.MeshBasicMaterial({
      color: 0xf0c97e,
      transparent: true,
      opacity: 0.13,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.orbitalRingInner = new THREE.Mesh(innerOrbGeo, innerOrbMat);
    this.orbitalRingInner.rotation.set(-Math.PI * 0.28, -0.35, 0.2);
    this.stageGroup.add(this.orbitalRingInner);

    this.scene.add(this.stageGroup);
    this.texturesToDispose.push(floorTex, shadowTex);
    this.geometriesToDispose.push(floorGeo, shadowGeo, stageRingGeo, outerOrbGeo, innerOrbGeo);
    this.materialsToDispose.push(floorMat, shadowMat, stageRingMat, outerOrbMat, innerOrbMat);

    // 6. Cosmic Depth Reference Dust
    const dustCount = 220;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / dustCount);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const radius = 4.6 + (i % 9) * 0.85;
      dustPos[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      dustPos[i * 3 + 1] = radius * Math.cos(phi) * 0.7;
      dustPos[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    const dustTex = createSoftParticleTexture();
    const dustMat = new THREE.PointsMaterial({
      map: dustTex,
      color: 0xcbd8ec,
      size: 0.08,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.dustPoints = new THREE.Points(dustGeo, dustMat);
    this.scene.add(this.dustPoints);
    this.texturesToDispose.push(dustTex);
    this.geometriesToDispose.push(dustGeo);
    this.materialsToDispose.push(dustMat);

    this.rebuildCellLookup();
    this.applyFinishPalette(this.settings.finish);
    this.syncModeVisibility();
    this.updateFrameGeometry(0);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.renderer.domElement.addEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.addEventListener('pointerleave', this.handlePointerLeave);
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.addEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost, false);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored, false);
    window.addEventListener('resize', this.handleResize);

    this.lastTimeMs = performance.now();
    this.tick();
  }

  private handlePointerDown = (e: PointerEvent) => {
    this.pointerDownPos.x = e.clientX;
    this.pointerDownPos.y = e.clientY;
  };

  private handlePointerUp = (e: PointerEvent) => {
    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    if (dx * dx + dy * dy > 25) return;
    const hit = this.pickVertex(e.clientX, e.clientY);
    if (hit !== null) {
      this.selectedVertexIndex = this.selectedVertexIndex === hit ? null : hit;
      this.emitSelectedVertex();
    } else if (this.selectedVertexIndex !== null) {
      this.selectedVertexIndex = null;
      this.emitSelectedVertex();
    }
  };

  private handlePointerMove = (e: PointerEvent) => {
    const now = performance.now();
    if (now - this.lastRaycastTime < 42) return;
    this.lastRaycastTime = now;
    const hit = this.pickVertex(e.clientX, e.clientY);
    if (hit !== this.hoverVertexIndex) {
      this.hoverVertexIndex = hit;
      this.renderer.domElement.style.cursor = hit !== null ? 'pointer' : 'grab';
      this.emitHoveredVertex();
    }
  };

  private handlePointerLeave = () => {
    if (this.hoverVertexIndex !== null) {
      this.hoverVertexIndex = null;
      this.renderer.domElement.style.cursor = 'grab';
      this.callbacks.onVertexHover?.(null);
    }
  };

  private pickVertex(clientX: number, clientY: number): number | null {
    if (!this.settings.showVertices) return null;
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;

    if (this.settings.renderMode === 'volumetric') {
      const px = clientX - rect.left;
      const py = clientY - rect.top;
      let bestIdx: number | null = null;
      let bestDistSq = 20 * 20;
      const count = this.polytope.vertexCount;
      for (let v = 0; v < count; v++) {
        const v3 = v * 3;
        _proj.set(this.verts3D[v3], this.verts3D[v3 + 1], this.verts3D[v3 + 2]);
        _proj.project(this.camera);
        if (_proj.z < -1 || _proj.z > 1) continue;
        const sx = (_proj.x * 0.5 + 0.5) * rect.width;
        const sy = (-_proj.y * 0.5 + 0.5) * rect.height;
        const dx = sx - px;
        const dy = sy - py;
        const dSq = dx * dx + dy * dy;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          bestIdx = v;
        }
      }
      return bestIdx;
    }

    _pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    _pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    _raycaster.setFromCamera(_pointerNdc, this.camera);
    const hits = _raycaster.intersectObject(this.vertexMesh, false);
    if (hits.length > 0 && typeof hits[0].instanceId === 'number' && hits[0].instanceId < this.polytope.vertexCount) {
      return hits[0].instanceId;
    }
    return null;
  }

  private getInspectedVertex(index: number): InspectedVertex {
    const safeIdx = Math.min(index, this.polytope.vertexCount - 1);
    const i5 = safeIdx * 5;
    return {
      index: safeIdx,
      dimension: this.polytope.dimension,
      x: this.verts5D[i5],
      y: this.verts5D[i5 + 1],
      z: this.verts5D[i5 + 2],
      w: this.verts5D[i5 + 3],
      v: this.verts5D[i5 + 4],
      baseCoords: this.polytope.vertices[safeIdx],
    };
  }

  private emitHoveredVertex() {
    if (this.hoverVertexIndex === null || this.hoverVertexIndex >= this.polytope.vertexCount) {
      this.callbacks.onVertexHover?.(null);
    } else {
      this.callbacks.onVertexHover?.(this.getInspectedVertex(this.hoverVertexIndex));
    }
  }

  private emitSelectedVertex() {
    if (this.selectedVertexIndex === null || this.selectedVertexIndex >= this.polytope.vertexCount) {
      this.callbacks.onVertexSelect?.(null);
    } else {
      this.callbacks.onVertexSelect?.(this.getInspectedVertex(this.selectedVertexIndex));
    }
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.contextLost = true;
    this.callbacks.onContextLost?.(true);
  };

  private handleContextRestored = () => {
    this.contextLost = false;
    this.callbacks.onContextLost?.(false);
  };

  private handleResize = () => {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.volumetric.backdropMaterial.uniforms.uAspect.value = width / height;
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
  };

  private rebuildCellLookup() {
    this.cellEdgeSet.clear();
    this.cellVertexSet.clear();
    this.cellFaceSet.clear();
    if (this.settings.selectedCell !== null) {
      const cell = this.polytope.cells[this.settings.selectedCell];
      if (cell) {
        cell.edgeIndices.forEach((e) => this.cellEdgeSet.add(e));
        cell.vertexIndices.forEach((v) => this.cellVertexSet.add(v));
        cell.faceIndices.forEach((f) => this.cellFaceSet.add(f));
      }
    }
  }

  private applyFinishPalette(finish: MaterialFinish) {
    const p = FINISH_PALETTES[finish];
    (this.scene.background as THREE.Color).setHex(p.bg);
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.setHex(p.fog);
    }
    this.strutMaterial.metalness = p.strutMetalness;
    this.strutMaterial.roughness = p.strutRoughness;
    this.vertexMaterial.metalness = p.vertexMetalness;
    this.vertexMaterial.roughness = p.vertexRoughness;
    this.faceMaterialSculpted.opacity = p.faceOpacitySculpted;
    this.faceMaterialVolumetric.opacity = p.faceOpacityVolumetric;
    this.highlightFaceMaterial.color.copy(p.faceHighlight);
    this.highlightFaceMaterial.emissive.copy(p.faceHighlight);
    this.corePointLight.color.setHex(p.accentLightColor);

    this.volumetric.backdropMaterial.uniforms.uPaletteMode.value = p.paletteModeIndex;
    this.volumetric.beamMaterial.uniforms.uPaletteMode.value = p.paletteModeIndex;
    this.volumetric.nodeMaterial.uniforms.uPaletteMode.value = p.paletteModeIndex;
  }

  private syncModeVisibility() {
    const isVol = this.settings.renderMode === 'volumetric';
    this.volumetric.group.visible = isVol;
    this.sculptedGroup.visible = !isVol;
    this.faceMesh.material = isVol ? this.faceMaterialVolumetric : this.faceMaterialSculpted;
    this.floorMesh.visible = !isVol && this.settings.showStage;
    this.contactShadowMesh.visible = !isVol && this.settings.showStage;
    this.stageRingMesh.visible = !isVol && this.settings.showStage;
    this.orbitalRingOuter.visible = this.settings.showStage;
    this.orbitalRingInner.visible = this.settings.showStage;
    this.stageGroup.visible = this.settings.showStage;
  }

  public updateSettings(next: SceneSettings) {
    const prevFinish = this.settings.finish;
    const prevCell = this.settings.selectedCell;
    const prevPoly = this.settings.polytopeId;
    const prevMode = this.settings.renderMode;
    this.settings = { ...next };

    if (prevPoly !== next.polytopeId) {
      this.polytope = POLYTOPE_MAP[next.polytopeId];
      this.selectedVertexIndex = null;
      this.hoverVertexIndex = null;
      this.callbacks.onVertexSelect?.(null);
      this.callbacks.onVertexHover?.(null);
      this.rebuildCellLookup();
    } else if (prevCell !== next.selectedCell) {
      this.rebuildCellLookup();
    }

    if (prevFinish !== next.finish) {
      this.applyFinishPalette(next.finish);
    }
    if (prevMode !== next.renderMode || true) {
      this.syncModeVisibility();
    }
  }

  public setPlaneAngle(plane: RotationPlane, radians: number) {
    this.angles[plane] = radians;
  }

  public setAllAngles(angles: RotationAngles) {
    this.angles = { ...angles };
  }

  public resetCamera() {
    this.cameraTransitionActive = true;
  }

  private updateFrameGeometry(elapsed: number) {
    const pDef = this.polytope;
    const palette = FINISH_PALETTES[this.settings.finish];
    const isVol = this.settings.renderMode === 'volumetric';
    const is5D = pDef.dimension === 5;
    const hasCell = this.settings.selectedCell !== null;

    transformAndProjectPolytope(
      pDef,
      this.angles,
      this.smoothCameraW,
      this.smoothCameraV,
      this.perspBlend,
      this.smoothScale,
      this.verts5D,
      this.verts3D,
      this.depthW,
      this.depthV,
    );

    const levitateY = isVol ? 0 : Math.sin(elapsed * 0.72) * 0.05;
    this.sculptedGroup.position.y = levitateY;
    this.faceMesh.position.y = levitateY;
    this.highlightFaceMesh.position.y = levitateY;

    // Gentle orbital reference ring rotation
    if (this.settings.showStage) {
      this.orbitalRingOuter.rotation.z = elapsed * 0.045;
      this.orbitalRingInner.rotation.z = -elapsed * 0.065;
    }

    // 1. Update Shared Dynamic Faces (when visible)
    const shouldUpdateFaces = this.settings.showFaces && pDef.faces.length > 0;
    if (shouldUpdateFaces) {
      let triCursor = 0;
      let hTriCursor = 0;
      const faces = pDef.faces;
      for (let f = 0; f < faces.length; f++) {
        const face = faces[f];
        const idx = face.indices;
        const inCell = hasCell && this.cellFaceSet.has(f);

        let avgW = 0;
        let avgV = 0;
        for (let k = 0; k < idx.length; k++) {
          avgW += this.depthW[idx[k]];
          avgV += this.depthV[idx[k]];
        }
        avgW /= idx.length;
        avgV /= idx.length;

        _color.copy(palette.faceFar).lerp(palette.faceNear, avgW);
        if (is5D) {
          _colorV.copy(palette.faceV);
          _color.lerp(_colorV, avgV * 0.42);
        }

        const triCount = idx.length === 4 ? 2 : 1;
        for (let t = 0; t < triCount; t++) {
          if (triCursor >= MAX_FACE_TRIS) break;
          const a = idx[0] * 3;
          const b = idx[t + 1] * 3;
          const c = idx[t + 2] * 3;

          const ax = this.verts3D[a], ay = this.verts3D[a + 1], az = this.verts3D[a + 2];
          const bx = this.verts3D[b], by = this.verts3D[b + 1], bz = this.verts3D[b + 2];
          const cx = this.verts3D[c], cy = this.verts3D[c + 1], cz = this.verts3D[c + 2];

          _e1.set(bx - ax, by - ay, bz - az);
          _e2.set(cx - ax, cy - ay, cz - az);
          _n.crossVectors(_e1, _e2);
          if (_n.lengthSq() > 1e-8) _n.normalize();
          else _n.set(0, 1, 0);

          const base = triCursor * 9;
          const coords = [ax, ay, az, bx, by, bz, cx, cy, cz];
          for (let k = 0; k < 3; k++) {
            const o = base + k * 3;
            this.facePositions[o] = coords[k * 3];
            this.facePositions[o + 1] = coords[k * 3 + 1];
            this.facePositions[o + 2] = coords[k * 3 + 2];
            this.faceNormals[o] = _n.x;
            this.faceNormals[o + 1] = _n.y;
            this.faceNormals[o + 2] = _n.z;
            this.faceColors[o] = _color.r;
            this.faceColors[o + 1] = _color.g;
            this.faceColors[o + 2] = _color.b;
          }
          triCursor++;

          if (inCell && !isVol && hTriCursor < MAX_FACE_TRIS) {
            const hb = hTriCursor * 9;
            for (let k = 0; k < 3; k++) {
              const o = hb + k * 3;
              this.highlightPositions[o] = coords[k * 3];
              this.highlightPositions[o + 1] = coords[k * 3 + 1];
              this.highlightPositions[o + 2] = coords[k * 3 + 2];
              this.highlightNormals[o] = _n.x;
              this.highlightNormals[o + 1] = _n.y;
              this.highlightNormals[o + 2] = _n.z;
            }
            hTriCursor++;
          }
        }
      }

      this.faceGeometry.setDrawRange(0, triCursor * 3);
      (this.faceGeometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      (this.faceGeometry.attributes.normal as THREE.BufferAttribute).needsUpdate = true;
      (this.faceGeometry.attributes.color as THREE.BufferAttribute).needsUpdate = true;

      if (isVol) {
        this.faceMaterialVolumetric.opacity =
          palette.faceOpacityVolumetric *
          (pDef.edgeCount > 60 ? 0.42 : 0.72) *
          Math.min(1.6, 0.5 + this.settings.glow * 0.55);
      }
      this.faceMesh.visible = true;

      this.highlightFaceMesh.visible = !isVol && hasCell && hTriCursor > 0;
      if (this.highlightFaceMesh.visible) {
        this.highlightFaceGeometry.setDrawRange(0, hTriCursor * 3);
        (this.highlightFaceGeometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
        (this.highlightFaceGeometry.attributes.normal as THREE.BufferAttribute).needsUpdate = true;
      }
    } else {
      this.faceMesh.visible = false;
      this.highlightFaceMesh.visible = false;
    }

    // 2A. Volumetric Beam & Star-Node Pass
    if (isVol) {
      const vol = this.volumetric;
      const eCount = pDef.edgeCount;
      const vCount = pDef.vertexCount;
      const startArr = vol.aStart.array as Float32Array;
      const endArr = vol.aEnd.array as Float32Array;
      const dwvArr = vol.aDepthWV.array as Float32Array;
      const dvArr = vol.aDepthV.array as Float32Array;
      const maskArr = vol.aMask.array as Float32Array;

      for (let e = 0; e < eCount; e++) {
        const [a, b] = pDef.edges[e];
        const a3 = a * 3;
        const b3 = b * 3;
        const o3 = e * 3;
        const o2 = e * 2;
        startArr[o3] = this.verts3D[a3];
        startArr[o3 + 1] = this.verts3D[a3 + 1];
        startArr[o3 + 2] = this.verts3D[a3 + 2];
        endArr[o3] = this.verts3D[b3];
        endArr[o3 + 1] = this.verts3D[b3 + 1];
        endArr[o3 + 2] = this.verts3D[b3 + 2];

        dwvArr[o2] = this.verts5D[a * 5 + 3];
        dwvArr[o2 + 1] = this.verts5D[b * 5 + 3];
        dvArr[o2] = this.verts5D[a * 5 + 4];
        dvArr[o2 + 1] = this.verts5D[b * 5 + 4];

        maskArr[e] = hasCell && this.cellEdgeSet.has(e) ? 1.0 : 0.0;
      }

      vol.beamGeo.instanceCount = this.settings.showEdges ? eCount : 0;
      vol.aStart.needsUpdate = true;
      vol.aEnd.needsUpdate = true;
      vol.aDepthWV.needsUpdate = true;
      vol.aDepthV.needsUpdate = true;
      vol.aMask.needsUpdate = true;

      // Adapt glow density cleanly so 96-edge 24-cell stays crisp without washing out
      const densityFactor = Math.sqrt(32 / Math.max(16, eCount));
      const beamThick = this.settings.volumetricThick * (0.85 + 0.35 * pDef.beamScale);
      vol.beamMaterial.uniforms.uThick.value = beamThick;
      vol.beamMaterial.uniforms.uGlow.value = this.settings.glow * (0.82 + 0.3 * densityFactor);
      vol.beamMaterial.uniforms.uTime.value = elapsed;
      vol.beamMaterial.uniforms.uPulseEnabled.value = this.settings.showPulses ? 1.0 : 0.0;
      vol.beamMaterial.uniforms.uIs5D.value = is5D ? 1.0 : 0.0;
      vol.beamMaterial.uniforms.uHasCellHighlight.value = hasCell ? 1.0 : 0.0;

      // Update Vertex Star-Node Flares
      const cArr = vol.aCenter.array as Float32Array;
      const nwvArr = vol.aNodeWV.array as Float32Array;
      const nMaskArr = vol.aNodeMask.array as Float32Array;
      const nActArr = vol.aNodeActive.array as Float32Array;

      for (let v = 0; v < vCount; v++) {
        const v3 = v * 3;
        const v2 = v * 2;
        cArr[v3] = this.verts3D[v3];
        cArr[v3 + 1] = this.verts3D[v3 + 1];
        cArr[v3 + 2] = this.verts3D[v3 + 2];
        nwvArr[v2] = this.verts5D[v * 5 + 3];
        nwvArr[v2 + 1] = this.verts5D[v * 5 + 4];
        nMaskArr[v] = hasCell && this.cellVertexSet.has(v) ? 1.0 : 0.0;
        nActArr[v] = v === this.hoverVertexIndex || v === this.selectedVertexIndex ? 1.0 : 0.0;
      }

      vol.nodeGeo.instanceCount = this.settings.showVertices ? vCount : 0;
      vol.aCenter.needsUpdate = true;
      vol.aNodeWV.needsUpdate = true;
      vol.aNodeMask.needsUpdate = true;
      vol.aNodeActive.needsUpdate = true;
      vol.nodeMaterial.uniforms.uNodeSize.value = 0.24 * Math.sqrt(pDef.beamScale);
      vol.nodeMaterial.uniforms.uGlow.value = this.settings.glow * (0.85 + 0.22 * densityFactor);
      vol.nodeMaterial.uniforms.uIs5D.value = is5D ? 1.0 : 0.0;
      vol.nodeMaterial.uniforms.uHasCellHighlight.value = hasCell ? 1.0 : 0.0;
      return;
    }

    // 2B. Sculpted PBR Lathe Struts & Vertex Joints Pass
    const eCount = pDef.edgeCount;
    const vCount = pDef.vertexCount;
    const baseRadius = 0.03 * this.settings.strutThickness * pDef.beamScale;

    this.strutMesh.count = this.settings.showEdges ? eCount : 0;
    for (let e = 0; e < eCount; e++) {
      const [a, b] = pDef.edges[e];
      const a3 = a * 3;
      const b3 = b * 3;
      _pA.set(this.verts3D[a3], this.verts3D[a3 + 1], this.verts3D[a3 + 2]);
      _pB.set(this.verts3D[b3], this.verts3D[b3 + 1], this.verts3D[b3 + 2]);

      _mid.addVectors(_pA, _pB).multiplyScalar(0.5);
      _dir.subVectors(_pB, _pA);
      const len = _dir.length();
      if (len > 0.0001) {
        _dir.divideScalar(len);
        _quat.setFromUnitVectors(_upY, _dir);
      } else {
        _quat.identity();
      }

      const avgW = (this.depthW[a] + this.depthW[b]) * 0.5;
      const avgV = (this.depthV[a] + this.depthV[b]) * 0.5;
      const inCell = hasCell && this.cellEdgeSet.has(e);
      const radiusFactor = (0.76 + avgW * 0.5) * (inCell ? 1.28 : hasCell ? 0.74 : 1.0);
      _scale.set(baseRadius * radiusFactor, Math.max(0.001, len), baseRadius * radiusFactor);

      _mat4.compose(_mid, _quat, _scale);
      this.strutMesh.setMatrixAt(e, _mat4);

      if (hasCell) {
        _color.copy(inCell ? palette.strutHighlight : palette.strutDim);
      } else {
        _color.copy(palette.strutFar).lerp(palette.strutNear, avgW);
        if (is5D) _color.lerp(palette.strutV, avgV * 0.42);
      }
      this.strutMesh.setColorAt(e, _color);
    }
    this.strutMesh.instanceMatrix.needsUpdate = true;
    if (this.strutMesh.instanceColor) this.strutMesh.instanceColor.needsUpdate = true;

    const baseNode = 0.064 * Math.sqrt(this.settings.strutThickness * pDef.beamScale);
    this.vertexMesh.count = this.settings.showVertices ? vCount : 0;
    this.ringMesh.count = this.settings.showVertices ? vCount : 0;
    for (let v = 0; v < vCount; v++) {
      const v3 = v * 3;
      const wNorm = this.depthW[v];
      const vNorm = this.depthV[v];
      _pA.set(this.verts3D[v3], this.verts3D[v3 + 1], this.verts3D[v3 + 2]);

      const inCell = hasCell && this.cellVertexSet.has(v);
      const isActive = v === this.hoverVertexIndex || v === this.selectedVertexIndex;
      const nodeScale =
        baseNode *
        (0.75 + wNorm * 0.54) *
        (isActive ? 1.48 : inCell ? 1.24 : hasCell ? 0.72 : 1.0);

      _quat.identity();
      _scale.setScalar(nodeScale);
      _mat4.compose(_pA, _quat, _scale);
      this.vertexMesh.setMatrixAt(v, _mat4);

      if (isActive) {
        _color.setHex(0xfff5dc);
      } else if (hasCell) {
        _color.copy(inCell ? palette.vertexHighlight : palette.vertexDim);
      } else {
        _color.copy(palette.vertexFar).lerp(palette.vertexNear, wNorm);
        if (is5D) _color.lerp(palette.strutV, vNorm * 0.35);
      }
      this.vertexMesh.setColorAt(v, _color);

      if (_pA.lengthSq() > 0.0001) {
        _dir.copy(_pA).normalize();
        _quat.setFromUnitVectors(_upY, _dir);
      }
      const ringScale = nodeScale * (isActive ? 1.44 : 1.12);
      _scale.setScalar(ringScale);
      _mat4.compose(_pA, _quat, _scale);
      this.ringMesh.setMatrixAt(v, _mat4);
      _color.setHex(isActive || inCell ? palette.ringHighlight : palette.ringColor);
      this.ringMesh.setColorAt(v, _color);
    }
    this.vertexMesh.instanceMatrix.needsUpdate = true;
    if (this.vertexMesh.instanceColor) this.vertexMesh.instanceColor.needsUpdate = true;
    this.ringMesh.instanceMatrix.needsUpdate = true;
    if (this.ringMesh.instanceColor) this.ringMesh.instanceColor.needsUpdate = true;

    const shadowScale = 1.0 - Math.sin(elapsed * 0.72) * 0.03;
    this.contactShadowMesh.scale.setScalar(shadowScale);
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 90);
    }
  }

  private tick = () => {
    if (this.disposed) return;

    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTimeMs) / 1000));
    this.lastTimeMs = now;
    this.elapsedTime += dt;

    if (this.settings.isPlaying) {
      const preset =
        MOTION_PRESETS.find((p) => p.id === this.settings.preset) ?? MOTION_PRESETS[0];
      const sp = this.settings.speed;
      this.angles.xw += preset.rates.xw * sp * dt;
      this.angles.yw += preset.rates.yw * sp * dt;
      this.angles.zw += preset.rates.zw * sp * dt;
      this.angles.xy += preset.rates.xy * sp * dt;
      this.angles.xz += preset.rates.xz * sp * dt;
      this.angles.yz += preset.rates.yz * sp * dt;
      if (this.polytope.dimension === 5) {
        this.angles.xv += preset.rates.xv * sp * dt;
        this.angles.yv += preset.rates.yv * sp * dt;
        this.angles.zv += preset.rates.zv * sp * dt;
        this.angles.wv += preset.rates.wv * sp * dt;
      }
    }

    const targetPersp = this.settings.projectionMode === 'perspective' ? 1 : 0;
    this.perspBlend = THREE.MathUtils.damp(this.perspBlend, targetPersp, 6.5, dt);
    this.smoothCameraW = THREE.MathUtils.damp(this.smoothCameraW, this.settings.cameraW, 7.5, dt);
    this.smoothCameraV = THREE.MathUtils.damp(this.smoothCameraV, this.settings.cameraV, 7.5, dt);
    this.smoothScale = THREE.MathUtils.damp(this.smoothScale, this.polytope.baseScale, 6.0, dt);

    if (this.cameraTransitionActive) {
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.defaultCamPos.x, 5.5, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, this.defaultCamPos.y, 5.5, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, this.defaultCamPos.z, 5.5, dt);
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, -0.05, 5.5, dt);
      if (this.camera.position.distanceTo(this.defaultCamPos) < 0.015) {
        this.camera.position.copy(this.defaultCamPos);
        this.cameraTransitionActive = false;
      }
    }

    this.dustPoints.rotation.y += dt * 0.014;
    this.controls.update();
    this.updateFrameGeometry(this.elapsedTime);

    if (!this.contextLost) {
      this.renderer.toneMapping =
        this.settings.renderMode === 'volumetric'
          ? THREE.NoToneMapping
          : THREE.ACESFilmicToneMapping;
      this.renderer.render(this.scene, this.camera);
    }

    if (this.settings.isPlaying && now - this.lastAnglesEmit > 95) {
      this.lastAnglesEmit = now;
      this.callbacks.onAnglesSample?.({ ...this.angles });
    }
    if (
      (this.hoverVertexIndex !== null || this.selectedVertexIndex !== null) &&
      now - this.lastHoverEmit > 110
    ) {
      this.lastHoverEmit = now;
      if (this.selectedVertexIndex !== null) {
        this.callbacks.onVertexSelect?.(this.getInspectedVertex(this.selectedVertexIndex));
      } else if (this.hoverVertexIndex !== null) {
        this.callbacks.onVertexHover?.(this.getInspectedVertex(this.hoverVertexIndex));
      }
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);

    this.renderer.domElement.removeEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.removeEventListener('pointerleave', this.handlePointerLeave);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.removeEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);
    window.removeEventListener('resize', this.handleResize);

    this.controls.dispose();
    this.softboxes.forEach((b) => this.scene.remove(b));
    this.volumetric.dispose();
    this.geometriesToDispose.forEach((g) => g.dispose());
    this.materialsToDispose.forEach((m) => m.dispose());
    this.texturesToDispose.forEach((t) => t.dispose());
    this.envRT?.dispose();
    this.renderer.dispose();

    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
