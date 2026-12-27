import * as THREE from 'three';
import { type BuildingType } from './types';
import { type ProceduralTexturePack } from './textures';

/**
 * Shared material library ensuring PBR roughness/metalness contrast,
 * dusk emissive window cross-fades, and minimal draw-call duplication.
 */
export interface MaterialLibrary {
  plaza: THREE.MeshStandardMaterial;
  concrete: THREE.MeshStandardMaterial;
  darkConcrete: THREE.MeshStandardMaterial;
  asphalt: THREE.MeshStandardMaterial;
  grass: THREE.MeshStandardMaterial;
  lawn: THREE.MeshStandardMaterial;
  wood: THREE.MeshStandardMaterial;
  terracotta: THREE.MeshStandardMaterial;
  slateRoof: THREE.MeshStandardMaterial;
  tealRoof: THREE.MeshStandardMaterial;
  steel: THREE.MeshStandardMaterial;
  brushedMetal: THREE.MeshStandardMaterial;
  glassDay: THREE.MeshPhysicalMaterial;
  resWall: THREE.MeshStandardMaterial;
  comWall: THREE.MeshStandardMaterial;
  indWall: THREE.MeshStandardMaterial;
  creamPlaster: THREE.MeshStandardMaterial;
  warmPlaster: THREE.MeshStandardMaterial;
  sagePlaster: THREE.MeshStandardMaterial;
  brick: THREE.MeshStandardMaterial;
  water: THREE.MeshPhysicalMaterial;
  lampGlow: THREE.MeshStandardMaterial;
  headlightGlow: THREE.MeshStandardMaterial;
  taillightGlow: THREE.MeshStandardMaterial;
  foliageDark: THREE.MeshStandardMaterial;
  foliageMid: THREE.MeshStandardMaterial;
  foliageWarm: THREE.MeshStandardMaterial;
  emissiveWindows: THREE.MeshStandardMaterial[];
  setDuskFactor: (dusk: number) => void;
  dispose: () => void;
}

