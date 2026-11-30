import * as THREE from 'three';
import {
  createChillerBPanelTexture,
  createChillerPanelTexture,
  createCompanyMonumentTexture,
  createConsignmentStickerTexture,
  createDeliveryOrderTexture,
  createErpMonitorTexture,
  createHazardStripeTexture,
  createOfficeTileTexture,
  createRackLabelTexture,
  createTruckLiveryTexture,
  createWarehouseEpoxyTexture,
  createZoneSignTexture,
} from './textures';
import {
  type CleanSkuInspectionId,
  type EvidenceId,
  type NpcId,
  type NpcProfile,
} from '../data/auditDataset';

export type InteractiveKind = 'npc' | 'evidence' | 'clean_sku' | 'erp_terminal';

export interface InteractiveTarget {
  kind: InteractiveKind;
  id: NpcId | EvidenceId | CleanSkuInspectionId | 'erp_sales' | 'erp_gl';
  label: string;
  shortTag: string;
  accentColor: string;
  mesh: THREE.Object3D;
  ring: THREE.Mesh;
  beacon?: THREE.Mesh;
  worldPos: THREE.Vector3;
  labelAnchor: THREE.Vector3;
}

function addContactShadow(parent: THREE.Object3D, shadowTex: THREE.Texture, radius = 0.65) {
  const geo = new THREE.PlaneGeometry(radius * 2, radius * 2);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });
  const shadow = new THREE.Mesh(geo, mat);
  shadow.position.y = 0.015;
  parent.add(shadow);
  return shadow;
}

function createInteractRing(color: number, radius = 0.72): THREE.Mesh {
  const geo = new THREE.RingGeometry(radius * 0.78, radius, 32);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.62,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.028;
  return mesh;
}

function createFloatingBeacon(color: number, y: number): THREE.Mesh {
  const geo = new THREE.OctahedronGeometry(0.18, 0);
  const mat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.7,
    roughness: 0.25,
    metalness: 0.3,
  });
  const beacon = new THREE.Mesh(geo, mat);
  beacon.position.y = y;
  beacon.userData.baseY = y;
  return beacon;
}

function tagInteractiveTree(obj: THREE.Object3D, kind: InteractiveKind, id: string, label: string) {
  obj.traverse((child) => {
    child.userData.interactKind = kind;
    child.userData.interactId = id;
    child.userData.interactLabel = label;
    child.layers.enable(1);
  });
}

export function createAuditorPlayer(shadowTex: THREE.Texture) {
  const group = new THREE.Group();

  const suitMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.62, metalness: 0.08 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.75, metalness: 0.0 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe6b89c, roughness: 0.68, metalness: 0.0 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45, metalness: 0.15 });
  const tieMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4, metalness: 0.1 });
  const tabletMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.55,
    roughness: 0.2,
    metalness: 0.8,
  });

  const legGeo = new THREE.CapsuleGeometry(0.105, 0.48, 6, 12);
  const shoeGeo = new THREE.BoxGeometry(0.18, 0.1, 0.28);

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.14, 0.72, 0);
  const leftLegMesh = new THREE.Mesh(legGeo, darkMat);
  leftLegMesh.position.y = -0.3;
  leftLegMesh.castShadow = true;
  const leftShoe = new THREE.Mesh(shoeGeo, darkMat);
  leftShoe.position.set(0, -0.65, 0.05);
  leftShoe.castShadow = true;
  leftLeg.add(leftLegMesh, leftShoe);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.14, 0.72, 0);
  const rightLegMesh = new THREE.Mesh(legGeo, darkMat);
  rightLegMesh.position.y = -0.3;
  rightLegMesh.castShadow = true;
  const rightShoe = new THREE.Mesh(shoeGeo, darkMat);
  rightShoe.position.set(0, -0.65, 0.05);
  rightShoe.castShadow = true;
  rightLeg.add(rightLegMesh, rightShoe);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.64, 0.28), suitMat);
  torso.position.y = 1.08;
  torso.castShadow = true;

  const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.44, 0.04), shirtMat);
  shirt.position.set(0, 1.15, 0.13);
  const tie = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.36, 0.03), tieMat);
  tie.position.set(0, 1.12, 0.15);

  const head = new THREE.Group();
  head.position.set(0, 1.58, 0);
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 16), skinMat);
  cranium.castShadow = true;
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.21, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
    darkMat
  );
  hair.position.y = 0.02;
  hair.rotation.x = -0.15;
  const glasses = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.06, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x020617, roughness: 0.2, metalness: 0.85 })
  );
  glasses.position.set(0, 0.02, 0.17);
  head.add(cranium, hair, glasses);

  const armGeo = new THREE.CapsuleGeometry(0.08, 0.44, 6, 10);
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.35, 1.32, 0);
  const leftArmMesh = new THREE.Mesh(armGeo, suitMat);
  leftArmMesh.position.y = -0.24;
  leftArmMesh.castShadow = true;
  const tablet = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.03, 0.34), tabletMat);
  tablet.position.set(0.05, -0.5, 0.18);
  tablet.rotation.x = 0.25;
  leftArm.add(leftArmMesh, tablet);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.35, 1.32, 0);
  const rightArmMesh = new THREE.Mesh(armGeo, suitMat);
  rightArmMesh.position.y = -0.24;
  rightArmMesh.castShadow = true;
  rightArm.add(rightArmMesh);

  addContactShadow(group, shadowTex, 0.52);
  group.add(leftLeg, rightLeg, torso, shirt, tie, head, leftArm, rightArm);

  return { group, leftLeg, rightLeg, leftArm, rightArm, head };
}

