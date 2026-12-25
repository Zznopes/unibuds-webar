import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/**
 * Configures photorealistic studio PBR lighting inspired by the UNIBUDS poster:
 * - RoomEnvironment PMREM for crisp curved reflections on the concave smoked lid & glossy bean buds
 * - Dominant front-left white specular key light
 * - Subtle warm coral-orange rim light echoing the UNIBUDS soundwave
 * - Soft cyan accent bounce reflecting the 4 battery LEDs
 */
export function setupStudioLighting(scene, renderer) {
  if (renderer) {
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;
      pmrem.dispose();
    } catch (err) {
      console.warn('PMREM RoomEnvironment skipped:', err);
    }
  }

  const hemiLight = new THREE.HemisphereLight(0xf2f4f8, 0x1c1816, 1.05);
  hemiLight.position.set(0, 3, 2);
  scene.add(hemiLight);

  const ambientLight = new THREE.AmbientLight(0xffffff, 0.35);
  scene.add(ambientLight);

  // Main key light angled front-top-left to carve the curved smoked-lid specular highlight
  const keyLight = new THREE.DirectionalLight(0xffffff, 2.5);
  keyLight.position.set(-1.8, 3.2, 2.9);
  scene.add(keyLight);

  // Warm coral-orange rim light echoing the UNIBUDS poster soundwave lines
  const coralRim = new THREE.DirectionalLight(0xff6b3d, 1.35);
  coralRim.position.set(2.4, 1.9, -2.0);
  scene.add(coralRim);

  // Soft cool fill on opposite edge for clean silhouette definition
  const coolFill = new THREE.DirectionalLight(0x6bdcff, 0.72);
  coolFill.position.set(-2.2, 1.1, -1.6);
  scene.add(coolFill);

  // Subtle localized cyan LED glow bounce
  const ledBounce = new THREE.PointLight(0x22e6ff, 0.55, 2.5);
  ledBounce.position.set(0, 0.35, 0.25);
  scene.add(ledBounce);

  return { hemiLight, ambientLight, keyLight, coralRim, coolFill, ledBounce };
}

/**
 * Soft realistic tabletop ambient-occlusion contact shadow sitting flush on the brochure paper
 * (with a subtle coral-orange aura ring that pulses gently during entrance).
 */