export function createMaterialLibrary(textures: ProceduralTexturePack): MaterialLibrary {
  const plaza = new THREE.MeshStandardMaterial({
    map: textures.plazaTile,
    roughness: 0.9,
    metalness: 0.0,
  });
  const concrete = new THREE.MeshStandardMaterial({
    color: 0xd9d5cc,
    roughness: 0.88,
    metalness: 0.02,
  });
  const darkConcrete = new THREE.MeshStandardMaterial({
    color: 0x626970,
    roughness: 0.86,
    metalness: 0.04,
  });
  const asphalt = new THREE.MeshStandardMaterial({
    color: 0x444b54,
    roughness: 0.92,
    metalness: 0.02,
  });
  const grass = new THREE.MeshStandardMaterial({
    map: textures.grassTile,
    roughness: 0.94,
    metalness: 0.0,
  });
  const lawn = new THREE.MeshStandardMaterial({
    color: 0x6ca359,
    roughness: 0.92,
    metalness: 0.0,
  });
  const wood = new THREE.MeshStandardMaterial({
    color: 0x7b5638,
    roughness: 0.86,
    metalness: 0.0,
  });
  const terracotta = new THREE.MeshStandardMaterial({
    map: textures.roofTile,
    color: 0xe68462,
    roughness: 0.78,
    metalness: 0.04,
  });
  const slateRoof = new THREE.MeshStandardMaterial({
    color: 0x495b6e,
    roughness: 0.68,
    metalness: 0.14,
  });
  const tealRoof = new THREE.MeshStandardMaterial({
    color: 0x3b7a80,
    roughness: 0.64,
    metalness: 0.18,
  });
  const steel = new THREE.MeshStandardMaterial({
    color: 0xdce2e8,
    roughness: 0.34,
    metalness: 0.72,
  });
  const brushedMetal = new THREE.MeshStandardMaterial({
    color: 0x5c6873,
    roughness: 0.38,
    metalness: 0.82,
  });
  const glassDay = new THREE.MeshPhysicalMaterial({
    color: 0x6ea6cc,
    roughness: 0.1,
    metalness: 0.15,
    clearcoat: 0.85,
    clearcoatRoughness: 0.08,
    emissive: new THREE.Color(0xffd28c),
    emissiveIntensity: 0.0,
  });
  const resWall = new THREE.MeshStandardMaterial({
    map: textures.windowResDay,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: textures.windowResEmissive,
    emissiveIntensity: 0.0,
    roughness: 0.82,
    metalness: 0.04,
  });
  const comWall = new THREE.MeshStandardMaterial({
    map: textures.windowComDay,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: textures.windowComEmissive,
    emissiveIntensity: 0.0,
    roughness: 0.42,
    metalness: 0.28,
  });
  const indWall = new THREE.MeshStandardMaterial({
    map: textures.windowIndDay,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: textures.windowIndEmissive,
    emissiveIntensity: 0.0,
    roughness: 0.76,
    metalness: 0.18,
  });
  const creamPlaster = new THREE.MeshStandardMaterial({
    color: 0xf0e9dc,
    roughness: 0.9,
    metalness: 0.0,
  });
  const warmPlaster = new THREE.MeshStandardMaterial({
    color: 0xe6d2b6,
    roughness: 0.88,
    metalness: 0.0,
  });
  const sagePlaster = new THREE.MeshStandardMaterial({
    color: 0xc9d7c5,
    roughness: 0.88,
    metalness: 0.0,
  });
  const brick = new THREE.MeshStandardMaterial({
    color: 0xb66048,
    roughness: 0.86,
    metalness: 0.02,
  });
  const water = new THREE.MeshPhysicalMaterial({
    color: 0x3b8ec4,
    roughness: 0.14,
    metalness: 0.08,
    clearcoat: 0.9,
    clearcoatRoughness: 0.1,
    transparent: true,
    opacity: 0.88,
  });
  const lampGlow = new THREE.MeshStandardMaterial({
    color: 0xfff3d4,
    emissive: new THREE.Color(0xffcc6e),
    emissiveIntensity: 0.15,
    roughness: 0.2,
    metalness: 0.0,
  });
  const headlightGlow = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(0xfff1c9),
    emissiveIntensity: 0.1,
    roughness: 0.15,
  });
  const taillightGlow = new THREE.MeshStandardMaterial({
    color: 0xd93838,
    emissive: new THREE.Color(0xff3030),
    emissiveIntensity: 0.2,
    roughness: 0.25,
  });
  const foliageDark = new THREE.MeshStandardMaterial({
    color: 0x386943,
    roughness: 0.88,
    metalness: 0.0,
  });
  const foliageMid = new THREE.MeshStandardMaterial({
    color: 0x4f8a4b,
    roughness: 0.86,
    metalness: 0.0,
  });
  const foliageWarm = new THREE.MeshStandardMaterial({
    color: 0x739c4c,
    roughness: 0.86,
    metalness: 0.0,
  });

  const emissiveWindows = [resWall, comWall, indWall];
  const all: THREE.Material[] = [
    plaza,
    concrete,
    darkConcrete,
    asphalt,
    grass,
    lawn,
    wood,
    terracotta,
    slateRoof,
    tealRoof,
    steel,
    brushedMetal,
    glassDay,
    resWall,
    comWall,
    indWall,
    creamPlaster,
    warmPlaster,
    sagePlaster,
    brick,
    water,
    lampGlow,
    headlightGlow,
    taillightGlow,
    foliageDark,
    foliageMid,
    foliageWarm,
  ];

  return {
    plaza,
    concrete,
    darkConcrete,
    asphalt,
    grass,
    lawn,
    wood,
    terracotta,
    slateRoof,
    tealRoof,
    steel,
    brushedMetal,
    glassDay,
    resWall,
    comWall,
    indWall,
    creamPlaster,
    warmPlaster,
    sagePlaster,
    brick,
    water,
    lampGlow,
    headlightGlow,
    taillightGlow,
    foliageDark,
    foliageMid,
    foliageWarm,
    emissiveWindows,
    setDuskFactor: (dusk: number) => {
      const clamped = THREE.MathUtils.clamp(dusk, 0, 1);
      resWall.emissiveIntensity = clamped * 1.15;
      comWall.emissiveIntensity = clamped * 1.3;
      indWall.emissiveIntensity = clamped * 0.85;
      glassDay.emissiveIntensity = clamped * 0.65;
      lampGlow.emissiveIntensity = 0.15 + clamped * 2.1;
      headlightGlow.emissiveIntensity = 0.1 + clamped * 2.2;
      taillightGlow.emissiveIntensity = 0.2 + clamped * 1.6;
    },
    dispose: () => {
      all.forEach((m) => m.dispose());
    },
  };
}

