import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  NPCS,
  ZONES,
  type CleanSkuInspectionId,
  type EvidenceId,
  type NpcId,
  type ZoneId,
} from '../data/auditDataset';
import {
  createAuditorPlayer,
  createCampusEnvironment,
  createNpcCharacter,
  type InteractiveKind,
  type InteractiveTarget,
} from './models';
import { createContactShadowTexture } from './textures';
import { soundEngine } from './sound';

export type LightingMood = 'dusk' | 'day';

export interface HoverInfo {
  kind: InteractiveKind;
  id: string;
  label: string;
}

export interface WorldLabelDescriptor {
  id: string;
  kind: InteractiveKind;
  shortTag: string;
  accentColor: string;
}

export interface WorldCallbacks {
  onSelectNpc: (npcId: NpcId) => void;
  onInspectEvidence: (evidenceId: EvidenceId) => void;
  onInspectCleanSku: (skuId: CleanSkuInspectionId) => void;
  onOpenErpTab: (tab: 'tb' | 'sales') => void;
  onHoverChange: (hover: HoverInfo | null) => void;
  onNearbyChange: (nearby: HoverInfo | null) => void;
  onZoneChange: (zoneId: ZoneId) => void;
  onLabelsReady: (labels: WorldLabelDescriptor[]) => void;
}

// Pre-allocated scratch math objects (zero GC in render loop)
const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _moveDir = new THREE.Vector3();
const _camForward = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _upAxis = new THREE.Vector3(0, 1, 0);
const _skyTarget = new THREE.Color();
const _sunTarget = new THREE.Color();

