import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  createVirtualBrochureCard,
  loadProductStage,
  setupStudioLighting,
} from './model-loader.js';
import { BrochureAnimator } from './animator.js';
import { AREngine } from './ar-engine.js';
import { UIController } from './ui-controller.js';

/**
 * PreviewStudioEngine (UNIBUDS Tabletop Twin)
 * Places the exact Blender-sculpted UNIBUDS 3D model planted directly on top of the
 * uploaded UNIBUDS poster card so users can orbit freely from front, side, and overhead!
 */
class PreviewStudioEngine {
  constructor(container) {
    this.container = container;
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.controls = null;
    this.stage = null;
    this.animator = null;
    this.clock = new THREE.Clock();
    this.isRunning = false;

    this._onResize = this._handleResize.bind(this);
  }

  async start() {
    if (this.isRunning) return;

    this.container.innerHTML = '';

    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    this.scene = new THREE.Scene();

    // Slightly elevated front-3/4 hero camera framing the open lid & poster card cleanly
    const aspect = width / height;
    const isPortrait = aspect < 0.85;
    this.camera = new THREE.PerspectiveCamera(isPortrait ? 46 : 40, aspect, 0.05, 50);
    if (isPortrait) {
      this.camera.position.set(-0.42, 1.32, 2.08);
    } else {
      this.camera.position.set(-0.36, 1.02, 1.64);
    }

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.container.appendChild(this.renderer.domElement);

    setupStudioLighting(this.scene, this.renderer);

    // Subtle tabletop dark surface grid beneath the printed poster card
    const floorGrid = new THREE.GridHelper(6, 24, 0x3b3b42, 0x252529);
    floorGrid.position.y = -0.015;
    floorGrid.material.transparent = true;
    floorGrid.material.opacity = 0.35;
    this.scene.add(floorGrid);

    // Virtual printed UNIBUDS poster card lying flat on the XZ studio table
    const brochureCard = createVirtualBrochureCard();
    this.scene.add(brochureCard);

    // Mount the exact same MindAR UNIBUDS stage directly on top of the poster!
    this.stage = await loadProductStage();
    this.stage.stageRoot.rotation.x = -Math.PI / 2;
    this.stage.stageRoot.position.y = 0.001;
    this.scene.add(this.stage.stageRoot);

    this.animator = new BrochureAnimator(this.stage);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.065;
    this.controls.enablePan = false;
    this.controls.minDistance = 0.72;
    this.controls.maxDistance = 3.0;
    this.controls.maxPolarAngle = Math.PI * 0.48;
    this.controls.target.set(0, 0.25, 0);
    this.controls.update();

    window.addEventListener('resize', this._onResize);

    this.isRunning = true;
    this.clock.start();

    window.setTimeout(() => {
      if (this.isRunning && this.animator) {
        this.animator.triggerPopOut();
      }
    }, 120);

    this.renderer.setAnimationLoop(() => {
      const dt = this.clock.getDelta();
      if (this.animator) {
        this.animator.update(dt);
      }
      if (this.controls) {
        this.controls.update();
      }
      this.renderer.render(this.scene, this.camera);
    });
  }

