import * as THREE from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export interface LogoEmblemBuildResult {
  group: THREE.Group;
  dispose: () => void;
}

// Exact smoothed vector silhouette traced from THVIZN orbital chrome/black emblem (centered optical origin [-0.0156, 0])
const RING_CONTOURS: [number, number][][] = [
  [
    [-0.368, 0.3461], [-0.3047, 0.3535], [-0.3366, 0.3481], [-0.3708, 0.3396], [-0.4071, 0.3252],
    [-0.4438, 0.3027], [-0.4782, 0.2709], [-0.5072, 0.2298], [-0.5282, 0.1807], [-0.54, 0.1251],
    [-0.5439, 0.0655], [-0.543, 0.0039], [-0.4321, -0.0672], [-0.3118, -0.1394], [-0.1828, -0.2099],
    [-0.0508, -0.2773], [-0.0488, -0.3145], [-0.1471, -0.2879], [-0.2591, -0.2542], [-0.3828, -0.2121],
    [-0.5072, -0.1639], [-0.626, -0.1117], [-0.7394, -0.0566], [-0.8496, 0.0], [-0.8381, 0.038],
    [-0.8209, 0.0811], [-0.7959, 0.1279], [-0.7649, 0.1724], [-0.7306, 0.2101], [-0.693, 0.2411],
    [-0.6482, 0.268], [-0.5905, 0.293], [-0.5186, 0.3159], [-0.4405, 0.3341],
  ],
  [
    [-0.25, 0.3535], [-0.1796, 0.3483], [-0.1124, 0.3424], [-0.0488, 0.3359], [-0.0496, 0.3253],
    [-0.0508, 0.3145], [-0.108, 0.3287], [-0.1618, 0.3404], [-0.2089, 0.3483],
  ],
  [
    [0.0176, 0.3242], [0.1458, 0.29], [0.2692, 0.2537], [0.3885, 0.2127], [0.5084, 0.1649],
    [0.6288, 0.111], [0.7427, 0.0556], [0.8477, 0.002], [0.8386, -0.0306], [0.8236, -0.0699],
    [0.7991, -0.1162], [0.7641, -0.1649], [0.7195, -0.2105], [0.6661, -0.2503], [0.6039, -0.2833],
    [0.5325, -0.3096], [0.4547, -0.3292], [0.3764, -0.3425], [0.3008, -0.3516], [0.334, -0.3455],
    [0.3712, -0.3353], [0.4112, -0.3192], [0.4487, -0.2978], [0.4796, -0.2716], [0.5037, -0.2397],
    [0.5224, -0.2008], [0.5356, -0.156], [0.5418, -0.1084], [0.5379, -0.0604], [0.5166, -0.0125],
    [0.4678, 0.0387], [0.3871, 0.0966], [0.2856, 0.158], [0.1835, 0.2135], [0.0953, 0.2569],
    [0.0195, 0.291],
  ],
  [
    [0.0176, -0.3027], [0.0815, -0.3199], [0.1424, -0.3342], [0.1983, -0.3444], [0.25, -0.3516],
    [0.1559, -0.3431], [0.0776, -0.3353], [0.0156, -0.3281],
  ],
];

// Exact 16-vertex clockwise perimeter of the 8-point THVIZN crimson starburst
const STAR_VERTICES_RAW: [number, number][] = [
  [-0.0156, 0.5664], [0.0195, 0.0879], [0.1797, 0.1699], [0.0664, 0.0371],
  [0.334, 0.002], [0.0664, -0.0352], [0.1797, -0.168], [0.0195, -0.0859],
  [-0.0156, -0.5645], [-0.0508, -0.0859], [-0.2109, -0.168], [-0.0977, -0.0352],
  [-0.3652, 0.0], [-0.0977, 0.0371], [-0.2109, 0.1699], [-0.0508, 0.0879],
];

const OPTICAL_OFFSET_X = 0.0156;
const WORLD_SCALE = 1.92;

function ensureCCW(pts: [number, number][]): [number, number][] {
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % pts.length];
    area += x1 * y2 - x2 * y1;
  }
  return area >= 0 ? pts : [...pts].reverse();
}

/**
 * Builds a crystalline 3D faceted ruby-prism starburst whose central front & rear peaks
 * form sharp ridge diamonds along each of the 8 spikes, matching THVIZN intro motion.
 */
