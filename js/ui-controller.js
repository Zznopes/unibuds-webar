/**
 * UNIBUDS Travel Translation Earbuds — Feature Highlights
 * Inspired directly by the UNIBUDS poster's travel & human-connection story.
 */
export const FEATURE_HIGHLIGHTS = {
  realtime: {
    metric: '2-WAY LIVE',
    title: 'Real-Time Two-Way',
    description:
      'Instant spoken translation directly in your ear so conversations abroad flow naturally—without constantly staring down at a phone screen.',
  },
  share: {
    metric: 'SHARE A BUD',
    title: 'Share-a-Bud Travel Mode',
    description:
      'Hand one glossy UNIBUDS earbud to a local resident or host and speak face-to-face across languages—bridging connection instead of disconnection.',
    autoFloatBuds: true,
  },
  languages: {
    metric: '50+ LANGS',
    title: '50+ Languages',
    description:
      'Speak and understand over 50 languages and regional accents—from bustling street markets and train stations to quiet local communities.',
  },
  battery: {
    metric: '24H CASE',
    title: '24h Charging Case',
    description:
      'Pocket-sized matte charcoal pebble case with 4 cyan LED battery indicators powers UNIBUDS through long-haul flights and full travel days.',
  },
};

/**
 * UIController (UNIBUDS Video-Style Minimalist HUD Edition)
 * Keeps the active camera viewport ultra-clean by default for video recording,
 * with a floating corner toggle to expand the collapsible feature & control drawer.
 */
export class UIController {
  constructor(handlers = {}) {
    this.handlers = handlers;
    this.activeFeature = null;
    this.isDrawerOpen = false;
    this.isModelActive = false;

    this.el = {
      launchScreen: document.getElementById('launch-screen'),
      arContainer: document.getElementById('ar-container'),
      previewContainer: document.getElementById('preview-container'),
      topBar: document.getElementById('top-bar'),
      modeBadge: document.getElementById('mode-badge'),
      modeBadgeText: document.getElementById('mode-badge-text'),
      switchModeLabel: document.getElementById('switch-mode-label'),

      scanningOverlay: document.getElementById('scanning-overlay'),
      scanningStatusText: document.getElementById('scanning-status-text'),
      previewHint: document.getElementById('preview-hint'),

      btnToggleDrawer: document.getElementById('btn-toggle-drawer'),
      btnCollapseDrawer: document.getElementById('btn-collapse-drawer'),
      showcaseHud: document.getElementById('showcase-hud'),

      featureCard: document.getElementById('feature-card'),
      featureCardMetric: document.getElementById('feature-card-metric'),
      featureCardTitle: document.getElementById('feature-card-title'),
      featureCardDesc: document.getElementById('feature-card-desc'),
      featurePills: Array.from(document.querySelectorAll('.feature-pill')),

      btnStartAr: document.getElementById('btn-start-ar'),
      btnStartPreview: document.getElementById('btn-start-preview'),
      btnBackHome: document.getElementById('btn-back-home'),
      btnTopReset: document.getElementById('btn-top-reset'),
      btnSwitchMode: document.getElementById('btn-switch-mode'),
      btnCloseFeature: document.getElementById('btn-close-feature'),

      btnFloatBuds: document.getElementById('btn-float-buds'),
      labelFloatBuds: document.getElementById('label-float-buds'),
      btnToggleLid: document.getElementById('btn-toggle-lid'),
      labelToggleLid: document.getElementById('label-toggle-lid'),
      btnSpin: document.getElementById('btn-spin'),
      iconSpinPlay: document.getElementById('icon-spin-play'),
      iconSpinPause: document.getElementById('icon-spin-pause'),
      labelSpin: document.getElementById('label-spin'),
      btnReplay: document.getElementById('btn-replay'),

      loadingOverlay: document.getElementById('loading-overlay'),
      loadingText: document.getElementById('loading-text'),

      errorModal: document.getElementById('error-modal'),
      errorModalTitle: document.getElementById('error-modal-title'),
      errorModalMessage: document.getElementById('error-modal-message'),
      errorModalTips: document.getElementById('error-modal-tips'),
      btnModalPreview: document.getElementById('btn-modal-preview'),
      btnModalRetry: document.getElementById('btn-modal-retry'),
      btnModalClose: document.getElementById('btn-modal-close'),
    };

    this._bindEvents();
  }

