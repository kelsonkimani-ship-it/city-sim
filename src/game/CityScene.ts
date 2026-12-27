import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  BANKRUPTCY_LIMIT,
  BUILDING_CATALOG,
  type BuildingType,
  CITY_TIERS,
  GRID_SIZE,
  HALF_BOARD,
  TILE_SIZE,
  VICTORY_POPULATION,
  type GamePhase,
  type GameSnapshot,
  type LightingMood,
  type SimSpeed,
  type TileData,
  type ToolType,
} from './types';
import { CityAudio } from './audio';
import {
  buildTileSnapshot,
  clearSavedCity,
  createStarterCity,
  getManualUpgradeCost,
  getRoadMask,
  hasSavedCity,
  hash2D,
  loadCityFromStorage,
  recalculateCity,
  saveCityToStorage,
  tileToWorld,
  worldToTile,
} from './simulation';
import { createProceduralTextures, type ProceduralTexturePack } from './textures';
import {
  buildMiniTree,
  buildStructureModel,
  buildVehicleModel,
  createMaterialLibrary,
  disposeGroupMaterials,
  type MaterialLibrary,
} from './models';

interface Particle {
  active: boolean;
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  gravity: number;
  baseScale: number;
  grow: number;
}

interface Vehicle {
  mesh: THREE.Group;
  tileX: number;
  tileZ: number;
  dir: 0 | 1 | 2 | 3; // 0=N(-Z), 1=E(+X), 2=S(+Z), 3=W(-X)
  progress: number;
  speed: number;
  fromX: number;
  fromZ: number;
  toX: number;
  toZ: number;
}

const DIRS: ReadonlyArray<[number, number]> = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];

const _vec3 = new THREE.Vector3();
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

interface MoodPreset {
  bg: number;
  fog: number;
  fogDensity: number;
  sunColor: number;
  sunIntensity: number;
  sunPos: [number, number, number];
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  fillColor: number;
  fillIntensity: number;
  dusk: number;
  exposure: number;
}

const MOOD_PRESETS: Record<LightingMood, MoodPreset> = {
  morning: {
    bg: 0xcce2f2,
    fog: 0xd3e6f4,
    fogDensity: 0.0085,
    sunColor: 0xfff3d8,
    sunIntensity: 2.35,
    sunPos: [28, 38, 22],
    hemiSky: 0x9ec8eb,
    hemiGround: 0x627352,
    hemiIntensity: 1.05,
    fillColor: 0xaad0f0,
    fillIntensity: 0.55,
    dusk: 0.0,
    exposure: 1.08,
  },
  golden: {
    bg: 0xe6c3a1,
    fog: 0xe5c4a3,
    fogDensity: 0.0098,
    sunColor: 0xffb36c,
    sunIntensity: 2.45,
    sunPos: [42, 16, 18],
    hemiSky: 0xdba584,
    hemiGround: 0x574c3e,
    hemiIntensity: 0.9,
    fillColor: 0x8ea8cf,
    fillIntensity: 0.5,
    dusk: 0.42,
    exposure: 1.06,
  },
  dusk: {
    bg: 0x1d2b44,
    fog: 0x20314c,
    fogDensity: 0.0115,
    sunColor: 0x7ca2d6,
    sunIntensity: 0.72,
    sunPos: [-26, 28, -22],
    hemiSky: 0x3b5882,
    hemiGround: 0x1e2833,
    hemiIntensity: 0.65,
    fillColor: 0x5377a6,
    fillIntensity: 0.42,
    dusk: 1.0,
    exposure: 1.12,
  },
};

export interface CitySceneCallbacks {
  onSnapshot: (snapshot: GameSnapshot) => void;
  onWebGLContextLost?: () => void;
}

export class CityScene {
  private container: HTMLElement;
  private callbacks: CitySceneCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private pmremGenerator: THREE.PMREMGenerator;
  private textures: ProceduralTexturePack;
  private mats: MaterialLibrary;
  private audio = new CityAudio();

  // Lighting
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private fillLight: THREE.DirectionalLight;
  private fog: THREE.FogExp2;

  // Groups
  private buildingsGroup = new THREE.Group();
  private treesGroup = new THREE.Group();
  private warningsGroup = new THREE.Group();
  private vehiclesGroup = new THREE.Group();
  private particlesGroup = new THREE.Group();
  private cloudsGroup = new THREE.Group();
  private waterMesh!: THREE.Mesh;
  private gridOverlay!: THREE.LineSegments;
  private boardPlane!: THREE.Mesh;

  // Hover & Selection visuals
  private hoverGroup = new THREE.Group();
  private hoverFootprint!: THREE.Mesh;
  private hoverRadiusRing!: THREE.Mesh;
  private hoverGhost: THREE.Group | null = null;
  private hoverGhostType: BuildingType | null = null;
  private selectedRing!: THREE.Mesh;

  // Simulation state
  private phase: GamePhase = 'title';
  private grid: TileData[][] = [];
  private funds = 1650;
  private day = 1;
  private tierIndex = 0;
  private victoryShown = false;
  private activeTool: ToolType = 'road';
  private speed: SimSpeed = 1;
  private mood: LightingMood = 'morning';
  private selectedCoord: { x: number; z: number } | null = null;
  private hoverCoord: { x: number; z: number } | null = null;
  private simAccum = 0;
  private saveAccum = 0;
  private smokeAccum = 0;
  private toastId = 0;
  private currentToast: GameSnapshot['toast'] = null;
  private toastTimer = 0;