function shadow(mesh: THREE.Mesh, cast = true, receive = true): THREE.Mesh {
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  return mesh;
}

/** Add a tiny architectural tree (3 parts: trunk + 2 layered foliage volumes) */
export function buildMiniTree(mats: MaterialLibrary, variant = 0, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunk = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.24, 6), mats.wood));
  trunk.position.y = 0.12;
  g.add(trunk);

  if (variant % 2 === 0) {
    // Stylized rounded deciduous canopy
    const c1 = shadow(
      new THREE.Mesh(new THREE.IcosahedronGeometry(0.19, 1), variant === 0 ? mats.foliageMid : mats.foliageWarm),
    );
    c1.position.set(0, 0.34, 0);
    c1.scale.set(1, 0.9, 1);
    g.add(c1);
    const c2 = shadow(new THREE.Mesh(new THREE.IcosahedronGeometry(0.12, 1), mats.foliageDark));
    c2.position.set(0.09, 0.29, 0.06);
    g.add(c2);
  } else {
    // Tiered alpine pine
    const p1 = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.32, 7), mats.foliageDark));
    p1.position.y = 0.32;
    g.add(p1);
    const p2 = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.28, 7), mats.foliageMid));
    p2.position.y = 0.5;
    g.add(p2);
  }
  g.scale.setScalar(scale);
  return g;
}

function addLotBase(g: THREE.Group, mats: MaterialLibrary, mat?: THREE.Material, h = 0.06): void {
  const base = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.9, h, 1.9), mat ?? mats.plaza), false, true);
  base.position.y = h / 2;
  g.add(base);
}

/**
 * Creates a composite 3–12 part architectural model grounded at y=0 (bottom-center pivot).
 */