  _handleResize() {
    if (!this.renderer || !this.camera) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    const aspect = width / height;
    this.camera.fov = aspect < 0.85 ? 46 : 40;
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  replayPopOut() {
    if (this.animator) {
      this.animator.triggerPopOut();
    }
  }

  toggleSpin() {
    return this.animator ? this.animator.toggleSpinning() : false;
  }

  toggleLid() {
    return this.animator ? this.animator.toggleLid() : true;
  }

  toggleFloatBuds() {
    return this.animator ? this.animator.toggleBudsFloating() : false;
  }

  setBudsFloating(floating) {
    return this.animator ? this.animator.setBudsFloating(floating) : false;
  }

  setFeature(featureKey) {
    if (this.animator) {
      this.animator.setActiveFeature(featureKey);
    }
  }

  stop() {
    this.isRunning = false;
    window.removeEventListener('resize', this._onResize);

    if (this.renderer) {
      this.renderer.setAnimationLoop(null);
      this.renderer.dispose();
      this.renderer = null;
    }
    if (this.controls) {
      this.controls.dispose();
      this.controls = null;
    }
    this.container.innerHTML = '';
    this.scene = null;
    this.camera = null;
    this.stage = null;
    this.animator = null;
  }
}

/**
 * Application Coordinator — Switches cleanly between Launch Screen, Live AR, and 3D Preview
 */
class WebARBrochureApp {
  constructor() {
    this.mode = 'launch';
    this.arContainer = document.getElementById('ar-container');
    this.previewContainer = document.getElementById('preview-container');

    this.ui = new UIController({
      onStartAR: () => this.startLiveAR(),
      onStartPreview: () => this.startPreviewMode(),
      onReturnHome: () => this.returnToLaunch(),
      onSwitchMode: () => {
        if (this.mode === 'ar') {
          this.startPreviewMode();
        } else {
          this.startLiveAR();
        }
      },
      onReplay: () => {
        const engine = this._activeEngine();
        if (!engine) return;
        engine.replayPopOut();
        this.ui.resetControlStates();
      },
      onToggleFloatBuds: () => {
        const engine = this._activeEngine();
        if (!engine) return;
        const floating = engine.toggleFloatBuds();
        this.ui.setFloatBudsState(floating);
        if (floating) {
          this.ui.setLidState(true);
        }
      },
      onToggleLid: () => {
        const engine = this._activeEngine();
        if (!engine) return;
        const open = engine.toggleLid();
        this.ui.setLidState(open);
        if (!open) {
          this.ui.setFloatBudsState(false);
        }
      },
      onToggleSpin: () => {
        const engine = this._activeEngine();
        if (!engine) return;
        const spinning = engine.toggleSpin();
        this.ui.setSpinState(spinning);
      },
      onFeatureSelect: (featureKey, info) => {
        const engine = this._activeEngine();
        if (!engine) return;
        engine.setFeature(featureKey);

        // Demonstrate Share-a-Bud Travel Mode visually by floating the earbuds out!
        if (info?.autoFloatBuds) {
          engine.setBudsFloating(true);
          this.ui.setFloatBudsState(true);
          this.ui.setLidState(true);
        }
      },
    });

    this.arEngine = new AREngine(this.arContainer, {
      targetSrc: './assets/targets.mind',
      onTargetFound: () => this.ui.onTargetFound(),
      onTargetLost: () => this.ui.onTargetLost(),
    });

    this.previewEngine = new PreviewStudioEngine(this.previewContainer);

    const params = new URLSearchParams(window.location.search);
    if (params.get('mode') === 'preview') {
      this.startPreviewMode();
    } else {
      this.ui.showLaunchScreen();
    }
  }

  _activeEngine() {
    if (this.mode === 'ar') return this.arEngine;
    if (this.mode === 'preview') return this.previewEngine;
    return null;
  }

  async _stopAllEngines() {
    this.previewEngine.stop();
    await this.arEngine.stop();
  }

  async startLiveAR() {
    this.ui.hideErrorModal();
    this.ui.showLoading('Starting rear camera & UNIBUDS tracker...');
    await this._stopAllEngines();

    try {
      this.ui.enterLiveARView();
      await this.arEngine.start();
      this.mode = 'ar';
      this.ui.hideLoading();
    } catch (err) {
      this.mode = 'launch';
      await this.arEngine.stop();
      this.ui.showLaunchScreen();
      this.ui.showErrorModal({
        title: err.title || 'Camera Access Error',
        message: err.message || 'Unable to start the AR camera.',
        tips: err.tips || [],
      });
    }
  }

  async startPreviewMode() {
    this.ui.hideErrorModal();
    this.ui.showLoading('Loading UNIBUDS 3D tabletop...');
    await this._stopAllEngines();

    try {
      this.ui.enterPreviewView();
      await this.previewEngine.start();
      this.mode = 'preview';
      this.ui.hideLoading();
    } catch (err) {
      console.error('Preview mode failed:', err);
      this.mode = 'launch';
      this.ui.showLaunchScreen();
      this.ui.showErrorModal({
        title: '3D Preview Error',
        message: 'Could not initialize WebGL 3D preview on this browser.',
        tips: [
          'Ensure WebGL hardware acceleration is enabled in browser settings.',
          'Try refreshing the page or switching to Chrome / Safari.',
        ],
      });
    }
  }

  async returnToLaunch() {
    await this._stopAllEngines();
    this.mode = 'launch';
    this.ui.showLaunchScreen();
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.__webarApp = new WebARBrochureApp();
});