  _bindEvents() {
    this.el.btnStartAr.addEventListener('click', () => this.handlers.onStartAR?.());
    this.el.btnStartPreview.addEventListener('click', () => this.handlers.onStartPreview?.());
    this.el.btnBackHome.addEventListener('click', () => this.handlers.onReturnHome?.());
    this.el.btnTopReset.addEventListener('click', () => this.handlers.onReplay?.());
    this.el.btnSwitchMode.addEventListener('click', () => this.handlers.onSwitchMode?.());

    this.el.btnToggleDrawer.addEventListener('click', () => this.setDrawerOpen(true));
    this.el.btnCollapseDrawer.addEventListener('click', () => this.setDrawerOpen(false));

    this.el.btnFloatBuds.addEventListener('click', () => this.handlers.onToggleFloatBuds?.());
    this.el.btnToggleLid.addEventListener('click', () => this.handlers.onToggleLid?.());
    this.el.btnSpin.addEventListener('click', () => this.handlers.onToggleSpin?.());
    this.el.btnReplay.addEventListener('click', () => this.handlers.onReplay?.());

    this.el.featurePills.forEach((pill) => {
      pill.addEventListener('click', () => {
        const key = pill.dataset.feature;
        if (this.activeFeature === key) {
          this.clearFeatureSelection();
        } else {
          this.selectFeature(key);
        }
      });
    });

    this.el.btnCloseFeature.addEventListener('click', () => this.clearFeatureSelection());

    this.el.btnModalPreview.addEventListener('click', () => {
      this.hideErrorModal();
      this.handlers.onStartPreview?.();
    });
    this.el.btnModalRetry.addEventListener('click', () => {
      this.hideErrorModal();
      this.handlers.onStartAR?.();
    });
    this.el.btnModalClose.addEventListener('click', () => {
      this.hideErrorModal();
      this.handlers.onReturnHome?.();
    });
  }

  showLaunchScreen() {
    this.hideErrorModal();
    this.hideLoading();
    this.isModelActive = false;
    this.isDrawerOpen = false;
    this.clearFeatureSelection(false);

    this.el.topBar.classList.add('hidden');
    this.el.scanningOverlay.classList.add('hidden');
    this.el.previewHint.classList.add('hidden');
    this.el.btnToggleDrawer.classList.add('hidden');
    this.el.showcaseHud.classList.add('hidden');

    this.el.arContainer.classList.add('hidden');
    this.el.previewContainer.classList.add('hidden');

    this.el.launchScreen.classList.remove('hidden', 'is-fading');
  }

  hideLaunchScreen() {
    this.el.launchScreen.classList.add('is-fading');
    window.setTimeout(() => {
      if (this.el.launchScreen.classList.contains('is-fading')) {
        this.el.launchScreen.classList.add('hidden');
      }
    }, 300);
  }

  enterLiveARView() {
    this.hideLaunchScreen();
    this.el.previewContainer.classList.add('hidden');
    this.el.arContainer.classList.remove('hidden');

    this.el.topBar.classList.remove('hidden');
    this.el.modeBadge.classList.remove('is-preview', 'is-locked');
    this.el.modeBadgeText.textContent = 'SCANNING';
    this.el.switchModeLabel.textContent = '3D Preview';

    this.el.previewHint.classList.add('hidden');
    this.isModelActive = false;
    this.setDrawerOpen(false);
    this.el.btnToggleDrawer.classList.add('hidden');
    this.setScanningState(true);
    this.resetControlStates();
  }

  enterPreviewView() {
    this.hideLaunchScreen();
    this.el.arContainer.classList.add('hidden');
    this.el.previewContainer.classList.remove('hidden');

    this.el.topBar.classList.remove('hidden');
    this.el.modeBadge.classList.remove('is-locked');
    this.el.modeBadge.classList.add('is-preview');
    this.el.modeBadgeText.textContent = '3D PREVIEW';
    this.el.switchModeLabel.textContent = 'AR Camera';

    this.setScanningState(false);
    this.el.previewHint.classList.remove('hidden');

    // Clean recording viewport by default: show compact bottom-right toggle pill
    this.isModelActive = true;
    this.resetControlStates();
    this.setDrawerOpen(false);
  }

  onTargetFound() {
    this.setScanningState(false);
    this.el.modeBadge.classList.add('is-locked');
    this.el.modeBadgeText.textContent = 'UNIBUDS AR';
    this.isModelActive = true;
    // Start in clean video-recording mode with compact corner toggle
    this.setDrawerOpen(false);
  }

  onTargetLost() {
    this.el.modeBadge.classList.remove('is-locked');
    this.el.modeBadgeText.textContent = 'SCANNING';
    this.isModelActive = false;
    this.clearFeatureSelection();
    this.resetControlStates();
    this.el.btnToggleDrawer.classList.add('hidden');
    this.el.showcaseHud.classList.add('hidden');
    this.setScanningState(true);
  }

