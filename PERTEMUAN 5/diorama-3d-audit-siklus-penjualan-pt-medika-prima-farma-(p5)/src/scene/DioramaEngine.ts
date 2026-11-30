import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  AUDIT_HOTSPOTS,
  CAMERA_PRESETS,
  CameraPresetId,
  FlowMode,
  ZONES,
} from '../data/auditData';
import { synthAudio } from '../audio/synthAudio';
import { buildFacilityDiorama, BuiltFacility, FlowBead, resolveCircleAABB } from './models';

export interface ProjectedPin {
  id: string;
  x: number;
  y: number;
  visible: boolean;
}

export interface PlayerSnapshot {
  x: number;
  z: number;
  yaw: number;
  zoneName: string;
  nearbyHotspotId: string | null;
  gamepadConnected: boolean;
}

export interface DioramaCallbacks {
  onSelectHotspot: (hotspotId: string) => void;
  onInspectProximity: (hotspotId: string) => void;
  onPinsProjected: (pins: ProjectedPin[]) => void;
  onPlayerSnapshot: (snap: PlayerSnapshot) => void;
  onWebglContextLost: (lost: boolean) => void;
}

const PLAYER_RADIUS = 0.4;

// Pre-allocated scratch math helpers (zero GC inside render loop)
const _vProj = new THREE.Vector3();
const _vGoal = new THREE.Vector3();
const _vOffset = new THREE.Vector3();
const _vForward = new THREE.Vector3();
const _vRight = new THREE.Vector3();
const _vUp = new THREE.Vector3(0, 1, 0);
const _vNext = new THREE.Vector3();
const _vLook = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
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

export class DioramaEngine {
  private container: HTMLElement;
  private callbacks: DioramaCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private facility: BuiltFacility;
  private envTexture: THREE.Texture;

  private frameId = 0;
  private disposed = false;
  private lastFrameMs = 0;
  private clockTime = 0;
  private animPaused = false;
  private titleAttractMode = true;
  private followPlayerCam = false;
  private modalOpen = false;
  private isReducedMotion = false;

  // Player kinematics
  private playerX = 4.4;
  private playerY = 0;
  private playerZ = 5.55;
  private playerYaw = Math.PI;
  private playerVelY = 0;
  private playerOnGround = true;
  private walkPhase = 0;
  private lastProxId: string | null = null;
  private compassTarget: { x: number; z: number } | null = null;

  // Input state
  private heldKeys: Record<string, boolean> = {};
  private joyX = 0;
  private joyY = 0;
  private prevGamepadInspect = false;
  private prevGamepadJump = false;
  private prevGamepadCam = false;

  // Camera spherical orbit with smooth damping
  private orbitTarget = new THREE.Vector3(0, 0.8, 0);
  private desiredTarget = new THREE.Vector3(0, 0.8, 0);
  private orbitSpherical = new THREE.Spherical(34, 0.94, Math.PI / 4);
  private desiredSpherical = new THREE.Spherical(34, 0.94, Math.PI / 4);
  private dragging = false;
  private panning = false;
  private pointerMoved = false;
  private downX = 0;
  private downY = 0;
  private prevX = 0;
  private prevY = 0;

  // Raycast & highlight management
  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();
  private lastHoverCheckMs = 0;
  private hoveredHotspotId: string | null = null;
  private selectedHotspotId: string | null = 'trx103';
  private materialCache = new WeakMap<THREE.Mesh, THREE.Material | THREE.Material[]>();
  private activeHighlightOverlays: THREE.LineSegments[] = [];

  // Snapshot throttle
  private lastSnapshotMs = 0;
  private resizeObserver: ResizeObserver | null = null;