function createContactShadowBase() {
  const baseGroup = new THREE.Group();
  baseGroup.name = 'tabletopShadowBase';

  // Radial soft contact shadow texture
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createRadialGradient(256, 256, 36, 256, 256, 240);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.45, 'rgba(0, 0, 0, 0.42)');
  grad.addColorStop(0.72, 'rgba(0, 0, 0, 0.14)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  const shadowTex = new THREE.CanvasTexture(canvas);
  shadowTex.colorSpace = THREE.SRGBColorSpace;

  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const shadowMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.80), shadowMat);
  shadowMesh.position.z = 0.002;
  baseGroup.add(shadowMesh);

  // Subtle warm coral-orange entrance aura ring (fades to a whisper at idle)
  const auraMat = new THREE.MeshBasicMaterial({
    color: 0xff6b3d,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const auraRing = new THREE.Mesh(new THREE.RingGeometry(0.31, 0.328, 64), auraMat);
  auraRing.position.z = 0.004;
  auraRing.scale.set(1.06, 0.92, 1);
  baseGroup.add(auraRing);

  baseGroup.userData = { shadowMesh, auraRing, auraMat };
  return baseGroup;
}

/**
 * Builds the 5 parallel 3D Coral-Orange Soundwave Ribbons echoing the exact multi-line
 * waveform artwork behind the charging case in the UNIBUDS poster!
 * Coordinates are in MindAR stage space (+X right, +Y back on brochure, +Z up off brochure).
 */
function createSoundwaveRibbons() {
  const waveGroup = new THREE.Group();
  waveGroup.name = 'unibudsSoundwaves';

  const colors = [0xff8c5a, 0xff6b3d, 0xe85630, 0xc94527, 0x9e341e];
  const segments = 96;
  const width = 1.04;
  const ribbons = [];

  for (let i = 0; i < colors.length; i++) {
    const positions = new Float32Array((segments + 1) * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const mat = new THREE.LineBasicMaterial({
      color: colors[i],
      transparent: true,
      opacity: 0.86 - i * 0.11,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const line = new THREE.Line(geo, mat);
    waveGroup.add(line);
    ribbons.push({
      line,
      geo,
      mat,
      index: i,
      yOffset: 0.25 + i * 0.028, // Positioned cleanly BEHIND the open lid & case (zero overlap with wells)
      phaseOffset: i * 0.42,
      baseHeight: 0.24 + i * 0.014,
    });
  }

  function update(elapsed, energy = 1.0) {
    for (const r of ribbons) {
      const posAttr = r.geo.attributes.position;
      for (let s = 0; s <= segments; s++) {
        const u = s / segments; // 0..1 across width
        const x = (u - 0.5) * width;
        // Bell envelope so waves taper gracefully at left & right edges
        const env = Math.pow(Math.sin(u * Math.PI), 1.25);
        const wave =
          Math.sin(u * 15.5 - elapsed * 2.4 + r.phaseOffset) * 0.105 +
          Math.cos(u * 9.0 + elapsed * 1.6 - r.phaseOffset * 0.6) * 0.056;
        const z = Math.max(0.06, r.baseHeight + wave * env * energy);
        const y = r.yOffset + Math.sin(u * 6.0 + elapsed * 0.9 + r.phaseOffset) * 0.018;
        posAttr.setXYZ(s, x, y, z);
      }
      posAttr.needsUpdate = true;
    }
  }

  // Also add a slightly higher soft halo glow line behind the open lid for cinematic depth
  update(0, 1.0);
  return { waveGroup, update, ribbons };
}

/**
 * Generates the virtual tabletop brochure card for 3D Preview Mode
 * textured with the EXACT uploaded UNIBUDS poster (`assets/unibuds-poster.jpg`, 1024x576 / 16:9).
 */
export function createVirtualBrochureCard() {
  const brochureGroup = new THREE.Group();
  brochureGroup.name = 'virtualBrochureCard';

  const cardWidth = 1.60;
  const cardDepth = 0.90; // Exact 16:9 matching 1024x576 poster
  const cardThickness = 0.012;

  const edgeMat = new THREE.MeshStandardMaterial({
    color: 0x222225,
    roughness: 0.72,
    metalness: 0.08,
  });
  const bottomMat = new THREE.MeshStandardMaterial({
    color: 0x141416,
    roughness: 0.85,
  });
  const topMat = new THREE.MeshStandardMaterial({
    color: 0x2a2a2d,
    roughness: 0.52,
    metalness: 0.05,
  });

  const texLoader = new THREE.TextureLoader();
  texLoader.load(
    './assets/unibuds-poster.jpg',
    (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      topMat.map = tex;
      topMat.color.setHex(0xffffff);
      topMat.needsUpdate = true;
    },
    undefined,
    (err) => {
      console.warn('Could not load virtual poster texture:', err);
    }
  );

  const cardGeo = new THREE.BoxGeometry(cardWidth, cardThickness, cardDepth);
  const cardMesh = new THREE.Mesh(cardGeo, [edgeMat, edgeMat, topMat, bottomMat, edgeMat, edgeMat]);
  cardMesh.position.y = -cardThickness / 2;
  brochureGroup.add(cardMesh);

  return brochureGroup;
}

/**
 * Pure Three.js fallback procedural UNIBUDS model (used only if assets/product.glb fails to load).
 */
function buildProceduralUnibudsFallback() {
  const modelRoot = new THREE.Group();
  modelRoot.name = 'UnibudsFallbackRoot';

  const matteCaseMat = new THREE.MeshStandardMaterial({
    color: 0x1f1f22,
    roughness: 0.65,
    metalness: 0.08,
  });
  const smokedLidMat = new THREE.MeshPhysicalMaterial({
    color: 0x09090b,
    metalness: 0.05,
    roughness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
  });
  const glossBudMat = new THREE.MeshPhysicalMaterial({
    color: 0x0a0a0c,
    metalness: 0.08,
    roughness: 0.045,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
  });

  // Lower pebble bowl
  const bowlGeo = new THREE.SphereGeometry(0.033, 48, 24, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
  bowlGeo.scale(1.0, 0.82, 0.86);
  const bowl = new THREE.Mesh(bowlGeo, matteCaseMat);
  bowl.position.y = 0.0268;
  modelRoot.add(bowl);

  const deckGeo = new THREE.CircleGeometry(0.032, 48);
  deckGeo.rotateX(-Math.PI / 2);
  deckGeo.scale(1.0, 1.0, 0.86);
  const deck = new THREE.Mesh(deckGeo, new THREE.MeshStandardMaterial({ color: 0x141417, roughness: 0.72 }));
  deck.position.y = 0.0265;
  modelRoot.add(deck);

  // Rear-hinged openable lid pivot
  const lidPivot = new THREE.Group();
  lidPivot.name = 'CaseLidPivot';
  lidPivot.position.set(0, 0.0268, -0.0268);
  const domeGeo = new THREE.SphereGeometry(0.033, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2);
  domeGeo.scale(1.0, 0.47, 0.86);
  const lidMesh = new THREE.Mesh(domeGeo, smokedLidMat);
  lidMesh.position.set(0, 0, 0.0268);
  lidPivot.add(lidMesh);
  modelRoot.add(lidPivot);

  // 4 Cyan LEDs
  const leds = [];
  const ledZs = [0.0052, 0.0016, -0.0020, -0.0056];
  ledZs.forEach((lz, i) => {
    const ledMat = new THREE.MeshStandardMaterial({
      color: 0x22e6ff,
      emissive: 0x22e6ff,
      emissiveIntensity: 2.2,
      roughness: 0.18,
    });
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.001, 14, 10), ledMat);
    led.name = `Led${i + 1}`;
    led.position.set(0, 0.0271, lz);
    modelRoot.add(led);
    leds.push({ mesh: led, mat: ledMat });
  });

  // Two Glossy Bean Earbuds
  const makeBud = (name, xSign) => {
    const bud = new THREE.Group();
    bud.name = name;
    bud.position.set(xSign * 0.015, 0.0285, -0.0012);
    bud.rotation.y = xSign * 0.28;
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.009, 28, 18), glossBudMat);
    shell.scale.set(0.8, 0.78, 1.38);
    bud.add(shell);
    modelRoot.add(bud);
    return bud;
  };
  const earbudLeft = makeBud('EarbudLeft', -1);
  const earbudRight = makeBud('EarbudRight', 1);

  return { modelRoot, lidPivot, earbudLeft, earbudRight, leds, isCustomModel: false };
}

/**
 * Loads the Blender-sculpted `assets/product.glb` UNIBUDS model and upgrades its
 * physical clearcoat materials, LED emitters, contact shadow, and 3D coral-orange soundwaves.
 *
 * Coordinate Convention (identical across Live AR and 3D Preview Mode):
 * - `stageRoot` rests flat on the brochure plane (XY plane, z = 0).
 * - `+Z` emerges straight UP perpendicular to the brochure toward the viewer.
 * - `productPivot` sits planted at z = 0 with a bold tabletop footprint (~0.56 brochure width).
 * - `productStand` rotates glTF +Y → MindAR +Z and glTF +Z (front thumb notch) → MindAR -Y (viewer front).
 */
export async function loadProductStage({ glbPath = './assets/product.glb' } = {}) {
  const stageRoot = new THREE.Group();
  stageRoot.name = 'unibudsStageRoot';

  const baseGroup = createContactShadowBase();
  stageRoot.add(baseGroup);

  const { waveGroup, update: updateSoundwaves } = createSoundwaveRibbons();
  stageRoot.add(waveGroup);

  const productPivot = new THREE.Group();
  productPivot.name = 'productPivot';
  stageRoot.add(productPivot);

  const productStand = new THREE.Group();
  productStand.name = 'productStand';
  // Align glTF (+X right, +Y up, +Z front) -> MindAR (+X right, +Z out-of-page, -Y front facing viewer)
  productStand.rotation.x = Math.PI / 2;
  productPivot.add(productStand);

  let rig = null;

  try {
    const res = await fetch(glbPath, { method: 'GET', cache: 'no-store' });
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    const isLikelyGlb = res.ok && !contentType.includes('text/html');

    if (isLikelyGlb) {
      const arrayBuffer = await res.arrayBuffer();
      const magic = arrayBuffer.byteLength >= 4 ? new DataView(arrayBuffer).getUint32(0, true) : 0;
      if (magic === 0x46546c67) {
        const loader = new GLTFLoader();
        const gltf = await new Promise((resolve, reject) => {
          loader.parse(arrayBuffer, '', resolve, reject);
        });

        const modelRoot = gltf.scene;
        modelRoot.name = 'UnibudsGLB';

        let lidPivot = null;
        let earbudLeft = null;
        let earbudRight = null;
        const leds = [];

        // Upgrade PBR materials for authentic matte charcoal, glossy smoked dome & piano black buds
        const smokedLidMat = new THREE.MeshPhysicalMaterial({
          color: 0x0b0b0e,
          metalness: 0.06,
          roughness: 0.035,
          clearcoat: 1.0,
          clearcoatRoughness: 0.025,
          envMapIntensity: 1.55,
          transparent: true,
          opacity: 0.92,
          side: THREE.DoubleSide,
        });

        const glossBudMat = new THREE.MeshPhysicalMaterial({
          color: 0x09090c,
          metalness: 0.08,
          roughness: 0.04,
          clearcoat: 1.0,
          clearcoatRoughness: 0.025,
          envMapIntensity: 1.6,
        });

        const matteCaseMat = new THREE.MeshStandardMaterial({
          color: 0x222226,
          metalness: 0.08,
          roughness: 0.62,
          envMapIntensity: 0.72,
        });

        modelRoot.traverse((node) => {
          const n = node.name || '';
          if (n === 'CaseLidPivot') lidPivot = node;
          if (n === 'EarbudLeft') earbudLeft = node;
          if (n === 'EarbudRight') earbudRight = node;

          if (node.isMesh) {
            if (n === 'CaseBase') {
              node.material = matteCaseMat;
            } else if (n === 'CaseLid') {
              node.material = smokedLidMat;
            } else if (
              n.startsWith('EarbudLeft_Shell') ||
              n.startsWith('EarbudRight_Shell') ||
              n.startsWith('EarbudLeft_TouchCap') ||
              n.startsWith('EarbudRight_TouchCap')
            ) {
              node.material = glossBudMat;
            } else if (/^Led[1-4]$/.test(n)) {
              const ledMat = new THREE.MeshStandardMaterial({
                color: 0x22e6ff,
                emissive: 0x22e6ff,
                emissiveIntensity: 2.3,
                roughness: 0.14,
                metalness: 0.0,
              });
              node.material = ledMat;
              leds.push({ index: Number(n.replace('Led', '')), mesh: node, mat: ledMat });
            }
          }
        });

        leds.sort((a, b) => a.index - b.index);

        rig = {
          modelRoot,
          lidPivot,
          earbudLeft,
          earbudRight,
          leds,
          isCustomModel: true,
        };
      }
    }
  } catch (err) {
    console.warn('GLB load failed, using procedural UNIBUDS fallback:', err);
  }

  if (!rig) {
    rig = buildProceduralUnibudsFallback();
  }

  // Scale real-world ~67mm UNIBUDS case up to a bold ~0.58 brochure tabletop width (like reference video)
  const box = new THREE.Box3().setFromObject(rig.modelRoot);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  const targetWidth = 0.58;
  const scaleFactor = targetWidth / (size.x || 0.067);
  rig.modelRoot.scale.setScalar(scaleFactor);

  // Plant case flat bottom directly on brochure surface (y = 0 in glTF space -> z = 0 in MindAR space)
  rig.modelRoot.position.set(
    -center.x * scaleFactor,
    -box.min.y * scaleFactor,
    -center.z * scaleFactor
  );

  // Record docked earbud poses for smooth Float / Dock travel-sharing animation
  [rig.earbudLeft, rig.earbudRight].forEach((bud) => {
    if (bud) {
      bud.userData.dockedPos = bud.position.clone();
      bud.userData.dockedRot = bud.rotation.clone();
    }
  });

  productStand.add(rig.modelRoot);

  return {
    stageRoot,
    baseGroup,
    waveGroup,
    productPivot,
    productStand,
    updateSoundwaves,
    ...rig,
  };
}