export function buildStructureModel(
  type: BuildingType,
  level: 1 | 2 | 3,
  variant: number,
  mats: MaterialLibrary,
  textures: ProceduralTexturePack,
  roadMask = 0,
): THREE.Group {
  const g = new THREE.Group();
  g.userData.type = type;
  g.userData.level = level;

  switch (type) {
    case 'road': {
      const tex = textures.roadTextures.get(roadMask) ?? textures.roadTextures.get(0)!;
      const roadMat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.88,
        metalness: 0.02,
      });
      const slab = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.06, 2.0), roadMat), false, true);
      slab.position.y = 0.03;
      slab.userData.disposeMat = true;
      g.add(slab);

      // Street lamps on intersections or straight roads
      const connCount =
        ((roadMask & 1) ? 1 : 0) +
        ((roadMask & 2) ? 1 : 0) +
        ((roadMask & 4) ? 1 : 0) +
        ((roadMask & 8) ? 1 : 0);
      if (connCount >= 3 || variant === 0) {
        const positions: Array<[number, number]> =
          connCount >= 3
            ? [[-0.82, -0.82], [0.82, 0.82]]
            : [[0.82, -0.82]];
        for (const [lx, lz] of positions) {
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.03, 0.48, 6), mats.brushedMetal);
          pole.position.set(lx, 0.28, lz);
          pole.castShadow = true;
          g.add(pole);
          const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 6), mats.lampGlow);
          bulb.position.set(lx, 0.54, lz);
          g.add(bulb);
        }
      }
      return g;
    }

    case 'residential': {
      addLotBase(g, mats, mats.lawn, 0.05);
      // Tiny concrete walkway facing +Z (road side after rotation)
      const path = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.02, 0.65), mats.plaza);
      path.position.set(0, 0.055, 0.62);
      path.receiveShadow = true;
      g.add(path);

      if (level === 1) {
        // Charming pitched-roof cottage with chimney, porch, & yard tree
        const roofMat = variant === 0 ? mats.terracotta : variant === 1 ? mats.slateRoof : mats.tealRoof;
        const body = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.68, 0.86), mats.resWall));
        body.position.set(-0.08, 0.39, -0.1);
        g.add(body);

        // Pitched gable roof
        const roof = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.84, 0.46, 4), roofMat));
        roof.rotation.y = Math.PI / 4;
        roof.scale.set(1.08, 1, 0.9);
        roof.position.set(-0.08, 0.96, -0.1);
        g.add(roof);

        // Chimney
        const chim = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.14), mats.brick));
        chim.position.set(0.24, 0.95, -0.26);
        g.add(chim);

        // Entry porch awning & door
        const door = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.3, 0.05), mats.wood);
        door.position.set(-0.08, 0.2, 0.34);
        g.add(door);
        const awning = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.22), roofMat));
        awning.position.set(-0.08, 0.39, 0.42);
        g.add(awning);

        // Yard tree & low hedge
        const tree = buildMiniTree(mats, variant, 0.85);
        tree.position.set(0.62, 0.05, 0.38);
        g.add(tree);
        const hedge = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.18, 0.16), mats.foliageDark));
        hedge.position.set(-0.56, 0.14, 0.68);
        g.add(hedge);
      } else if (level === 2) {
        // Twin gabled townhouse row with balconies
        const roofMat = variant === 1 ? mats.terracotta : mats.slateRoof;
        const left = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.74, 1.38, 1.02), mats.resWall));
        left.position.set(-0.4, 0.74, -0.05);
        g.add(left);
        const right = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.74, 1.18, 1.02), mats.creamPlaster));
        right.position.set(0.36, 0.64, -0.05);
        g.add(right);

        // Front window facade strip on right wing
        const rightWin = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.96, 1.04), mats.resWall);
        rightWin.position.set(0.36, 0.62, -0.05);
        g.add(rightWin);

        const capL = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.12, 1.1), roofMat));
        capL.position.set(-0.4, 1.48, -0.05);
        g.add(capL);
        const capR = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.12, 1.1), mats.terracotta));
        capR.position.set(0.36, 1.28, -0.05);
        g.add(capR);

        // Balconies
        for (const y of [0.64, 1.06]) {
          const bal = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.2), mats.steel));
          bal.position.set(-0.4, y, 0.52);
          g.add(bal);
        }
        const tree = buildMiniTree(mats, 0, 0.75);
        tree.position.set(0.62, 0.05, 0.64);
        g.add(tree);
      } else {
        // Modern stepped mid-rise apartment with rooftop terrace garden
        addLotBase(g, mats, mats.plaza, 0.08);
        const podium = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.55, 1.44), mats.creamPlaster));
        podium.position.y = 0.35;
        g.add(podium);

        const tower = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.26, 2.2, 1.18), mats.resWall));
        tower.position.set(-0.08, 1.65, -0.08);
        g.add(tower);

        const setback = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.62, 0.86), mats.creamPlaster));
        setback.position.set(-0.14, 3.04, -0.14);
        g.add(setback);

        const glassCrown = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.42, 0.88), mats.glassDay);
        glassCrown.position.set(-0.14, 3.04, -0.14);
        g.add(glassCrown);

        // Architectural fins / cornices
        const cornice = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.1, 1.28), mats.concrete));
        cornice.position.set(-0.08, 2.75, -0.08);
        g.add(cornice);

        // Rooftop pergola & greenery
        const planter = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 0.45), mats.foliageMid));
        planter.position.set(0.32, 2.86, 0.25);
        g.add(planter);
        const tree1 = buildMiniTree(mats, 0, 0.72);
        tree1.position.set(0.64, 0.08, 0.64);
        g.add(tree1);
        const tree2 = buildMiniTree(mats, 1, 0.68);
        tree2.position.set(-0.68, 0.08, 0.62);
        g.add(tree2);
      }
      return g;
    }

    case 'commercial': {
      addLotBase(g, mats, mats.plaza, 0.07);
      const awningColor = variant === 0 ? 0xc94a38 : variant === 1 ? 0x2c6fb8 : 0x2d8a6f;
      const awningMat = new THREE.MeshStandardMaterial({ color: awningColor, roughness: 0.72 });

      if (level === 1) {
        // Boutique corner café / market with striped canopy
        const body = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.96, 1.22), mats.comWall));
        body.position.set(0, 0.55, -0.08);
        g.add(body);

        const storefront = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.36, 0.12), mats.glassDay);
        storefront.position.set(0, 0.28, 0.53);
        g.add(storefront);

        const awning = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.07, 0.34), awningMat));
        awning.position.set(0, 0.52, 0.62);
        awning.rotation.x = 0.22;
        awning.userData.disposeMat = true;
        g.add(awning);

        const parapet = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.14, 1.3), mats.concrete));
        parapet.position.set(0, 1.09, -0.08);
        g.add(parapet);

        // Rooftop AC unit
        const hvac = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.18, 0.32), mats.brushedMetal));
        hvac.position.set(-0.34, 1.25, -0.22);
        g.add(hvac);
      } else if (level === 2) {
        // Mid-rise retail + office block
        const podium = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.62, 1.54), mats.darkConcrete));
        podium.position.y = 0.38;
        g.add(podium);

        const awning = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.08, 0.28), awningMat));
        awning.position.set(0, 0.56, 0.78);
        awning.userData.disposeMat = true;
        g.add(awning);

        const body = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.38, 1.85, 1.26), mats.comWall));
        body.position.set(0, 1.58, -0.06);
        g.add(body);

        const band1 = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.09, 1.32), mats.steel));
        band1.position.set(0, 2.52, -0.06);
        g.add(band1);

        const penthouse = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.34, 0.66), mats.brushedMetal));
        penthouse.position.set(0.18, 2.72, -0.18);
        g.add(penthouse);
      } else {
        // Sleek architectural glass skyscraper with steel fins & spire
        const podium = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.58, 1.62), mats.darkConcrete));
        podium.position.y = 0.36;
        g.add(podium);

        const shaft = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.24, 3.15, 1.24), mats.glassDay));
        shaft.position.y = 2.22;
        g.add(shaft);

        const innerCore = new THREE.Mesh(new THREE.BoxGeometry(1.06, 3.05, 1.06), mats.comWall);
        innerCore.position.y = 2.22;
        g.add(innerCore);

        // Vertical brushed steel mullions/fins
        for (const [fx, fz] of [[-0.64, -0.64], [0.64, -0.64], [-0.64, 0.64], [0.64, 0.64]]) {
          const fin = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.25, 0.12), mats.steel));
          fin.position.set(fx, 2.26, fz);
          g.add(fin);
        }

        const upperTier = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.9, 0.92), mats.glassDay));
        upperTier.position.y = 4.22;
        g.add(upperTier);

        const crown = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.14, 0.98), mats.steel));
        crown.position.y = 4.68;
        g.add(crown);

        const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.055, 1.05, 8), mats.steel);
        spire.position.y = 5.26;
        g.add(spire);
        const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), mats.taillightGlow);
        beacon.position.y = 5.82;
        g.add(beacon);
      }
      return g;
    }

    case 'industrial': {
      addLotBase(g, mats, mats.darkConcrete, 0.06);
      const smokeAnchors: THREE.Vector3[] = [];

      if (level === 1) {
        // Sawtooth workshop warehouse + smokestack
        const hall = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.78, 1.18), mats.indWall));
        hall.position.set(-0.14, 0.45, -0.05);
        g.add(hall);

        // Two angled skylight bays
        for (const ox of [-0.46, 0.18]) {
          const bay = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.24, 1.2), mats.slateRoof));
          bay.position.set(ox, 0.92, -0.05);
          bay.rotation.z = -0.22;
          g.add(bay);
        }

        // Smokestack
        const stack = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 1.38, 10), mats.brick));
        stack.position.set(0.66, 0.75, -0.45);
        g.add(stack);
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 10), mats.brushedMetal);
        rim.position.set(0.66, 1.44, -0.45);
        g.add(rim);
        smokeAnchors.push(new THREE.Vector3(0.66, 1.54, -0.45));

        // Loading crates
        const crateMat = new THREE.MeshStandardMaterial({ color: 0xc88021, roughness: 0.78 });
        const crate = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.42), crateMat));
        crate.position.set(0.64, 0.18, 0.42);
        crate.userData.disposeMat = true;
        g.add(crate);
      } else if (level === 2) {
        // Dual-bay factory with storage silo
        const main = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.56, 1.05, 1.1), mats.indWall));
        main.position.set(0, 0.58, -0.18);
        g.add(main);
        const roof = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.12, 1.16), mats.brushedMetal));
        roof.position.set(0, 1.14, -0.18);
        g.add(roof);

        // Twin cylindrical silos
        for (const sx of [-0.52, -0.14]) {
          const silo = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 1.25, 12), mats.steel));
          silo.position.set(sx, 0.68, 0.55);
          g.add(silo);
          const cap = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mats.brushedMetal));
          cap.position.set(sx, 1.3, 0.55);
          g.add(cap);
        }

        // Twin tall stacks
        for (const px of [0.35, 0.64]) {
          const stack = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 1.95, 10), mats.darkConcrete));
          stack.position.set(px, 1.04, -0.52);
          g.add(stack);
          smokeAnchors.push(new THREE.Vector3(px, 2.08, -0.52));
        }
      } else {
        // Clean modern tech manufacturing campus
        addLotBase(g, mats, mats.plaza, 0.06);
        const lab = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.62, 1.4, 1.28), mats.steel));
        lab.position.set(0, 0.76, -0.12);
        g.add(lab);
        const glassBand = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.48, 0.96), mats.glassDay);
        glassBand.position.set(0, 1.02, -0.12);
        g.add(glassBand);
        const roofTrim = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.12, 1.36), mats.tealRoof));
        roofTrim.position.set(0, 1.5, -0.12);
        g.add(roofTrim);

        // Solar panels angled on roof
        const solarMat = new THREE.MeshStandardMaterial({ color: 0x1d406b, roughness: 0.2, metalness: 0.65 });
        for (const ox of [-0.42, 0.42]) {
          const panel = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.04, 0.8), solarMat);
          panel.position.set(ox, 1.66, -0.12);
          panel.rotation.x = 0.28;
          panel.userData.disposeMat = true;
          g.add(panel);
        }
        const tree = buildMiniTree(mats, 0, 0.72);
        tree.position.set(-0.62, 0.06, 0.68);
        g.add(tree);
      }

      g.userData.smokeAnchors = smokeAnchors;
      return g;
    }

    case 'power': {
      addLotBase(g, mats, mats.lawn, 0.05);
      // Concrete octagonal pad
      const pad = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.66, 0.14, 8), mats.concrete));
      pad.position.y = 0.12;
      g.add(pad);

      // Transformer cabinet beside tower
      const cabinet = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.26), mats.brushedMetal));
      cabinet.position.set(0.52, 0.19, 0.48);
      g.add(cabinet);

      // Tapered steel mast
      const mast = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.19, 3.15, 12), mats.steel));
      mast.position.y = 1.72;
      g.add(mast);

      // Nacelle housing
      const nacelle = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.64), mats.steel));
      nacelle.position.set(0, 3.32, -0.06);
      g.add(nacelle);

      // Rotating 3-blade rotor hub
      const rotor = new THREE.Group();
      rotor.position.set(0, 3.32, 0.3);
      const hub = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.24, 10), mats.brushedMetal));
      hub.rotation.x = Math.PI / 2;
      hub.position.z = 0.06;
      rotor.add(hub);

      const bladeGeo = new THREE.BoxGeometry(0.11, 1.38, 0.035);
      bladeGeo.translate(0, 0.72, 0);
      for (let i = 0; i < 3; i++) {
        const bladePivot = new THREE.Group();
        bladePivot.rotation.z = (i * Math.PI * 2) / 3;
        const blade = shadow(new THREE.Mesh(bladeGeo, mats.creamPlaster));
        blade.rotation.y = 0.18;
        bladePivot.add(blade);
        rotor.add(bladePivot);
      }
      g.add(rotor);
      g.userData.rotor = rotor;
      return g;
    }

    case 'water': {
      addLotBase(g, mats, mats.plaza, 0.06);
      // Pump house base
      const pump = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.36, 0.56), mats.concrete));
      pump.position.y = 0.24;
      g.add(pump);

      // 4 braced steel legs
      for (const [lx, lz] of [[-0.42, -0.42], [0.42, -0.42], [-0.42, 0.42], [0.42, 0.42]]) {
        const leg = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 1.48, 8), mats.brushedMetal));
        leg.position.set(lx * 0.85, 0.76, lz * 0.85);
        leg.rotation.z = lx > 0 ? 0.12 : -0.12;
        leg.rotation.x = lz > 0 ? -0.12 : 0.12;
        g.add(leg);
      }

      // Cross ring brace
      const ring = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.035, 6, 16), mats.brushedMetal));
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.88;
      g.add(ring);

      // Central riser pipe
      const pipe = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.35, 10), mats.steel));
      pipe.position.y = 0.9;
      g.add(pipe);

      // Water tank cylinder + blue painted stripe + conical cap
      const tankMat = new THREE.MeshStandardMaterial({ color: 0x3b91b8, roughness: 0.42, metalness: 0.25 });
      const tank = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.72, 16), mats.steel));
      tank.position.y = 1.82;
      g.add(tank);

      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.635, 0.635, 0.28, 16), tankMat);
      band.position.y = 1.82;
      band.userData.disposeMat = true;
      g.add(band);

      const roof = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.7, 0.42, 16), tankMat));
      roof.position.y = 2.38;
      g.add(roof);

      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), mats.steel);
      finial.position.y = 2.62;
      g.add(finial);
      return g;
    }

    case 'park': {
      addLotBase(g, mats, mats.lawn, 0.05);
      // Cross paved walkways
      const p1 = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.025, 0.36), mats.plaza);
      p1.position.y = 0.055;
      p1.receiveShadow = true;
      g.add(p1);
      const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.025, 1.9), mats.plaza);
      p2.position.y = 0.055;
      p2.receiveShadow = true;
      g.add(p2);

      // Central stone fountain basin + animated water disc
      const basin = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.5, 0.2, 16), mats.concrete));
      basin.position.y = 0.14;
      g.add(basin);
      const pool = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.08, 16), mats.water);
      pool.position.y = 0.22;
      g.add(pool);
      const spout = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.32, 8), mats.concrete));
      spout.position.y = 0.36;
      g.add(spout);

      // Corner trees & wooden bench
      const corners: Array<[number, number, number]> = [
        [-0.64, -0.62, 1.05],
        [0.64, -0.62, 0.92],
        [-0.64, 0.62, 0.88],
        [0.64, 0.62, 1.0],
      ];
      corners.forEach(([tx, tz, sc], idx) => {
        const tree = buildMiniTree(mats, (idx + variant) % 3, sc);
        tree.position.set(tx, 0.05, tz);
        g.add(tree);
      });

      const bench = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.09, 0.12), mats.wood));
      bench.position.set(0.38, 0.11, 0.62);
      g.add(bench);

      g.userData.fountainAnchor = new THREE.Vector3(0, 0.55, 0);
      return g;
    }

    case 'civic': {
      // Grand sunlit Town Hall with colonnade & clock tower
      addLotBase(g, mats, mats.plaza, 0.12);
      const steps = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.12, 1.42), mats.concrete));
      steps.position.set(0, 0.18, -0.02);
      g.add(steps);

      const hall = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.92, 1.12), mats.creamPlaster));
      hall.position.set(0, 0.7, -0.1);
      g.add(hall);

      const hallWin = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.58, 0.84), mats.resWall);
      hallWin.position.set(0, 0.66, -0.1);
      g.add(hallWin);

      // Front classical columns
      for (const cx of [-0.56, -0.28, 0, 0.28, 0.56]) {
        const col = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.88, 8), mats.creamPlaster));
        col.position.set(cx, 0.68, 0.5);
        g.add(col);
      }

      // Portico pediment roof
      const mainRoof = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.16, 1.36), mats.terracotta));
      mainRoof.position.set(0, 1.24, 0);
      g.add(mainRoof);

      // Central Clock Tower
      const tower = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.42, 0.56), mats.warmPlaster));
      tower.position.set(0, 1.96, -0.12);
      g.add(tower);

      const clockFace = new THREE.Mesh(new THREE.CircleGeometry(0.16, 16), mats.lampGlow);
      clockFace.position.set(0, 2.28, 0.17);
      g.add(clockFace);
      const clockFaceBack = new THREE.Mesh(new THREE.CircleGeometry(0.16, 16), mats.lampGlow);
      clockFaceBack.rotation.y = Math.PI;
      clockFaceBack.position.set(0, 2.28, -0.41);
      g.add(clockFaceBack);

      const spireBase = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.72, 4), mats.tealRoof));
      spireBase.rotation.y = Math.PI / 4;
      spireBase.position.set(0, 3.02, -0.12);
      g.add(spireBase);

      const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.03, 0.45, 6), mats.steel);
      finial.position.set(0, 3.55, -0.12);
      g.add(finial);
      return g;
    }
  }
}