  // Visual maps
  private structureMeshes = new Map<string, THREE.Group>();
  private naturalTreeMeshes = new Map<string, THREE.Group>();
  private warningSprites = new Map<string, THREE.Sprite>();
  private vehicles: Vehicle[] = [];
  private particles: Particle[] = [];
  private particleGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);

  // Camera smooth rig (spherical orbit around target)
  private camTarget = new THREE.Vector3(0, 0, 2);
  private camTargetGoal = new THREE.Vector3(0, 0, 2);
  private camYaw = Math.PI * 0.25;
  private camYawGoal = Math.PI * 0.25;
  private camPitch = 0.72; // radians from horizontal
  private camPitchGoal = 0.72;
  private camDist = 38;
  private camDistGoal = 38;
  private screenShake = 0;

  // Mood transition tracking
  private moodCurrentDusk = 0;
  private currentBg = new THREE.Color(MOOD_PRESETS.morning.bg);
  private currentSun = new THREE.Color(MOOD_PRESETS.morning.sunColor);
  private currentHemiSky = new THREE.Color(MOOD_PRESETS.morning.hemiSky);
  private currentHemiGround = new THREE.Color(MOOD_PRESETS.morning.hemiGround);
  private currentFill = new THREE.Color(MOOD_PRESETS.morning.fillColor);

  // Input state
  private heldKeys = new Set<string>();
  private pointerDownBtn = -1;
  private pointerStartX = 0;
  private pointerStartY = 0;
  private pointerLastX = 0;
  private pointerLastY = 0;
  private pointerDragged = false;
  private isPaintingRoad = false;
  private lastPaintedKey = '';
  private lastHoverRaycast = 0;
  private raycaster = new THREE.Raycaster();
  private mouseNdc = new THREE.Vector2();

  // Loop
  private frameId = 0;
  private lastFrameTime = performance.now();
  private elapsedTime = 0;
  private disposed = false;

  // Reusable handlers
  private handleResizeBound: () => void;
  private handlePointerMoveBound: (e: PointerEvent) => void;
  private handlePointerDownBound: (e: PointerEvent) => void;
  private handlePointerUpBound: (e: PointerEvent) => void;
  private handleWheelBound: (e: WheelEvent) => void;
  private handleContextMenuBound: (e: MouseEvent) => void;
  private handleKeyDownBound: (e: KeyboardEvent) => void;
  private handleKeyUpBound: (e: KeyboardEvent) => void;
  private handleBlurBound: () => void;
  private handleContextLostBound: (e: Event) => void;

  constructor(container: HTMLElement, callbacks: CitySceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = MOOD_PRESETS.morning.exposure;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = this.currentBg;
    this.fog = new THREE.FogExp2(MOOD_PRESETS.morning.fog, MOOD_PRESETS.morning.fogDensity);
    this.scene.fog = this.fog;

    // Studio environment reflection via RoomEnvironment on every device
    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = this.pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    this.pmremGenerator.dispose();

    const aspect = (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(40, aspect, 0.5, 280);

    // Textures & Materials
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);
    this.mats = createMaterialLibrary(this.textures);

    // 3-point warm/cool daylight lighting rig
    this.hemiLight = new THREE.HemisphereLight(
      MOOD_PRESETS.morning.hemiSky,
      MOOD_PRESETS.morning.hemiGround,
      MOOD_PRESETS.morning.hemiIntensity,
    );
    this.hemiLight.position.set(0, 60, 0);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(
      MOOD_PRESETS.morning.sunColor,
      MOOD_PRESETS.morning.sunIntensity,
    );
    this.sunLight.position.set(...MOOD_PRESETS.morning.sunPos);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 115;
    const d = 28;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.fillLight = new THREE.DirectionalLight(
      MOOD_PRESETS.morning.fillColor,
      MOOD_PRESETS.morning.fillIntensity,
    );
    this.fillLight.position.set(-28, 22, -26);
    this.scene.add(this.fillLight);

    // Scene hierarchy
    this.scene.add(this.buildingsGroup);
    this.scene.add(this.treesGroup);
    this.scene.add(this.warningsGroup);
    this.scene.add(this.vehiclesGroup);
    this.scene.add(this.particlesGroup);
    this.scene.add(this.cloudsGroup);
    this.scene.add(this.hoverGroup);

    this.buildEnvironment();
    this.buildBoardHelpers();
    this.initParticlePool();
    this.initClouds();

    // Load saved city or generate fresh starter hamlet
    const saved = loadCityFromStorage();
    if (saved) {
      this.grid = saved.grid;
      this.funds = saved.funds;
      this.day = saved.day;
      this.tierIndex = saved.tierIndex;
      this.victoryShown = saved.victoryShown;
    } else {
      const fresh = createStarterCity();
      this.grid = fresh.grid;
      this.funds = fresh.funds;
      this.day = fresh.day;
      this.tierIndex = fresh.tierIndex;
      this.victoryShown = false;
    }

    this.rebuildAllBoardVisuals();
    this.updateCameraTransform(1);

    // Pre-warm shaders on GPU devices
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Bind listeners
    this.handleResizeBound = this.onResize.bind(this);
    this.handlePointerMoveBound = this.onPointerMove.bind(this);
    this.handlePointerDownBound = this.onPointerDown.bind(this);
    this.handlePointerUpBound = this.onPointerUp.bind(this);
    this.handleWheelBound = this.onWheel.bind(this);
    this.handleContextMenuBound = (e: MouseEvent) => e.preventDefault();
    this.handleKeyDownBound = this.onKeyDown.bind(this);
    this.handleKeyUpBound = this.onKeyUp.bind(this);
    this.handleBlurBound = () => this.heldKeys.clear();
    this.handleContextLostBound = (e: Event) => {
      e.preventDefault();
      this.callbacks.onWebGLContextLost?.();
    };

    const dom = this.renderer.domElement;
    window.addEventListener('resize', this.handleResizeBound);
    dom.addEventListener('pointermove', this.handlePointerMoveBound);
    dom.addEventListener('pointerdown', this.handlePointerDownBound);
    window.addEventListener('pointerup', this.handlePointerUpBound);
    dom.addEventListener('wheel', this.handleWheelBound, { passive: false });
    dom.addEventListener('contextmenu', this.handleContextMenuBound);
    window.addEventListener('keydown', this.handleKeyDownBound);
    window.addEventListener('keyup', this.handleKeyUpBound);
    window.addEventListener('blur', this.handleBlurBound);
    dom.addEventListener('webglcontextlost', this.handleContextLostBound);

    this.emitSnapshot();
    this.startLoop();
  }

  /** Broad lush river valley, rolling horizon hills, distant ridges, and instanced forests */
  private buildEnvironment(): void {
    // Broad valley ground extending far to the fog horizon (never floating box in void)
    const valleyGeo = new THREE.PlaneGeometry(340, 340, 48, 48);
    valleyGeo.rotateX(-Math.PI / 2);
    const pos = valleyGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const edgeDist = Math.max(Math.abs(vx), Math.abs(vz)) - HALF_BOARD;
      if (edgeDist <= 0.5) {
        pos.setY(i, -0.06);
      } else {
        const wave =
          Math.sin(vx * 0.055) * Math.cos(vz * 0.048) * 3.8 +
          Math.sin(vx * 0.025 + vz * 0.02) * 5.2;
        const slope = Math.min(1, edgeDist / 52);
        // Carve natural river depression extending north and south
        const riverBand = Math.abs(vx - (13.2 + Math.sin(vz * 0.14) * 3.2));
        if (riverBand < 5.6 && (vz > HALF_BOARD - 2 || vz < -HALF_BOARD + 2 || vx > HALF_BOARD - 4)) {
          pos.setY(i, -1.1);
        } else {
          pos.setY(i, -0.08 + Math.max(0, wave + 2.8) * slope * slope);
        }
      }
    }
    valleyGeo.computeVertexNormals();
    const valleyMat = new THREE.MeshStandardMaterial({
      color: 0x729f5f,
      roughness: 0.96,
      metalness: 0.0,
    });
    const valley = new THREE.Mesh(valleyGeo, valleyMat);
    valley.receiveShadow = true;
    this.scene.add(valley);

    // Scenic river water plane extending far north/south across valley
    const waterGeo = new THREE.PlaneGeometry(24, 340, 18, 40);
    waterGeo.rotateX(-Math.PI / 2);
    this.waterMesh = new THREE.Mesh(waterGeo, this.mats.water);
    this.waterMesh.position.set(17.5, -0.24, 0);
    this.waterMesh.receiveShadow = true;
    this.scene.add(this.waterMesh);

    // Decorative distant forest ring using InstancedMesh with ±15% scale & tint variation
    const treeCount = 260;
    const trunkGeo = new THREE.CylinderGeometry(0.14, 0.2, 1.0, 5);
    trunkGeo.translate(0, 0.5, 0);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6f4d32, roughness: 0.9 });
    const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
    trunkInst.castShadow = !this.isSoftwareGl;
    trunkInst.receiveShadow = true;

    const crownGeo = new THREE.ConeGeometry(0.85, 2.2, 6);
    crownGeo.translate(0, 1.75, 0);
    const crownMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88 });
    const crownInst = new THREE.InstancedMesh(crownGeo, crownMat, treeCount);
    crownInst.castShadow = !this.isSoftwareGl;
    crownInst.receiveShadow = true;

    let placed = 0;
    for (let i = 0; i < treeCount * 3 && placed < treeCount; i++) {
      const a = hash2D(i, 7, 301) * Math.PI * 2;
      const dist = HALF_BOARD + 4.5 + hash2D(i, 13, 509) * 48;
      const tx = Math.cos(a) * dist;
      const tz = Math.sin(a) * dist;
      if (tx > 7.5 && tx < 23) continue; // Keep river channel clear
      const edgeDist = Math.max(Math.abs(tx), Math.abs(tz)) - HALF_BOARD;
      const wave =
        Math.sin(tx * 0.055) * Math.cos(tz * 0.048) * 3.8 +
        Math.sin(tx * 0.025 + tz * 0.02) * 5.2;
      const slope = Math.min(1, Math.max(0, edgeDist) / 52);
      const ty = -0.08 + Math.max(0, wave + 2.8) * slope * slope;
      const sc = 0.78 + hash2D(i, 29, 881) * 0.72;

      _dummy.position.set(tx, ty - 0.12, tz);
      _dummy.rotation.set(0, hash2D(i, 3, 19) * Math.PI * 2, 0);
      _dummy.scale.set(sc, sc * (0.85 + hash2D(i, 11, 71) * 0.35), sc);
      _dummy.updateMatrix();
      trunkInst.setMatrixAt(placed, _dummy.matrix);
      crownInst.setMatrixAt(placed, _dummy.matrix);

      const tint = hash2D(i, 41, 223);
      _color.setHSL(0.28 + tint * 0.08, 0.38, 0.28 + tint * 0.14);
      crownInst.setColorAt(placed, _color);
      placed++;
    }
    trunkInst.count = placed;
    crownInst.count = placed;
    trunkInst.instanceMatrix.needsUpdate = true;
    crownInst.instanceMatrix.needsUpdate = true;
    if (crownInst.instanceColor) crownInst.instanceColor.needsUpdate = true;
    trunkInst.computeBoundingSphere();
    crownInst.computeBoundingSphere();
    this.scene.add(trunkInst, crownInst);

    // Subtle rocky shoreline outcrops near riverbanks
    const rockGeo = new THREE.DodecahedronGeometry(0.95, 0);
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x8f948e, roughness: 0.92 });
    const rocks = new THREE.InstancedMesh(rockGeo, rockMat, 28);
    let rCount = 0;
    for (let i = 0; i < 28; i++) {
      const rz = -HALF_BOARD - 24 + i * 3.1 + hash2D(i, 2, 44) * 1.5;
      if (Math.abs(rz) < HALF_BOARD - 1) continue;
      const side = i % 2 === 0 ? -1 : 1;
      const rx = 13.8 + side * (5.2 + hash2D(i, 5, 77) * 1.8);
      _dummy.position.set(rx, -0.05, rz);
      _dummy.rotation.set(hash2D(i, 9, 12), hash2D(i, 4, 33), 0);
      _dummy.scale.set(0.8 + hash2D(i, 1, 18), 0.45 + hash2D(i, 2, 91) * 0.35, 0.8 + hash2D(i, 3, 55));
      _dummy.updateMatrix();
      rocks.setMatrixAt(rCount++, _dummy.matrix);
    }
    rocks.count = rCount;
    rocks.instanceMatrix.needsUpdate = true;
    rocks.computeBoundingSphere();
    this.scene.add(rocks);

    // Subtle recessed stone trim defining the 20×20 buildable plot border
    const borderGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(GRID_SIZE * TILE_SIZE, 0.04, GRID_SIZE * TILE_SIZE));
    const borderMat = new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.24,
    });
    const borderLine = new THREE.LineSegments(borderGeo, borderMat);
    borderLine.position.y = 0.025;
    this.scene.add(borderLine);

    // Subtle buildable grid lines (shown gently during build tools)
    const gridVerts: number[] = [];
    for (let i = 0; i <= GRID_SIZE; i++) {
      const p = -HALF_BOARD + i * TILE_SIZE;
      gridVerts.push(p, 0.032, -HALF_BOARD, p, 0.032, HALF_BOARD);
      gridVerts.push(-HALF_BOARD, 0.032, p, HALF_BOARD, 0.032, p);
    }
    const gridGeo = new THREE.BufferGeometry();
    gridGeo.setAttribute('position', new THREE.Float32BufferAttribute(gridVerts, 3));
    const gridMat = new THREE.LineBasicMaterial({
      color: 0x203528,
      transparent: true,
      opacity: 0.14,
    });
    this.gridOverlay = new THREE.LineSegments(gridGeo, gridMat);
    this.scene.add(this.gridOverlay);

    // Invisible raycast proxy plane matching buildable ground
    const proxyGeo = new THREE.PlaneGeometry(GRID_SIZE * TILE_SIZE, GRID_SIZE * TILE_SIZE);
    proxyGeo.rotateX(-Math.PI / 2);
    const proxyMat = new THREE.MeshBasicMaterial({ visible: false });
    this.boardPlane = new THREE.Mesh(proxyGeo, proxyMat);
    this.scene.add(this.boardPlane);
  }

  /** Creates tiled terrain slabs matching grass/sand/water cutout */
  private buildTerrainTiles(): void {
    const existing = this.scene.getObjectByName('terrain-tiles');
    if (existing) {
      disposeGroupMaterials(existing);
      this.scene.remove(existing);
    }
    const group = new THREE.Group();
    group.name = 'terrain-tiles';
    const tileGeo = new THREE.BoxGeometry(TILE_SIZE - 0.01, 0.24, TILE_SIZE - 0.01);
    const sandMat = new THREE.MeshStandardMaterial({
      map: this.textures.sandTile,
      roughness: 0.94,
      metalness: 0.0,
    });

    for (let z = 0; z < GRID_SIZE; z++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        const t = this.grid[z][x];
        if (t.terrain === 'water') continue;
        const { wx, wz } = tileToWorld(x, z);
        const m = new THREE.Mesh(tileGeo, t.terrain === 'sand' ? sandMat : this.mats.grass);
        m.position.set(wx, -0.12, wz);
        m.receiveShadow = true;
        group.add(m);
      }
    }
    this.scene.add(group);
  }

  private buildBoardHelpers(): void {
    // Hover footprint indicator
    const fpGeo = new THREE.BoxGeometry(TILE_SIZE * 0.98, 0.08, TILE_SIZE * 0.98);
    const fpMat = new THREE.MeshBasicMaterial({
      color: 0x2f8a5b,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    });
    this.hoverFootprint = new THREE.Mesh(fpGeo, fpMat);
    this.hoverFootprint.position.y = 0.08;
    this.hoverGroup.add(this.hoverFootprint);

    // Effect radius ring (Park, Civic, Commercial, Industrial)
    const ringGeo = new THREE.RingGeometry(0.95, 1.0, 48);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x439a55,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.hoverRadiusRing = new THREE.Mesh(ringGeo, ringMat);
    this.hoverRadiusRing.position.y = 0.095;
    this.hoverRadiusRing.visible = false;
    this.hoverGroup.add(this.hoverRadiusRing);
    this.hoverGroup.visible = false;

    // Selection ring for Inspect mode
    const selGeo = new THREE.RingGeometry(TILE_SIZE * 0.52, TILE_SIZE * 0.62, 4);
    selGeo.rotateX(-Math.PI / 2);
    selGeo.rotateY(Math.PI / 4);
    const selMat = new THREE.MeshBasicMaterial({
      color: 0xe88b2e,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.selectedRing = new THREE.Mesh(selGeo, selMat);
    this.selectedRing.position.y = 0.09;
    this.selectedRing.visible = false;
    this.scene.add(this.selectedRing);
  }

  private initParticlePool(): void {
    const count = 90;
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.9,
        transparent: true,
        opacity: 0.85,
      });
      const mesh = new THREE.Mesh(this.particleGeo, mat);
      mesh.visible = false;
      this.particlesGroup.add(mesh);
      this.particles.push({
        active: false,
        mesh,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        gravity: 0,
        baseScale: 1,
        grow: 0,
      });
    }
  }

  private spawnParticle(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    colorHex: number,
    life: number,
    baseScale: number,
    gravity = 0,
    grow = 0,
  ): void {
    const p = this.particles.find((it) => !it.active);
    if (!p) return;
    p.active = true;
    p.mesh.visible = true;
    p.mesh.position.set(x, y, z);
    p.mesh.scale.setScalar(baseScale);
    p.vx = vx;
    p.vy = vy;
    p.vz = vz;
    p.life = 0;
    p.maxLife = life;
    p.gravity = gravity;
    p.baseScale = baseScale;
    p.grow = grow;
    const mat = p.mesh.material as THREE.MeshStandardMaterial;
    mat.color.setHex(colorHex);
    mat.opacity = 0.85;
  }

  private burstDust(wx: number, wz: number, colorHex = 0xe6ded0, count = 10, power = 1): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (0.7 + Math.random() * 1.4) * power;
      this.spawnParticle(
        wx + (Math.random() - 0.5) * 0.9,
        0.15 + Math.random() * 0.25,
        wz + (Math.random() - 0.5) * 0.9,
        Math.cos(a) * spd,
        (1.4 + Math.random() * 2.1) * power,
        Math.sin(a) * spd,
        colorHex,
        0.45 + Math.random() * 0.4,
        0.7 + Math.random() * 0.8,
        5.5,
        0.8,
      );
    }
  }

  private initClouds(): void {
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 1.0,
      transparent: true,
      opacity: 0.72,
    });
    for (let i = 0; i < 9; i++) {
      const g = new THREE.Group();
      const puffs = 3 + (i % 3);
      for (let j = 0; j < puffs; j++) {
        const m = new THREE.Mesh(
          new THREE.IcosahedronGeometry(1.8 + (j % 2) * 0.85, 1),
          cloudMat,
        );
        m.position.set((j - puffs * 0.5) * 2.1, (j % 2) * 0.4, (hash2D(i, j, 5) - 0.5) * 1.2);
        m.scale.set(1.4, 0.48, 1.0);
        g.add(m);
      }
      g.position.set(
        -55 + i * 16 + hash2D(i, 1, 9) * 10,
        24 + (i % 3) * 3.5,
        -45 + hash2D(i, 2, 11) * 90,
      );
      g.userData.speed = 0.65 + (i % 3) * 0.28;
      this.cloudsGroup.add(g);
    }
  }

  private tileKey(x: number, z: number): string {
    return `${x},${z}`;
  }

  private rebuildAllBoardVisuals(): void {
    // Clear existing structures, trees, warnings, vehicles
    for (const grp of this.structureMeshes.values()) {
      disposeGroupMaterials(grp);
      this.buildingsGroup.remove(grp);
    }
    this.structureMeshes.clear();

    for (const t of this.naturalTreeMeshes.values()) {
      disposeGroupMaterials(t);
      this.treesGroup.remove(t);
    }
    this.naturalTreeMeshes.clear();

    for (const s of this.warningSprites.values()) {
      this.warningsGroup.remove(s);
      s.material.dispose();
    }
    this.warningSprites.clear();

    for (const v of this.vehicles) {
      disposeGroupMaterials(v.mesh);
      this.vehiclesGroup.remove(v.mesh);
    }
    this.vehicles = [];

    this.buildTerrainTiles();

    const { newTierIndex } = recalculateCity(this.grid, this.funds, this.day, this.tierIndex);
    this.tierIndex = newTierIndex;

    for (let z = 0; z < GRID_SIZE; z++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        this.syncTileVisual(x, z, false);
      }
    }
    this.syncWarnings();
    this.syncVehicleCount();
  }

  private syncTileVisual(x: number, z: number, animateBounce = true): void {
    const tile = this.grid[z][x];
    const key = this.tileKey(x, z);
    const { wx, wz } = tileToWorld(x, z);

    // Clear previous building mesh
    const oldStruct = this.structureMeshes.get(key);
    if (oldStruct) {
      disposeGroupMaterials(oldStruct);
      this.buildingsGroup.remove(oldStruct);
      this.structureMeshes.delete(key);
    }

    // Clear previous natural tree
    const oldTree = this.naturalTreeMeshes.get(key);
    if (oldTree) {
      disposeGroupMaterials(oldTree);
      this.treesGroup.remove(oldTree);
      this.naturalTreeMeshes.delete(key);
    }

    if (tile.building) {
      const roadMask = tile.building === 'road' ? getRoadMask(this.grid, x, z) : 0;
      const model = buildStructureModel(
        tile.building,
        tile.level,
        tile.variant,
        this.mats,
        this.textures,
        roadMask,
      );
      model.position.set(wx, 0, wz);
      if (tile.building !== 'road') {
        // Face nearest road if applicable
        model.rotation.y = (this.findRoadFacingRotation(x, z) ?? tile.rotation) * (Math.PI / 2);
      }
      if (animateBounce) {
        model.scale.set(1.18, 0.25, 1.18);
        tile.builtAt = this.elapsedTime;
      } else {
        tile.builtAt = -10;
      }
      this.buildingsGroup.add(model);
      this.structureMeshes.set(key, model);
    } else if (tile.naturalTree >= 0 && tile.terrain === 'grass') {
      const cluster = new THREE.Group();
      const count = 1 + (tile.naturalTree % 2);
      for (let i = 0; i < count; i++) {
        const tree = buildMiniTree(this.mats, (tile.naturalTree + i) % 3, 0.92 + i * 0.14);
        const ox = (hash2D(x, z, 11 + i) - 0.5) * 0.95;
        const oz = (hash2D(x, z, 23 + i) - 0.5) * 0.95;
        tree.position.set(ox, 0, oz);
        cluster.add(tree);
      }
      cluster.position.set(wx, 0, wz);
      this.treesGroup.add(cluster);
      this.naturalTreeMeshes.set(key, cluster);
    }
  }

  /** Rotate building front (+Z) toward adjacent road for natural streetfronts */
  private findRoadFacingRotation(x: number, z: number): number | null {
    if (z < GRID_SIZE - 1 && this.grid[z + 1][x].building === 'road') return 0; // +Z
    if (x < GRID_SIZE - 1 && this.grid[z][x + 1].building === 'road') return 1; // +X
    if (z > 0 && this.grid[z - 1][x].building === 'road') return 2; // -Z
    if (x > 0 && this.grid[z][x - 1].building === 'road') return 3; // -X
    return null;
  }

  private refreshNeighborRoads(x: number, z: number): void {
    const coords: Array<[number, number]> = [
      [x, z],
      [x, z - 1],
      [x + 1, z],
      [x, z + 1],
      [x - 1, z],
    ];
    for (const [cx, cz] of coords) {
      if (cx < 0 || cx >= GRID_SIZE || cz < 0 || cz >= GRID_SIZE) continue;
      if (this.grid[cz][cx].building === 'road') {
        this.syncTileVisual(cx, cz, cx === x && cz === z);
      } else if (this.grid[cz][cx].building) {
        // Re-orient adjacent building toward the newly placed road
        const m = this.structureMeshes.get(this.tileKey(cx, cz));
        const rot = this.findRoadFacingRotation(cx, cz);
        if (m && rot !== null) {
          m.rotation.y = rot * (Math.PI / 2);
        }
      }
    }
  }

  private syncWarnings(): void {
    const neededKeys = new Set<string>();
    for (let z = 0; z < GRID_SIZE; z++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        const t = this.grid[z][x];
        if (!t.building || t.building === 'road') continue;
        const def = BUILDING_CATALOG[t.building];
        let tex: THREE.CanvasTexture | null = null;
        if (def.needsRoad && !t.hasRoad) tex = this.textures.warningRoad;
        else if (def.needsUtilities && !t.hasPower) tex = this.textures.warningPower;
        else if (def.needsUtilities && !t.hasWater) tex = this.textures.warningWater;
        if (!tex) continue;

        const key = this.tileKey(x, z);
        neededKeys.add(key);
        const existing = this.warningSprites.get(key);
        if (existing) {
          existing.material.map = tex;
          existing.material.needsUpdate = true;
        } else {
          const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
          const sprite = new THREE.Sprite(mat);
          const { wx, wz } = tileToWorld(x, z);
          const height = t.level === 3 ? 4.4 : t.level === 2 ? 2.9 : 2.1;
          sprite.position.set(wx, height, wz);
          sprite.scale.set(0.68, 0.68, 1);
          sprite.userData.baseY = height;
          sprite.userData.phase = (x * 7 + z * 13) * 0.4;
          sprite.renderOrder = 10;
          this.warningsGroup.add(sprite);
          this.warningSprites.set(key, sprite);
        }
      }
    }
    for (const [k, s] of this.warningSprites.entries()) {
      if (!neededKeys.has(k)) {
        this.warningsGroup.remove(s);
        s.material.dispose();
        this.warningSprites.delete(k);
      }
    }
  }

  private getAllRoadTiles(): Array<{ x: number; z: number }> {
    const out: Array<{ x: number; z: number }> = [];
    for (let z = 0; z < GRID_SIZE; z++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        if (this.grid[z][x].building === 'road') out.push({ x, z });
      }
    }
    return out;
  }

  private syncVehicleCount(): void {
    const roads = this.getAllRoadTiles();
    if (roads.length < 2) {
      for (const v of this.vehicles) {
        disposeGroupMaterials(v.mesh);
        this.vehiclesGroup.remove(v.mesh);
      }
      this.vehicles = [];
      return;
    }
    const desired = Math.min(20, Math.max(2, Math.floor(roads.length * 0.42)));
    while (this.vehicles.length < desired) {
      const start = roads[Math.floor(Math.random() * roads.length)];
      const mesh = buildVehicleModel(this.vehicles.length + Math.floor(Math.random() * 5), this.mats);
      const v: Vehicle = {
        mesh,
        tileX: start.x,
        tileZ: start.z,
        dir: 0,
        progress: 1,
        speed: 0.95 + Math.random() * 0.75,
        fromX: 0,
        fromZ: 0,
        toX: 0,
        toZ: 0,
      };
      this.assignNextVehicleSegment(v, true);
      this.vehiclesGroup.add(mesh);
      this.vehicles.push(v);
    }
    while (this.vehicles.length > desired) {
      const v = this.vehicles.pop()!;
      disposeGroupMaterials(v.mesh);
      this.vehiclesGroup.remove(v.mesh);
    }
  }

  private assignNextVehicleSegment(v: Vehicle, initial = false): void {
    const validDirs: Array<0 | 1 | 2 | 3> = [];
    const backDir = ((v.dir + 2) % 4) as 0 | 1 | 2 | 3;
    for (let d = 0; d < 4; d++) {
      const nx = v.tileX + DIRS[d][0];
      const nz = v.tileZ + DIRS[d][1];
      if (nx >= 0 && nx < GRID_SIZE && nz >= 0 && nz < GRID_SIZE && this.grid[nz][nx].building === 'road') {
        validDirs.push(d as 0 | 1 | 2 | 3);
      }
    }
    if (validDirs.length === 0) {
      const roads = this.getAllRoadTiles();
      if (roads.length === 0) return;
      const pick = roads[Math.floor(Math.random() * roads.length)];
      v.tileX = pick.x;
      v.tileZ = pick.z;
      const { wx, wz } = tileToWorld(pick.x, pick.z);
      v.fromX = v.toX = wx;
      v.fromZ = v.toZ = wz;
      v.progress = 0;
      return;
    }
    const forwardOptions = validDirs.filter((d) => d !== backDir);
    const chosen =
      !initial && forwardOptions.length > 0
        ? forwardOptions[Math.floor(Math.random() * forwardOptions.length)]
        : validDirs[Math.floor(Math.random() * validDirs.length)];

    const nextX = v.tileX + DIRS[chosen][0];
    const nextZ = v.tileZ + DIRS[chosen][1];
    const fromW = tileToWorld(v.tileX, v.tileZ);
    const toW = tileToWorld(nextX, nextZ);

    // Slight right-hand lane offset
    const rightX = -DIRS[chosen][1] * 0.24;
    const rightZ = DIRS[chosen][0] * 0.24;

    v.fromX = fromW.wx + rightX;
    v.fromZ = fromW.wz + rightZ;
    v.toX = toW.wx + rightX;
    v.toZ = toW.wz + rightZ;
    v.tileX = nextX;
    v.tileZ = nextZ;
    v.dir = chosen;
    v.progress = 0;
    v.mesh.position.set(v.fromX, 0.06, v.fromZ);
    v.mesh.rotation.y = Math.atan2(DIRS[chosen][0], DIRS[chosen][1]);
  }

  private pushToast(message: string, tone: 'neutral' | 'positive' | 'warning' = 'neutral'): void {
    this.toastId++;
    this.currentToast = { id: this.toastId, message, tone };
    this.toastTimer = 2.8;
    this.emitSnapshot();
  }

  // ===== Public API for React UI =====

  public startGame(loadExisting = false): void {
    this.audio.unlock();
    this.audio.playClick();
    if (loadExisting) {
      const saved = loadCityFromStorage();
      if (saved) {
        this.grid = saved.grid;
        this.funds = saved.funds;
        this.day = saved.day;
        this.tierIndex = saved.tierIndex;
        this.victoryShown = saved.victoryShown;
        this.rebuildAllBoardVisuals();
      }
    }
    this.phase = 'playing';
    this.speed = 1;
    this.selectedCoord = null;
    this.camDistGoal = 34;
    this.camPitchGoal = 0.72;
    this.emitSnapshot();
  }

  public startNewCity(): void {
    this.audio.unlock();
    this.audio.playTierUp();
    clearSavedCity();
    const fresh = createStarterCity();
    this.grid = fresh.grid;
    this.funds = fresh.funds;
    this.day = fresh.day;
    this.tierIndex = fresh.tierIndex;
    this.victoryShown = false;
    this.selectedCoord = null;
    this.activeTool = 'road';
    this.speed = 1;
    this.phase = 'playing';
    this.rebuildAllBoardVisuals();
    this.camTargetGoal.set(0, 0, 2);
    this.camDistGoal = 34;
    this.camYawGoal = Math.PI * 0.25;
    this.pushToast('New river valley founded', 'positive');
    this.emitSnapshot();
  }

  public continueSandbox(): void {
    this.audio.playClick();
    this.victoryShown = true;
    this.phase = 'playing';
    this.speed = 1;
    this.emitSnapshot();
  }

  public setPhase(phase: GamePhase): void {
    this.phase = phase;
    this.emitSnapshot();
  }

  public togglePauseMenu(): void {
    if (this.phase === 'playing') {
      this.phase = 'paused';
      this.audio.playClick();
      this.emitSnapshot();
    } else if (this.phase === 'paused') {
      this.phase = 'playing';
      this.audio.playClick();
      this.emitSnapshot();
    }
  }

  public setTool(tool: ToolType): void {
    this.audio.unlock();
    this.audio.playClick();
    this.activeTool = tool;
    if (tool !== 'inspect') {
      this.selectedCoord = null;
      this.selectedRing.visible = false;
    }
    this.updateHoverVisual();
    this.emitSnapshot();
  }

  public setSpeed(speed: SimSpeed): void {
    this.audio.unlock();
    this.audio.playClick();
    this.speed = speed;
    this.emitSnapshot();
  }

  public cycleMood(): void {
    this.audio.unlock();
    this.audio.playClick();
    const order: LightingMood[] = ['morning', 'golden', 'dusk'];
    const idx = order.indexOf(this.mood);
    this.mood = order[(idx + 1) % order.length];
    this.emitSnapshot();
  }

  public setMood(mood: LightingMood): void {
    this.audio.unlock();
    this.audio.playClick();
    this.mood = mood;
    this.emitSnapshot();
  }

  public toggleMute(): void {
    this.audio.toggleMute();
    this.emitSnapshot();
  }

  public resetCamera(): void {
    this.audio.playClick();
    this.camTargetGoal.set(0, 0, 2);
    this.camYawGoal = Math.PI * 0.25;
    this.camPitchGoal = 0.72;
    this.camDistGoal = 34;
  }

  public manualUpgradeSelected(): void {
    if (!this.selectedCoord) return;
    const tile = this.grid[this.selectedCoord.z][this.selectedCoord.x];
    if (!tile.building) return;
    const def = BUILDING_CATALOG[tile.building];
    if (!def.canUpgrade || tile.level >= 3) return;
    const cost = getManualUpgradeCost(tile.building, tile.level);
    if (this.funds < cost) {
      this.audio.playError();
      this.pushToast(`Need $${cost} to upgrade`, 'warning');
      return;
    }
    this.funds -= cost;
    tile.level = (tile.level + 1) as 1 | 2 | 3;
    tile.upgradeProgress = 0;
    const { wx, wz } = tileToWorld(tile.x, tile.z);
    this.syncTileVisual(tile.x, tile.z, true);
    this.burstDust(wx, wz, 0xf2c86b, 14, 1.15);
    this.screenShake = 0.16;
    this.audio.playUpgrade();
    this.afterCityMutation();
    this.pushToast(`${def.label} upgraded to Lv.${tile.level}`, 'positive');
  }

  public demolishSelected(): void {
    if (!this.selectedCoord) return;
    this.applyBulldoze(this.selectedCoord.x, this.selectedCoord.z);
    this.selectedCoord = null;
    this.emitSnapshot();
  }

  public clearSelection(): void {
    this.selectedCoord = null;
    this.selectedRing.visible = false;
    this.emitSnapshot();
  }

  // ===== Placement & Simulation =====

  private canPlaceAt(tool: ToolType, x: number, z: number): boolean {
    if (x < 0 || x >= GRID_SIZE || z < 0 || z >= GRID_SIZE) return false;
    const tile = this.grid[z][x];
    if (tool === 'inspect') return true;
    if (tool === 'bulldoze') return tile.building !== null;
    if (tile.terrain === 'water') return false;
    if (tile.building !== null) return false;
    return true;
  }

  private applyToolAt(x: number, z: number, fromDrag = false): void {
    if (this.phase !== 'playing') return;
    if (this.activeTool === 'inspect') {
      if (this.grid[z][x].building) {
        this.selectedCoord = { x, z };
        const { wx, wz } = tileToWorld(x, z);
        this.selectedRing.position.set(wx, 0.09, wz);
        this.selectedRing.visible = true;
        this.audio.playClick();
      } else {
        this.selectedCoord = null;
        this.selectedRing.visible = false;
      }
      this.emitSnapshot();
      return;
    }

    if (this.activeTool === 'bulldoze') {
      this.applyBulldoze(x, z);
      return;
    }

    const type = this.activeTool;
    const def = BUILDING_CATALOG[type];
    if (!this.canPlaceAt(type, x, z)) {
      if (!fromDrag) {
        this.audio.playError();
        const tile = this.grid[z][x];
        if (tile.terrain === 'water') this.pushToast('Cannot build on river', 'warning');
      }
      return;
    }
    if (this.funds < def.cost) {
      if (!fromDrag) {
        this.audio.playError();
        this.pushToast(`Need $${def.cost} for ${def.label}`, 'warning');
      }
      return;
    }

    this.funds -= def.cost;
    const tile = this.grid[z][x];
    tile.building = type;
    tile.level = 1;
    tile.naturalTree = -1;
    tile.upgradeProgress = 0;
    tile.rotation = Math.floor(hash2D(x, z, this.day) * 4);

    const { wx, wz } = tileToWorld(x, z);
    if (type === 'road') {
      this.refreshNeighborRoads(x, z);
      this.audio.playRoad();
      this.burstDust(wx, wz, 0xd8d2c7, 6, 0.65);
      this.syncVehicleCount();
    } else {
      this.syncTileVisual(x, z, true);
      const weight = type === 'civic' ? 'heavy' : type === 'park' ? 'light' : 'medium';
      this.audio.playBuild(weight);
      this.burstDust(wx, wz, 0xe8dfd0, type === 'civic' ? 16 : 10, type === 'civic' ? 1.2 : 0.9);
      this.screenShake = type === 'civic' ? 0.22 : 0.08;
    }

    this.afterCityMutation();
  }

  private applyBulldoze(x: number, z: number): void {
    const tile = this.grid[z][x];
    if (!tile.building) return;
    const def = BUILDING_CATALOG[tile.building];
    const refund = Math.round(def.cost * def.refundRatio);
    const wasRoad = tile.building === 'road';
    this.funds += refund;
    tile.building = null;
    tile.level = 1;
    tile.upgradeProgress = 0;

    const { wx, wz } = tileToWorld(x, z);
    this.syncTileVisual(x, z, false);
    if (wasRoad) {
      this.refreshNeighborRoads(x, z);
      this.syncVehicleCount();
    }
    this.burstDust(wx, wz, 0xb5a898, 12, 1.05);
    this.screenShake = 0.1;
    this.audio.playBulldoze();
    this.afterCityMutation();
  }

  private afterCityMutation(): void {
    const prevTier = this.tierIndex;
    const { stats, newTierIndex } = recalculateCity(this.grid, this.funds, this.day, this.tierIndex);
    if (newTierIndex > prevTier) {
      this.tierIndex = newTierIndex;
      const tier = CITY_TIERS[newTierIndex];
      this.funds += tier.reward;
      this.audio.playTierUp();
      this.pushToast(`${tier.name} reached! +$${tier.reward} grant`, 'positive');
    }
    this.syncWarnings();
    if (stats.population >= VICTORY_POPULATION && !this.victoryShown && this.phase === 'playing') {
      this.victoryShown = true;
      this.phase = 'victory';
      this.audio.playTierUp();
    }
    saveCityToStorage(this.grid, this.funds, this.day, this.tierIndex, this.victoryShown);
    this.emitSnapshot();
  }

  private stepEconomyTick(): void {
    this.day++;
    const prevTier = this.tierIndex;
    const { stats, newTierIndex } = recalculateCity(this.grid, this.funds, this.day, this.tierIndex);
    this.funds += stats.netPerTick;

    // Auto-upgrade happy, serviced buildings over time
    let upgradedCount = 0;
    for (let z = 0; z < GRID_SIZE; z++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        const t = this.grid[z][x];
        if (!t.building || !BUILDING_CATALOG[t.building].canUpgrade || t.level >= 3) continue;
        const ok = t.hasRoad && t.hasPower && t.hasWater;
        const threshold = t.level === 1 ? 56 : 74;
        if (ok && t.happiness >= threshold) {
          t.upgradeProgress += 0.14 + (t.happiness - threshold) * 0.004;
          if (t.upgradeProgress >= 1) {
            t.upgradeProgress = 0;
            t.level = (t.level + 1) as 1 | 2 | 3;
            this.syncTileVisual(x, z, true);
            const { wx, wz } = tileToWorld(x, z);
            this.burstDust(wx, wz, 0xf2cb6c, 12, 1.0);
            upgradedCount++;
          }
        } else {
          t.upgradeProgress = Math.max(0, t.upgradeProgress - 0.04);
        }
      }
    }

    if (upgradedCount > 0) {
      this.audio.playUpgrade();
    }

    if (newTierIndex > prevTier) {
      this.tierIndex = newTierIndex;
      const tier = CITY_TIERS[newTierIndex];
      this.funds += tier.reward;
      this.audio.playTierUp();
      this.pushToast(`${tier.name} reached! +$${tier.reward} grant`, 'positive');
    }

    this.syncWarnings();

    if (stats.population >= VICTORY_POPULATION && !this.victoryShown && this.phase === 'playing') {
      this.victoryShown = true;
      this.phase = 'victory';
      this.audio.playTierUp();
    } else if (this.funds <= BANKRUPTCY_LIMIT && this.phase === 'playing') {
      this.phase = 'gameover';
      this.audio.playError();
    }

    this.emitSnapshot();
  }

  private emitSnapshot(): void {
    const { stats } = recalculateCity(this.grid, this.funds, this.day, this.tierIndex);
    const selTile =
      this.selectedCoord && this.grid[this.selectedCoord.z]?.[this.selectedCoord.x]
        ? buildTileSnapshot(this.grid[this.selectedCoord.z][this.selectedCoord.x])
        : null;

    let hoverInfo: GameSnapshot['hoverInfo'] = null;
    if (this.phase === 'playing' && this.hoverCoord && this.activeTool !== 'inspect') {
      const valid = this.canPlaceAt(this.activeTool, this.hoverCoord.x, this.hoverCoord.z);
      if (this.activeTool === 'bulldoze') {
        const b = this.grid[this.hoverCoord.z][this.hoverCoord.x].building;
        hoverInfo = {
          x: this.hoverCoord.x,
          z: this.hoverCoord.z,
          valid,
          cost: b ? Math.round(BUILDING_CATALOG[b].cost * BUILDING_CATALOG[b].refundRatio) : 0,
          label: b ? `Refund +$${Math.round(BUILDING_CATALOG[b].cost * BUILDING_CATALOG[b].refundRatio)}` : 'Bulldoze',
        };
      } else {
        const def = BUILDING_CATALOG[this.activeTool];
        const affordable = this.funds >= def.cost;
        hoverInfo = {
          x: this.hoverCoord.x,
          z: this.hoverCoord.z,
          valid: valid && affordable,
          cost: def.cost,
          label: `${def.label} · $${def.cost}`,
        };
      }
    }

    this.callbacks.onSnapshot({
      phase: this.phase,
      stats,
      activeTool: this.activeTool,
      speed: this.speed,
      mood: this.mood,
      muted: this.audio.isMuted(),
      selectedTile: selTile,
      hoverInfo,
      toast: this.currentToast,
      hasSave: hasSavedCity(),
    });
  }

  // ===== Hover Ghost Preview =====

  private updateHoverVisual(): void {
    const tool = this.activeTool;
    if (this.phase !== 'playing' || !this.hoverCoord || tool === 'inspect') {
      this.hoverGroup.visible = false;
      return;
    }

    const { x, z } = this.hoverCoord;
    const { wx, wz } = tileToWorld(x, z);
    this.hoverGroup.visible = true;
    this.hoverGroup.position.set(wx, 0, wz);

    const valid = this.canPlaceAt(tool, x, z);
    const fpMat = this.hoverFootprint.material as THREE.MeshBasicMaterial;

    if (tool === 'bulldoze') {
      fpMat.color.setHex(valid ? 0xd94d3b : 0x6b7280);
      fpMat.opacity = 0.42;
      this.hoverRadiusRing.visible = false;
      if (this.hoverGhost) this.hoverGhost.visible = false;
      return;
    }

    const def = BUILDING_CATALOG[tool];
    const ok = valid && this.funds >= def.cost;
    fpMat.color.setHex(ok ? 0x2f8a5b : 0xc44d38);
    fpMat.opacity = 0.42;

    if (def.happinessRadius > 0) {
      this.hoverRadiusRing.visible = true;
      const radiusWorld = def.happinessRadius * TILE_SIZE;
      this.hoverRadiusRing.scale.set(radiusWorld, radiusWorld, 1);
      const rMat = this.hoverRadiusRing.material as THREE.MeshBasicMaterial;
      rMat.color.setHex(def.happinessEffect < 0 ? 0xc97f26 : 0x389c5b);
    } else {
      this.hoverRadiusRing.visible = false;
    }

    if (this.hoverGhostType !== tool) {
      if (this.hoverGhost) {
        disposeGroupMaterials(this.hoverGhost);
        this.hoverGroup.remove(this.hoverGhost);
        this.hoverGhost = null;
      }
      const ghost = buildStructureModel(tool, 1, 0, this.mats, this.textures, 15);
      ghost.traverse((c) => {
        if ((c as THREE.Mesh).isMesh) {
          const m = c as THREE.Mesh;
          m.castShadow = false;
          m.receiveShadow = false;
          if (!Array.isArray(m.material)) {
            const clone = m.material.clone();
            clone.transparent = true;
            clone.opacity = 0.6;
            m.material = clone;
            m.userData.disposeMat = true;
          }
        }
      });
      this.hoverGroup.add(ghost);
      this.hoverGhost = ghost;
      this.hoverGhostType = tool;
    }
    if (this.hoverGhost) {
      this.hoverGhost.visible = ok;
    }
  }

  // ===== Camera & Input =====

  private updateCameraTransform(dampLambda: number): void {
    this.camTarget.lerp(this.camTargetGoal, dampLambda);
    this.camYaw = THREE.MathUtils.lerp(this.camYaw, this.camYawGoal, dampLambda);
    this.camPitch = THREE.MathUtils.lerp(this.camPitch, this.camPitchGoal, dampLambda);
    this.camDist = THREE.MathUtils.lerp(this.camDist, this.camDistGoal, dampLambda);

    const shakeX = this.screenShake > 0.001 ? (Math.random() - 0.5) * this.screenShake : 0;
    const shakeY = this.screenShake > 0.001 ? (Math.random() - 0.5) * this.screenShake : 0;

    const horiz = Math.cos(this.camPitch) * this.camDist;
    const y = Math.sin(this.camPitch) * this.camDist;
    this.camera.position.set(
      this.camTarget.x + Math.sin(this.camYaw) * horiz + shakeX,
      this.camTarget.y + y + shakeY,
      this.camTarget.z + Math.cos(this.camYaw) * horiz,
    );
    this.camera.lookAt(this.camTarget);
  }

  private raycastBoard(clientX: number, clientY: number): { x: number; z: number } | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.mouseNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.mouseNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.mouseNdc, this.camera);
    const hits = this.raycaster.intersectObject(this.boardPlane, false);
    if (hits.length === 0) return null;
    const pt = hits[0].point;
    return worldToTile(pt.x, pt.z);
  }

  private onPointerDown(e: PointerEvent): void {
    this.audio.unlock();
    this.pointerDownBtn = e.button;
    this.pointerStartX = e.clientX;
    this.pointerStartY = e.clientY;
    this.pointerLastX = e.clientX;
    this.pointerLastY = e.clientY;
    this.pointerDragged = false;

    if (e.button === 0 && this.phase === 'playing' && (this.activeTool === 'road' || this.activeTool === 'bulldoze')) {
      const tile = this.raycastBoard(e.clientX, e.clientY);
      if (tile) {
        this.isPaintingRoad = true;
        this.lastPaintedKey = this.tileKey(tile.x, tile.z);
        this.applyToolAt(tile.x, tile.z, false);
      }
    }
  }

  private onPointerMove(e: PointerEvent): void {
    const dx = e.clientX - this.pointerLastX;
    const dy = e.clientY - this.pointerLastY;
    this.pointerLastX = e.clientX;
    this.pointerLastY = e.clientY;

    const totalMove = Math.hypot(e.clientX - this.pointerStartX, e.clientY - this.pointerStartY);
    if (totalMove > 6) this.pointerDragged = true;

    // Right drag orbits; Middle drag or Shift+Right drag pans
    if (this.pointerDownBtn === 2 && !e.shiftKey) {
      this.camYawGoal -= dx * 0.0065;
      this.camPitchGoal = THREE.MathUtils.clamp(this.camPitchGoal + dy * 0.005, 0.34, 1.32);
      return;
    }
    if (this.pointerDownBtn === 1 || (this.pointerDownBtn === 2 && e.shiftKey)) {
      const panScale = this.camDist * 0.0014;
      const rightX = Math.cos(this.camYaw);
      const rightZ = -Math.sin(this.camYaw);
      const fwdX = -Math.sin(this.camYaw);
      const fwdZ = -Math.cos(this.camYaw);
      this.camTargetGoal.x = THREE.MathUtils.clamp(
        this.camTargetGoal.x - dx * panScale * rightX + dy * panScale * fwdX,
        -HALF_BOARD * 0.9,
        HALF_BOARD * 0.9,
      );
      this.camTargetGoal.z = THREE.MathUtils.clamp(
        this.camTargetGoal.z - dx * panScale * rightZ + dy * panScale * fwdZ,
        -HALF_BOARD * 0.9,
        HALF_BOARD * 0.9,
      );
      return;
    }

    // Left drag paints roads or bulldozes smoothly
    if (this.isPaintingRoad && this.pointerDownBtn === 0 && this.phase === 'playing') {
      const tile = this.raycastBoard(e.clientX, e.clientY);
      if (tile) {
        const key = this.tileKey(tile.x, tile.z);
        if (key !== this.lastPaintedKey) {
          this.lastPaintedKey = key;
          this.applyToolAt(tile.x, tile.z, true);
        }
      }
      this.hoverCoord = tile;
      this.updateHoverVisual();
      return;
    }

    // Throttled hover raycast
    const now = performance.now();
    if (now - this.lastHoverRaycast < 28) return;
    this.lastHoverRaycast = now;

    const tile = this.raycastBoard(e.clientX, e.clientY);
    const changed =
      (tile?.x ?? -1) !== (this.hoverCoord?.x ?? -1) ||
      (tile?.z ?? -1) !== (this.hoverCoord?.z ?? -1);
    if (changed) {
      this.hoverCoord = tile;
      this.updateHoverVisual();
    }
  }

  private onPointerUp(e: PointerEvent): void {
    const wasPainting = this.isPaintingRoad;
    const wasBtn = this.pointerDownBtn;
    this.isPaintingRoad = false;
    this.pointerDownBtn = -1;
    this.lastPaintedKey = '';

    if (wasBtn === 0 && !wasPainting && !this.pointerDragged && this.phase === 'playing') {
      const tile = this.raycastBoard(e.clientX, e.clientY);
      if (tile) {
        this.applyToolAt(tile.x, tile.z, false);
      }
    }
  }

  private onWheel(e: WheelEvent): void {
    e.preventDefault();
    this.camDistGoal = THREE.MathUtils.clamp(this.camDistGoal + e.deltaY * 0.025, 13, 62);
  }

  private onKeyDown(e: KeyboardEvent): void {
    const code = e.code;
    this.heldKeys.add(code);

    if (this.phase === 'title' && (code === 'Enter' || code === 'Space')) {
      e.preventDefault();
      this.startGame(hasSavedCity());
      return;
    }

    if (code === 'Escape') {
      if (this.selectedCoord) {
        this.clearSelection();
      } else {
        this.togglePauseMenu();
      }
      return;
    }

    if (this.phase !== 'playing') return;

    if (code === 'Space') {
      e.preventDefault();
      this.setSpeed(this.speed === 0 ? 1 : 0);
    } else if (code === 'Digit1') this.setTool('inspect');
    else if (code === 'Digit2') this.setTool('road');
    else if (code === 'Digit3') this.setTool('residential');
    else if (code === 'Digit4') this.setTool('commercial');
    else if (code === 'Digit5') this.setTool('industrial');
    else if (code === 'Digit6') this.setTool('power');
    else if (code === 'Digit7') this.setTool('water');
    else if (code === 'Digit8') this.setTool('park');
    else if (code === 'Digit9') this.setTool('civic');
    else if (code === 'KeyX') this.setTool('bulldoze');
    else if (code === 'KeyM') this.toggleMute();
    else if (code === 'KeyL') this.cycleMood();
    else if (code === 'KeyR') this.resetCamera();
  }

  private onKeyUp(e: KeyboardEvent): void {
    this.heldKeys.delete(e.code);
  }

  private onResize(): void {
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  // ===== Main Loop =====

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();
      const rawDt = (now - this.lastFrameTime) / 1000;
      this.lastFrameTime = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
      this.elapsedTime += dt;

      this.update(dt);
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };
    this.frameId = requestAnimationFrame(tick);
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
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
  }

  private update(dt: number): void {
    // Smooth mood cross-fade
    const preset = MOOD_PRESETS[this.mood];
    const mRate = 1 - Math.exp(-3.2 * dt);
    this.currentBg.lerp(_color.setHex(preset.bg), mRate);
    this.scene.background = this.currentBg;
    this.fog.color.lerp(_color.setHex(preset.fog), mRate);
    this.fog.density = THREE.MathUtils.lerp(this.fog.density, preset.fogDensity, mRate);

    this.currentSun.lerp(_color.setHex(preset.sunColor), mRate);
    this.sunLight.color.copy(this.currentSun);
    this.sunLight.intensity = THREE.MathUtils.lerp(this.sunLight.intensity, preset.sunIntensity, mRate);
    this.sunLight.position.lerp(_vec3.set(...preset.sunPos), mRate);

    this.currentHemiSky.lerp(_color.setHex(preset.hemiSky), mRate);
    this.currentHemiGround.lerp(_color.setHex(preset.hemiGround), mRate);
    this.hemiLight.color.copy(this.currentHemiSky);
    this.hemiLight.groundColor.copy(this.currentHemiGround);
    this.hemiLight.intensity = THREE.MathUtils.lerp(this.hemiLight.intensity, preset.hemiIntensity, mRate);

    this.currentFill.lerp(_color.setHex(preset.fillColor), mRate);
    this.fillLight.color.copy(this.currentFill);
    this.fillLight.intensity = THREE.MathUtils.lerp(this.fillLight.intensity, preset.fillIntensity, mRate);

    this.moodCurrentDusk = THREE.MathUtils.lerp(this.moodCurrentDusk, preset.dusk, mRate);
    this.mats.setDuskFactor(this.moodCurrentDusk);
    this.renderer.toneMappingExposure = THREE.MathUtils.lerp(
      this.renderer.toneMappingExposure,
      preset.exposure,
      mRate,
    );

    // Camera choreography: gentle sunlit orbit on Title Screen, keyboard controls during play
    if (this.phase === 'title') {
      this.camYawGoal += dt * 0.08;
      this.camTargetGoal.set(-2, 0, 1);
      this.camPitchGoal = 0.56;
      this.camDistGoal = 37;
      this.gridOverlay.visible = false;
    } else {
      this.gridOverlay.visible = this.activeTool !== 'inspect';
      const panSpeed = this.camDist * 0.72 * dt;
      const rightX = Math.cos(this.camYaw);
      const rightZ = -Math.sin(this.camYaw);
      const fwdX = -Math.sin(this.camYaw);
      const fwdZ = -Math.cos(this.camYaw);
      if (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp')) {
        this.camTargetGoal.x += fwdX * panSpeed;
        this.camTargetGoal.z += fwdZ * panSpeed;
      }
      if (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown')) {
        this.camTargetGoal.x -= fwdX * panSpeed;
        this.camTargetGoal.z -= fwdZ * panSpeed;
      }
      if (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft')) {
        this.camTargetGoal.x -= rightX * panSpeed;
        this.camTargetGoal.z -= rightZ * panSpeed;
      }
      if (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight')) {
        this.camTargetGoal.x += rightX * panSpeed;
        this.camTargetGoal.z += rightZ * panSpeed;
      }
      if (this.heldKeys.has('KeyQ')) this.camYawGoal += dt * 1.45;
      if (this.heldKeys.has('KeyE')) this.camYawGoal -= dt * 1.45;

      this.camTargetGoal.x = THREE.MathUtils.clamp(this.camTargetGoal.x, -HALF_BOARD * 0.9, HALF_BOARD * 0.9);
      this.camTargetGoal.z = THREE.MathUtils.clamp(this.camTargetGoal.z, -HALF_BOARD * 0.9, HALF_BOARD * 0.9);
    }

    if (this.screenShake > 0) {
      this.screenShake = Math.max(0, this.screenShake - dt * 1.4);
    }
    this.updateCameraTransform(1 - Math.exp(-9 * dt));

    // Gentle water shimmer
    this.waterMesh.position.y = -0.24 + Math.sin(this.elapsedTime * 1.35) * 0.028;

    // Drifting clouds
    for (const cloud of this.cloudsGroup.children) {
      cloud.position.x += (cloud.userData.speed as number) * dt;
      if (cloud.position.x > 85) cloud.position.x = -85;
    }

    // Animate structure details (wind rotors, construction squash-and-stretch)
    const simActive = this.phase === 'playing' || this.phase === 'title';
    const simScale = this.phase === 'title' ? 1 : this.speed;
    for (const [key, grp] of this.structureMeshes.entries()) {
      const rotor = grp.userData.rotor as THREE.Object3D | undefined;
      if (rotor && simActive) {
        rotor.rotation.z -= dt * (1.8 + simScale * 0.45);
      }

      const [xs, zs] = key.split(',');
      const tile = this.grid[Number(zs)]?.[Number(xs)];
      if (tile && this.elapsedTime - tile.builtAt < 0.45) {
        const t = (this.elapsedTime - tile.builtAt) / 0.45;
        // Springy settle from squashed to 1.0
        const overshoot = 1 + Math.sin(t * Math.PI) * 0.16 * (1 - t);
        const yScale = THREE.MathUtils.lerp(0.28, 1, Math.min(1, t * 1.35)) * overshoot;
        const xzScale = THREE.MathUtils.lerp(1.16, 1, t);
        grp.scale.set(xzScale, yScale, xzScale);
      } else {
        grp.scale.set(1, 1, 1);
      }
    }

    // Gentle bob on utility alert icons
    for (const sprite of this.warningSprites.values()) {
      const baseY = sprite.userData.baseY as number;
      const ph = sprite.userData.phase as number;
      sprite.position.y = baseY + Math.sin(this.elapsedTime * 3.1 + ph) * 0.12;
    }

    // Subtle selection ring spin
    if (this.selectedRing.visible) {
      this.selectedRing.rotation.y += dt * 0.8;
    }

    // Vehicles driving smoothly along roads
    const vRate = simActive ? Math.max(0.6, simScale === 0 ? 0 : simScale * 0.65) : 0;
    for (const v of this.vehicles) {
      v.progress += dt * v.speed * vRate;
      if (v.progress >= 1) {
        this.assignNextVehicleSegment(v);
      } else {
        v.mesh.position.x = THREE.MathUtils.lerp(v.fromX, v.toX, v.progress);
        v.mesh.position.z = THREE.MathUtils.lerp(v.fromZ, v.toZ, v.progress);
      }
    }

    // Ambient industrial steam & park fountain spray
    this.smokeAccum += dt;
    if (this.smokeAccum > 0.28) {
      this.smokeAccum = 0;
      for (const grp of this.structureMeshes.values()) {
        const anchors = grp.userData.smokeAnchors as THREE.Vector3[] | undefined;
        if (anchors && anchors.length > 0 && Math.random() < 0.65) {
          const a = anchors[Math.floor(Math.random() * anchors.length)];
          _vec3.copy(a).applyMatrix4(grp.matrixWorld);
          this.spawnParticle(
            _vec3.x,
            _vec3.y,
            _vec3.z,
            0.22 + Math.random() * 0.18,
            0.75 + Math.random() * 0.35,
            (Math.random() - 0.5) * 0.18,
            0xeef0f2,
            1.4,
            0.65,
            -0.12,
            1.3,
          );
        }
        const fAnchor = grp.userData.fountainAnchor as THREE.Vector3 | undefined;
        if (fAnchor && Math.random() < 0.5) {
          _vec3.copy(fAnchor).applyMatrix4(grp.matrixWorld);
          const ang = Math.random() * Math.PI * 2;
          this.spawnParticle(
            _vec3.x,
            _vec3.y,
            _vec3.z,
            Math.cos(ang) * 0.28,
            0.85,
            Math.sin(ang) * 0.28,
            0xdaf2ff,
            0.48,
            0.28,
            3.6,
            0,
          );
        }
      }
    }

    // Update particles
    for (const p of this.particles) {
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      const k = p.life / p.maxLife;
      p.vy -= p.gravity * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y = Math.max(0.05, p.mesh.position.y + p.vy * dt);
      p.mesh.position.z += p.vz * dt;
      p.mesh.scale.setScalar(p.baseScale * (1 + k * p.grow));
      (p.mesh.material as THREE.MeshStandardMaterial).opacity = 0.85 * (1 - k);
    }

    // Economy tick when playing & unpaused
    if (this.phase === 'playing' && this.speed > 0) {
      this.simAccum += dt * this.speed;
      if (this.simAccum >= 2.8) {
        this.simAccum -= 2.8;
        this.stepEconomyTick();
      }
      this.saveAccum += dt;
      if (this.saveAccum >= 12) {
        this.saveAccum = 0;
        saveCityToStorage(this.grid, this.funds, this.day, this.tierIndex, this.victoryShown);
      }
    }

    // Toast expiry
    if (this.currentToast) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.currentToast = null;
        this.emitSnapshot();
      }
    }
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);

    const dom = this.renderer.domElement;
    window.removeEventListener('resize', this.handleResizeBound);
    dom.removeEventListener('pointermove', this.handlePointerMoveBound);
    dom.removeEventListener('pointerdown', this.handlePointerDownBound);
    window.removeEventListener('pointerup', this.handlePointerUpBound);
    dom.removeEventListener('wheel', this.handleWheelBound);
    dom.removeEventListener('contextmenu', this.handleContextMenuBound);
    window.removeEventListener('keydown', this.handleKeyDownBound);
    window.removeEventListener('keyup', this.handleKeyUpBound);
    window.removeEventListener('blur', this.handleBlurBound);
    dom.removeEventListener('webglcontextlost', this.handleContextLostBound);

    for (const grp of this.structureMeshes.values()) disposeGroupMaterials(grp);
    for (const t of this.naturalTreeMeshes.values()) disposeGroupMaterials(t);
    for (const v of this.vehicles) disposeGroupMaterials(v.mesh);
    this.particleGeo.dispose();
    this.textures.dispose();
    this.mats.dispose();
    this.renderer.dispose();
    if (dom.parentNode === this.container) {
      this.container.removeChild(dom);
    }
  }
}