  setDrawerOpen(open) {
    this.isDrawerOpen = Boolean(open) && this.isModelActive;
    this.el.btnToggleDrawer.setAttribute('aria-expanded', String(this.isDrawerOpen));

    if (!this.isModelActive) {
      this.el.btnToggleDrawer.classList.add('hidden');
      this.el.showcaseHud.classList.add('hidden');
      return;
    }

    if (this.isDrawerOpen) {
      this.el.btnToggleDrawer.classList.add('hidden');
      this.el.showcaseHud.classList.remove('hidden');
      this.el.showcaseHud.classList.add('is-entering');
      requestAnimationFrame(() => {
        this.el.showcaseHud.classList.remove('is-entering');
      });
    } else {
      this.el.showcaseHud.classList.add('hidden');
      this.el.btnToggleDrawer.classList.remove('hidden');
    }
  }

  setScanningState(isScanning, message = 'Point camera at the UNIBUDS brochure...') {
    if (isScanning) {
      this.el.scanningStatusText.textContent = message;
      this.el.scanningOverlay.classList.remove('hidden', 'is-hidden-smooth');
    } else {
      this.el.scanningOverlay.classList.add('is-hidden-smooth');
      window.setTimeout(() => {
        if (this.el.scanningOverlay.classList.contains('is-hidden-smooth')) {
          this.el.scanningOverlay.classList.add('hidden');
        }
      }, 280);
    }
  }

  selectFeature(featureKey) {
    const info = FEATURE_HIGHLIGHTS[featureKey];
    if (!info) return;

    this.activeFeature = featureKey;

    this.el.featurePills.forEach((pill) => {
      const active = pill.dataset.feature === featureKey;
      pill.classList.toggle('is-active', active);
      pill.setAttribute('aria-selected', String(active));
    });

    this.el.featureCardMetric.textContent = info.metric;
    this.el.featureCardTitle.textContent = info.title;
    this.el.featureCardDesc.textContent = info.description;
    this.el.featureCard.classList.remove('hidden');

    this.handlers.onFeatureSelect?.(featureKey, info);
  }

  clearFeatureSelection(notifyEngine = true) {
    this.activeFeature = null;
    this.el.featurePills.forEach((pill) => {
      pill.classList.remove('is-active');
      pill.setAttribute('aria-selected', 'false');
    });
    this.el.featureCard.classList.add('hidden');

    if (notifyEngine) {
      this.handlers.onFeatureSelect?.('default', null);
    }
  }

  resetControlStates() {
    this.clearFeatureSelection(false);
    this.setFloatBudsState(false);
    this.setLidState(true);
    this.setSpinState(false);
  }

  setFloatBudsState(isFloating) {
    this.el.btnFloatBuds.classList.toggle('is-active', isFloating);
    this.el.btnFloatBuds.setAttribute('aria-pressed', String(isFloating));
    this.el.labelFloatBuds.textContent = isFloating ? 'Dock Buds' : 'Float Buds';
  }

  setLidState(isOpen) {
    this.el.btnToggleLid.classList.toggle('is-active', isOpen);
    this.el.btnToggleLid.setAttribute('aria-pressed', String(isOpen));
    this.el.labelToggleLid.textContent = isOpen ? 'Close Lid' : 'Open Lid';
  }

  setSpinState(isSpinning) {
    this.el.btnSpin.classList.toggle('is-active', isSpinning);
    this.el.btnSpin.setAttribute('aria-pressed', String(isSpinning));
    this.el.iconSpinPlay.classList.toggle('hidden', isSpinning);
    this.el.iconSpinPause.classList.toggle('hidden', !isSpinning);
    this.el.labelSpin.textContent = isSpinning ? 'Spin: On' : 'Spin: Off';
  }

  showLoading(message = 'Initializing UNIBUDS WebAR...') {
    this.el.loadingText.textContent = message;
    this.el.loadingOverlay.classList.remove('hidden');
  }

  hideLoading() {
    this.el.loadingOverlay.classList.add('hidden');
  }

  showErrorModal({ title, message, tips = [] }) {
    this.hideLoading();
    this.el.errorModalTitle.textContent = title || 'Unable to Start AR Camera';
    this.el.errorModalMessage.textContent = message || 'Please check your camera settings or use 3D Preview Mode.';

    this.el.errorModalTips.innerHTML = '';
    tips.forEach((tip) => {
      const li = document.createElement('li');
      li.textContent = tip;
      this.el.errorModalTips.appendChild(li);
    });
    this.el.errorModalTips.classList.toggle('hidden', tips.length === 0);

    this.el.errorModal.classList.remove('hidden');
  }

  hideErrorModal() {
    this.el.errorModal.classList.add('hidden');
  }
}
