/**
 * BrochureAnimator (UNIBUDS Tabletop Edition)
 * Implements video-inspired planted tabletop AR choreography:
 * 1. Stationary orientation by default (`isSpinning = false`) so moving the phone
 *    gives natural real-world front, side, and overhead parallax like the TikTok video.
 * 2. Smooth scale-up entrance planted flat on the brochure surface (`z = 0`).
 * 3. Smooth clamshell `CaseLidPivot` hinge opening (`0° → -80°` around +X in glTF Y-up space).
 * 4. Continuous "living" sub-animations:
 *    - 4 cyan battery indicator LEDs (`Led1..Led4`) pulsing in a gentle wave
 *    - 3D coral-orange soundwave ribbons rippling continuously behind/around the case
 * 5. Manual interactive states: Float/Dock Buds (Share-a-Bud), Open/Close Lid, optional Spin.
 */

function easeOutBack(t) {
  const c1 = 1.35;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

export class BrochureAnimator {
  constructor(stage) {
    this.stage = stage;

    // Lifecycle state: 'hidden' | 'entering' | 'idle' | 'hiding'
    this.state = 'hidden';
    this.stateTime = 0;
    this.elapsed = 0;

    // Entrance timing
    this.scaleDuration = 0.68;
    this.hideDuration = 0.28;

    // Interactive state toggles (Stationary planted tabletop mode by default!)
    this.isSpinning = false;
    this.isLidOpen = true;
    this.isBudsFloating = false;
    this.activeFeature = 'default';

    // Smoothly interpolated animation channels
    this.spinAngle = 0;
    this.spinSpeed = 0.52;
    this.lidOpenAngle = -1.40; // ~ -80° in glTF Y-up space swings lid UP and BACK
    this.lidProgress = 0;      // 0 = closed, 1 = open
    this.budFloatProgress = 0; // 0 = docked, 1 = floating out ready to share

    this.resetImmediate();
  }

  resetImmediate() {
    this.state = 'hidden';
    this.stateTime = 0;
    this.lidProgress = 0;
    this.budFloatProgress = 0;
    this.isLidOpen = true;
    this.isBudsFloating = false;
    this.spinAngle = 0;

    const { productPivot, baseGroup, waveGroup, lidPivot } = this.stage;
    productPivot.scale.setScalar(0.0001);
    productPivot.position.set(0, 0, 0);
    productPivot.rotation.set(0, 0, 0);
    productPivot.visible = false;

    baseGroup.scale.setScalar(0.0001);
    baseGroup.visible = false;

    if (waveGroup) {
      waveGroup.scale.setScalar(0.0001);
      waveGroup.visible = false;
    }

    if (lidPivot) {
      lidPivot.rotation.x = 0;
    }

    this._applyBudFloat(0);
  }

  /**
   * Replays the tabletop pop-in & clamshell lid opening choreography.
   */
  triggerPopOut() {
    this.state = 'entering';
    this.stateTime = 0;
    this.lidProgress = 0;
    this.budFloatProgress = 0;
    this.isLidOpen = true;
    this.isBudsFloating = false;
    this.spinAngle = 0;

    const { productPivot, baseGroup, waveGroup, lidPivot } = this.stage;
    productPivot.visible = true;
    productPivot.scale.setScalar(0.0001);
    productPivot.position.set(0, 0, 0);
    productPivot.rotation.set(0, 0, 0);

    baseGroup.visible = true;
    baseGroup.scale.setScalar(0.0001);

    if (waveGroup) {
      waveGroup.visible = true;
      waveGroup.scale.setScalar(0.0001);
    }

    if (lidPivot) {
      lidPivot.rotation.x = 0;
    }

    this._applyBudFloat(0);
  }

  triggerHide() {
    if (this.state === 'hidden') return;
    this.state = 'hiding';
    this.stateTime = 0;
    this.isBudsFloating = false;
  }

  setSpinning(enabled) {
    this.isSpinning = Boolean(enabled);
  }

  toggleSpinning() {
    this.isSpinning = !this.isSpinning;
    return this.isSpinning;
  }

  setLidOpen(open) {
    this.isLidOpen = Boolean(open);
    // Safety: dock earbuds automatically before closing lid
    if (!this.isLidOpen && this.isBudsFloating) {
      this.isBudsFloating = false;
    }
    return this.isLidOpen;
  }

  toggleLid() {
    return this.setLidOpen(!this.isLidOpen);
  }

  setBudsFloating(floating) {
    this.isBudsFloating = Boolean(floating);
    // Auto-open lid if user asks to float earbuds out
    if (this.isBudsFloating && !this.isLidOpen) {
      this.isLidOpen = true;
    }
    return this.isBudsFloating;
  }

  toggleBudsFloating() {
    return this.setBudsFloating(!this.isBudsFloating);
  }

  setActiveFeature(featureKey) {
    this.activeFeature = featureKey || 'default';
  }

  update(dt) {
    const safeDt = Math.min(Math.max(dt, 0.001), 0.05);
    this.elapsed += safeDt;

    const { productPivot, baseGroup, waveGroup, lidPivot, leds, updateSoundwaves } = this.stage;

    // 1. State Machine: Entering -> Idle Tabletop -> Hiding
    if (this.state === 'entering') {
      this.stateTime += safeDt;
      const t = Math.min(this.stateTime / this.scaleDuration, 1);
      const scaleEase = Math.max(0.0001, easeOutBack(t));
      const shadowEase = Math.max(0.0001, easeOutCubic(Math.min(t * 1.35, 1)));

      productPivot.scale.setScalar(scaleEase);
      productPivot.position.set(0, 0, 0); // Planted directly on brochure surface!
      baseGroup.scale.setScalar(shadowEase);

      if (waveGroup) {
        const waveT = Math.max(0, Math.min((this.stateTime - 0.18) / 0.65, 1));
        waveGroup.scale.setScalar(Math.max(0.0001, easeOutCubic(waveT)));
      }

      // Fade entrance aura ring gently once settled
      if (baseGroup.userData?.auraMat) {
        baseGroup.userData.auraMat.opacity = 0.42 * (1 - t * 0.72);
      }

      if (t >= 1) {
        this.state = 'idle';
        this.stateTime = 0;
        productPivot.scale.setScalar(1);
        baseGroup.scale.setScalar(1);
      }
    } else if (this.state === 'idle') {
      if (this.isSpinning) {
        this.spinAngle = (this.spinAngle + this.spinSpeed * safeDt) % (Math.PI * 2);
      }
      productPivot.rotation.z = this.spinAngle;
      productPivot.position.set(0, 0, 0);
      productPivot.scale.setScalar(1);
      baseGroup.scale.setScalar(1);

      if (waveGroup) {
        waveGroup.scale.setScalar(1);
      }

      if (baseGroup.userData?.auraMat) {
        baseGroup.userData.auraMat.opacity = 0.08 + Math.sin(this.elapsed * 2.0) * 0.04;
      }
    } else if (this.state === 'hiding') {
      this.stateTime += safeDt;
      const t = Math.min(this.stateTime / this.hideDuration, 1);
      const rem = Math.max(0.0001, 1 - easeOutCubic(t));

      productPivot.scale.setScalar(rem);
      baseGroup.scale.setScalar(rem);
      if (waveGroup) waveGroup.scale.setScalar(rem);

      if (t >= 1) {
        this.resetImmediate();
        return;
      }
    } else {
      return;
    }

    // 2. Smooth Clamshell Lid Hinge Interpolation
    // Wait a beat (0.28s) during entrance so the closed pebble lands before hinging open
    const allowOpen = this.state !== 'entering' || this.stateTime > 0.28;
    const targetLid = allowOpen && this.isLidOpen ? 1 : 0;
    const lidDamp = 1 - Math.exp(-5.4 * safeDt);
    this.lidProgress += (targetLid - this.lidProgress) * lidDamp;
    if (Math.abs(targetLid - this.lidProgress) < 0.001) {
      this.lidProgress = targetLid;
    }
    if (lidPivot) {
      lidPivot.rotation.x = this.lidOpenAngle * this.lidProgress;
    }

    // 3. Smooth Share-a-Bud Float / Dock Interpolation
    const targetFloat = this.isBudsFloating && this.lidProgress > 0.55 ? 1 : 0;
    const floatDamp = 1 - Math.exp(-5.2 * safeDt);
    this.budFloatProgress += (targetFloat - this.budFloatProgress) * floatDamp;
    if (Math.abs(targetFloat - this.budFloatProgress) < 0.001) {
      this.budFloatProgress = targetFloat;
    }
    this._applyBudFloat(this.budFloatProgress);

    // 4. Living 4-Cyan LED Sequential Charging / Breathing Wave
    if (leds && leds.length > 0) {
      leds.forEach((led, idx) => {
        const wave = Math.sin(this.elapsed * 3.1 - idx * 0.65);
        const isPowerHighlight = this.activeFeature === 'battery';
        const base = isPowerHighlight ? 2.6 : 1.75;
        const amp = isPowerHighlight ? 1.55 : 0.95;
        led.mat.emissiveIntensity = Math.max(0.45, base + wave * amp);
      });
    }

    // 5. Living 3D Coral-Orange Soundwave Ribbons
    if (updateSoundwaves) {
      let energy = 1.0;
      if (this.activeFeature === 'realtime' || this.activeFeature === 'languages' || this.isBudsFloating) {
        energy = 1.38;
      } else if (this.activeFeature === 'share') {
        energy = 1.5;
      }
      updateSoundwaves(this.elapsed, energy);
    }
  }

  _applyBudFloat(progress) {
    const { earbudLeft, earbudRight } = this.stage;
    const entries = [
      { bud: earbudLeft, xSign: -1 },
      { bud: earbudRight, xSign: 1 },
    ];

    const bob = progress > 0.01 ? Math.sin(this.elapsed * 2.6) * 0.0016 * progress : 0;

    for (const { bud, xSign } of entries) {
      if (!bud || !bud.userData.dockedPos) continue;
      const dp = bud.userData.dockedPos;
      const dr = bud.userData.dockedRot;

      // Lift upward (+Y in glTF), fan slightly outward (±X), tilt gently toward viewer
      bud.position.set(
        dp.x + xSign * 0.0095 * progress,
        dp.y + 0.025 * progress + bob,
        dp.z + 0.006 * progress
      );
      bud.rotation.set(
        dr.x + 0.42 * progress,
        dr.y + xSign * 0.35 * progress,
        dr.z - xSign * 0.14 * progress
      );
    }
  }
}
