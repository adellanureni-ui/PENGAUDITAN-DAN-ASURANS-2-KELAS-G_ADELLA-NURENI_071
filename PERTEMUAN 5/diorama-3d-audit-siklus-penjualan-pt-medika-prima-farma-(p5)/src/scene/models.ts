import * as THREE from 'three';
import { AUDIT_HOTSPOTS, COLLIDERS, WORLD_BOUNDS } from '../data/auditData';
import {
  createContactShadowTexture,
  createDynamicWhiteboard,
  createErpScreenTexture,
  createFloorTexture,
  createLaptopScreenTexture,
  createTruckLiveryTexture,
  createUsgCrateTexture,
  createZonePlaqueTexture,
  DynamicWhiteboardHandle,
} from './textures';

export interface CharacterRig {
  group: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  ring?: THREE.Mesh;
}

export interface InteractiveBeacon {
  id: string;
  x: number;
  z: number;
  ring: THREE.Mesh;
  octa: THREE.Mesh;
  baseColor: number;
}

export interface FlowBead {
  mesh: THREE.Mesh;
  curve: THREE.CatmullRomCurve3;
  offset: number;
  speed: number;
}

export interface FlowSystemHandle {
  accountingGroup: THREE.Group;
  auditGroup: THREE.Group;
  accBeads: FlowBead[];
  auditVouchBeads: FlowBead[];
  auditTraceBeads: FlowBead[];
}

export interface ClickableEntry {
  hotspotId: string;
  group: THREE.Group;
  meshes: THREE.Mesh[];
}

export interface BuiltFacility {
  root: THREE.Group;
  clickableGroups: ClickableEntry[];
  beacons: InteractiveBeacon[];
  whiteboard: DynamicWhiteboardHandle;
  flowSystem: FlowSystemHandle;
  staffActors: {
    sales: CharacterRig;
    warehouse: CharacterRig;
    driver: CharacterRig;
    cashier: CharacterRig;
  };
  playerRig: CharacterRig;
  compassLine: THREE.Line;
  disposables: { geometries: THREE.BufferGeometry[]; materials: THREE.Material[]; textures: THREE.Texture[] };
}

export function resolveCircleAABB(px: number, pz: number, radius: number): { x: number; z: number } {
  let x = Math.max(WORLD_BOUNDS.minX + radius, Math.min(WORLD_BOUNDS.maxX - radius, px));
  let z = Math.max(WORLD_BOUNDS.minZ + radius, Math.min(WORLD_BOUNDS.maxZ - radius, pz));

  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < COLLIDERS.length; i++) {
      const b = COLLIDERS[i];
      const closestX = Math.max(b.x0, Math.min(x, b.x1));
      const closestZ = Math.max(b.z0, Math.min(z, b.z1));
      const dx = x - closestX;
      const dz = z - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < radius * radius) {
        const dist = Math.sqrt(distSq);
        if (dist > 0.0001) {
          const overlap = radius - dist;
          x += (dx / dist) * overlap;
          z += (dz / dist) * overlap;
        } else {
          const left = Math.abs(x - b.x0);
          const right = Math.abs(b.x1 - x);
          const top = Math.abs(z - b.z0);
          const bot = Math.abs(b.z1 - z);
          const minEdge = Math.min(left, right, top, bot);
          if (minEdge === left) x = b.x0 - radius;
          else if (minEdge === right) x = b.x1 + radius;
          else if (minEdge === top) z = b.z0 - radius;
          else z = b.z1 + radius;
        }
      }
    }
  }
  return { x, z };
}