/** Remove any mistakenly added unpositioned child in cottage helper if any */
export function buildVehicleModel(variant: number, mats: MaterialLibrary): THREE.Group {
  const palette = [0xc94a38, 0x2c6fb8, 0xf2c14e, 0xe8e4db, 0x3b8c6e, 0x5c6873];
  const color = palette[variant % palette.length];
  const bodyMat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.35,
    metalness: 0.25,
  });

  const g = new THREE.Group();
  const isVan = variant % 4 === 3;
  const len = isVan ? 0.44 : 0.36;
  const bodyH = isVan ? 0.15 : 0.1;

  const chassis = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.19, bodyH, len), bodyMat));
  chassis.position.y = 0.055 + bodyH * 0.5;
  g.add(chassis);

  const cabin = shadow(
    new THREE.Mesh(
      new THREE.BoxGeometry(0.17, isVan ? 0.09 : 0.085, isVan ? 0.36 : 0.2),
      isVan ? bodyMat : mats.glassDay,
    ),
  );
  cabin.position.set(0, 0.055 + bodyH + (isVan ? 0.04 : 0.038), isVan ? -0.02 : -0.025);
  g.add(cabin);

  // Wheels
  const wheelGeo = new THREE.CylinderGeometry(0.042, 0.042, 0.035, 8);
  wheelGeo.rotateZ(Math.PI / 2);
  for (const [wx, wz] of [[-0.095, len * 0.28], [0.095, len * 0.28], [-0.095, -len * 0.28], [0.095, -len * 0.28]]) {
    const w = new THREE.Mesh(wheelGeo, mats.asphalt);
    w.position.set(wx, 0.042, wz);
    g.add(w);
  }

  // Headlights (+Z front) & taillights (-Z rear)
  const hlGeo = new THREE.BoxGeometry(0.04, 0.026, 0.02);
  const hlL = new THREE.Mesh(hlGeo, mats.headlightGlow);
  hlL.position.set(-0.06, 0.095, len * 0.5 + 0.004);
  const hlR = hlL.clone();
  hlR.position.x = 0.06;
  g.add(hlL, hlR);

  const tlL = new THREE.Mesh(hlGeo, mats.taillightGlow);
  tlL.position.set(-0.06, 0.095, -len * 0.5 - 0.004);
  const tlR = tlL.clone();
  tlR.position.x = 0.06;
  g.add(tlL, tlR);

  return g;
}

export function disposeGroupMaterials(group: THREE.Object3D): void {
  group.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      mesh.geometry.dispose();
      if (mesh.userData.disposeMat && mesh.material) {
        if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
        else mesh.material.dispose();
      }
    }
  });
}