export function createNpcCharacter(npc: NpcProfile, shadowTex: THREE.Texture) {
  const group = new THREE.Group();
  group.position.set(...npc.position);
  group.rotation.y = npc.rotationY;

  const coatColor =
    npc.id === 'hendra'
      ? 0xf8fafc
      : npc.id === 'budi'
      ? 0xf59e0b
      : npc.id === 'rina'
      ? 0x9f1239
      : 0x0f766e;

  const pantsColor = npc.id === 'budi' ? 0x1e293b : 0x334155;
  const hairColor = npc.id === 'hendra' ? 0x475569 : 0x1e293b;
  const skinColor = npc.id === 'rina' || npc.id === 'siti' ? 0xe9bfa3 : 0xdcb092;

  const torsoMat = new THREE.MeshStandardMaterial({ color: coatColor, roughness: 0.65, metalness: 0.05 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.75, metalness: 0.05 });
  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.65, metalness: 0.0 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.8, metalness: 0.02 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(npc.badgeColor),
    roughness: 0.35,
    metalness: 0.35,
  });

  const legGeo = new THREE.CapsuleGeometry(0.1, 0.5, 6, 10);
  const legL = new THREE.Mesh(legGeo, pantsMat);
  legL.position.set(-0.13, 0.36, 0);
  legL.castShadow = true;
  const legR = new THREE.Mesh(legGeo, pantsMat);
  legR.position.set(0.13, 0.36, 0);
  legR.castShadow = true;

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.66, 0.27), torsoMat);
  torso.position.y = 1.06;
  torso.castShadow = true;

  const badge = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.03), accentMat);
  badge.position.set(-0.14, 1.24, 0.14);

  const armGeo = new THREE.CapsuleGeometry(0.078, 0.44, 6, 10);
  const armL = new THREE.Mesh(armGeo, torsoMat);
  armL.position.set(-0.34, 1.04, 0.05);
  armL.rotation.x = -0.35;
  armL.castShadow = true;

  const armR = new THREE.Mesh(armGeo, torsoMat);
  armR.position.set(0.34, 1.04, 0);
  armR.castShadow = true;

  const clipboard = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.03, 0.32),
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7, metalness: 0.05 })
  );
  clipboard.position.set(-0.32, 0.9, 0.24);
  clipboard.rotation.x = 0.3;

  const head = new THREE.Group();
  head.position.set(0, 1.57, 0);
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.195, 16, 14), skinMat);
  cranium.castShadow = true;

  if (npc.id === 'budi') {
    const capDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.21, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
      new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.3, metalness: 0.1 })
    );
    capDome.position.y = 0.04;
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.03, 0.16),
      new THREE.MeshStandardMaterial({ color: 0xca8a04, roughness: 0.35, metalness: 0.1 })
    );
    visor.position.set(0, 0.05, 0.2);
    head.add(capDome, visor);
  } else {
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.205, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
      hairMat
    );
    hair.position.y = 0.02;
    hair.rotation.x = -0.18;
    head.add(hair);
  }
  head.add(cranium);

  addContactShadow(group, shadowTex, 0.55);
  const ringColor = new THREE.Color(npc.badgeColor).getHex();
  const ring = createInteractRing(ringColor, 0.74);
  const beacon = createFloatingBeacon(ringColor, 2.25);
  group.add(legL, legR, torso, badge, armL, armR, clipboard, head, ring, beacon);

  const hitProxy = new THREE.Mesh(
    new THREE.CylinderGeometry(0.6, 0.6, 2.0, 12),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitProxy.position.y = 1.0;
  group.add(hitProxy);

  tagInteractiveTree(group, 'npc', npc.id, `Wawancara ${npc.name} (${npc.role})`);

  return { group, head, ring, beacon };
}

function createDeliveryTruck(maxAniso: number, shadowTex: THREE.Texture): THREE.Group {
  const truck = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.15 });
  const cabMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3, metalness: 0.35 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.65 });
  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9, metalness: 0.05 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.85 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.1, metalness: 0.6 });
  const liveryTex = createTruckLiveryTexture(maxAniso);

  // Chassis
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.28, 6.2), darkMetal);
  chassis.position.y = 0.58;
  chassis.castShadow = true;

  // Cargo Refrigerated Box with Livery
  const sideMat = new THREE.MeshStandardMaterial({ map: liveryTex, roughness: 0.4, metalness: 0.1 });
  const cargoBox = new THREE.Mesh(
    new THREE.BoxGeometry(2.45, 2.35, 4.35),
    [sideMat, sideMat, bodyMat, bodyMat, bodyMat, bodyMat]
  );
  cargoBox.position.set(0, 1.9, -0.75);
  cargoBox.castShadow = true;
  cargoBox.receiveShadow = true;

  // Thermo King Refrigeration unit on cargo front top
  const thermoUnit = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.52, 0.48), bodyMat);
  thermoUnit.position.set(0, 2.75, 1.62);
  thermoUnit.castShadow = true;

  // Truck Cab
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.25, 1.75, 1.7), cabMat);
  cab.position.set(0, 1.55, 2.35);
  cab.castShadow = true;
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.68, 0.08), glassMat);
  windshield.position.set(0, 1.88, 3.21);

  // Headlights
  const lightMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfacc15,
    emissiveIntensity: 0.9,
  });
  [-0.78, 0.78].forEach((lx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.08), lightMat);
    hl.position.set(lx, 0.95, 3.22);
    truck.add(hl);
  });

  // 4 Composite Wheels
  const wheelGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.34, 18);
  wheelGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.37, 12);
  rimGeo.rotateZ(Math.PI / 2);
  [
    [-1.12, 2.1],
    [1.12, 2.1],
    [-1.12, -1.65],
    [1.12, -1.65],
  ].forEach(([wx, wz]) => {
    const tire = new THREE.Mesh(wheelGeo, rubberMat);
    tire.position.set(wx, 0.46, wz);
    tire.castShadow = true;
    const rim = new THREE.Mesh(rimGeo, rimMat);
    rim.position.set(wx, 0.46, wz);
    truck.add(tire, rim);
  });

  addContactShadow(truck, shadowTex, 3.4);
  truck.add(chassis, cargoBox, thermoUnit, cab, windshield);
  return truck;
}