function detectSoftwareWebGL(): boolean {
  const gl = document.createElement('canvas').getContext('webgl2');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

export class AuditWorld {
  private container: HTMLElement;
  private callbacks: WorldCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private clock = new THREE.Clock();

  private frameId = 0;
  private disposed = false;

  private hemiLight: THREE.HemisphereLight;
  private sunKey: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private lightingMood: LightingMood = 'dusk';

  private player: ReturnType<typeof createAuditorPlayer>;
  private playerPos = new THREE.Vector3(0, 0, 7.5);
  private playerFacing = Math.PI;
  private walkTime = 0;

  private keysHeld: Record<string, boolean> = {};
  private pointerDownPos = { x: 0, y: 0 };
  private mouseNdc = new THREE.Vector2();
  private raycaster = new THREE.Raycaster();
  private lastHoverCheck = 0;
  private currentHover: HoverInfo | null = null;
  private currentNearby: HoverInfo | null = null;

  private interactives: InteractiveTarget[] = [];
  private spinningFans: THREE.Object3D[];
  private chillerMist: THREE.Points;
  private oceanUniforms: { uTime: { value: number } };
  private npcAnimated: { id: NpcId; head: THREE.Object3D; phase: number }[] = [];

  private titleScreenMode = true;
  private showLabels = true;
  private labelElements = new Map<string, HTMLElement>();

  private activeZone: ZoneId = 'campus';
  private cameraGoalPos: THREE.Vector3 | null = null;
  private cameraGoalTarget: THREE.Vector3 | null = null;
  private collectedIds = new Set<string>();

  constructor(container: HTMLElement, callbacks: WorldCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const skyColor = new THREE.Color(0x0c192c);
    this.scene.background = skyColor;
    this.scene.fog = new THREE.FogExp2(0x0c192c, 0.0105);

    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    this.camera = new THREE.PerspectiveCamera(
      46,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.2,
      260
    );
    this.camera.position.set(24, 17, 26);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.07;
    this.controls.maxPolarAngle = Math.PI * 0.46;
    this.controls.minDistance = 5;
    this.controls.maxDistance = 46;
    this.controls.target.set(0.5, 1.5, 0);
    this.controls.addEventListener('start', () => {
      this.cameraGoalPos = null;
      this.cameraGoalTarget = null;
    });

    // Balanced Studio Rig (<= 3 shadow casters: 1 directional key light)
    this.hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x1e293b, 0.9);
    this.scene.add(this.hemiLight);

    this.sunKey = new THREE.DirectionalLight(0xfff1d6, 2.25);
    this.sunKey.position.set(20, 30, 18);
    this.sunKey.castShadow = true;
    this.sunKey.shadow.mapSize.set(2048, 2048);
    this.sunKey.shadow.camera.near = 2;
    this.sunKey.shadow.camera.far = 78;
    const d = 23;
    this.sunKey.shadow.camera.left = -d;
    this.sunKey.shadow.camera.right = d;
    this.sunKey.shadow.camera.top = d;
    this.sunKey.shadow.camera.bottom = -d;
    this.sunKey.shadow.bias = -0.0005;
    this.sunKey.shadow.normalBias = 0.02;
    this.scene.add(this.sunKey);

    this.rimLight = new THREE.DirectionalLight(0x38bdf8, 0.72);
    this.rimLight.position.set(-18, 13, -18);
    this.scene.add(this.rimLight);

    // Build Campus & Interactive Objects
    const shadowTex = createContactShadowTexture();
    const campus = createCampusEnvironment(this.renderer, this.isSoftwareGl, shadowTex);
    this.scene.add(campus.root);
    this.interactives.push(...campus.interactives);
    this.spinningFans = campus.spinningFans;
    this.chillerMist = campus.chillerMist;
    this.oceanUniforms = campus.oceanUniforms;

    // Build NPCs
    for (const npc of NPCS) {
      const built = createNpcCharacter(npc, shadowTex);
      this.scene.add(built.group);
      this.npcAnimated.push({
        id: npc.id,
        head: built.head,
        phase: Math.random() * Math.PI * 2,
      });
      this.interactives.push({
        kind: 'npc',
        id: npc.id,
        label: `Wawancara ${npc.name} (${npc.role})`,
        shortTag: `${npc.name.split(' ')[0]} · ${npc.role.split(' ')[0]}`,
        accentColor: npc.badgeColor,
        mesh: built.group,
        ring: built.ring,
        beacon: built.beacon,
        worldPos: built.group.position.clone(),
        labelAnchor: new THREE.Vector3(npc.position[0], npc.position[1] + 2.55, npc.position[2]),
      });
    }

    // Emit label descriptors to React overlay container
    this.callbacks.onLabelsReady(
      this.interactives.map((item) => ({
        id: item.id,
        kind: item.kind,
        shortTag: item.shortTag,
        accentColor: item.accentColor,
      }))
    );

    // Build Player Auditor
    this.player = createAuditorPlayer(shadowTex);
    this.player.group.position.copy(this.playerPos);
    this.player.group.rotation.y = this.playerFacing;
    this.scene.add(this.player.group);

    this.raycaster.layers.set(1);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.startLoop();
  }

  public registerLabelElement(id: string, el: HTMLElement | null) {
    if (el) {
      this.labelElements.set(id, el);
    } else {
      this.labelElements.delete(id);
    }
  }

  public setShowLabels(show: boolean) {
    this.showLabels = show;
    if (!show) {
      this.labelElements.forEach((el) => {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
      });
    }
  }

  public setLightingMood(mood: LightingMood) {
    this.lightingMood = mood;
  }

  public setTitleScreenMode(active: boolean) {
    this.titleScreenMode = active;
    if (!active) {
      this.focusZone('campus');
    }
  }

  public triggerInteractiveById(id: string) {
    const item = this.interactives.find((i) => i.id === id);
    if (!item) return;
    this.activateInteractive(item.kind, item.id);
  }

  public markObjectInspected(id: string) {
    this.collectedIds.add(id);
    const target = this.interactives.find((i) => i.id === id);
    if (target) {
      (target.ring.material as THREE.MeshBasicMaterial).color.setHex(0x22c55e);
      (target.ring.material as THREE.MeshBasicMaterial).opacity = 0.78;
      if (target.beacon && target.kind !== 'npc') {
        target.beacon.visible = false;
      }
    }
  }

  public focusZone(zoneId: ZoneId) {
    const zone = ZONES.find((z) => z.id === zoneId);
    if (!zone) return;

    this.activeZone = zoneId;
    this.callbacks.onZoneChange(zoneId);

    this.cameraGoalPos = new THREE.Vector3(...zone.cameraPos);
    this.cameraGoalTarget = new THREE.Vector3(...zone.cameraTarget);

    if (zoneId !== 'campus') {
      this.playerPos.set(...zone.playerSpawn);
      this.player.group.position.copy(this.playerPos);
    }
  }

  private activateInteractive(kind: InteractiveKind, id: string) {
    soundEngine.playUiClick();
    if (kind === 'npc') {
      this.callbacks.onSelectNpc(id as NpcId);
    } else if (kind === 'evidence') {
      this.callbacks.onInspectEvidence(id as EvidenceId);
    } else if (kind === 'clean_sku') {
      this.callbacks.onInspectCleanSku(id as CleanSkuInspectionId);
    } else if (kind === 'erp_terminal') {
      this.callbacks.onOpenErpTab(id === 'erp_sales' ? 'sales' : 'tb');
    }
  }

  private bindEvents() {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);

    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    dom.addEventListener('pointermove', this.onPointerMove);
    dom.addEventListener('pointerup', this.onPointerUp);
  }

  private onResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth;
    const h = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
  };

  private onKeyDown = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    this.keysHeld[e.code] = true;

    if (!this.titleScreenMode && (e.code === 'Space' || e.code === 'KeyF') && this.currentNearby) {
      e.preventDefault();
      this.activateInteractive(this.currentNearby.kind, this.currentNearby.id);
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keysHeld[e.code] = false;
  };

  private onWindowBlur = () => {
    this.keysHeld = {};
  };

  private onPointerDown = (e: PointerEvent) => {
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  private onPointerMove = (e: PointerEvent) => {
    if (this.titleScreenMode) return;
    const now = performance.now();
    if (now - this.lastHoverCheck < 50) return;
    this.lastHoverCheck = now;

    const hit = this.pickInteractive(e);
    if (hit?.id !== this.currentHover?.id) {
      this.currentHover = hit;
      this.renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
      this.callbacks.onHoverChange(hit);
    }
  };

  private onPointerUp = (e: PointerEvent) => {
    if (this.titleScreenMode) return;
    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    if (Math.hypot(dx, dy) > 6) return;

    const hit = this.pickInteractive(e);
    if (!hit) return;
    this.activateInteractive(hit.kind, hit.id);
  };

  private pickInteractive(e: PointerEvent): HoverInfo | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.mouseNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouseNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.mouseNdc, this.camera);
    const meshes = this.interactives.map((i) => i.mesh);
    const intersects = this.raycaster.intersectObjects(meshes, true);
    if (intersects.length === 0) return null;

    const obj = intersects[0].object;
    const kind = obj.userData.interactKind as InteractiveKind | undefined;
    const id = obj.userData.interactId as string | undefined;
    const label = obj.userData.interactLabel as string | undefined;
    if (!kind || !id || !label) return null;
    return { kind, id, label };
  }

  private getFloorHeightAt(x: number, z: number): number {
    if (Math.abs(x) <= 1.35 && z <= 0.5 && z >= -3.1) {
      const t = THREE.MathUtils.clamp((0.5 - z) / 3.6, 0, 1);
      return t * 3.4;
    }
    if (z < -3.05 && this.playerPos.y > 1.7) {
      return 3.4;
    }
    return 0;
  }

  private detectZoneFromPosition(x: number, y: number, z: number): ZoneId {
    if (y > 2.2) {
      return x < 0 ? 'qa' : 'accounting';
    }
    if (x < -3.2 && z < 5.5) return 'sales';
    if (x > 1.2 && z < 7.8) return 'warehouse';
    return 'campus';
  }

  private updateProjectedLabels() {
    if (this.titleScreenMode || !this.showLabels) {
      this.labelElements.forEach((el) => {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
      });
      return;
    }

    const w = this.container.clientWidth;
    const h = this.container.clientHeight;

    for (const item of this.interactives) {
      const el = this.labelElements.get(item.id);
      if (!el) continue;

      _projVec.copy(item.labelAnchor);
      _projVec.project(this.camera);

      const inFront = _projVec.z < 1 && _projVec.z > -1;
      const sx = ((_projVec.x + 1) * 0.5) * w;
      const sy = ((-_projVec.y + 1) * 0.5) * h;
      const inBounds = sx > 30 && sx < w - 30 && sy > 55 && sy < h - 95;

      if (inFront && inBounds) {
        el.style.opacity = '1';
        el.style.pointerEvents = 'auto';
        el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
      } else {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
      }
    }
  }

  private updateSimulation(dt: number, elapsed: number) {
    // Smooth lighting mood transition
    const isDay = this.lightingMood === 'day';
    _skyTarget.setHex(isDay ? 0x6ea8d8 : 0x0c192c);
    (this.scene.background as THREE.Color).lerp(_skyTarget, 1 - Math.exp(-3.5 * dt));
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.copy(this.scene.background as THREE.Color);
      this.scene.fog.density = THREE.MathUtils.damp(this.scene.fog.density, isDay ? 0.0068 : 0.0105, 4, dt);
    }
    _sunTarget.setHex(isDay ? 0xfff8e7 : 0xfff1d6);
    this.sunKey.color.lerp(_sunTarget, 1 - Math.exp(-3.5 * dt));
    this.sunKey.intensity = THREE.MathUtils.damp(this.sunKey.intensity, isDay ? 2.7 : 2.15, 4, dt);
    this.hemiLight.intensity = THREE.MathUtils.damp(this.hemiLight.intensity, isDay ? 1.2 : 0.85, 4, dt);

    // Spin condenser fans
    for (const fan of this.spinningFans) {
      fan.rotation.x += dt * 7.5;
    }

    // Gentle drift of cold mist outside Chiller A
    const mistAttr = this.chillerMist.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < mistAttr.count; i++) {
      let y = mistAttr.getY(i) - dt * 0.22;
      if (y < 0.15) y = 1.85;
      mistAttr.setY(i, y);
    }
    mistAttr.needsUpdate = true;

    this.oceanUniforms.uTime.value = elapsed;

    for (const npc of this.npcAnimated) {
      npc.head.rotation.y = Math.sin(elapsed * 0.9 + npc.phase) * 0.16;
    }

    // Animate 3D floating beacons & hover rings
    for (const item of this.interactives) {
      item.ring.scale.setScalar(this.currentHover?.id === item.id ? 1.18 : 1.0);
      if (item.beacon && item.beacon.visible) {
        const baseY = (item.beacon.userData.baseY as number) || 2.0;
        item.beacon.position.y = baseY + Math.sin(elapsed * 2.6 + item.worldPos.x) * 0.1;
        item.beacon.rotation.y += dt * 1.4;
      }
    }

    if (this.titleScreenMode) {
      const angle = elapsed * 0.13;
      const radius = 29;
      this.camera.position.set(Math.sin(angle) * radius, 16.5, Math.cos(angle) * radius);
      this.controls.target.set(0.5, 1.8, -0.5);
      this.controls.update();
      return;
    }

    if (this.cameraGoalPos && this.cameraGoalTarget) {
      const alpha = 1 - Math.exp(-5.5 * dt);
      this.camera.position.lerp(this.cameraGoalPos, alpha);
      this.controls.target.lerp(this.cameraGoalTarget, alpha);
      if (this.camera.position.distanceTo(this.cameraGoalPos) < 0.08) {
        this.cameraGoalPos = null;
        this.cameraGoalTarget = null;
      }
    }

    // WASD / Arrow movement
    const forward =
      (this.keysHeld['KeyW'] || this.keysHeld['ArrowUp'] ? 1 : 0) -
      (this.keysHeld['KeyS'] || this.keysHeld['ArrowDown'] ? 1 : 0);
    const strafe =
      (this.keysHeld['KeyD'] || this.keysHeld['ArrowRight'] ? 1 : 0) -
      (this.keysHeld['KeyA'] || this.keysHeld['ArrowLeft'] ? 1 : 0);

    if (forward !== 0 || strafe !== 0) {
      this.camera.getWorldDirection(_camForward);
      _camForward.y = 0;
      _camForward.normalize();
      _camRight.crossVectors(_camForward, _upAxis).normalize();

      _moveDir.set(0, 0, 0);
      _moveDir.addScaledVector(_camForward, forward);
      _moveDir.addScaledVector(_camRight, strafe);
      if (_moveDir.lengthSq() > 0) _moveDir.normalize();

      const speed = this.keysHeld['ShiftLeft'] ? 7.4 : 5.0;
      const nextX = THREE.MathUtils.clamp(this.playerPos.x + _moveDir.x * speed * dt, -11.6, 12.8);
      const nextZ = THREE.MathUtils.clamp(this.playerPos.z + _moveDir.z * speed * dt, -7.2, 8.4);

      let allowMove = true;
      if (this.playerPos.y > 2.2 && nextZ > -3.05 && Math.abs(nextX) > 1.35) {
        allowMove = false;
      }
      if (
        this.playerPos.y < 1.5 &&
        ((this.playerPos.x < 1.2 && nextX >= 1.0 && nextZ < 0.8) ||
          (this.playerPos.x > 1.2 && nextX <= 1.4 && nextZ < 0.8))
      ) {
        allowMove = false;
      }

      if (allowMove) {
        this.playerPos.x = nextX;
        this.playerPos.z = nextZ;
        const targetY = this.getFloorHeightAt(nextX, nextZ);
        this.playerPos.y = THREE.MathUtils.damp(this.playerPos.y, targetY, 14, dt);

        const targetYaw = Math.atan2(_moveDir.x, _moveDir.z);
        let diff = targetYaw - this.playerFacing;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.playerFacing += diff * (1 - Math.exp(-12 * dt));

        _vec3A.copy(this.playerPos).add(_vec3B.set(0, 1.3, 0));
        this.controls.target.lerp(_vec3A, 1 - Math.exp(-6 * dt));
        this.cameraGoalPos = null;
        this.cameraGoalTarget = null;

        this.walkTime += dt * 11;
        this.player.leftLeg.rotation.x = Math.sin(this.walkTime) * 0.55;
        this.player.rightLeg.rotation.x = -Math.sin(this.walkTime) * 0.55;
        this.player.rightArm.rotation.x = Math.sin(this.walkTime) * 0.35;
        soundEngine.playFootstep();

        const detected = this.detectZoneFromPosition(this.playerPos.x, this.playerPos.y, this.playerPos.z);
        if (detected !== this.activeZone) {
          this.activeZone = detected;
          this.callbacks.onZoneChange(detected);
        }
      }
    } else {
      this.player.leftLeg.rotation.x = THREE.MathUtils.damp(this.player.leftLeg.rotation.x, 0, 10, dt);
      this.player.rightLeg.rotation.x = THREE.MathUtils.damp(this.player.rightLeg.rotation.x, 0, 10, dt);
      this.player.rightArm.rotation.x = THREE.MathUtils.damp(this.player.rightArm.rotation.x, 0, 10, dt);
    }

    this.player.group.position.copy(this.playerPos);
    this.player.group.rotation.y = this.playerFacing;

    // Proximity detection for Space / F quick interaction
    let closest: InteractiveTarget | null = null;
    let closestDist = 3.1;
    for (const item of this.interactives) {
      const dist = this.playerPos.distanceTo(item.worldPos);
      if (dist < closestDist) {
        closestDist = dist;
        closest = item;
      }
    }
    const nextNearby: HoverInfo | null = closest
      ? { kind: closest.kind, id: closest.id, label: closest.label }
      : null;
    if (nextNearby?.id !== this.currentNearby?.id) {
      this.currentNearby = nextNearby;
      this.callbacks.onNearbyChange(nextNearby);
    }

    this.controls.update();
    this.updateProjectedLabels();
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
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

  private startLoop() {
    const tick = () => {
      if (this.disposed) return;
      const rawDt = this.clock.getDelta();
      const dt = Math.min(rawDt, 0.05);
      const elapsed = this.clock.elapsedTime;

      this.updateSimulation(dt, elapsed);
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.afterDraw(tick);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('pointermove', this.onPointerMove);
    dom.removeEventListener('pointerup', this.onPointerUp);

    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material?.dispose();
        }
      }
    });

    this.controls.dispose();
    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
