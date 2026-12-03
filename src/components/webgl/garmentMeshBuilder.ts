import * as THREE from 'three';
import type { ProductCategory } from '../../types/store';
import { createTechnicalClothTextureSet } from './clothTextures';

export type GarmentSilhouette = 'jacket' | 'hoodie' | 'tee' | 'bottoms';

const safePow = (base: number, exp: number): number => Math.pow(Math.max(0, base), exp);
const smoothstep = (edge0: number, edge1: number, x: number): number => {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
};

export interface GarmentBuildResult {
  group: THREE.Group;
  setColorHex: (hex: string) => void;
  update: (elapsed: number) => void;
  dispose: () => void;
}

export function mapCategoryToSilhouette(category?: ProductCategory): GarmentSilhouette {
  switch (category) {
    case 'jackets':
      return 'jacket';
    case 'hoodies':
      return 'hoodie';
    case 'bottoms':
    case 'cargos':
      return 'bottoms';
    default:
      return 'tee';
  }
}

/**
 * Evaluates C2-continuous torso radius profile across normalized vertical height t in [0, 1].
 * Eliminates harsh derivative seams across the mid-chest while giving relaxed drop-shoulder structure.
 */
function sampleTorsoProfile(
  t: number,
  chestWidth: number,
  chestDepth: number,
  hemWidth: number,
  pinchWaist: number
): { rx: number; rz: number } {
  const waistBlend = Math.sin(smoothstep(0.0, 0.42, t) * Math.PI);
  const chestRamp = smoothstep(0.18, 0.74, t);
  const shoulderTaper = smoothstep(0.7, 1.0, t);

  const rxBase = THREE.MathUtils.lerp(hemWidth, chestWidth, chestRamp) - hemWidth * (1 - pinchWaist) * waistBlend * 0.65;
  const rx = THREE.MathUtils.lerp(rxBase, 0.35, shoulderTaper);

  const rzBase = THREE.MathUtils.lerp(chestDepth * 0.88, chestDepth, chestRamp) - chestDepth * 0.08 * waistBlend;
  const rz = THREE.MathUtils.lerp(rzBase, 0.28, shoulderTaper);

  return { rx, rz };
}

/**
 * Generates an open-ended, sculpted heavy cloth torso shell with smooth C2 chest drapery,
 * organic diagonal tension creases, dropped shoulder transition, and wind-billowed hem.
 */
function buildDrapedTorsoGeometry(params: {
  height: number;
  chestWidth: number;
  chestDepth: number;
  hemWidth: number;
  pinchWaist: number;
  windBias?: number;
  creaseIntensity?: number;
}): THREE.BufferGeometry {
  const {
    height,
    chestWidth,
    chestDepth,
    hemWidth,
    pinchWaist,
    windBias = 0.08,
    creaseIntensity = 1.0,
  } = params;
  const radialSegs = 88;
  const heightSegs = 64;
  const geo = new THREE.CylinderGeometry(1, 1, height, radialSegs, heightSegs, true);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);

    const t = THREE.MathUtils.clamp((vy + height * 0.5) / height, 0, 1);
    const angle = Math.atan2(vz, vx);
    const frontness = Math.sin(angle); // +1 front center, -1 back center
    const sideAmount = Math.abs(Math.cos(angle)); // 1 at left/right flanks

    const { rx, rz } = sampleTorsoProfile(t, chestWidth, chestDepth, hemWidth, pinchWaist);

    // Subtle relaxed shoulder slope + front scooped collar drop
    let finalY = vy;
    const topBlend = smoothstep(0.66, 1.0, t);
    finalY -= sideAmount * 0.16 * topBlend * (1 - topBlend * 0.35);
    finalY -= Math.max(0, frontness) * 0.125 * safePow(topBlend, 1.35);

    // Organic wind-fluttered hem billows
    const hemFloatWave =
      safePow(1 - t, 1.4) *
      creaseIntensity *
      (Math.sin(angle * 4.0 + 0.55) * 0.055 + Math.cos(angle * 3.0 - 0.65) * 0.042);

    // Crisp asymmetric diagonal streetwear tension folds across chest and flank ribs
    const diagLeft =
      Math.sin(angle * 3.5 - t * 7.2 + 0.4) *
      0.03 *
      creaseIntensity *
      Math.sin(t * Math.PI);
    const diagRight =
      Math.cos(angle * 5.0 + t * 8.4 - 0.3) *
      0.02 *
      creaseIntensity *
      smoothstep(0.08, 0.88, t);

    // Subtle center storm-placket step fold on front (+Z)
    const centerPlacketLift =
      frontness > 0 ? Math.exp(-Math.pow(Math.cos(angle) - 0.02, 2) * 34.0) * 0.024 : 0;

    // Gentle boxy chest fullness without balloon bulge
    const chestCurve = frontness > 0 ? 1.0 + 0.1 * Math.sin(t * Math.PI * 0.85) : 0.94;

    // Zero-gravity wind sway pushing lower hem subtly backward/sideways
    const swayX = safePow(1 - t, 1.55) * windBias;
    const swayZ = -safePow(1 - t, 1.65) * Math.abs(windBias) * 1.15;

    const displacement = hemFloatWave + diagLeft + diagRight + centerPlacketLift;
    const finalX = Math.cos(angle) * (rx + displacement * 0.72) + swayX;
    const finalZ = Math.sin(angle) * (rz * chestCurve + displacement) + swayZ;

    pos.setXYZ(i, finalX, finalY, finalZ);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates an articulated dropped-shoulder cloth sleeve with deep armscye blending,
 * gravity-draped flat shoulder top, and crisp elbow/forearm wrinkle folds.
 */
