import * as THREE from 'three';
import { MindARThree } from 'mindar-image-three';
import { loadProductStage, setupStudioLighting } from './model-loader.js';
import { BrochureAnimator } from './animator.js';

/**
 * Typed error helper so UIController can render actionable HTTPS / permission / asset guidance.
 */
function createArError(code, title, message, tips) {
  const err = new Error(message);
  err.code = code;
  err.title = title;
  err.tips = tips;
  return err;
}

/**
 * Manages the MindARThree Live WebAR Image Tracking session.
 */
export class AREngine {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;
    this.targetSrc = callbacks.targetSrc || './assets/targets.mind';

    this.mindarThree = null;
    this.stage = null;
    this.animator = null;
    this.isRunning = false;
    this.isTargetFound = false;
    this.clock = new THREE.Clock();
  }

  /**
   * Preflight checks for HTTPS, camera API availability, and compiled `assets/targets.mind`.
   */
  async _preflightCheck() {
    if (!window.isSecureContext) {
      throw createArError(
        'INSECURE_CONTEXT',
        'HTTPS Connection Required',
        'Mobile browsers block rear camera access on non-HTTPS URLs (such as file:// or plain http:// links).',
        [
          'Deploy this folder to GitHub Pages, Netlify, or Vercel (all provide free automatic HTTPS).',
          'For local laptop testing, run a localhost dev server (e.g. npx serve .) and open http://localhost.',
          'Or tap "Open 3D Preview Mode" below to inspect the full 3D pop-out immediately.',
        ]
      );
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw createArError(
        'NO_MEDIA_DEVICES',
        'Camera API Unavailable',
        'This browser does not expose WebRTC camera access. Please open the link in Safari (iOS) or Chrome (Android).',
        [
          'Avoid in-app browsers (such as Instagram or WeChat webviews) — tap "Open in Safari / Chrome".',
          'Make sure your device has a working rear camera.',
          'You can still explore the interactive 3D model using 3D Preview Mode.',
        ]
      );
    }

    // Verify compiled brochure target file exists and is binary MindAR data (not an HTML 404 page)
    let targetValid = false;
    try {
      const res = await fetch(this.targetSrc, { method: 'GET', cache: 'no-store' });
      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      if (res.ok && !contentType.includes('text/html')) {
        const buf = await res.arrayBuffer();
        targetValid = buf.byteLength > 64;
      }
    } catch {
      targetValid = false;
    }

    if (!targetValid) {
      throw createArError(
        'MISSING_TARGET_FILE',
        'Brochure Target Not Compiled Yet',
        'Live AR tracking needs your compiled brochure image file at assets/targets.mind.',
        [
          'Open the MindAR Image Targets Compiler (link in README.md) and upload your brochure photo.',
          'Download the generated targets.mind file and save it into the assets/ folder.',
          'Want to test the 3D pop-out right now? Tap "Open 3D Preview Mode" below!',
        ]
      );
    }
  }

  /**
   * Initializes MindARThree, loads the 3D product stage, and begins rear camera tracking.
   */
  async start() {
    if (this.isRunning) return;

    await this._preflightCheck();

    // Ensure clean container before mounting MindAR video + canvas
    this.container.innerHTML = '';

    this.mindarThree = new MindARThree({
      container: this.container,
      imageTargetSrc: this.targetSrc,
      uiLoading: 'no',
      uiScanning: 'no',
      uiError: 'no',
      maxTrack: 1,
      filterMinCF: 0.0005,
      filterBeta: 0.01,
    });

    const { renderer, scene, camera } = this.mindarThree;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    setupStudioLighting(scene, renderer);

    // Load custom product.glb or procedural UNIBUDS stage
    this.stage = await loadProductStage();
    // Match the printed case footprint on the 16:9 UNIBUDS poster (~32% of poster width, slightly below center)
    // so the 3D model pops straight out of the printed case without clipping portrait phone screens
    this.stage.stageRoot.scale.setScalar(0.56);
    this.stage.stageRoot.position.set(0, -0.04, 0);
    this.animator = new BrochureAnimator(this.stage);

    const anchor = this.mindarThree.addAnchor(0);
    anchor.group.add(this.stage.stageRoot);

    anchor.onTargetFound = () => {
      this.isTargetFound = true;
      this.animator.triggerPopOut();
      if (this.callbacks.onTargetFound) {
        this.callbacks.onTargetFound();
      }
    };

    anchor.onTargetLost = () => {
      this.isTargetFound = false;
      this.animator.triggerHide();
      if (this.callbacks.onTargetLost) {
        this.callbacks.onTargetLost();
      }
    };

    try {
      await this.mindarThree.start();
    } catch (rawErr) {
      await this.stop();
      throw this._classifyCameraError(rawErr);
    }

    this.isRunning = true;
    this.isTargetFound = false;
    this.clock.start();

    renderer.setAnimationLoop(() => {
      const dt = this.clock.getDelta();
      if (this.animator) {
        this.animator.update(dt);
      }
      renderer.render(scene, camera);
    });
  }

  _classifyCameraError(err) {
    const name = err?.name || '';
    const msg = (err?.message || '').toLowerCase();

    if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || msg.includes('permission')) {
      return createArError(
        'PERMISSION_DENIED',
        'Camera Permission Denied',
        'We need permission to use your rear camera so the app can recognize the printed brochure.',
        [
          'Tap the lock / Aa icon in your browser address bar and set Camera to "Allow".',
          'On iOS Safari: Settings → Safari → Camera → Ask or Allow.',
          'Refresh the page or tap "Retry AR Camera" after enabling access.',
        ]
      );
    }

    if (name === 'NotFoundError' || name === 'DevicesNotFoundError' || msg.includes('not found')) {
      return createArError(
        'NO_CAMERA',
        'No Camera Detected',
        'No compatible rear or webcam camera was found on this device.',
        [
          'Make sure no other app (Zoom, FaceTime, Camera) is locking your webcam.',
          'Try opening the QR link on your smartphone for the best handheld AR experience.',
          'Use 3D Preview Mode below to demo the interactive hologram on this screen.',
        ]
      );
    }

    return createArError(
      'AR_START_FAILED',
      'Could Not Start AR Camera',
      err?.message || 'An unexpected error occurred while initializing the WebAR camera stream.',
      [
        'Confirm the site is opened over HTTPS and camera permissions are allowed.',
        'Close other tabs using the camera and tap "Retry AR Camera".',
        'You can also tap "Open 3D Preview Mode" as a backup demo.',
      ]
    );
  }

  replayPopOut() {
    if (this.animator && this.isTargetFound) {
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

  async stop() {
    this.isRunning = false;
    this.isTargetFound = false;

    if (this.mindarThree) {
      try {
        this.mindarThree.renderer.setAnimationLoop(null);
        this.mindarThree.stop();
      } catch (err) {
        console.warn('MindAR stop warning:', err);
      }
      this.mindarThree = null;
    }

    // Release any active camera MediaStream tracks cleanly
    const videos = this.container.querySelectorAll('video');
    videos.forEach((video) => {
      const stream = video.srcObject;
      if (stream && typeof stream.getTracks === 'function') {
        stream.getTracks().forEach((track) => track.stop());
      }
      video.srcObject = null;
    });

    this.container.innerHTML = '';
    this.animator = null;
    this.stage = null;
  }
}