export function buildFacilityDiorama(maxAnisotropy: number, isSoftwareGl: boolean): BuiltFacility {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  const edgeLineMat = trackMat(
    new THREE.LineBasicMaterial({
      color: 0x16202a,
      transparent: true,
      opacity: 0.42,
    })
  );

  const pbr = (
    color: number,
    roughness = 0.65,
    metalness = 0.08,
    extra: Partial<THREE.MeshStandardMaterialParameters> = {}
  ) =>
    trackMat(
      new THREE.MeshStandardMaterial({
        color,
        roughness,
        metalness,
        ...extra,
      })
    );

  const addEdges = (mesh: THREE.Mesh, threshold = 38) => {
    const eg = trackGeo(new THREE.EdgesGeometry(mesh.geometry, threshold));
    const lines = new THREE.LineSegments(eg, edgeLineMat);
    lines.userData.isOutline = true;
    lines.raycast = () => {};
    mesh.add(lines);
  };

  const makeBox = (
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    x = 0,
    y = 0,
    z = 0,
    outline = true
  ) => {
    const geo = trackGeo(new THREE.BoxGeometry(w, h, d));
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    if (outline) addEdges(m);
    return m;
  };

  const contactTex = trackTex(createContactShadowTexture());
  const addContactShadow = (parent: THREE.Object3D, w: number, d: number, x = 0, z = 0, opacity = 0.55) => {
    const geo = trackGeo(new THREE.PlaneGeometry(w, d));
    const mat = trackMat(
      new THREE.MeshBasicMaterial({
        map: contactTex,
        transparent: true,
        depthWrite: false,
        opacity,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    const shadowPlane = new THREE.Mesh(geo, mat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.set(x, 0.025, z);
    shadowPlane.raycast = () => {};
    parent.add(shadowPlane);
  };

  const buildCharacter = (opts: {
    suitColor: number;
    pantsColor: number;
    tieColor?: number;
    hatColor?: number;
    prop?: 'clipboard' | 'folder';
    isPlayer?: boolean;
  }): CharacterRig => {
    const group = new THREE.Group();
    const suitMat = pbr(opts.suitColor, 0.68, 0.05);
    const pantsMat = pbr(opts.pantsColor, 0.78, 0.04);
    const skinMat = pbr(0xf0c2a0, 0.72, 0.02);
    const hairMat = pbr(0x1b222b, 0.85, 0.02);
    const shoeMat = pbr(0x11161c, 0.42, 0.15);
    const shirtMat = pbr(0xf8fafc, 0.7, 0.02);

    // Legs (pivot at hip y = 0.66, bottom of boot at y = 0)
    const legL = new THREE.Group();
    legL.position.set(-0.11, 0.66, 0);
    legL.add(
      makeBox(0.14, 0.54, 0.14, pantsMat, 0, -0.27, 0, false),
      makeBox(0.16, 0.12, 0.22, shoeMat, 0, -0.6, 0.03, false)
    );

    const legR = new THREE.Group();
    legR.position.set(0.11, 0.66, 0);
    legR.add(
      makeBox(0.14, 0.54, 0.14, pantsMat, 0, -0.27, 0, false),
      makeBox(0.16, 0.12, 0.22, shoeMat, 0, -0.6, 0.03, false)
    );

    // Torso
    const torso = new THREE.Group();
    torso.position.set(0, 0.66, 0);
    const chest = makeBox(0.44, 0.54, 0.25, suitMat, 0, 0.27, 0, true);
    torso.add(chest);
    const shirt = makeBox(0.16, 0.34, 0.26, shirtMat, 0, 0.34, 0, false);
    torso.add(shirt);
    if (opts.tieColor) {
      const tie = makeBox(0.07, 0.28, 0.03, pbr(opts.tieColor, 0.4, 0.2), 0, 0.3, 0.135, false);
      torso.add(tie);
    }
    if (opts.isPlayer) {
      // Gold KAP Kanaka ID badge
      const badge = makeBox(0.1, 0.12, 0.02, pbr(0xf59e0b, 0.3, 0.6), -0.14, 0.34, 0.135, false);
      torso.add(badge);
    }

    // Arms
    const armL = new THREE.Group();
    armL.position.set(-0.29, 0.47, 0);
    armL.add(
      makeBox(0.12, 0.42, 0.13, suitMat, 0, -0.18, 0, false),
      makeBox(0.1, 0.1, 0.1, skinMat, 0, -0.42, 0, false)
    );

    const armR = new THREE.Group();
    armR.position.set(0.29, 0.47, 0);
    armR.add(
      makeBox(0.12, 0.42, 0.13, suitMat, 0, -0.18, 0, false),
      makeBox(0.1, 0.1, 0.1, skinMat, 0, -0.42, 0, false)
    );

    if (opts.prop === 'clipboard') {
      const board = makeBox(0.24, 0.03, 0.3, pbr(0xb45309, 0.6, 0.08), 0, -0.42, 0.16, false);
      const paper = makeBox(0.19, 0.02, 0.24, shirtMat, 0, -0.4, 0.16, false);
      armR.add(board, paper);
    } else if (opts.prop === 'folder') {
      const folder = makeBox(0.24, 0.04, 0.3, pbr(0xdc2626, 0.55, 0.08), 0, -0.42, 0.14, false);
      armL.add(folder);
    }

    // Head
    const head = new THREE.Group();
    head.position.set(0, 0.56, 0);
    const skull = makeBox(0.32, 0.32, 0.3, skinMat, 0, 0.18, 0, true);
    const hair = makeBox(0.34, 0.12, 0.32, hairMat, 0, 0.31, -0.01, false);
    const eyeMat = pbr(0x111827, 0.3, 0.2);
    head.add(
      skull,
      hair,
      makeBox(0.04, 0.04, 0.02, eyeMat, -0.065, 0.19, 0.155, false),
      makeBox(0.04, 0.04, 0.02, eyeMat, 0.065, 0.19, 0.155, false)
    );

    if (opts.isPlayer) {
      // Auditor glasses
      const glassMat = pbr(0x0f172a, 0.2, 0.7);
      head.add(
        makeBox(0.11, 0.065, 0.025, glassMat, -0.075, 0.19, 0.16, false),
        makeBox(0.11, 0.065, 0.025, glassMat, 0.075, 0.19, 0.16, false),
        makeBox(0.04, 0.02, 0.02, glassMat, 0, 0.2, 0.16, false)
      );
    }

    if (opts.hatColor) {
      const hatMat = pbr(opts.hatColor, 0.45, 0.12);
      head.add(
        makeBox(0.35, 0.08, 0.35, hatMat, 0, 0.36, 0.02, false),
        makeBox(0.31, 0.03, 0.15, hatMat, 0, 0.34, 0.2, false)
      );
    }

    torso.add(armL, armR, head);
    group.add(legL, legR, torso);
    addContactShadow(group, 0.9, 0.9, 0, 0, 0.45);

    let ring: THREE.Mesh | undefined;
    if (opts.isPlayer) {
      const ringGeo = trackGeo(new THREE.RingGeometry(0.42, 0.54, 32));
      const ringMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.85,
          depthWrite: false,
        })
      );
      ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.04;
      ring.raycast = () => {};
      group.add(ring);
    }

    return { group, torso, head, armL, armR, legL, legR, ring };
  };

  const root = new THREE.Group();
  const clickableGroups: ClickableEntry[] = [];
  const beacons: InteractiveBeacon[] = [];

  const registerClickable = (hotspotId: string, group: THREE.Group) => {
    const meshes: THREE.Mesh[] = [];
    group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh && !obj.userData.isOutline) {
        const mesh = obj as THREE.Mesh;
        mesh.userData.hotspotId = hotspotId;
        meshes.push(mesh);
      }
    });
    clickableGroups.push({ hotspotId, group, meshes });
  };

  // =========================================================================
  // 1. ARCHITECTURAL PLINTH, FLOOR ZONES & CUTAWAY WALLS WITH DOORWAYS
  // =========================================================================
  const plinthMat = pbr(0x16222c, 0.78, 0.18);
  const plinthTrimMat = pbr(0x334859, 0.48, 0.42);
  const plinthBase = makeBox(23.2, 0.72, 16.8, plinthMat, 0, -0.38, 0, true);
  const plinthTrim = makeBox(22.6, 0.1, 16.2, plinthTrimMat, 0, -0.05, 0, false);
  root.add(plinthBase, plinthTrim);

  // Subtle architectural base drop-shadow skirt on studio ground plane
  const studioGroundMat = pbr(0x0d141a, 0.95, 0.02);
  const studioGround = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(140, 140)), studioGroundMat);
  studioGround.rotation.x = -Math.PI / 2;
  studioGround.position.y = -0.75;
  studioGround.receiveShadow = true;
  studioGround.raycast = () => {};
  root.add(studioGround);

  // 4 Zone Floors with procedural CanvasTextures (y = 0.0)
  const makeFloor = (
    w: number,
    d: number,
    x: number,
    z: number,
    style: 'office' | 'warehouse' | 'billing' | 'auditor' | 'asphalt',
    y = 0.0
  ) => {
    const tex = trackTex(createFloorTexture(style, maxAnisotropy));
    const mat = trackMat(
      new THREE.MeshStandardMaterial({
        map: tex,
        roughness: style === 'warehouse' ? 0.78 : style === 'asphalt' ? 0.92 : 0.62,
        metalness: 0.05,
      })
    );
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.04, d)), mat);
    mesh.position.set(x, y - 0.02, z);
    mesh.receiveShadow = true;
    mesh.raycast = () => {};
    root.add(mesh);
  };

  makeFloor(10.8, 7.8, -5.4, -3.9, 'office');
  makeFloor(7.5, 7.8, 3.75, -3.9, 'warehouse');
  makeFloor(3.55, 7.8, 9.25, -3.9, 'asphalt', 0.005);
  makeFloor(10.8, 7.8, -5.4, 3.9, 'billing');
  makeFloor(11.0, 7.8, 5.5, 3.9, 'auditor');

  // Cutaway Architectural Walls (aligned with COLLIDERS)
  const wallMat = pbr(0xe8eef4, 0.76, 0.04);
  const wallCapMat = pbr(0x283847, 0.45, 0.35);
  const baseboardMat = pbr(0x3a4d5c, 0.55, 0.2);

  const addWall = (w: number, h: number, d: number, x: number, z: number) => {
    const wall = makeBox(w, h, d, wallMat, x, h / 2, z, true);
    const cap = makeBox(w + 0.04, 0.08, d + 0.04, wallCapMat, x, h + 0.04, z, false);
    const base = makeBox(w + 0.03, 0.14, d + 0.03, baseboardMat, x, 0.07, z, false);
    root.add(wall, cap, base);
  };

  // Perimeter Back North & Left West Cutaway Walls
  addWall(21.9, 2.35, 0.24, 0, -7.8);
  addWall(0.24, 2.35, 15.8, -10.82, 0);

  // Center North-South Divider (x = 0) with wide doorways at z in [-5.3, -2.1] and [2.1, 5.3]
  addWall(0.22, 1.85, 2.5, 0, -6.55);
  addWall(0.22, 1.85, 4.2, 0, 0);
  addWall(0.22, 1.85, 2.5, 0, 6.55);

  // Center East-West Divider (z = 0) with doorways at x in [-7.1, -4.8] and [4.1, 8.1]
  addWall(3.7, 1.5, 0.2, -8.95, 0);
  addWall(4.8, 1.5, 0.2, -2.4, 0);
  addWall(4.1, 1.5, 0.2, 2.05, 0);
  addWall(2.8, 1.5, 0.2, 9.5, 0);

  // Loading Dock Wall (x = 7.45) with real open bay z in [-5.4, -2.1] + Yellow Steel Lintel
  addWall(0.24, 2.35, 2.4, 7.45, -6.6);
  addWall(0.24, 2.35, 2.1, 7.45, -1.05);
  const dockLintel = makeBox(0.32, 0.42, 3.4, pbr(0xf59e0b, 0.42, 0.35), 7.45, 2.14, -3.75, true);
  root.add(dockLintel);

  // Zone Floor Plaques
  const addPlaque = (title: string, sub: string, bg: string, x: number, z: number) => {
    const tex = trackTex(createZonePlaqueTexture(title, sub, bg, maxAnisotropy));
    const mat = trackMat(
      new THREE.MeshBasicMaterial({
        map: tex,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    const m = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.8, 0.76)), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.025, z);
    m.raycast = () => {};
    root.add(m);
  };

  addPlaque('ZONA 1 · PENJUALAN ERP', 'TRX-101 & TRX-102 (TOC)', '#0f62fe', -5.4, -0.78);
  addPlaque('ZONA 2 · GUDANG & DOCK', 'TRX-103 · TRX-104 · TRX-105', '#f59e0b', 3.7, -0.78);
  addPlaque('ZONA 3 · BILLING & KASIR', 'TRX-106 · LAPPING BCA', '#0d9488', -5.4, 7.15);
  addPlaque('ZONA 4 · INSPEKSI AUDITOR', 'KAP KANAKA · SIMULASI AJE', '#10b981', 5.4, 7.15);

  // =========================================================================
  // 2. ZONA 1: KANTOR PENJUALAN & PHARMAFLOW ERP (TRX-101 & TRX-102)
  // =========================================================================
  const erpGroup = new THREE.Group();
  erpGroup.position.set(-5.8, 0, -4.6);

  const woodDeskMat = pbr(0xc59a6b, 0.58, 0.05);
  const darkMetalMat = pbr(0x273545, 0.36, 0.62);
  const chromeMat = pbr(0xcbd5e1, 0.2, 0.85);
  const whitePlasticMat = pbr(0xe2e8f0, 0.5, 0.05);

  erpGroup.add(
    makeBox(3.4, 0.1, 1.45, woodDeskMat, 0, 0.84, 0),
    makeBox(0.1, 0.8, 1.32, darkMetalMat, -1.55, 0.4, 0),
    makeBox(0.1, 0.8, 1.32, darkMetalMat, 1.55, 0.4, 0),
    makeBox(3.0, 0.55, 0.06, pbr(0x9a754f, 0.65, 0.04), 0, 0.52, -0.62)
  );
  addContactShadow(erpGroup, 3.8, 1.9, 0, 0, 0.45);

  // Wide Monitor + Secondary Side Monitor + Keyboard + Tower
  const erpScreenTex = trackTex(createErpScreenTexture(maxAnisotropy));
  const erpScreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: erpScreenTex,
      emissiveMap: erpScreenTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.45,
      roughness: 0.25,
    })
  );
  const mainMonitor = makeBox(1.42, 0.86, 0.08, darkMetalMat, -0.35, 1.5, -0.22);
  const screenPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.3, 0.74)), erpScreenMat);
  screenPlane.position.set(-0.35, 1.5, -0.175);
  const sideMonitor = makeBox(0.68, 0.54, 0.06, darkMetalMat, -1.3, 1.36, -0.05);
  sideMonitor.rotation.y = 0.32;
  const sideScreen = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.58, 0.44)),
    pbr(0xdc2626, 0.3, 0.1, { emissive: 0xef4444, emissiveIntensity: 0.65 })
  );
  sideScreen.position.set(-1.3, 1.36, -0.015);
  sideScreen.rotation.y = 0.32;

  erpGroup.add(
    makeBox(0.32, 0.04, 0.24, chromeMat, -0.35, 0.91, -0.22, false),
    makeBox(0.14, 0.26, 0.1, darkMetalMat, -0.35, 1.04, -0.24, false),
    mainMonitor,
    screenPlane,
    sideMonitor,
    sideScreen,
    makeBox(0.62, 0.03, 0.22, pbr(0x1e293b, 0.5, 0.2), -0.35, 0.91, 0.24, false),
    makeBox(0.26, 0.58, 0.56, darkMetalMat, 1.28, 0.29, -0.2),
    // SO Printer
    makeBox(0.68, 0.32, 0.52, whitePlasticMat, 0.92, 1.05, -0.1),
    makeBox(0.46, 0.02, 0.38, pbr(0xffffff, 0.8, 0), 0.92, 1.22, 0.12, false)
  );

  // PO/SO Filing Cabinet + Handles
  const cabMat = pbr(0x526477, 0.42, 0.55);
  const cabDrawerMat = pbr(0x6c8094, 0.4, 0.5);
  erpGroup.add(
    makeBox(0.96, 1.72, 0.84, cabMat, -2.85, 0.86, -1.7),
    makeBox(0.84, 0.44, 0.06, cabDrawerMat, -2.85, 1.38, -1.25),
    makeBox(0.84, 0.44, 0.06, cabDrawerMat, -2.85, 0.84, -1.25),
    makeBox(0.84, 0.44, 0.06, cabDrawerMat, -2.85, 0.3, -1.25),
    makeBox(0.24, 0.04, 0.06, chromeMat, -2.85, 1.4, -1.2, false),
    makeBox(0.24, 0.04, 0.06, chromeMat, -2.85, 0.86, -1.2, false),
    makeBox(0.24, 0.04, 0.06, chromeMat, -2.85, 0.32, -1.2, false)
  );
  addContactShadow(erpGroup, 1.3, 1.2, -2.85, -1.7, 0.45);

  root.add(erpGroup);
  registerClickable('trx101_102', erpGroup);

  // Potted office plant in Zona 1 corner (composite 5-part prop)
  const plantGroup = new THREE.Group();
  plantGroup.position.set(-9.8, 0, -6.9);
  const potMesh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.2, 0.44, 14)), pbr(0x7c4d3a, 0.8, 0.05));
  potMesh.position.y = 0.22;
  potMesh.castShadow = true;
  const leafMat = pbr(0x1f7a4d, 0.72, 0.02);
  plantGroup.add(potMesh);
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2;
    const leaf = makeBox(0.18, 0.48, 0.08, leafMat, Math.cos(angle) * 0.14, 0.56 + (i % 2) * 0.1, Math.sin(angle) * 0.14, false);
    leaf.rotation.z = Math.cos(angle) * 0.35;
    leaf.rotation.x = Math.sin(angle) * 0.35;
    plantGroup.add(leaf);
  }
  root.add(plantGroup);

  const salesActor = buildCharacter({ suitColor: 0x0f62fe, pantsColor: 0x1e293b, tieColor: 0xfacc15 });
  salesActor.group.position.set(-6.1, 0, -3.55);
  salesActor.group.rotation.y = Math.PI;
  root.add(salesActor.group);

  // =========================================================================
  // 3. ZONA 2: GUDANG PERSEDIAAN & LOADING DOCK (TRX-103, TRX-104, TRX-105)
  // =========================================================================
  const rackGroup = new THREE.Group();
  rackGroup.position.set(3.8, 0, -6.4);
  const rackFrameMat = pbr(0x283644, 0.4, 0.65);
  const rackBeamMat = pbr(0xea580c, 0.45, 0.25);
  const deckMat = pbr(0x94a3b8, 0.6, 0.3);

  [-1.9, 0, 1.9].forEach((rx) => {
    rackGroup.add(
      makeBox(0.11, 2.25, 0.11, rackFrameMat, rx, 1.125, -0.48),
      makeBox(0.11, 2.25, 0.11, rackFrameMat, rx, 1.125, 0.48)
    );
  });
  [0.85, 1.75].forEach((ry) => {
    rackGroup.add(
      makeBox(3.92, 0.09, 0.08, rackBeamMat, 0, ry, 0.48),
      makeBox(3.92, 0.09, 0.08, rackBeamMat, 0, ry, -0.48),
      makeBox(3.84, 0.04, 0.94, deckMat, 0, ry + 0.05, 0, false)
    );
  });
  const stockColors = [0x2563eb, 0x059669, 0xd97706, 0x4f46e5, 0x0891b2, 0x7c3aed];
  for (let i = 0; i < 6; i++) {
    const bx = -1.35 + (i % 3) * 1.35;
    const by = i < 3 ? 1.14 : 2.04;
    rackGroup.add(makeBox(0.76, 0.48, 0.66, pbr(stockColors[i], 0.72, 0.04), bx, by, 0));
  }
  addContactShadow(rackGroup, 4.3, 1.4, 0, 0, 0.5);
  root.add(rackGroup);

  // HOTSPOT TRX-103: Peti Kayu USG "RS HUSADA BUNDA" (Bill & Hold)
  const usgGroup = new THREE.Group();
  usgGroup.position.set(2.6, 0, -3.9);
  const palletMat = pbr(0x925f2c, 0.85, 0.02);
  const crateMat = pbr(0xd49b56, 0.78, 0.04);
  const braceMat = pbr(0x7c4819, 0.82, 0.05);
  const sealMat = pbr(0xdc2626, 0.4, 0.15, { emissive: 0x7f1d1d, emissiveIntensity: 0.35 });

  usgGroup.add(
    makeBox(1.8, 0.14, 1.4, palletMat, 0, 0.07, 0),
    makeBox(1.5, 1.24, 1.16, crateMat, 0, 0.76, 0),
    makeBox(1.55, 0.12, 1.2, braceMat, 0, 1.34, 0),
    makeBox(1.55, 0.12, 1.2, braceMat, 0, 0.2, 0),
    makeBox(1.57, 0.1, 1.22, sealMat, 0, 0.78, 0, false)
  );
  const usgTex = trackTex(createUsgCrateTexture(maxAnisotropy));
  const usgLabel = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.34, 0.67)),
    trackMat(new THREE.MeshStandardMaterial({ map: usgTex, roughness: 0.65 }))
  );
  usgLabel.position.set(0, 0.78, 0.595);
  usgGroup.add(usgLabel);
  addContactShadow(usgGroup, 2.1, 1.7, 0, 0, 0.5);
  root.add(usgGroup);
  registerClickable('trx103', usgGroup);

  // HOTSPOT TRX-104: Palet Paracetamol Cair (70 botol fisik + 30 ghost missing + Hand Pallet Jack)
  const paraGroup = new THREE.Group();
  paraGroup.position.set(5.75, 0, -3.5);
  paraGroup.add(makeBox(1.65, 0.14, 1.42, palletMat, 0, 0.07, 0));

  const cartonA = pbr(0xf59e0b, 0.74, 0.04);
  const cartonB = pbr(0xd97706, 0.78, 0.04);
  const ghostCartonMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xef4444,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.28,
      roughness: 0.4,
      depthWrite: false,
    })
  );

  // 7 solid cartons = 70 bottles shipped
  const solidPos: [number, number, number][] = [
    [-0.38, 0.36, -0.32],
    [0.38, 0.36, -0.32],
    [-0.38, 0.36, 0.32],
    [0.38, 0.36, 0.32],
    [-0.38, 0.8, -0.26],
    [0.38, 0.8, -0.26],
    [-0.38, 0.8, 0.32],
  ];
  solidPos.forEach((p, idx) => {
    paraGroup.add(makeBox(0.62, 0.42, 0.52, idx % 2 === 0 ? cartonA : cartonB, p[0], p[1], p[2]));
  });
  // 1 translucent red ghost carton representing the 30 over-billed unshipped bottles
  const ghostBox = makeBox(0.62, 0.42, 0.52, ghostCartonMat, 0.38, 0.8, 0.32, true);
  ghostBox.castShadow = false;
  paraGroup.add(ghostBox);

  // Composite Red Hand Pallet Jack
  const jackMat = pbr(0xdc2626, 0.38, 0.45);
  paraGroup.add(
    makeBox(0.2, 0.07, 1.12, jackMat, -0.3, 0.045, 1.12),
    makeBox(0.2, 0.07, 1.12, jackMat, 0.3, 0.045, 1.12),
    makeBox(0.14, 0.98, 0.14, jackMat, 0, 0.52, 1.66),
    makeBox(0.46, 0.08, 0.08, darkMetalMat, 0, 1.02, 1.66)
  );
  addContactShadow(paraGroup, 2.0, 2.2, 0, 0.25, 0.48);
  root.add(paraGroup);
  registerClickable('trx104', paraGroup);

  const whActor = buildCharacter({
    suitColor: 0xea580c,
    pantsColor: 0x334155,
    hatColor: 0xfacc15,
    prop: 'clipboard',
  });
  whActor.group.position.set(4.1, 0, -2.05);
  whActor.group.rotation.y = 0.55;
  root.add(whActor.group);

  // HOTSPOT TRX-105: Composite 12+ part Truk Ekspedisi Indah Logistik (BOL-7705 Cutoff)
  const truckGroup = new THREE.Group();
  truckGroup.position.set(9.2, 0, -2.6);

  const tireMat = pbr(0x161b22, 0.88, 0.05);
  const wheelGeo = trackGeo(new THREE.CylinderGeometry(0.38, 0.38, 0.25, 18));
  const rimGeo = trackGeo(new THREE.CylinderGeometry(0.2, 0.2, 0.27, 12));
  const addWheel = (wx: number, wz: number) => {
    const tire = new THREE.Mesh(wheelGeo, tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.position.set(wx, 0.38, wz);
    tire.castShadow = true;
    addEdges(tire, 40);
    const rim = new THREE.Mesh(rimGeo, chromeMat);
    rim.rotation.z = Math.PI / 2;
    rim.position.set(wx, 0.38, wz);
    truckGroup.add(tire, rim);
  };
  addWheel(-0.92, 1.45);
  addWheel(0.92, 1.45);
  addWheel(-0.92, -1.15);
  addWheel(0.92, -1.15);

  const truckCabMat = pbr(0x0f62fe, 0.34, 0.32);
  const cargoMat = pbr(0xf1f5f9, 0.52, 0.12);
  const glassCabMat = pbr(0x7dd3fc, 0.14, 0.55);
  const lampMat = pbr(0xfef08a, 0.2, 0.1, { emissive: 0xfef08a, emissiveIntensity: 0.75 });

  truckGroup.add(
    makeBox(1.76, 0.24, 4.42, darkMetalMat, 0, 0.48, 0.1),
    makeBox(2.06, 1.78, 2.96, cargoMat, 0, 1.5, -0.7),
    makeBox(1.88, 1.46, 1.36, truckCabMat, 0, 1.29, 1.56),
    makeBox(1.64, 0.58, 0.08, glassCabMat, 0, 1.54, 2.22, false),
    makeBox(1.32, 0.32, 0.08, darkMetalMat, 0, 0.92, 2.22, false),
    makeBox(1.94, 0.18, 0.18, chromeMat, 0, 0.62, 2.24, false), // Front bumper
    makeBox(0.24, 0.16, 0.06, lampMat, -0.68, 0.86, 2.24, false),
    makeBox(0.24, 0.16, 0.06, lampMat, 0.68, 0.86, 2.24, false),
    makeBox(0.1, 0.72, 0.1, chromeMat, -0.88, 1.9, 0.92), // Exhaust stack
    makeBox(0.08, 0.28, 0.16, darkMetalMat, -1.04, 1.5, 1.85, false), // Mirror L
    makeBox(0.08, 0.28, 0.16, darkMetalMat, 1.04, 1.5, 1.85, false) // Mirror R
  );

  const truckTex = trackTex(createTruckLiveryTexture(maxAnisotropy));
  const liveryMat = trackMat(new THREE.MeshStandardMaterial({ map: truckTex, roughness: 0.5 }));
  const liveryL = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.74, 1.38)), liveryMat);
  liveryL.rotation.y = -Math.PI / 2;
  liveryL.position.set(-1.04, 1.52, -0.7);
  const liveryR = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.74, 1.38)), liveryMat);
  liveryR.rotation.y = Math.PI / 2;
  liveryR.position.set(1.04, 1.52, -0.7);
  truckGroup.add(liveryL, liveryR);
  addContactShadow(truckGroup, 2.6, 4.9, 0, 0.1, 0.58);

  root.add(truckGroup);
  registerClickable('trx105', truckGroup);

  const driverActor = buildCharacter({ suitColor: 0x1d4ed8, pantsColor: 0x1e293b, hatColor: 0x0f62fe });
  driverActor.group.position.set(8.2, 0, 0.65);
  driverActor.group.rotation.y = -0.85;
  root.add(driverActor.group);

  // =========================================================================
  // 4. ZONA 3: RUANG BILLING & LOKET KASIR (TRX-106 & LAPPING KAS)
  // =========================================================================
  const billingGroup = new THREE.Group();
  billingGroup.position.set(-6.8, 0, 2.8);

  billingGroup.add(
    makeBox(2.8, 0.1, 1.4, pbr(0xcbd5e1, 0.5, 0.1), 0, 0.84, 0),
    makeBox(0.12, 0.82, 1.22, darkMetalMat, -1.25, 0.41, 0),
    makeBox(0.12, 0.82, 1.22, darkMetalMat, 1.25, 0.41, 0),
    // Continuous invoice printer + twin duplicate sheets (INV-6016!)
    makeBox(0.95, 0.42, 0.72, pbr(0x475569, 0.44, 0.35), -0.45, 1.1, 0),
    makeBox(0.62, 0.025, 0.52, pbr(0xffffff, 0.85, 0), -0.45, 1.34, 0.08, false),
    makeBox(0.62, 0.025, 0.52, pbr(0xfecaca, 0.82, 0), -0.38, 1.38, 0.16, false),
    // Sales Journal Binders (SJ-1205 & SJ-1206)
    makeBox(0.42, 0.16, 0.56, pbr(0xdc2626, 0.6, 0.06), 0.74, 0.98, -0.1),
    makeBox(0.42, 0.16, 0.56, pbr(0x0f62fe, 0.6, 0.06), 0.74, 1.15, -0.1),
    makeBox(0.42, 0.16, 0.56, pbr(0x16a34a, 0.6, 0.06), 0.74, 1.32, -0.1)
  );
  addContactShadow(billingGroup, 3.2, 1.8, 0, 0, 0.46);
  root.add(billingGroup);
  registerClickable('trx106', billingGroup);

  // HOTSPOT LAPPING: Glass-Fronted Cashier Counter + Money Counter + Heavy Steel Safe
  const cashierGroup = new THREE.Group();
  cashierGroup.position.set(-2.6, 0, 4.4);

  const glassTellerMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xbae6fd,
      roughness: 0.1,
      metalness: 0.05,
      transmission: isSoftwareGl ? 0 : 0.75,
      transparent: true,
      opacity: isSoftwareGl ? 0.38 : 0.92,
      ior: 1.5,
      thickness: 0.3,
      depthWrite: false,
    })
  );
  const tellerGlass = makeBox(2.6, 0.78, 0.06, glassTellerMat, 0, 1.5, 0.45, true);
  tellerGlass.castShadow = false;
  tellerGlass.renderOrder = 3;

  const safeBodyMat = pbr(0x283440, 0.36, 0.72);
  const brassMat = pbr(0xeab308, 0.25, 0.85);
  const safeDial = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.15, 0.15, 0.08, 18)), brassMat);
  safeDial.rotation.x = Math.PI / 2;
  safeDial.position.set(-1.35, 0.9, -1.03);

  cashierGroup.add(
    makeBox(2.85, 1.02, 1.0, pbr(0x0f5c5c, 0.55, 0.12), 0, 0.51, 0),
    makeBox(2.98, 0.1, 1.16, pbr(0xe2e8f0, 0.42, 0.15), 0, 1.07, 0),
    tellerGlass,
    makeBox(0.48, 0.32, 0.42, darkMetalMat, -0.7, 1.28, -0.1),
    makeBox(0.46, 0.02, 0.3, pbr(0xfef08a, 0.8, 0), 0.25, 1.13, 0.1, false),
    // Heavy Steel Safe
    makeBox(1.18, 1.52, 1.08, safeBodyMat, -1.45, 0.76, -1.65),
    makeBox(0.96, 1.3, 0.08, pbr(0x3a4a58, 0.32, 0.78), -1.45, 0.76, -1.09),
    safeDial,
    makeBox(0.08, 0.34, 0.08, chromeMat, -1.08, 0.68, -1.02, false)
  );
  addContactShadow(cashierGroup, 3.2, 1.4, 0, 0, 0.46);
  addContactShadow(cashierGroup, 1.5, 1.4, -1.45, -1.65, 0.52);

  root.add(cashierGroup);
  registerClickable('lapping', cashierGroup);

  const cashierActor = buildCharacter({ suitColor: 0x0f766e, pantsColor: 0x1e293b, tieColor: 0xf43f5e });
  cashierActor.group.position.set(-2.6, 0, 3.35);
  root.add(cashierActor.group);

  // =========================================================================
  // 5. ZONA 4: MEJA INSPEKSI AUDITOR KAP KANAKA & REKAN + LIVE WHITEBOARD
  // =========================================================================
  const auditorGroup = new THREE.Group();
  auditorGroup.position.set(4.8, 0, 3.6);

  const walnutMat = pbr(0x6b3b1e, 0.48, 0.08);
  const walnutLegMat = pbr(0x3e2110, 0.55, 0.08);
  const rugMesh = makeBox(5.2, 0.03, 4.3, pbr(0x284359, 0.92, 0.02), 0, 0.025, 0.1, false);
  rugMesh.castShadow = false;

  const laptopTex = trackTex(createLaptopScreenTexture(maxAnisotropy));
  const laptopScreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: laptopTex,
      emissiveMap: laptopTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.4,
      roughness: 0.25,
    })
  );
  const laptopScreenBack = makeBox(0.76, 0.52, 0.04, darkMetalMat, -0.9, 1.2, -0.02);
  laptopScreenBack.rotation.x = -0.18;
  const laptopDisplay = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.68, 0.44)), laptopScreenMat);
  laptopDisplay.position.set(-0.9, 1.2, 0.005);
  laptopDisplay.rotation.x = -0.18;

  // Desk Lamp (composite 3 parts)
  const lampShade = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.2, 0.22, 16)),
    pbr(0x10b981, 0.35, 0.3, { emissive: 0x10b981, emissiveIntensity: 0.35 })
  );
  lampShade.position.set(0.95, 1.48, -0.25);

  auditorGroup.add(
    rugMesh,
    makeBox(3.55, 0.14, 1.75, walnutMat, -0.4, 0.86, 0.2),
    makeBox(0.16, 0.82, 1.5, walnutLegMat, -1.98, 0.41, 0.2),
    makeBox(0.16, 0.82, 1.5, walnutLegMat, 1.18, 0.41, 0.2),
    makeBox(0.76, 0.04, 0.54, chromeMat, -0.9, 0.95, 0.26, false),
    laptopScreenBack,
    laptopDisplay,
    makeBox(0.55, 0.12, 0.72, pbr(0xdc2626, 0.58, 0.06), 0.18, 0.99, 0.34),
    makeBox(0.14, 0.18, 0.14, pbr(0xb91c1c, 0.45, 0.12), 0.85, 1.02, 0.55, false),
    makeBox(0.24, 0.04, 0.34, darkMetalMat, -0.1, 0.95, -0.22, false),
    makeBox(0.22, 0.04, 0.22, darkMetalMat, 0.95, 0.95, -0.25, false),
    makeBox(0.05, 0.46, 0.05, chromeMat, 0.95, 1.18, -0.25, false),
    lampShade
  );

  // Live Dynamic AJE Whiteboard (CanvasTexture updates when AJE changes!)
  const whiteboard = createDynamicWhiteboard(maxAnisotropy);
  trackTex(whiteboard.texture);

  const wbPanel = makeBox(3.15, 1.8, 0.12, pbr(0xf1f5f9, 0.45, 0.1), 2.7, 1.65, -1.52);
  const wbFront = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(3.0, 1.68)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: whiteboard.texture,
        emissiveMap: whiteboard.texture,
        emissive: 0xffffff,
        emissiveIntensity: 0.14,
        roughness: 0.35,
      })
    )
  );
  wbFront.position.set(2.7, 1.65, -1.45);

  auditorGroup.add(
    makeBox(0.11, 2.35, 0.11, darkMetalMat, 1.28, 1.175, -1.52),
    makeBox(0.11, 2.35, 0.11, darkMetalMat, 4.12, 1.175, -1.52),
    makeBox(0.5, 0.08, 0.65, darkMetalMat, 1.28, 0.04, -1.52, false),
    makeBox(0.5, 0.08, 0.65, darkMetalMat, 4.12, 0.04, -1.52, false),
    wbPanel,
    wbFront
  );
  addContactShadow(auditorGroup, 3.8, 2.1, -0.4, 0.2, 0.45);

  root.add(auditorGroup);
  registerClickable('aje_board', auditorGroup);

  // =========================================================================
  // 6. PLAYABLE AUDITOR AVATAR (KAP KANAKA & REKAN)
  // =========================================================================
  const playerRig = buildCharacter({
    suitColor: 0x1e3547,
    pantsColor: 0x101c26,
    tieColor: 0x38bdf8,
    prop: 'clipboard',
    isPlayer: true,
  });
  playerRig.group.position.set(4.4, 0, 5.55);
  playerRig.group.rotation.y = Math.PI;
  root.add(playerRig.group);

  // =========================================================================
  // 7. INTERACTIVE BEACONS ON ALL 7 AUDIT STATIONS
  // =========================================================================
  const beaconRingGeo = trackGeo(new THREE.RingGeometry(0.56, 0.7, 28));
  const beaconOctaGeo = trackGeo(new THREE.OctahedronGeometry(0.18, 0));

  AUDIT_HOTSPOTS.forEach((hs) => {
    const ringMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: hs.accentHex,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      })
    );
    const ring = new THREE.Mesh(beaconRingGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(hs.standPoint[0], 0.04, hs.standPoint[1]);
    ring.raycast = () => {};

    const octaMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: hs.accentHex,
        emissive: hs.accentHex,
        emissiveIntensity: 0.65,
        roughness: 0.25,
        metalness: 0.4,
      })
    );
    const octa = new THREE.Mesh(beaconOctaGeo, octaMat);
    octa.position.set(hs.anchor[0], hs.anchor[1] + 0.35, hs.anchor[2]);
    octa.raycast = () => {};

    root.add(ring, octa);
    beacons.push({ id: hs.id, x: hs.standPoint[0], z: hs.standPoint[1], ring, octa, baseColor: hs.accentHex });
  });

  // =========================================================================
  // 8. DUAL-MODE 3D ANIMATED FLOW TUBES & CONE BEADS (Accounting vs Audit)
  // =========================================================================
  const beadGeo = trackGeo(new THREE.ConeGeometry(0.21, 0.54, 12));
  beadGeo.rotateX(Math.PI / 2);

  const createCurveTube = (points: THREE.Vector3[], colorHex: number, radius = 0.075) => {
    const curve = new THREE.CatmullRomCurve3(points);
    const tubeGeo = trackGeo(new THREE.TubeGeometry(curve, 72, radius, 10, false));
    const tubeMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: 0.45,
        transparent: true,
        opacity: 0.8,
        roughness: 0.3,
      })
    );
    const mesh = new THREE.Mesh(tubeGeo, tubeMat);
    mesh.raycast = () => {};
    return { curve, mesh };
  };

  // A. Siklus Akuntansi (Forward Tracking - Blue)
  const accountingGroup = new THREE.Group();
  accountingGroup.visible = false;
  const accRoute = createCurveTube(
    [
      new THREE.Vector3(-5.8, 2.55, -4.6),
      new THREE.Vector3(0.0, 2.75, -3.7),
      new THREE.Vector3(4.5, 2.55, -3.7),
      new THREE.Vector3(8.8, 2.95, -2.5),
      new THREE.Vector3(0.0, 2.65, 1.4),
      new THREE.Vector3(-6.4, 2.45, 2.8),
      new THREE.Vector3(-2.6, 2.45, 4.4),
      new THREE.Vector3(4.8, 2.65, 3.6),
    ],
    0x38bdf8,
    0.08
  );
  accountingGroup.add(accRoute.mesh);
  const accBeadMat = pbr(0x38bdf8, 0.25, 0.2, { emissive: 0x0ea5e9, emissiveIntensity: 0.7 });
  const accBeads: FlowBead[] = [];
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(beadGeo, accBeadMat);
    m.raycast = () => {};
    accountingGroup.add(m);
    accBeads.push({ mesh: m, curve: accRoute.curve, offset: i / 6, speed: 0.13 });
  }
  root.add(accountingGroup);

  // B. Siklus Audit (Red Backward Vouching + Emerald Forward Tracing)
  const auditGroup = new THREE.Group();
  auditGroup.visible = false;

  const vouchRoute = createCurveTube(
    [
      new THREE.Vector3(4.8, 2.95, 3.6),
      new THREE.Vector3(-6.8, 2.75, 2.8),
      new THREE.Vector3(2.6, 2.85, -3.9),
      new THREE.Vector3(-5.8, 2.85, -4.6),
    ],
    0xef4444,
    0.08
  );
  auditGroup.add(vouchRoute.mesh);
  const vouchBeadMat = pbr(0xef4444, 0.25, 0.2, { emissive: 0xdc2626, emissiveIntensity: 0.75 });
  const auditVouchBeads: FlowBead[] = [];
  for (let i = 0; i < 5; i++) {
    const m = new THREE.Mesh(beadGeo, vouchBeadMat);
    m.raycast = () => {};
    auditGroup.add(m);
    auditVouchBeads.push({ mesh: m, curve: vouchRoute.curve, offset: i / 5, speed: 0.16 });
  }

  const traceRoute = createCurveTube(
    [
      new THREE.Vector3(9.2, 3.3, -2.5),
      new THREE.Vector3(-6.4, 2.35, 3.2),
      new THREE.Vector3(4.8, 2.55, 4.1),
    ],
    0x10b981,
    0.08
  );
  auditGroup.add(traceRoute.mesh);
  const traceBeadMat = pbr(0x10b981, 0.25, 0.2, { emissive: 0x059669, emissiveIntensity: 0.75 });
  const auditTraceBeads: FlowBead[] = [];
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(beadGeo, traceBeadMat);
    m.raycast = () => {};
    auditGroup.add(m);
    auditTraceBeads.push({ mesh: m, curve: traceRoute.curve, offset: i / 4, speed: 0.18 });
  }
  root.add(auditGroup);

  // =========================================================================
  // 9. WAYPOINT COMPASS GUIDANCE LINE
  // =========================================================================
  const compassGeo = trackGeo(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0.14, 0),
      new THREE.Vector3(0, 0.14, 0),
    ])
  );
  const compassMat = trackMat(
    new THREE.LineDashedMaterial({
      color: 0x38bdf8,
      dashSize: 0.42,
      gapSize: 0.24,
      transparent: true,
      opacity: 0.9,
    })
  );
  const compassLine = new THREE.Line(compassGeo, compassMat);
  compassLine.visible = false;
  compassLine.raycast = () => {};
  root.add(compassLine);

  return {
    root,
    clickableGroups,
    beacons,
    whiteboard,
    flowSystem: {
      accountingGroup,
      auditGroup,
      accBeads,
      auditVouchBeads,
      auditTraceBeads,
    },
    staffActors: {
      sales: salesActor,
      warehouse: whActor,
      driver: driverActor,
      cashier: cashierActor,
    },
    playerRig,
    compassLine,
    disposables: { geometries, materials, textures },
  };
}