  // Bound listeners for clean unmount
  private onKeyDownBound: (e: KeyboardEvent) => void;
  private onKeyUpBound: (e: KeyboardEvent) => void;
  private onBlurBound: () => void;
  private onPointerDownBound: (e: PointerEvent) => void;
  private onPointerMoveBound: (e: PointerEvent) => void;
  private onPointerUpBound: (e: PointerEvent) => void;
  private onWheelBound: (e: WheelEvent) => void;
  private onContextMenuBound: (e: MouseEvent) => void;
  private onContextLostBound: (e: Event) => void;
  private onContextRestoredBound: () => void;

  constructor(container: HTMLElement, callbacks: DioramaCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();
    this.isReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0e151a);
    this.scene.fog = new THREE.FogExp2(0x0e151a, 0.0115);

    const w = Math.max(1, container.clientWidth || window.innerWidth);
    const h = Math.max(1, container.clientHeight || window.innerHeight);

    this.camera = new THREE.PerspectiveCamera(26, w / h, 0.5, 220);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h, false);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = this.renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.touchAction = 'none';
    canvas.style.cursor = 'grab';
    container.appendChild(canvas);

    // Studio IBL via RoomEnvironment + PMREMGenerator
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envTexture;
    pmrem.dispose();

    // Three-point studio architectural lighting (Warm Key + Cool Hemi Fill + Cool Rim)
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x16222c, 0.85);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff5e0, 1.85);
    keyLight.position.set(18, 28, 16);
    keyLight.castShadow = !this.isSoftwareGl;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.left = -16;
    keyLight.shadow.camera.right = 16;
    keyLight.shadow.camera.top = 14;
    keyLight.shadow.camera.bottom = -14;
    keyLight.shadow.camera.near = 4;
    keyLight.shadow.camera.far = 75;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.65);
    rimLight.position.set(-18, 13, -15);
    this.scene.add(rimLight);

    // Build entire 3D facility diorama
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.facility = buildFacilityDiorama(maxAniso, this.isSoftwareGl);
    this.scene.add(this.facility.root);

    // Set hero camera immediately
    this.setCameraPreset('hero', true);
    this.applySelectionHighlight();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Bind events
    this.onKeyDownBound = this.handleKeyDown.bind(this);
    this.onKeyUpBound = this.handleKeyUp.bind(this);
    this.onBlurBound = this.handleBlur.bind(this);
    this.onPointerDownBound = this.handlePointerDown.bind(this);
    this.onPointerMoveBound = this.handlePointerMove.bind(this);
    this.onPointerUpBound = this.handlePointerUp.bind(this);
    this.onWheelBound = this.handleWheel.bind(this);
    this.onContextMenuBound = (e: MouseEvent) => e.preventDefault();
    this.onContextLostBound = (e: Event) => {
      e.preventDefault();
      this.callbacks.onWebglContextLost(true);
    };
    this.onContextRestoredBound = () => {
      this.callbacks.onWebglContextLost(false);
    };

    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('keyup', this.onKeyUpBound);
    window.addEventListener('blur', this.onBlurBound);
    canvas.addEventListener('pointerdown', this.onPointerDownBound);
    window.addEventListener('pointermove', this.onPointerMoveBound);
    window.addEventListener('pointerup', this.onPointerUpBound);
    canvas.addEventListener('wheel', this.onWheelBound, { passive: false });
    canvas.addEventListener('contextmenu', this.onContextMenuBound);
    canvas.addEventListener('webglcontextlost', this.onContextLostBound);
    canvas.addEventListener('webglcontextrestored', this.onContextRestoredBound);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    this.lastFrameMs = performance.now();
    this.scheduleNextFrame();
  }

  public setTitleAttractMode(active: boolean): void {
    this.titleAttractMode = active;
    if (!active) {
      this.setCameraPreset('hero', false);
    }
  }

  public setModalOpen(open: boolean): void {
    this.modalOpen = open;
    if (open) {
      this.heldKeys = {};
      this.joyX = 0;
      this.joyY = 0;
    }
  }

  public setAnimPaused(paused: boolean): void {
    this.animPaused = paused;
  }

  public setFollowPlayerCam(follow: boolean): void {
    this.followPlayerCam = follow;
  }

  public setFlowMode(mode: FlowMode): void {
    const { accountingGroup, auditGroup } = this.facility.flowSystem;
    accountingGroup.visible = mode === 'accounting' || mode === 'both';
    auditGroup.visible = mode === 'audit' || mode === 'both';
  }

  public setSelectedHotspot(hotspotId: string | null): void {
    this.selectedHotspotId = hotspotId;
    this.applySelectionHighlight();
  }

  public setCameraPreset(presetId: CameraPresetId, immediate = false): void {
    this.followPlayerCam = false;
    const p = CAMERA_PRESETS[presetId] || CAMERA_PRESETS.hero;
    _vGoal.set(p.pos[0], p.pos[1], p.pos[2]);
    this.desiredTarget.set(p.target[0], p.target[1], p.target[2]);
    _vOffset.copy(_vGoal).sub(this.desiredTarget);
    this.desiredSpherical.setFromVector3(_vOffset);
    if (immediate || this.isReducedMotion) {
      this.orbitTarget.copy(this.desiredTarget);
      this.orbitSpherical.copy(this.desiredSpherical);
      this.syncCameraFromOrbit();
    }
  }

  public setCompassTarget(target: { x: number; z: number } | null): void {
    this.compassTarget = target;
    if (!target) {
      this.facility.compassLine.visible = false;
    }
  }

  public setTouchJoystick(x: number, y: number): void {
    this.joyX = x;
    this.joyY = y;
  }

  public triggerJump(): void {
    if (this.modalOpen || this.titleAttractMode) return;
    if (this.playerOnGround) {
      this.playerVelY = 7.4;
      this.playerOnGround = false;
      synthAudio.jump();
    }
  }

  public updateAuditVisuals(
    solvedCases: Record<string, boolean>,
    appliedAjes: Record<string, boolean>,
    ajeSolvedCount: number
  ): void {
    const solvedCount = Object.keys(solvedCases).filter((k) => solvedCases[k]).length;
    this.facility.whiteboard.update(appliedAjes, solvedCount);

    for (const b of this.facility.beacons) {
      const done = b.id === 'aje_board' ? ajeSolvedCount >= 4 : Boolean(solvedCases[b.id]);
      const col = done ? 0x34d399 : b.baseColor;
      (b.ring.material as THREE.MeshBasicMaterial).color.setHex(col);
      const oMat = b.octa.material as THREE.MeshStandardMaterial;
      oMat.color.setHex(col);
      oMat.emissive.setHex(col);
    }
  }

  public resetPlayerPosition(): void {
    this.playerX = 4.4;
    this.playerY = 0;
    this.playerZ = 5.55;
    this.playerYaw = Math.PI;
    this.compassTarget = null;
    this.facility.compassLine.visible = false;
  }

  private handleResize(): void {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  private handleBlur(): void {
    this.heldKeys = {};
    this.dragging = false;
  }

  private handleKeyDown(e: KeyboardEvent): void {
    // Ignore typing inside input/select fields
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    this.heldKeys[e.code] = true;
    if (this.modalOpen || this.titleAttractMode) return;

    if (e.code === 'Space') {
      e.preventDefault();
      this.triggerJump();
    } else if (e.code === 'KeyE' || e.code === 'Enter') {
      if (this.lastProxId) {
        e.preventDefault();
        this.callbacks.onInspectProximity(this.lastProxId);
      }
    } else if (e.code === 'KeyR') {
      this.setCameraPreset('hero', false);
    }
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.heldKeys[e.code] = false;
  }

  private getHitHotspot(clientX: number, clientY: number): string | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);

    const targets: THREE.Object3D[] = [];
    for (const entry of this.facility.clickableGroups) {
      for (const m of entry.meshes) targets.push(m);
    }
    const hits = this.raycaster.intersectObjects(targets, false);
    if (hits.length > 0) {
      const id = hits[0].object.userData.hotspotId as string | undefined;
      return id ?? null;
    }
    return null;
  }

  private handlePointerDown(e: PointerEvent): void {
    if (this.modalOpen || this.titleAttractMode) return;
    this.dragging = true;
    this.panning = e.button === 2 || e.shiftKey;
    this.pointerMoved = false;
    this.downX = e.clientX;
    this.downY = e.clientY;
    this.prevX = e.clientX;
    this.prevY = e.clientY;
    this.renderer.domElement.style.cursor = 'grabbing';
  }

  private handlePointerMove(e: PointerEvent): void {
    if (this.modalOpen || this.titleAttractMode) return;
    if (this.dragging) {
      const dx = e.clientX - this.prevX;
      const dy = e.clientY - this.prevY;
      if (Math.hypot(e.clientX - this.downX, e.clientY - this.downY) > 5) {
        this.pointerMoved = true;
      }
      if (this.panning) {
        const panScale = this.desiredSpherical.radius * 0.0014;
        _vForward.subVectors(this.orbitTarget, this.camera.position).setY(0).normalize();
        _vRight.crossVectors(_vForward, _vUp).normalize();
        this.desiredTarget.addScaledVector(_vRight, -dx * panScale);
        this.desiredTarget.addScaledVector(_vForward, dy * panScale);
        this.desiredTarget.x = THREE.MathUtils.clamp(this.desiredTarget.x, -10, 10);
        this.desiredTarget.z = THREE.MathUtils.clamp(this.desiredTarget.z, -7.5, 7.5);
      } else {
        this.desiredSpherical.theta -= dx * 0.0062;
        this.desiredSpherical.phi = THREE.MathUtils.clamp(
          this.desiredSpherical.phi - dy * 0.0052,
          0.32,
          1.38
        );
      }
      this.prevX = e.clientX;
      this.prevY = e.clientY;
    } else {
      const now = performance.now();
      if (now - this.lastHoverCheckMs < 55) return;
      this.lastHoverCheckMs = now;
      const hit = this.getHitHotspot(e.clientX, e.clientY);
      if (hit !== this.hoveredHotspotId) {
        this.hoveredHotspotId = hit;
        this.renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
        this.applySelectionHighlight();
      }
    }
  }

  private handlePointerUp(e: PointerEvent): void {
    if (!this.dragging) return;
    this.dragging = false;
    this.renderer.domElement.style.cursor = this.hoveredHotspotId ? 'pointer' : 'grab';
    if (!this.pointerMoved && e.button === 0 && !this.modalOpen && !this.titleAttractMode) {
      const hit = this.getHitHotspot(e.clientX, e.clientY);
      if (hit) {
        this.selectedHotspotId = hit;
        this.applySelectionHighlight();
        this.callbacks.onSelectHotspot(hit);
      }
    }
  }

  private handleWheel(e: WheelEvent): void {
    if (this.modalOpen || this.titleAttractMode) return;
    e.preventDefault();
    this.desiredSpherical.radius = THREE.MathUtils.clamp(
      this.desiredSpherical.radius + e.deltaY * 0.02,
      11.5,
      50
    );
  }

  private applySelectionHighlight(): void {
    while (this.activeHighlightOverlays.length > 0) {
      const ov = this.activeHighlightOverlays.pop()!;
      if (ov.parent) ov.parent.remove(ov);
      ov.geometry.dispose();
      (ov.material as THREE.Material).dispose();
    }

    for (const entry of this.facility.clickableGroups) {
      const isSel = entry.hotspotId === this.selectedHotspotId;
      const isHov = entry.hotspotId === this.hoveredHotspotId;

      for (const mesh of entry.meshes) {
        if (!this.materialCache.has(mesh)) {
          this.materialCache.set(mesh, mesh.material);
        }
        const origMat = this.materialCache.get(mesh)!;
        if (mesh.userData.ownedHighlightMat) {
          (mesh.userData.ownedHighlightMat as THREE.Material).dispose();
          mesh.userData.ownedHighlightMat = null;
        }
        mesh.material = origMat;

        if ((isSel || isHov) && !Array.isArray(origMat) && origMat instanceof THREE.MeshStandardMaterial) {
          const cloned = origMat.clone();
          cloned.emissive = new THREE.Color(isSel ? 0x38bdf8 : 0xf59e0b);
          cloned.emissiveIntensity = Math.max(cloned.emissiveIntensity, isSel ? 0.24 : 0.16);
          mesh.userData.ownedHighlightMat = cloned;
          mesh.material = cloned;

          if (isSel) {
            const eg = new THREE.EdgesGeometry(mesh.geometry, 32);
            const em = new THREE.LineBasicMaterial({
              color: 0x38bdf8,
              transparent: true,
              opacity: 0.85,
              depthWrite: false,
            });
            const overlay = new THREE.LineSegments(eg, em);
            overlay.raycast = () => {};
            mesh.add(overlay);
            this.activeHighlightOverlays.push(overlay);
          }
        }
      }
    }
  }

  private syncCameraFromOrbit(): void {
    _vOffset.setFromSpherical(this.orbitSpherical);
    this.camera.position.copy(this.orbitTarget).add(_vOffset);
    this.camera.lookAt(this.orbitTarget);
  }

  private pollGamepad(): { gx: number; gz: number; connected: boolean } {
    let gx = 0;
    let gz = 0;
    let connected = false;
    if (typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function') {
      const pads = navigator.getGamepads();
      for (let i = 0; i < pads.length; i++) {
        const pad = pads[i];
        if (!pad) continue;
        connected = true;
        const ax0 = Math.abs(pad.axes[0] || 0) > 0.18 ? pad.axes[0] : 0;
        const ax1 = Math.abs(pad.axes[1] || 0) > 0.18 ? pad.axes[1] : 0;
        gx += ax0;
        gz += ax1;
        if (pad.buttons[14]?.pressed) gx -= 1;
        if (pad.buttons[15]?.pressed) gx += 1;
        if (pad.buttons[12]?.pressed) gz -= 1;
        if (pad.buttons[13]?.pressed) gz += 1;

        const inspectBtn = Boolean(pad.buttons[0]?.pressed);
        if (inspectBtn && !this.prevGamepadInspect && !this.modalOpen && !this.titleAttractMode && this.lastProxId) {
          this.callbacks.onInspectProximity(this.lastProxId);
        }
        this.prevGamepadInspect = inspectBtn;

        const jumpBtn = Boolean(pad.buttons[1]?.pressed);
        if (jumpBtn && !this.prevGamepadJump && !this.modalOpen && !this.titleAttractMode) {
          this.triggerJump();
        }
        this.prevGamepadJump = jumpBtn;

        const camBtn = Boolean(pad.buttons[3]?.pressed);
        if (camBtn && !this.prevGamepadCam && !this.modalOpen && !this.titleAttractMode) {
          this.followPlayerCam = !this.followPlayerCam;
        }
        this.prevGamepadCam = camBtn;
        break;
      }
    }
    return { gx, gz, connected };
  }

  private updateFlowBeads(list: FlowBead[], t: number): void {
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      const u = (b.offset + t * b.speed) % 1;
      b.curve.getPointAt(u, _vGoal);
      b.curve.getPointAt((u + 0.015) % 1, _vNext);
      b.mesh.position.copy(_vGoal);
      b.mesh.lookAt(_vNext);
    }
  }

  private stepSimulation(dt: number, nowMs: number): void {
    if (!this.animPaused && !this.isReducedMotion) {
      this.clockTime += dt;
    }
    const t = this.clockTime;

    // 1. Animate ambient staff characters
    const { sales, warehouse, driver, cashier } = this.facility.staffActors;
    sales.armL.rotation.x = -0.68 + Math.sin(t * 6.2) * 0.12;
    sales.armR.rotation.x = -0.68 + Math.cos(t * 6.2) * 0.12;
    sales.head.rotation.y = Math.sin(t * 1.2) * 0.15;

    warehouse.armR.rotation.x = -0.62 + Math.sin(t * 2.1) * 0.07;
    warehouse.head.rotation.x = 0.12 + Math.sin(t * 1.7) * 0.05;
    warehouse.torso.rotation.y = Math.sin(t * 0.85) * 0.16;

    driver.armL.rotation.x = Math.sin(t * 2.3) * 0.15;
    driver.torso.rotation.z = Math.sin(t * 1.4) * 0.035;

    cashier.armL.rotation.x = -0.45 + Math.sin(t * 4.4) * 0.14;
    cashier.armR.rotation.x = -0.45 - Math.sin(t * 4.4) * 0.14;
    cashier.head.rotation.y = Math.sin(t * 1.35) * 0.2;

    // 2. Animate interactive beacons
    for (let i = 0; i < this.facility.beacons.length; i++) {
      const b = this.facility.beacons[i];
      b.octa.rotation.y = t * 1.6 + i;
      b.octa.position.y = AUDIT_HOTSPOTS[i].anchor[1] + 0.36 + Math.sin(t * 2.8 + i) * 0.11;
    }

    // 3. Animate dual-mode flow paths
    const fs = this.facility.flowSystem;
    if (fs.accountingGroup.visible) {
      this.updateFlowBeads(fs.accBeads, t);
    }
    if (fs.auditGroup.visible) {
      this.updateFlowBeads(fs.auditVouchBeads, t);
      this.updateFlowBeads(fs.auditTraceBeads, t);
    }

    // 4. Playable auditor movement + Circle-vs-AABB collision
    const gp = this.pollGamepad();
    let rawX = this.joyX + gp.gx;
    let rawZ = this.joyY + gp.gz;

    if (!this.modalOpen && !this.titleAttractMode) {
      if (this.heldKeys['KeyW'] || this.heldKeys['ArrowUp']) rawZ -= 1;
      if (this.heldKeys['KeyS'] || this.heldKeys['ArrowDown']) rawZ += 1;
      if (this.heldKeys['KeyA'] || this.heldKeys['ArrowLeft']) rawX -= 1;
      if (this.heldKeys['KeyD'] || this.heldKeys['ArrowRight']) rawX += 1;
      if (this.heldKeys['KeyQ']) this.desiredSpherical.theta += 1.45 * dt;
      if (this.heldKeys['KeyE'] === false && this.heldKeys['KeyF']) {
        this.desiredSpherical.theta -= 1.45 * dt;
      }
    }

    const mag = Math.hypot(rawX, rawZ);
    const running = Boolean(this.heldKeys['ShiftLeft'] || this.heldKeys['ShiftRight']);
    const speed = running ? 6.8 : 4.6;

    if (mag > 0.05 && !this.modalOpen && !this.titleAttractMode) {
      const nx = rawX / Math.max(1, mag);
      const nz = rawZ / Math.max(1, mag);
      const az = this.orbitSpherical.theta;
      const sinA = Math.sin(az);
      const cosA = Math.cos(az);
      const moveX = nx * cosA + nz * sinA;
      const moveZ = -nx * sinA + nz * cosA;

      const resolved = resolveCircleAABB(
        this.playerX + moveX * speed * dt,
        this.playerZ + moveZ * speed * dt,
        PLAYER_RADIUS
      );
      this.playerX = resolved.x;
      this.playerZ = resolved.z;

      const targetYaw = Math.atan2(moveX, moveZ);
      let diff = targetYaw - this.playerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerYaw += diff * (1 - Math.exp(-14 * dt));

      this.walkPhase += dt * (running ? 13 : 9.2);
      if (this.playerOnGround) synthAudio.footstep(running);
    } else {
      this.walkPhase *= 0.85;
    }

    // Jump gravity
    if (!this.playerOnGround || this.playerVelY !== 0) {
      this.playerVelY -= 22 * dt;
      this.playerY += this.playerVelY * dt;
      if (this.playerY <= 0) {
        this.playerY = 0;
        this.playerVelY = 0;
        this.playerOnGround = true;
      }
    }

    // Articulation on playable auditor rig
    const pr = this.facility.playerRig;
    pr.group.position.set(this.playerX, this.playerY, this.playerZ);
    pr.group.rotation.y = this.playerYaw;
    const swing = mag > 0.05 ? Math.sin(this.walkPhase) * 0.56 : 0;
    pr.legL.rotation.x = swing;
    pr.legR.rotation.x = -swing;
    pr.armL.rotation.x = -swing * 0.65;
    pr.armR.rotation.x = swing * 0.3 - 0.42;
    pr.torso.position.y = 0.66 + Math.abs(swing) * 0.04;

    // Compass line update
    if (this.compassTarget) {
      const dist = Math.hypot(this.compassTarget.x - this.playerX, this.compassTarget.z - this.playerZ);
      if (dist < 1.9) {
        this.compassTarget = null;
        this.facility.compassLine.visible = false;
      } else {
        const posAttr = this.facility.compassLine.geometry.getAttribute('position') as THREE.BufferAttribute;
        posAttr.setXYZ(0, this.playerX, 0.14, this.playerZ);
        posAttr.setXYZ(1, this.compassTarget.x, 0.14, this.compassTarget.z);
        posAttr.needsUpdate = true;
        this.facility.compassLine.computeLineDistances();
        this.facility.compassLine.visible = true;
      }
    }

    // 5. Camera choreography (Title pan vs Isometric Orbit vs Follow Player)
    const dampAlpha = 1 - Math.exp(-7.5 * dt);
    if (this.titleAttractMode) {
      this.desiredTarget.set(0, 0.8, 0);
      this.desiredSpherical.radius = 33.5;
      this.desiredSpherical.phi = 0.94;
      if (!this.isReducedMotion) {
        this.desiredSpherical.theta = Math.PI / 4 + Math.sin(t * 0.22) * 0.34;
      }
      this.orbitTarget.lerp(this.desiredTarget, dampAlpha);
      this.orbitSpherical.radius = THREE.MathUtils.lerp(this.orbitSpherical.radius, this.desiredSpherical.radius, dampAlpha);
      this.orbitSpherical.phi = THREE.MathUtils.lerp(this.orbitSpherical.phi, this.desiredSpherical.phi, dampAlpha);
      this.orbitSpherical.theta = THREE.MathUtils.lerp(this.orbitSpherical.theta, this.desiredSpherical.theta, dampAlpha);
      this.syncCameraFromOrbit();
    } else if (this.followPlayerCam) {
      const behindYaw = this.playerYaw + Math.PI;
      _vGoal.set(
        this.playerX + Math.sin(behindYaw) * 8.2,
        this.playerY + 5.6,
        this.playerZ + Math.cos(behindYaw) * 8.2
      );
      this.camera.position.lerp(_vGoal, 1 - Math.exp(-6 * dt));
      _vLook.set(
        this.playerX + Math.sin(this.playerYaw) * 1.6,
        this.playerY + 1.15,
        this.playerZ + Math.cos(this.playerYaw) * 1.6
      );
      this.orbitTarget.lerp(_vLook, 1 - Math.exp(-8 * dt));
      this.camera.lookAt(this.orbitTarget);
    } else {
      this.orbitTarget.lerp(this.desiredTarget, dampAlpha);
      this.orbitSpherical.radius = THREE.MathUtils.lerp(this.orbitSpherical.radius, this.desiredSpherical.radius, dampAlpha);
      this.orbitSpherical.phi = THREE.MathUtils.lerp(this.orbitSpherical.phi, this.desiredSpherical.phi, dampAlpha);
      this.orbitSpherical.theta = THREE.MathUtils.lerp(this.orbitSpherical.theta, this.desiredSpherical.theta, dampAlpha);
      this.syncCameraFromOrbit();
    }

    // 6. Proximity check & throttled React state snapshot (~15 Hz)
    let bestId: string | null = null;
    let bestDist = 2.45;
    for (let i = 0; i < AUDIT_HOTSPOTS.length; i++) {
      const hs = AUDIT_HOTSPOTS[i];
      const d = Math.hypot(hs.standPoint[0] - this.playerX, hs.standPoint[1] - this.playerZ);
      if (d < bestDist) {
        bestDist = d;
        bestId = hs.id;
      }
    }

    if (bestId && bestId !== this.lastProxId && !this.modalOpen && !this.titleAttractMode) {
      synthAudio.proximity();
    }
    this.lastProxId = bestId;

    if (nowMs - this.lastSnapshotMs > 65) {
      this.lastSnapshotMs = nowMs;
      let zoneName = 'Koridor Fasilitas PT MPF';
      for (const z of ZONES) {
        if (this.playerX >= z.x0 && this.playerX <= z.x1 && this.playerZ >= z.z0 && this.playerZ <= z.z1) {
          zoneName = z.shortName;
          break;
        }
      }
      this.callbacks.onPlayerSnapshot({
        x: this.playerX,
        z: this.playerZ,
        yaw: this.playerYaw,
        zoneName,
        nearbyHotspotId: bestId,
        gamepadConnected: gp.connected,
      });

      // Project 3D pins to 2D viewport coordinates
      const cw = this.renderer.domElement.clientWidth;
      const ch = this.renderer.domElement.clientHeight;
      const pins: ProjectedPin[] = AUDIT_HOTSPOTS.map((hs) => {
        _vProj.set(hs.anchor[0], hs.anchor[1], hs.anchor[2]).project(this.camera);
        const visible = _vProj.z >= -1 && _vProj.z <= 1;
        const sx = (_vProj.x * 0.5 + 0.5) * cw;
        const sy = (-_vProj.y * 0.5 + 0.5) * ch;
        const inBounds = visible && sx > 28 && sx < cw - 28 && sy > 54 && sy < ch - 86;
        return { id: hs.id, x: sx, y: sy, visible: inBounds };
      });
      this.callbacks.onPinsProjected(pins);
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (status === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameMs) / 1000));
      this.lastFrameMs = now;
      this.stepSimulation(dt, now);
      this.renderer.render(this.scene, this.camera);
      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };
    if (this.isSoftwareGl) {
      this.frameId = window.setTimeout(tick, 16);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    this.resizeObserver?.disconnect();
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    window.removeEventListener('blur', this.onBlurBound);
    window.removeEventListener('pointermove', this.onPointerMoveBound);
    window.removeEventListener('pointerup', this.onPointerUpBound);

    const canvas = this.renderer.domElement;
    canvas.removeEventListener('pointerdown', this.onPointerDownBound);
    canvas.removeEventListener('wheel', this.onWheelBound);
    canvas.removeEventListener('contextmenu', this.onContextMenuBound);
    canvas.removeEventListener('webglcontextlost', this.onContextLostBound);
    canvas.removeEventListener('webglcontextrestored', this.onContextRestoredBound);

    while (this.activeHighlightOverlays.length > 0) {
      const ov = this.activeHighlightOverlays.pop()!;
      ov.geometry.dispose();
      (ov.material as THREE.Material).dispose();
    }

    for (const g of this.facility.disposables.geometries) g.dispose();
    for (const m of this.facility.disposables.materials) m.dispose();
    for (const t of this.facility.disposables.textures) t.dispose();
    this.envTexture.dispose();

    this.renderer.dispose();
    if (canvas.parentElement) {
      canvas.parentElement.removeChild(canvas);
    }
  }
}