function createStandardRack(
  maxAniso: number,
  shadowTex: THREE.Texture,
  opts: {
    code: string;
    sku: string;
    product: string;
    boxColor: number;
    accentHex: string;
    accentNum: number;
  }
) {
  const group = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: 0x1e40af, roughness: 0.42, metalness: 0.65 });
  const beamMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45, metalness: 0.35 });
  const cartonMat = new THREE.MeshStandardMaterial({ color: opts.boxColor, roughness: 0.62, metalness: 0.04 });
  const palletMat = new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.85, metalness: 0.0 });

  [
    [-1.15, -0.58],
    [1.15, -0.58],
    [-1.15, 0.58],
    [1.15, 0.58],
  ].forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 2.7, 0.09), postMat);
    post.position.set(px, 1.35, pz);
    post.castShadow = true;
    group.add(post);
  });

  [0.24, 1.32, 2.38].forEach((by, idx) => {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 1.24), beamMat);
    beam.position.y = by;
    beam.castShadow = true;
    group.add(beam);
    if (idx < 2) {
      const pallet = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.08, 1.05), palletMat);
      pallet.position.y = by + 0.08;
      group.add(pallet);
      for (let c = -1; c <= 1; c++) {
        const carton = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 0.86), cartonMat);
        carton.position.set(c * 0.72, by + 0.43, 0);
        carton.castShadow = true;
        group.add(carton);
      }
    }
  });

  // Rack signage plaque facing aisle
  const plaqueTex = createRackLabelTexture(maxAniso, opts.code, opts.sku, opts.product, opts.accentHex);
  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(1.45, 0.48, 0.05),
    new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.35 })
  );
  plaque.position.set(0, 2.68, 0.64);
  group.add(plaque);

  const ring = createInteractRing(opts.accentNum, 0.92);
  ring.position.set(0, 0.028, 1.15);
  const beacon = createFloatingBeacon(opts.accentNum, 3.25);
  addContactShadow(group, shadowTex, 1.5);
  group.add(ring, beacon);

  return { group, ring, beacon };
}