function buildArticulatedClothSleeve(params: {
  points: THREE.Vector3[];
  shoulderRadius: number;
  bicepRadius: number;
  cuffRadius: number;
  creaseDepth?: number;
}): THREE.BufferGeometry {
  const { points, shoulderRadius, bicepRadius, cuffRadius, creaseDepth = 0.024 } = params;
  const curve = new THREE.CatmullRomCurve3(points);
  const segsAlong = 64;
  const radialSegs = 40;

  const frames = curve.computeFrenetFrames(segsAlong, false);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segsAlong; i++) {
    const t = i / segsAlong;
    const pt = curve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];

    // Smooth continuous bicep -> forearm -> structured cuff taper
    const shoulderBlend = smoothstep(0.0, 0.24, t);
    const cuffBlend = smoothstep(0.24, 0.9, t);
    const cuffTuck = smoothstep(0.88, 1.0, t);

    let rad = THREE.MathUtils.lerp(shoulderRadius, bicepRadius, shoulderBlend);
    rad = THREE.MathUtils.lerp(rad, cuffRadius * 1.09, cuffBlend);
    rad = THREE.MathUtils.lerp(rad, cuffRadius, cuffTuck);

    const elbowZone = Math.exp(-Math.pow((t - 0.5) / 0.18, 2));
    const forearmZone = smoothstep(0.35, 0.92, t);

    for (let j = 0; j <= radialSegs; j++) {
      const theta = (j / radialSegs) * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      // Asymmetric elbow compression + spiraling diagonal heavyweight nylon fold creases
      const innerBendPinch = Math.max(0, sinT) * elbowZone * (-0.026);
      const spiralFolds =
        (Math.sin(t * Math.PI * 7.5 + theta * 2.0) * 0.65 +
          Math.cos(t * Math.PI * 11.0 - theta * 3.0) * 0.35) *
        creaseDepth *
        (0.3 + 0.7 * forearmZone);

      // Slightly compress the top shoulder contour so arm hangs cleanly instead of ballooning
      const topFlatten = smoothstep(0.35, 0.0, t) * Math.max(0, -sinT) * 0.032;

      const rSample = Math.max(0.06, rad + innerBendPinch + spiralFolds - topFlatten);
      const ovalX = rSample * 1.06;
      const ovalY = rSample * 0.91;

      const vx = pt.x + N.x * (cosT * ovalX) + B.x * (sinT * ovalY);
      const vy = pt.y + N.y * (cosT * ovalX) + B.y * (sinT * ovalY);
      const vz = pt.z + N.z * (cosT * ovalX) + B.z * (sinT * ovalY);

      positions.push(vx, vy, vz);
      uvs.push(j / radialSegs, t);
    }
  }

  const rowLen = radialSegs + 1;
  for (let i = 0; i < segsAlong; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * rowLen + j;
      const b = (i + 1) * rowLen + j;
      const c = (i + 1) * rowLen + (j + 1);
      const d = i * rowLen + (j + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates an open-front high funnel streetwear collar aligned with +Z front opening (theta=0 gap).
 */
function buildUpturnedCollarGeometry(): THREE.BufferGeometry {
  // Gap centered around theta = 0 (+Z front opening)
  const geo = new THREE.CylinderGeometry(0.37, 0.355, 0.32, 64, 18, true, 0.24, Math.PI * 2 - 0.48);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = THREE.MathUtils.clamp((y + 0.16) / 0.32, 0, 1);
    const angle = Math.atan2(z, x);

    const flare = safePow(t, 1.35) * 0.08;
    const wave = Math.sin(angle * 5.0 + t * 2.2) * 0.012 * t;
    const leanBack = -safePow(t, 1.2) * 0.045;

    pos.setXYZ(i, x * (1.02 + flare + wave), y + wave * 0.3, (z + leanBack) * (0.85 + flare + wave));
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates a resting dropped streetwear hood cowl nested organically behind the collar.
 */
function buildRearHoodDrapeGeometry(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.41, 40, 28, Math.PI * 0.15, Math.PI * 1.7, 0.18, Math.PI * 0.62);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const angle = Math.atan2(z, x);
    const fold = Math.sin(angle * 4.0 + y * 5.5) * 0.022;
    pos.setXYZ(i, x * 0.94 + fold * 0.4, y * 1.05 - Math.max(0, z) * 0.12, z * 1.1 + fold);
  }
  geo.computeVertexNormals();
  return geo;
}

function attachClothWindShader(
  material: THREE.MeshPhysicalMaterial,
  timeUniform: { value: number }
) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = timeUniform;
    shader.vertexShader =
      `uniform float uWindTime;\n` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        float windMask = clamp((-transformed.y + 0.55) * 0.42, 0.0, 1.0);
        float gust = sin(uWindTime * 1.4 + transformed.x * 2.1 + transformed.y * 1.5) * 0.014
                   + cos(uWindTime * 2.1 - transformed.z * 2.6) * 0.008;
        transformed.z += gust * windMask;
        transformed.x += sin(uWindTime * 1.05 + transformed.y * 1.7) * 0.008 * windMask;
        `
      );
  };
  material.customProgramCacheKey = () => 'thvizn-cloth-wind-v3';
}

export function build3DGarmentGroup(options: {
  silhouette: GarmentSilhouette;
  colorHex?: string;
}): GarmentBuildResult {
  const { silhouette, colorHex = '#090a0d' } = options;
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const clothTextures = createTechnicalClothTextureSet();
  const windTimeUniform = { value: 0 };

  const computeCalibratedColor = (hex: string) => {
    const col = new THREE.Color(hex);
    const hsl = { h: 0, s: 0, l: 0 };
    col.getHSL(hsl);
    if (hsl.l < 0.14) {
      // Deep jet-black carbon shell so face interiors hold shadow depth while sharp rims glint silver-white
      col.setHSL(0.61, 0.06, 0.02);
    }
    return col;
  };

  const baseColor = computeCalibratedColor(colorHex);
  const isTechShell = silhouette === 'jacket' || silhouette === 'bottoms';

  const outerFabricMat = new THREE.MeshPhysicalMaterial({
    color: baseColor,
    roughness: isTechShell ? 0.9 : 0.96,
    roughnessMap: clothTextures.roughnessMap,
    normalMap: clothTextures.normalMap,
    normalScale: new THREE.Vector2(isTechShell ? 1.25 : 0.85, isTechShell ? 1.25 : 0.85),
    aoMap: clothTextures.aoMap,
    aoMapIntensity: 0.9,
    metalness: 0.01,
    sheen: isTechShell ? 0.44 : 0.56,
    sheenRoughness: isTechShell ? 0.54 : 0.7,
    sheenColor: new THREE.Color('#c2d1e8'),
    envMapIntensity: isTechShell ? 0.42 : 0.35,
    side: THREE.FrontSide,
  });
  attachClothWindShader(outerFabricMat, windTimeUniform);

  const innerLiningMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#020305'),
    roughness: 0.9,
    metalness: 0.02,
    side: THREE.BackSide,
    polygonOffset: true,
    polygonOffsetFactor: 2,
    polygonOffsetUnits: 2,
  });

  const ribTrimMat = new THREE.MeshStandardMaterial({
    color: baseColor.clone().multiplyScalar(0.88),
    roughness: 0.9,
    metalness: 0.02,
    normalMap: clothTextures.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
  });

  const hardwareMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#444e60'),
    roughness: 0.28,
    metalness: 0.88,
    envMapIntensity: 1.4,
  });

  const emblemMat = new THREE.MeshStandardMaterial({
    map: clothTextures.emblemTexture,
    transparent: true,
    opacity: 0.9,
    roughness: 0.42,
    metalness: 0.35,
    depthWrite: false,
  });

  materials.push(outerFabricMat, innerLiningMat, ribTrimMat, hardwareMat, emblemMat);

  const registerGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };

  const group = new THREE.Group();

  if (silhouette === 'bottoms') {
    const waistGeo = registerGeo(
      buildDrapedTorsoGeometry({
        height: 0.42,
        chestWidth: 0.54,
        chestDepth: 0.36,
        hemWidth: 0.58,
        pinchWaist: 0.95,
        windBias: 0,
        creaseIntensity: 0.7,
      })
    );
    const waistOuter = new THREE.Mesh(waistGeo, outerFabricMat);
    const waistInner = new THREE.Mesh(waistGeo, innerLiningMat);
    waistOuter.position.y = 0.98;
    waistInner.position.y = 0.98;
    group.add(waistOuter, waistInner);

    [
      [
        new THREE.Vector3(-0.27, 0.94, 0.0),
        new THREE.Vector3(-0.3, 0.36, 0.05),
        new THREE.Vector3(-0.34, -0.35, -0.02),
        new THREE.Vector3(-0.37, -1.04, -0.08),
      ],
      [
        new THREE.Vector3(0.27, 0.94, 0.0),
        new THREE.Vector3(0.3, 0.36, 0.09),
        new THREE.Vector3(0.34, -0.35, 0.14),
        new THREE.Vector3(0.36, -1.02, 0.04),
      ],
    ].forEach((curvePts, idx) => {
      const legGeo = registerGeo(
        buildArticulatedClothSleeve({
          points: curvePts,
          shoulderRadius: 0.34,
          bicepRadius: 0.33,
          cuffRadius: 0.27,
          creaseDepth: 0.018,
        })
      );
      const legMesh = new THREE.Mesh(legGeo, outerFabricMat);
      const legInner = new THREE.Mesh(legGeo, innerLiningMat);
      legMesh.castShadow = true;
      group.add(legMesh, legInner);

      const pocketGeo = registerGeo(new THREE.BoxGeometry(0.14, 0.44, 0.28, 2, 2, 2));
      const pocket = new THREE.Mesh(pocketGeo, outerFabricMat);
      pocket.position.set(idx === 0 ? -0.58 : 0.58, 0.08, idx === 0 ? 0.04 : 0.12);
      pocket.rotation.y = idx === 0 ? -0.15 : 0.15;
      group.add(pocket);
    });

    return {
      group,
      setColorHex: (nextHex: string) => {
        const nextCol = computeCalibratedColor(nextHex);
        outerFabricMat.color.copy(nextCol);
        ribTrimMat.color.copy(nextCol).multiplyScalar(0.88);
      },
      update: (elapsed: number) => {
        windTimeUniform.value = elapsed;
      },
      dispose: () => {
        geometries.forEach((g) => g.dispose());
        materials.forEach((m) => m.dispose());
        clothTextures.dispose();
      },
    };
  }

  const isTee = silhouette === 'tee';
  const isJacket = silhouette === 'jacket';
  const isHoodie = silhouette === 'hoodie';

  const torsoHeight = isTee ? 1.82 : 1.96;
  const torsoGeo = registerGeo(
    buildDrapedTorsoGeometry({
      height: torsoHeight,
      chestWidth: isTee ? 0.78 : 0.78,
      chestDepth: isTee ? 0.42 : 0.46,
      hemWidth: isTee ? 0.84 : 0.72,
      pinchWaist: isTee ? 0.97 : 0.94,
      windBias: isJacket ? -0.075 : 0.03,
      creaseIntensity: isJacket ? 1.15 : 0.9,
    })
  );

  const torsoOuter = new THREE.Mesh(torsoGeo, outerFabricMat);
  const torsoInner = new THREE.Mesh(torsoGeo, innerLiningMat);
  torsoOuter.castShadow = true;
  group.add(torsoOuter, torsoInner);

  if (isJacket) {
    // High funnel collar seated cleanly inside neck opening with front zip gap facing +Z
    const collarGeo = registerGeo(buildUpturnedCollarGeometry());
    const collarOuter = new THREE.Mesh(collarGeo, outerFabricMat);
    const collarInner = new THREE.Mesh(collarGeo, innerLiningMat);
    collarOuter.position.set(0, torsoHeight * 0.5 - 0.06, -0.01);
    collarOuter.rotation.x = 0.06;
    collarInner.position.copy(collarOuter.position);
    collarInner.rotation.copy(collarOuter.rotation);
    collarOuter.castShadow = true;
    group.add(collarOuter, collarInner);

    // Sculpted rear hood cowl tucked behind upturned funnel collar
    const hoodCowlGeo = registerGeo(buildRearHoodDrapeGeometry());
    const hoodCowlOuter = new THREE.Mesh(hoodCowlGeo, outerFabricMat);
    const hoodCowlInner = new THREE.Mesh(hoodCowlGeo, innerLiningMat);
    hoodCowlOuter.position.set(0, torsoHeight * 0.5 + 0.04, -0.2);
    hoodCowlOuter.rotation.set(-0.34, Math.PI, 0);
    hoodCowlInner.position.copy(hoodCowlOuter.position);
    hoodCowlInner.rotation.copy(hoodCowlOuter.rotation);
    hoodCowlOuter.castShadow = true;
    group.add(hoodCowlOuter, hoodCowlInner);

    // Sculpted flush overlapping front storm placket contoured along the torso center curve
    const placketPts: THREE.Vector3[] = [];
    for (let s = 0; s <= 14; s++) {
      const kt = s / 14;
      const py = THREE.MathUtils.lerp(-torsoHeight * 0.46, torsoHeight * 0.42, kt);
      const { rz } = sampleTorsoProfile(kt, 0.78, 0.46, 0.72, 0.94);
      const chestMul = 1.0 + 0.1 * Math.sin(kt * Math.PI * 0.85);
      placketPts.push(new THREE.Vector3(0.012, py, rz * chestMul + 0.025));
    }
    const placketGeo = registerGeo(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(placketPts), 32, 0.032, 8, false)
    );
    placketGeo.scale(1.5, 1.0, 0.35);
    const placket = new THREE.Mesh(placketGeo, outerFabricMat);
    placket.castShadow = true;
    group.add(placket);

    // Fine gunmetal YKK zipper pull tucked near upper storm flap
    const zipSliderGeo = registerGeo(new THREE.BoxGeometry(0.018, 0.052, 0.012));
    const zipSlider = new THREE.Mesh(zipSliderGeo, hardwareMat);
    zipSlider.position.set(-0.014, 0.62, 0.48);
    zipSlider.rotation.x = -0.22;
    group.add(zipSlider);

    // Flush diagonal cloth welt pocket seams contoured tightly to waist flanks
    [
      { x: -0.44, y: -0.34, z: 0.39, ry: -0.52, rz: 0.14 },
      { x: 0.44, y: -0.34, z: 0.39, ry: 0.52, rz: -0.14 },
    ].forEach((pCfg) => {
      const weltGeo = registerGeo(new THREE.BoxGeometry(0.022, 0.24, 0.014, 1, 4, 1));
      const welt = new THREE.Mesh(weltGeo, outerFabricMat);
      welt.position.set(pCfg.x, pCfg.y, pCfg.z);
      welt.rotation.y = pCfg.ry;
      welt.rotation.z = pCfg.rz;
      group.add(welt);
    });
  } else if (isHoodie) {
    const hoodGeo = registerGeo(buildRearHoodDrapeGeometry());
    const hoodOuter = new THREE.Mesh(hoodGeo, outerFabricMat);
    const hoodInner = new THREE.Mesh(hoodGeo, innerLiningMat);
    hoodOuter.scale.set(1.02, 1.18, 1.1);
    hoodOuter.position.set(0, torsoHeight * 0.5 + 0.08, -0.14);
    hoodOuter.rotation.set(-0.28, Math.PI, 0);
    hoodInner.scale.copy(hoodOuter.scale);
    hoodInner.position.copy(hoodOuter.position);
    hoodInner.rotation.copy(hoodOuter.rotation);
    group.add(hoodOuter, hoodInner);

    const pouchGeo = registerGeo(new THREE.BoxGeometry(0.8, 0.42, 0.08, 4, 4, 2));
    const pouch = new THREE.Mesh(pouchGeo, outerFabricMat);
    pouch.position.set(0, -0.44, 0.42);
    group.add(pouch);
  } else {
    const crewCollarGeo = registerGeo(new THREE.TorusGeometry(0.325, 0.044, 16, 48));
    const crewCollar = new THREE.Mesh(crewCollarGeo, ribTrimMat);
    crewCollar.rotation.x = Math.PI * 0.48;
    crewCollar.scale.set(1.06, 0.82, 1.0);
    crewCollar.position.set(0, torsoHeight * 0.5 - 0.05, 0.01);
    group.add(crewCollar);
  }

  // Dropped-shoulder sleeve curves deeply nested inside torso yoke with dynamic asymmetric motion
  const sleeveConfigs = isTee
    ? [
        [
          new THREE.Vector3(-0.46, 0.52, -0.02),
          new THREE.Vector3(-0.78, 0.38, 0.02),
          new THREE.Vector3(-1.0, 0.1, 0.07),
          new THREE.Vector3(-1.1, -0.15, 0.11),
        ],
        [
          new THREE.Vector3(0.46, 0.52, -0.02),
          new THREE.Vector3(0.78, 0.38, 0.02),
          new THREE.Vector3(1.02, 0.12, 0.04),
          new THREE.Vector3(1.14, -0.09, 0.07),
        ],
      ]
    : [
        // Viewer-left sleeve: dropped shoulder swept subtly down/forward with relaxed elbow bend
        [
          new THREE.Vector3(-0.44, 0.54, -0.02),
          new THREE.Vector3(-0.74, 0.42, -0.01),
          new THREE.Vector3(-0.96, -0.02, 0.05),
          new THREE.Vector3(-1.02, -0.46, 0.24),
          new THREE.Vector3(-0.95, -0.82, 0.46),
        ],
        // Viewer-right sleeve: swept dynamically outward & wind-blown like reference campaign jacket
        [
          new THREE.Vector3(0.44, 0.54, -0.02),
          new THREE.Vector3(0.78, 0.4, 0.01),
          new THREE.Vector3(1.06, -0.04, 0.04),
          new THREE.Vector3(1.26, -0.44, 0.18),
          new THREE.Vector3(1.38, -0.76, 0.36),
        ],
      ];

  sleeveConfigs.forEach((curvePts, sIdx) => {
    const sleeveGeo = registerGeo(
      buildArticulatedClothSleeve({
        points: curvePts,
        shoulderRadius: isTee ? 0.295 : 0.27,
        bicepRadius: isTee ? 0.275 : 0.25,
        cuffRadius: isTee ? 0.24 : isJacket ? 0.158 : 0.15,
        creaseDepth: isTee ? 0.014 : 0.025,
      })
    );
    const sleeveMesh = new THREE.Mesh(sleeveGeo, outerFabricMat);
    const sleeveInner = new THREE.Mesh(sleeveGeo, innerLiningMat);
    sleeveMesh.castShadow = true;
    group.add(sleeveMesh, sleeveInner);

    if (isJacket) {
      const endPt = curvePts[curvePts.length - 1];
      const cuffStrapGeo = registerGeo(new THREE.TorusGeometry(0.156, 0.02, 12, 28));
      const cuffStrap = new THREE.Mesh(cuffStrapGeo, ribTrimMat);
      cuffStrap.position.copy(endPt);
      cuffStrap.rotation.x = Math.PI * 0.34;
      cuffStrap.rotation.y = sIdx === 0 ? -0.22 : 0.42;
      group.add(cuffStrap);
    }
  });

  // THVIZN Silver Star/Orbital Crest placed cleanly flush outside torso front chest surface
  const emblemSize = isTee ? 0.6 : 0.21;
  const emblemGeo = registerGeo(new THREE.PlaneGeometry(emblemSize, emblemSize));
  const emblemMesh = new THREE.Mesh(emblemGeo, emblemMat);
  if (isTee) {
    emblemMesh.position.set(0, 0.22, 0.51);
  } else {
    emblemMesh.position.set(-0.29, 0.34, 0.485);
    emblemMesh.rotation.set(-0.08, -0.34, 0);
  }
  group.add(emblemMesh);

  return {
    group,
    setColorHex: (nextHex: string) => {
      const nextCol = computeCalibratedColor(nextHex);
      outerFabricMat.color.copy(nextCol);
      ribTrimMat.color.copy(nextCol).multiplyScalar(0.88);
    },
    update: (elapsed: number) => {
      windTimeUniform.value = elapsed;
    },
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      clothTextures.dispose();
    },
  };
}