function buildFacetedStarGeometry(): THREE.BufferGeometry {
  const ccwPts = ensureCCW(STAR_VERTICES_RAW).map(([x, y]) => ({
    x: (x + OPTICAL_OFFSET_X) * WORLD_SCALE,
    y: y * WORLD_SCALE,
    dist: Math.hypot(x + OPTICAL_OFFSET_X, y),
  }));

  const peakZ = 0.19;
  const n = ccwPts.length;
  const positions: number[] = [];

  const pushTri = (a: [number, number, number], b: [number, number, number], c: [number, number, number]) => {
    positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  };

  for (let i = 0; i < n; i++) {
    const p1 = ccwPts[i];
    const p2 = ccwPts[(i + 1) % n];

    // Inner valley notches stay thick (0.075), outer sharp rays taper smoothly toward razor tips (0.02)
    const hz1 = p1.dist < 0.2 ? 0.075 : 0.02;
    const hz2 = p2.dist < 0.2 ? 0.075 : 0.02;

    const f1: [number, number, number] = [p1.x, p1.y, hz1];
    const f2: [number, number, number] = [p2.x, p2.y, hz2];
    const b1: [number, number, number] = [p1.x, p1.y, -hz1];
    const b2: [number, number, number] = [p2.x, p2.y, -hz2];

    const apexF: [number, number, number] = [0, 0, peakZ];
    const apexB: [number, number, number] = [0, 0, -peakZ];

    // Front diamond crystal facet (CCW around +Z)
    pushTri(apexF, f1, f2);
    // Back diamond crystal facet (CCW around -Z)
    pushTri(apexB, b2, b1);
    // Crisp solid perimeter wall
    pushTri(f1, b1, b2);
    pushTri(f1, b2, f2);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds extruded beveled chrome geometry for the curved orbital eye swoosh segments.
 */
function buildOrbitRingGeometries(): THREE.BufferGeometry[] {
  const extrudeSettings: THREE.ExtrudeGeometryOptions = {
    depth: 0.1,
    bevelEnabled: true,
    bevelThickness: 0.026,
    bevelSize: 0.012,
    bevelSegments: 5,
    curveSegments: 24,
  };

  return RING_CONTOURS.map((contour) => {
    const ccw = ensureCCW(contour);
    const shape = new THREE.Shape();
    shape.moveTo((ccw[0][0] + OPTICAL_OFFSET_X) * WORLD_SCALE, ccw[0][1] * WORLD_SCALE);
    for (let i = 1; i < ccw.length; i++) {
      shape.lineTo((ccw[i][0] + OPTICAL_OFFSET_X) * WORLD_SCALE, ccw[i][1] * WORLD_SCALE);
    }
    shape.closePath();

    const rawGeo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
    rawGeo.translate(0, 0, -0.05);
    // Smooth curved outer bevels while locking sharp planar edges for true liquid chrome reflections
    const creasedGeo = toCreasedNormals(rawGeo, Math.PI * 0.26);
    rawGeo.dispose();
    return creasedGeo;
  });
}

export function build3DLogoEmblem(): LogoEmblemBuildResult {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  // Smoked Liquid Chrome for outer orbital rings
  const chromeMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#e6eef9'),
    metalness: 0.94,
    roughness: 0.1,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    reflectivity: 1.0,
    envMapIntensity: 2.8,
  });

  // Crystalline Faceted Ruby-Crimson Metal for central 8-point THVIZN starburst
  const rubyStarMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#ff1a2c'),
    emissive: new THREE.Color('#4d0009'),
    emissiveIntensity: 0.85,
    metalness: 0.44,
    roughness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    flatShading: true,
    envMapIntensity: 2.5,
  });

  materials.push(chromeMat, rubyStarMat);

  const ringGeos = buildOrbitRingGeometries();
  ringGeos.forEach((geo) => {
    geometries.push(geo);
    const mesh = new THREE.Mesh(geo, chromeMat);
    mesh.castShadow = true;
    group.add(mesh);
  });

  const starGeo = buildFacetedStarGeometry();
  geometries.push(starGeo);
  const starMesh = new THREE.Mesh(starGeo, rubyStarMat);
  starMesh.castShadow = true;
  group.add(starMesh);

  return {
    group,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