export function createCampusEnvironment(
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean,
  shadowTex: THREE.Texture
) {
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const root = new THREE.Group();
  const interactives: InteractiveTarget[] = [];
  const spinningFans: THREE.Object3D[] = [];

  const officeFloorTex = createOfficeTileTexture(maxAniso);
  const warehouseFloorTex = createWarehouseEpoxyTexture(maxAniso);
  const hazardTex = createHazardStripeTexture(maxAniso);

  // 1. Coastal GeminIsland & Animated Ocean
  const oceanUniforms = { uTime: { value: 0 } };
  const oceanGeo = new THREE.CircleGeometry(150, 64);
  oceanGeo.rotateX(-Math.PI / 2);
  const oceanMat = new THREE.MeshStandardMaterial({
    color: 0x0c4a6e,
    roughness: 0.16,
    metalness: 0.38,
  });
  oceanMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = oceanUniforms.uTime;
    shader.vertexShader = `uniform float uTime;\n` + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       float dist = length(position.xz);
       if (dist > 30.0) {
         transformed.y += sin(position.x * 0.25 + uTime * 1.4) * 0.16 + cos(position.z * 0.22 + uTime * 1.1) * 0.14;
       }`
    );
  };
  const ocean = new THREE.Mesh(oceanGeo, oceanMat);
  ocean.position.y = -0.85;
  ocean.receiveShadow = true;
  root.add(ocean);

  const sandRing = new THREE.Mesh(
    new THREE.CylinderGeometry(35, 38.5, 0.7, 52),
    new THREE.MeshStandardMaterial({ color: 0xe7d3a7, roughness: 0.92, metalness: 0.0 })
  );
  sandRing.position.y = -0.58;
  sandRing.receiveShadow = true;

  const grassPlateau = new THREE.Mesh(
    new THREE.CylinderGeometry(32.5, 33.5, 0.45, 52),
    new THREE.MeshStandardMaterial({ color: 0x3b6e4c, roughness: 0.88, metalness: 0.0 })
  );
  grassPlateau.position.y = -0.24;
  grassPlateau.receiveShadow = true;
  root.add(sandRing, grassPlateau);

  // Instanced Coastal Trees (28 trees with per-instance tint/scale variation)
  const treePositions: [number, number, number][] = [];
  for (let i = 0; i < 32; i++) {
    const angle = (i / 32) * Math.PI * 2;
    const rad = 25.5 + (i % 3) * 2.2;
    const x = Math.cos(angle) * rad;
    const z = Math.sin(angle) * rad;
    if (z > 13 && Math.abs(x) < 6) continue;
    if (x > 13 && Math.abs(z - 4) < 5.5) continue; // Keep loading bay truck driveway clear
    treePositions.push([x, 0, z]);
  }

  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.28, 1.8, 8);
  trunkGeo.translate(0, 0.9, 0);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.9, metalness: 0.0 });
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
  trunks.castShadow = true;

  const crownGeo = new THREE.DodecahedronGeometry(1.18, 1);
  crownGeo.translate(0, 2.35, 0);
  const crownMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, metalness: 0.0 });
  const crowns = new THREE.InstancedMesh(crownGeo, crownMat, treePositions.length);
  crowns.castShadow = true;

  const dummy = new THREE.Object3D();
  const colorScratch = new THREE.Color();
  treePositions.forEach((pos, idx) => {
    const s = 0.85 + ((idx * 37) % 30) / 100;
    dummy.position.set(pos[0], pos[1], pos[2]);
    dummy.scale.set(s, s, s);
    dummy.rotation.y = idx * 0.7;
    dummy.updateMatrix();
    trunks.setMatrixAt(idx, dummy.matrix);
    crowns.setMatrixAt(idx, dummy.matrix);

    const g = 0.42 + ((idx * 17) % 18) / 100;
    colorScratch.setRGB(0.15, g, 0.22);
    crowns.setColorAt(idx, colorScratch);
  });
  trunks.computeBoundingSphere();
  crowns.computeBoundingSphere();
  root.add(trunks, crowns);

  // 2. Main Campus Foundation & Loading Apron
  const campusBase = new THREE.Mesh(
    new THREE.BoxGeometry(27.5, 0.22, 18.5),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.8, metalness: 0.1 })
  );
  campusBase.position.set(0.5, -0.11, 0);
  campusBase.receiveShadow = true;
  root.add(campusBase);

  // East asphalt driveway for delivery truck
  const driveway = new THREE.Mesh(
    new THREE.BoxGeometry(9.5, 0.04, 12),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85, metalness: 0.05 })
  );
  driveway.position.set(17.5, 0.01, 3.2);
  driveway.receiveShadow = true;
  root.add(driveway);

  // South entrance walkway + PT MPF Architectural Monument Sign
  const walkway = new THREE.Mesh(
    new THREE.BoxGeometry(4.6, 0.04, 8.5),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.75, metalness: 0.05 })
  );
  walkway.position.set(0, 0.02, 12.2);
  walkway.receiveShadow = true;
  root.add(walkway);

  const monument = new THREE.Group();
  monument.position.set(-4.2, 0, 11.4);
  monument.rotation.y = 0.22;
  const monBase = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.35, 0.7),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6, metalness: 0.3 })
  );
  monBase.position.y = 0.175;
  const monFace = new THREE.Mesh(
    new THREE.BoxGeometry(3.5, 1.3, 0.24),
    new THREE.MeshStandardMaterial({
      map: createCompanyMonumentTexture(maxAniso),
      roughness: 0.35,
      metalness: 0.2,
    })
  );
  monFace.position.y = 1.0;
  monFace.castShadow = true;
  addContactShadow(monument, shadowTex, 2.0);
  monument.add(monBase, monFace);
  root.add(monument);

  // Office & Warehouse Floors
  const officeFloor = new THREE.Mesh(
    new THREE.BoxGeometry(14, 0.04, 16.4),
    new THREE.MeshStandardMaterial({ map: officeFloorTex, roughness: 0.55, metalness: 0.08 })
  );
  officeFloor.position.set(-5.5, 0.02, 0);
  officeFloor.receiveShadow = true;
  root.add(officeFloor);

  const warehouseFloor = new THREE.Mesh(
    new THREE.BoxGeometry(12.8, 0.04, 16.4),
    new THREE.MeshStandardMaterial({ map: warehouseFloorTex, roughness: 0.45, metalness: 0.12 })
  );
  warehouseFloor.position.set(7.5, 0.02, 0);
  warehouseFloor.receiveShadow = true;
  root.add(warehouseFloor);

  // Warehouse Safety Hazard Border
  const hazardMat = new THREE.MeshStandardMaterial({
    map: hazardTex,
    roughness: 0.5,
    metalness: 0.1,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const hazardStrip = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 15.2), hazardMat);
  hazardStrip.rotation.x = -Math.PI / 2;
  hazardStrip.position.set(1.3, 0.048, 0);
  root.add(hazardStrip);

  // Architectural Walls & Open Cutaway Steel Trusses
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.78, metalness: 0.05 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.78 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    roughness: 0.08,
    metalness: 0.05,
    transparent: true,
    opacity: isSoftwareGl ? 0.32 : 0.26,
    depthWrite: false,
  });

  const addWall = (x: number, y: number, z: number, w: number, h: number, d: number, mat: THREE.Material) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    root.add(mesh);
    return mesh;
  };

  // Perimeter Back Wall & Side Cutaways
  addWall(0.6, 3.3, -8.2, 26.8, 6.6, 0.28, wallMat);
  addWall(-12.5, 0.9, 0, 0.28, 1.8, 16.4, wallMat);
  // East Warehouse wall with open loading bay door gap around z = 2.5..6.0
  addWall(13.8, 2.3, -3.0, 0.28, 4.6, 10.2, wallMat);
  addWall(13.8, 4.1, 4.2, 0.28, 1.0, 4.2, steelMat); // Loading bay lintel
  addWall(-3.5, 1.5, -2.5, 0.16, 3.0, 5.5, glassMat);
  addWall(1.2, 1.7, -3.5, 0.22, 3.4, 8.5, wallMat);

  // Overhead Cutaway Warehouse Beams + LED High-Bay Fixtures (open so camera never gets blocked)
  [-5.0, 0.0, 5.0].forEach((bz) => {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.18, 0.2), steelMat);
    beam.position.set(7.5, 4.65, bz);
    root.add(beam);
    const ledBar = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.07, 0.24),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xe0f2fe,
        emissiveIntensity: 0.95,
      })
    );
    ledBar.position.set(7.5, 4.53, bz);
    root.add(ledBar);
  });

  // Upper Mezzanine Floor (y = 3.4m)
  const mezzFloor = new THREE.Mesh(
    new THREE.BoxGeometry(25.8, 0.22, 5.0),
    new THREE.MeshStandardMaterial({ map: officeFloorTex, roughness: 0.5, metalness: 0.1 })
  );
  mezzFloor.position.set(0.5, 3.3, -5.6);
  mezzFloor.receiveShadow = true;
  mezzFloor.castShadow = true;
  root.add(mezzFloor);

  addWall(-7.0, 3.9, -3.1, 11.2, 1.0, 0.08, glassMat);
  addWall(7.5, 3.9, -3.1, 12.2, 1.0, 0.08, glassMat);
  [-11.8, -6.2, -1.4, 1.4, 6.8, 13.0].forEach((cx) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 3.3, 12), steelMat);
    col.position.set(cx, 1.65, -3.15);
    col.castShadow = true;
    root.add(col);
  });

  // Central Architectural Staircase
  const stairGroup = new THREE.Group();
  const stepMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.65, metalness: 0.15 });
  for (let i = 0; i < 12; i++) {
    const t = (i + 1) / 12;
    const step = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.14, 0.34), stepMat);
    step.position.set(0, t * 3.32 - 0.07, 0.5 - t * 3.6);
    step.castShadow = true;
    step.receiveShadow = true;
    stairGroup.add(step);
  }
  root.add(stairGroup);

  // Zone Wall Signboards
  const addSignboard = (x: number, y: number, z: number, title: string, sub: string, accent: string) => {
    const tex = createZoneSignTexture(maxAniso, title, sub, accent);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.96, 0.08), steelMat);
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(3.35, 0.86),
      new THREE.MeshBasicMaterial({ map: tex })
    );
    face.position.z = 0.045;
    const sign = new THREE.Group();
    sign.add(frame, face);
    sign.position.set(x, y, z);
    root.add(sign);
  };

  addSignboard(-8.5, 2.5, -8.0, 'ZONA 1: SALES & CREDIT', 'Lantai 1 - Sayap Barat', '#f59e0b');
  addSignboard(7.5, 2.6, -8.0, 'ZONA 2: GUDANG & COLD CHAIN', 'Chiller A/B & 6 SKU Utama', '#10b981');
  addSignboard(-7.2, 5.5, -8.0, 'ZONA 3: QUALITY ASSURANCE', 'Lab Mutu & SOP-QA-014', '#6366f1');
  addSignboard(7.5, 5.5, -8.0, 'ZONA 4: ACCOUNTING & GL', 'Keuangan & Buku Besar', '#ec4899');

  // =========================================================
  // ZONA 1: SALES & CREDIT CONTROL
  // =========================================================
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x926239, roughness: 0.68, metalness: 0.04 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.18, metalness: 0.9 });

  const salesDeskGroup = new THREE.Group();
  salesDeskGroup.position.set(-8.9, 0, 0.1);
  const sTop = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 1.3), woodMat);
  sTop.position.y = 0.78;
  sTop.castShadow = true;
  const sLegL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.76, 1.1), steelMat);
  sLegL.position.set(-1.18, 0.38, 0);
  const sLegR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.76, 1.1), steelMat);
  sLegR.position.set(1.18, 0.38, 0);
  const sMonStand = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.14, 0.25, 12), chromeMat);
  sMonStand.position.set(-0.2, 0.92, -0.2);

  const salesErpTex = createErpMonitorTexture(maxAniso, 'ORDER MGMT', '#f59e0b', [
    'SO-23-9941 | RSUD HARAPAN BANGSA | FOB DEST',
    'KTR-SLS-2023/ASS-01 | RP 11.200.000.000',
    'KLAUSUL RABAT 4% (>10M) & HAK RETUR OTC',
    'KLIK TERMINAL UNTUK BUKA PHARMAFLOW ERP',
  ]);
  const sMonScreen = new THREE.Mesh(
    new THREE.BoxGeometry(1.18, 0.7, 0.05),
    new THREE.MeshStandardMaterial({
      map: salesErpTex,
      emissive: 0xffffff,
      emissiveMap: salesErpTex,
      emissiveIntensity: 0.5,
      roughness: 0.2,
    })
  );
  sMonScreen.position.set(-0.2, 1.3, -0.2);
  const salesErpRing = createInteractRing(0x38bdf8, 0.85);
  salesErpRing.position.set(-0.2, 0.028, 0.75);
  addContactShadow(salesDeskGroup, shadowTex, 1.5);
  salesDeskGroup.add(sTop, sLegL, sLegR, sMonStand, sMonScreen, salesErpRing);
  tagInteractiveTree(salesDeskGroup, 'erp_terminal', 'erp_sales', 'Buka Terminal Order Management (PharmaFlow ERP)');
  root.add(salesDeskGroup);
  interactives.push({
    kind: 'erp_terminal',
    id: 'erp_sales',
    label: 'Terminal Order Management ERP',
    shortTag: 'ERP Order Mgmt',
    accentColor: '#38bdf8',
    mesh: salesDeskGroup,
    ring: salesErpRing,
    worldPos: new THREE.Vector3(-9.1, 0, 0.85),
    labelAnchor: new THREE.Vector3(-9.1, 2.0, -0.1),
  });

  // Contract Binder Cabinet (ev_sales_contract)
  const contractObj = new THREE.Group();
  contractObj.position.set(-6.5, 0, -0.8);
  const cabinet = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 1.25, 0.68),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.45, metalness: 0.4 })
  );
  cabinet.position.y = 0.625;
  cabinet.castShadow = true;
  const binder1 = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.09, 0.34),
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.55, metalness: 0.05 })
  );
  binder1.position.set(0, 1.295, 0);
  binder1.rotation.y = 0.22;
  const binderLabel = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 0.02, 0.14),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.8 })
  );
  binderLabel.position.set(0, 1.35, 0);
  binderLabel.rotation.y = 0.22;
  const ringSales = createInteractRing(0xf59e0b, 0.82);
  const beaconSales = createFloatingBeacon(0xf59e0b, 2.05);
  addContactShadow(contractObj, shadowTex, 0.75);
  contractObj.add(cabinet, binder1, binderLabel, ringSales, beaconSales);
  tagInteractiveTree(
    contractObj,
    'evidence',
    'ev_sales_contract',
    'Periksa Map Kontrak Pelanggan (KTR-SLS-2023/ASS-01)'
  );
  root.add(contractObj);
  interactives.push({
    kind: 'evidence',
    id: 'ev_sales_contract',
    label: 'Map Kontrak Pelanggan (ASS-01 & RSUD)',
    shortTag: 'Map Kontrak ASS-01',
    accentColor: '#f59e0b',
    mesh: contractObj,
    ring: ringSales,
    beacon: beaconSales,
    worldPos: contractObj.position.clone(),
    labelAnchor: new THREE.Vector3(-6.5, 2.35, -0.8),
  });

  // =========================================================
  // ZONA 2: WAREHOUSE & COLD CHAIN (ALL 6 SKUs + DO DESK + TRUCK)
  // =========================================================
  // 2A. Chiller Room A — SKU-001 Vaksin Influenza (ANOMALY 19°C)
  const chillerA = new THREE.Group();
  chillerA.position.set(11.3, 0, -1.6);
  const chillerBodyA = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 3.0, 3.2),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.45 })
  );
  chillerBodyA.position.y = 1.5;
  chillerBodyA.castShadow = true;
  chillerBodyA.receiveShadow = true;

  const alertStripA = new THREE.Mesh(
    new THREE.BoxGeometry(3.5, 0.14, 3.3),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0xef4444, emissiveIntensity: 0.9, roughness: 0.2 })
  );
  alertStripA.position.y = 2.88;

  const condenserA = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.6, 1.2), steelMat);
  condenserA.position.set(0, 3.3, 0);
  const fanA = new THREE.Group();
  fanA.position.set(-0.72, 3.3, 0);
  const fanHubA = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 12), chromeMat);
  fanHubA.rotation.z = Math.PI / 2;
  fanA.add(fanHubA);
  for (let b = 0; b < 4; b++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.44, 0.09), chromeMat);
    blade.rotation.x = (b * Math.PI) / 2;
    fanA.add(blade);
  }
  spinningFans.push(fanA);

  const panelTexA = createChillerPanelTexture(maxAniso);
  const panelCaseA = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.95, 1.35), steelMat);
  panelCaseA.position.set(-1.75, 1.55, 0.8);
  const panelScreenA = new THREE.Mesh(
    new THREE.PlaneGeometry(1.22, 0.82),
    new THREE.MeshStandardMaterial({
      map: panelTexA,
      emissive: 0xffffff,
      emissiveMap: panelTexA,
      emissiveIntensity: 0.8,
      roughness: 0.2,
    })
  );
  panelScreenA.position.set(-1.83, 1.55, 0.8);
  panelScreenA.rotation.y = -Math.PI / 2;

  const chillerRingA = createInteractRing(0xef4444, 1.05);
  chillerRingA.position.set(-2.3, 0.028, 0.8);
  const beaconChillerA = createFloatingBeacon(0xef4444, 3.9);
  addContactShadow(chillerA, shadowTex, 2.2);
  chillerA.add(chillerBodyA, alertStripA, condenserA, fanA, panelCaseA, panelScreenA, chillerRingA, beaconChillerA);
  tagInteractiveTree(chillerA, 'evidence', 'ev_chiller_log', 'Periksa Panel Log Suhu Chiller Room A (SKU-001)');
  root.add(chillerA);
  interactives.push({
    kind: 'evidence',
    id: 'ev_chiller_log',
    label: 'Chiller Room A (SKU-001 Vaksin)',
    shortTag: 'Chiller A · SKU-001',
    accentColor: '#ef4444',
    mesh: chillerA,
    ring: chillerRingA,
    beacon: beaconChillerA,
    worldPos: new THREE.Vector3(9.0, 0, -0.8),
    labelAnchor: new THREE.Vector3(11.3, 4.25, -1.6),
  });

  // 2B. Chiller Room B — SKU-006 Insulin Glargine (NORMAL 4.2°C)
  const chillerB = new THREE.Group();
  chillerB.position.set(6.9, 0, -1.6);
  const chillerBodyB = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 2.9, 3.0),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.45 })
  );
  chillerBodyB.position.y = 1.45;
  chillerBodyB.castShadow = true;
  const okStripB = new THREE.Mesh(
    new THREE.BoxGeometry(3.3, 0.14, 3.1),
    new THREE.MeshStandardMaterial({ color: 0x059669, emissive: 0x10b981, emissiveIntensity: 0.75, roughness: 0.2 })
  );
  okStripB.position.y = 2.78;
  const panelTexB = createChillerBPanelTexture(maxAniso);
  const panelScreenB = new THREE.Mesh(
    new THREE.PlaneGeometry(1.18, 0.78),
    new THREE.MeshStandardMaterial({
      map: panelTexB,
      emissive: 0xffffff,
      emissiveMap: panelTexB,
      emissiveIntensity: 0.72,
      roughness: 0.2,
    })
  );
  panelScreenB.position.set(0, 1.5, 1.53);
  const chillerRingB = createInteractRing(0x10b981, 0.95);
  chillerRingB.position.set(0, 0.028, 2.15);
  addContactShadow(chillerB, shadowTex, 2.0);
  chillerB.add(chillerBodyB, okStripB, panelScreenB, chillerRingB);
  tagInteractiveTree(chillerB, 'clean_sku', 'sku_006_insulin', 'Stock Opname Chiller Room B (SKU-006 Insulin)');
  root.add(chillerB);
  interactives.push({
    kind: 'clean_sku',
    id: 'sku_006_insulin',
    label: 'Chiller Room B (SKU-006 Insulin Glargine)',
    shortTag: 'Chiller B · SKU-006',
    accentColor: '#10b981',
    mesh: chillerB,
    ring: chillerRingB,
    worldPos: new THREE.Vector3(6.9, 0, 0.55),
    labelAnchor: new THREE.Vector3(6.9, 3.55, -1.6),
  });

  // 2C. Locked Rack E-02 — SKU-002 OncoMab (CONSIGNMENT ANOMALY)
  const rackE02 = new THREE.Group();
  rackE02.position.set(11.3, 0, 2.5);
  const rackSteelMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.4, metalness: 0.65 });
  const rackBeamMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45, metalness: 0.4 });
  const crateMat = new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.55, metalness: 0.05 });

  [
    [-1.25, -0.62],
    [1.25, -0.62],
    [-1.25, 0.62],
    [1.25, 0.62],
  ].forEach(([ux, uz]) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.9, 0.1), rackSteelMat);
    post.position.set(ux, 1.45, uz);
    post.castShadow = true;
    rackE02.add(post);
  });

  [0.32, 1.4, 2.48].forEach((by, tierIdx) => {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.1, 1.32), rackBeamMat);
    shelf.position.y = by;
    shelf.castShadow = true;
    rackE02.add(shelf);
    if (tierIdx < 2) {
      for (let c = -1; c <= 1; c++) {
        const box = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.64, 0.92), crateMat);
        box.position.set(c * 0.82, by + 0.37, 0);
        box.castShadow = true;
        rackE02.add(box);
      }
    }
  });

  const consTex = createConsignmentStickerTexture(maxAniso);
  const consPlaque = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.62, 1.15),
    new THREE.MeshStandardMaterial({ map: consTex, roughness: 0.35, metalness: 0.05 })
  );
  consPlaque.position.set(-1.32, 1.5, 0);
  const consRing = createInteractRing(0xfacc15, 0.95);
  consRing.position.set(-1.9, 0.028, 0);
  const consBeacon = createFloatingBeacon(0xfacc15, 3.45);
  addContactShadow(rackE02, shadowTex, 1.7);
  rackE02.add(consPlaque, consRing, consBeacon);
  tagInteractiveTree(rackE02, 'evidence', 'ev_consignment_tag', 'Periksa Rak Terkunci E-02 (SKU-002 OncoMab Konsinyasi)');
  root.add(rackE02);
  interactives.push({
    kind: 'evidence',
    id: 'ev_consignment_tag',
    label: 'Rak Terkunci E-02 (SKU-002 OncoMab)',
    shortTag: 'Rak E-02 · SKU-002',
    accentColor: '#facc15',
    mesh: rackE02,
    ring: consRing,
    beacon: consBeacon,
    worldPos: new THREE.Vector3(9.4, 0, 2.5),
    labelAnchor: new THREE.Vector3(11.3, 3.8, 2.5),
  });

  // 2D. Rak Ethical E-05 — SKU-003 Ceftriaxone 1g (CLEAN)
  const rackE05 = createStandardRack(maxAniso, shadowTex, {
    code: 'RAK E-05',
    sku: 'SKU-003',
    product: 'Ceftriaxone 1g (15.000 vial)',
    boxColor: 0x99f6e4,
    accentHex: '#14b8a6',
    accentNum: 0x14b8a6,
  });
  rackE05.group.position.set(11.3, 0, 5.8);
  rackE05.group.rotation.y = -Math.PI / 2;
  tagInteractiveTree(rackE05.group, 'clean_sku', 'sku_003_cef', 'Stock Opname Rak E-05 (SKU-003 Ceftriaxone)');
  root.add(rackE05.group);
  interactives.push({
    kind: 'clean_sku',
    id: 'sku_003_cef',
    label: 'Rak E-05 (SKU-003 Ceftriaxone 1g)',
    shortTag: 'Rak E-05 · SKU-003',
    accentColor: '#14b8a6',
    mesh: rackE05.group,
    ring: rackE05.ring,
    beacon: rackE05.beacon,
    worldPos: new THREE.Vector3(9.9, 0, 5.8),
    labelAnchor: new THREE.Vector3(11.3, 3.55, 5.8),
  });

  // 2E. Zona Kering K-01 — SKU-004 Infus Set & Syringe (CLEAN)
  const rackK01 = createStandardRack(maxAniso, shadowTex, {
    code: 'ZONA K-01',
    sku: 'SKU-004',
    product: 'Infus Set Steril (20.000 set)',
    boxColor: 0xe0e7ff,
    accentHex: '#38bdf8',
    accentNum: 0x38bdf8,
  });
  rackK01.group.position.set(6.8, 0, 2.5);
  tagInteractiveTree(rackK01.group, 'clean_sku', 'sku_004_infus', 'Stock Opname Zona Kering K-01 (SKU-004 Alkes)');
  root.add(rackK01.group);
  interactives.push({
    kind: 'clean_sku',
    id: 'sku_004_infus',
    label: 'Zona Kering K-01 (SKU-004 Infus Set)',
    shortTag: 'Zona K-01 · SKU-004',
    accentColor: '#38bdf8',
    mesh: rackK01.group,
    ring: rackK01.ring,
    beacon: rackK01.beacon,
    worldPos: new THREE.Vector3(6.8, 0, 3.7),
    labelAnchor: new THREE.Vector3(6.8, 3.55, 2.5),
  });

  // 2F. Rak OTC R-10 — SKU-005 Vitaplex-C (CLEAN)
  const rackR10 = createStandardRack(maxAniso, shadowTex, {
    code: 'RAK R-10',
    sku: 'SKU-005',
    product: 'Vitaplex-C 500mg (80.000 boks)',
    boxColor: 0xfed7aa,
    accentHex: '#fb923c',
    accentNum: 0xfb923c,
  });
  rackR10.group.position.set(6.8, 0, 6.2);
  tagInteractiveTree(rackR10.group, 'clean_sku', 'sku_005_vita', 'Stock Opname Rak R-10 (SKU-005 Vitaplex-C OTC)');
  root.add(rackR10.group);
  interactives.push({
    kind: 'clean_sku',
    id: 'sku_005_vita',
    label: 'Rak R-10 (SKU-005 Vitaplex-C OTC)',
    shortTag: 'Rak R-10 · SKU-005',
    accentColor: '#fb923c',
    mesh: rackR10.group,
    ring: rackR10.ring,
    beacon: rackR10.beacon,
    worldPos: new THREE.Vector3(6.8, 0, 7.3),
    labelAnchor: new THREE.Vector3(6.8, 3.55, 6.2),
  });

  // 2G. Warehouse Admin Desk with DO-23-7704 (ev_do_7704)
  const whDeskGroup = new THREE.Group();
  whDeskGroup.position.set(2.8, 0, 4.4);
  const whTop = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.07, 1.0), steelMat);
  whTop.position.y = 0.78;
  whTop.castShadow = true;
  const whBase = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.75, 0.85),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.6, metalness: 0.35 })
  );
  whBase.position.y = 0.375;
  const doTex = createDeliveryOrderTexture(maxAniso);
  const doStack = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.08, 0.6),
    new THREE.MeshStandardMaterial({ map: doTex, roughness: 0.8, metalness: 0.0 })
  );
  doStack.position.set(0.18, 0.855, 0.08);
  doStack.rotation.y = -0.15;
  const doRing = createInteractRing(0x10b981, 0.88);
  const doBeacon = createFloatingBeacon(0x10b981, 1.75);
  addContactShadow(whDeskGroup, shadowTex, 1.1);
  whDeskGroup.add(whTop, whBase, doStack, doRing, doBeacon);
  tagInteractiveTree(whDeskGroup, 'evidence', 'ev_do_7704', 'Periksa Arsip Surat Jalan Fisik (DO-23-7704)');
  root.add(whDeskGroup);
  interactives.push({
    kind: 'evidence',
    id: 'ev_do_7704',
    label: 'Meja Admin Gudang (Arsip DO-23-7704)',
    shortTag: 'Arsip DO-23-7704',
    accentColor: '#10b981',
    mesh: whDeskGroup,
    ring: doRing,
    beacon: doBeacon,
    worldPos: whDeskGroup.position.clone(),
    labelAnchor: new THREE.Vector3(2.8, 2.1, 4.4),
  });

  // 2H. Composite Logistics Delivery Truck parked at East Loading Bay
  const truck = createDeliveryTruck(maxAniso, shadowTex);
  truck.position.set(17.5, 0, 4.2);
  truck.rotation.y = Math.PI / 2;
  root.add(truck);

  // Cold-Chain Vapor Mist Particles outside Chiller A
  const mistCount = 36;
  const mistPositions = new Float32Array(mistCount * 3);
  for (let i = 0; i < mistCount; i++) {
    mistPositions[i * 3] = 9.3 + (Math.random() - 0.5) * 1.1;
    mistPositions[i * 3 + 1] = 0.25 + Math.random() * 1.6;
    mistPositions[i * 3 + 2] = -1.6 + (Math.random() - 0.5) * 2.2;
  }
  const mistGeo = new THREE.BufferGeometry();
  mistGeo.setAttribute('position', new THREE.BufferAttribute(mistPositions, 3));
  const mistMat = new THREE.PointsMaterial({
    color: 0xbae6fd,
    size: 0.22,
    transparent: true,
    opacity: 0.35,
    depthWrite: false,
  });
  const chillerMist = new THREE.Points(mistGeo, mistMat);
  root.add(chillerMist);

  // =========================================================
  // ZONA 3: QUALITY ASSURANCE LAB (Lantai 2 Mezzanine Barat)
  // =========================================================
  const qaGroup = new THREE.Group();
  qaGroup.position.set(-6.4, 3.4, -6.4);
  const labBenchMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.28, metalness: 0.35 });
  const qaBench = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.88, 1.1), labBenchMat);
  qaBench.position.y = 0.44;
  qaBench.castShadow = true;

  const qaTex = createErpMonitorTexture(maxAniso, 'QA STATUS', '#6366f1', [
    'SOP-QA-014: COLD CHAIN VAKSIN 2°C - 8°C',
    'PAPARAN >8°C SELAMA >4 JAM = RUSAK TOTAL',
    'KEWAJIBAN BPOM/CDOB: MUSNAHKAN (NRV RP 0)',
    'STATUS SKU-001 SAAT INI: RELEASED (BELUM UPDATE)',
  ]);
  const qaScreen = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.65, 0.05),
    new THREE.MeshStandardMaterial({
      map: qaTex,
      emissive: 0xffffff,
      emissiveMap: qaTex,
      emissiveIntensity: 0.55,
      roughness: 0.2,
    })
  );
  qaScreen.position.set(-0.4, 1.25, -0.2);

  const scopeBase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.08, 12), chromeMat);
  scopeBase.position.set(0.7, 0.92, 0.1);
  const scopeArm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.38, 10), steelMat);
  scopeArm.position.set(0.7, 1.12, 0.04);
  const scopeLens = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.22, 10), chromeMat);
  scopeLens.position.set(0.7, 1.24, 0.12);
  scopeLens.rotation.x = 0.45;

  const qaRing = createInteractRing(0x6366f1, 0.92);
  const qaBeacon = createFloatingBeacon(0x6366f1, 2.05);
  qaGroup.add(qaBench, qaScreen, scopeBase, scopeArm, scopeLens, qaRing, qaBeacon);
  tagInteractiveTree(qaGroup, 'evidence', 'ev_sop_qa', 'Periksa Terminal Mutu & SOP-QA-014');
  root.add(qaGroup);
  interactives.push({
    kind: 'evidence',
    id: 'ev_sop_qa',
    label: 'Terminal QA & SOP-QA-014 Cold Chain',
    shortTag: 'SOP-QA-014 Lab',
    accentColor: '#6366f1',
    mesh: qaGroup,
    ring: qaRing,
    beacon: qaBeacon,
    worldPos: qaGroup.position.clone(),
    labelAnchor: new THREE.Vector3(-6.4, 5.75, -6.4),
  });

  // =========================================================
  // ZONA 4: ACCOUNTING & FINANCE (Lantai 2 Mezzanine Timur)
  // =========================================================
  const accGroup = new THREE.Group();
  accGroup.position.set(6.4, 3.4, -6.4);
  const accDesk = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.08, 1.2), woodMat);
  accDesk.position.y = 0.78;
  accDesk.castShadow = true;
  const accLegL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.75, 1.0), steelMat);
  accLegL.position.set(-1.25, 0.375, 0);
  const accLegR = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.75, 1.0), steelMat);
  accLegR.position.set(1.25, 0.375, 0);

  const glTex = createErpMonitorTexture(maxAniso, 'GENERAL LEDGER', '#ec4899', [
    'APOTEK SEHAT SENTOSA: HISTORIS RETUR 2020-22 = 8%',
    'RASIO HPP OTC = 70% | PEMULIHAN PENUH',
    'KARTU UTANG PT BIOPHARMA: BELUM ADA TAGIHAN',
    'LIABILITAS RABAT & RETUR: RP 0 (UNADJUSTED)',
  ]);
  const accScreen = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 0.68, 0.05),
    new THREE.MeshStandardMaterial({
      map: glTex,
      emissive: 0xffffff,
      emissiveMap: glTex,
      emissiveIntensity: 0.55,
      roughness: 0.2,
    })
  );
  accScreen.position.set(0.25, 1.18, -0.2);

  const ledgerBook1 = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.08, 0.32),
    new THREE.MeshStandardMaterial({ color: 0xbe185d, roughness: 0.6 })
  );
  ledgerBook1.position.set(-0.75, 0.86, 0.1);
  const ledgerBook2 = new THREE.Mesh(
    new THREE.BoxGeometry(0.4, 0.07, 0.3),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 })
  );
  ledgerBook2.position.set(-0.73, 0.935, 0.12);
  ledgerBook2.rotation.y = 0.14;

  const accRing = createInteractRing(0xec4899, 0.92);
  const accBeacon = createFloatingBeacon(0xec4899, 2.05);
  accGroup.add(accDesk, accLegL, accLegR, accScreen, ledgerBook1, ledgerBook2, accRing, accBeacon);
  tagInteractiveTree(
    accGroup,
    'evidence',
    'ev_return_history',
    'Periksa Data Historis Retur 2020–2023 & Kartu Utang'
  );
  root.add(accGroup);
  interactives.push({
    kind: 'evidence',
    id: 'ev_return_history',
    label: 'Buku Besar, Historis Retur 8% & Kartu Utang',
    shortTag: 'Retur 8% & Kartu AP',
    accentColor: '#ec4899',
    mesh: accGroup,
    ring: accRing,
    beacon: accBeacon,
    worldPos: accGroup.position.clone(),
    labelAnchor: new THREE.Vector3(6.4, 5.75, -6.4),
  });

  // Server Rack / ERP Mainframe in Accounting Wing
  const erpMainframe = new THREE.Group();
  erpMainframe.position.set(10.8, 3.4, -6.6);
  const rackCabinet = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 2.1, 0.9),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.75 })
  );
  rackCabinet.position.y = 1.05;
  rackCabinet.castShadow = true;
  const serverStrip = new THREE.Mesh(
    new THREE.BoxGeometry(0.85, 1.5, 0.06),
    new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.7,
    })
  );
  serverStrip.position.set(0, 1.1, 0.45);
  const erpGlRing = createInteractRing(0x38bdf8, 0.85);
  erpGlRing.position.set(0, 0.028, 0.85);
  erpMainframe.add(rackCabinet, serverStrip, erpGlRing);
  tagInteractiveTree(erpMainframe, 'erp_terminal', 'erp_gl', 'Buka Server PharmaFlow ERP (General Ledger & AP)');
  root.add(erpMainframe);
  interactives.push({
    kind: 'erp_terminal',
    id: 'erp_gl',
    label: 'Server PharmaFlow ERP v4.2 (GL & AP)',
    shortTag: 'Server PharmaFlow',
    accentColor: '#38bdf8',
    mesh: erpMainframe,
    ring: erpGlRing,
    worldPos: new THREE.Vector3(10.8, 3.4, -5.8),
    labelAnchor: new THREE.Vector3(10.8, 5.85, -6.6),
  });

  return {
    root,
    interactives,
    spinningFans,
    chillerMist,
    oceanUniforms,
  };
}
