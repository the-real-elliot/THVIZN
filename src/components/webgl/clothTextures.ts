import * as THREE from 'three';

export interface ProceduralClothTextureSet {
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  aoMap: THREE.CanvasTexture;
  rockNormalMap: THREE.CanvasTexture;
  emblemTexture: THREE.CanvasTexture;
  dispose: () => void;
}

function hash2d(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function noise2d(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2d(ix, iy);
  const b = hash2d(ix + 1, iy);
  const c = hash2d(ix, iy + 1);
  const d = hash2d(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm2d(x: number, y: number): number {
  let val = 0;
  let amp = 0.5;
  let px = x;
  let py = y;
  for (let i = 0; i < 4; i++) {
    val += amp * noise2d(px, py);
    px *= 2.02;
    py *= 2.02;
    amp *= 0.5;
  }
  return val;
}

let cachedTextureSet: ProceduralClothTextureSet | null = null;

/**
 * Generates properly mipmapped CanvasTextures for technical ripstop fabric
 * (eliminating high-frequency Moire interference) plus volcanic basalt mineral grain.
 */
export function createTechnicalClothTextureSet(): ProceduralClothTextureSet {
  if (cachedTextureSet) {
    return cachedTextureSet;
  }

  const size = 512;
  const heightField = new Float32Array(size * size);
  const rockHeight = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;

      // Soft organic cloth wrinkle FBM + subtle crosshatch technical ripstop grain (low alias risk)
      const warp = fbm2d(u * 4.5, v * 4.5);
      const fold1 = Math.sin((u * 2.2 + v * 1.6 + warp * 0.85) * Math.PI * 2.0) * 0.3;
      const fold2 = Math.cos((u * 1.4 - v * 2.8 + warp * 0.95) * Math.PI * 2.0) * 0.22;
      const ripstop = fbm2d(u * 36.0, v * 36.0) * 0.14;
      heightField[y * size + x] = 0.5 + fold1 * 0.35 + fold2 * 0.25 + ripstop;

      // Crisp fractured basalt mineral normal heightfield
      const rMacro = fbm2d(u * 6.0 + 3.1, v * 6.0 - 1.7);
      const rMicro = fbm2d(u * 24.0, v * 24.0) * 0.35;
      rockHeight[y * size + x] = THREE.MathUtils.clamp(rMacro * 0.72 + rMicro, 0, 1);
    }
  }

  const normalCanvas = document.createElement('canvas');
  normalCanvas.width = size;
  normalCanvas.height = size;
  const nCtx = normalCanvas.getContext('2d')!;
  const nImg = nCtx.createImageData(size, size);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;
  const rImg = rCtx.createImageData(size, size);

  const aoCanvas = document.createElement('canvas');
  aoCanvas.width = size;
  aoCanvas.height = size;
  const aoCtx = aoCanvas.getContext('2d')!;
  const aoImg = aoCtx.createImageData(size, size);

  const rockCanvas = document.createElement('canvas');
  rockCanvas.width = size;
  rockCanvas.height = size;
  const rkCtx = rockCanvas.getContext('2d')!;
  const rkImg = rkCtx.createImageData(size, size);

  const clothStrength = 1.65;
  const rockStrength = 2.8;

  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const idx = (y * size + x) * 4;

      // Cloth Normal + Roughness + AO
      const cDx = (heightField[y * size + xp] - heightField[y * size + xm]) * clothStrength;
      const cDy = (heightField[yp * size + x] - heightField[ym * size + x]) * clothStrength;
      const cLen = Math.hypot(cDx, cDy, 1.0) || 1;
      nImg.data[idx + 0] = Math.round(((-cDx / cLen) * 0.5 + 0.5) * 255);
      nImg.data[idx + 1] = Math.round(((-cDy / cLen) * 0.5 + 0.5) * 255);
      nImg.data[idx + 2] = Math.round(((1.0 / cLen) * 0.5 + 0.5) * 255);
      nImg.data[idx + 3] = 255;

      const hVal = THREE.MathUtils.clamp(heightField[y * size + x], 0, 1);
      const rByte = Math.round(THREE.MathUtils.lerp(246, 198, hVal));
      rImg.data[idx + 0] = rByte;
      rImg.data[idx + 1] = rByte;
      rImg.data[idx + 2] = rByte;
      rImg.data[idx + 3] = 255;

      const aoByte = Math.round(THREE.MathUtils.lerp(88, 255, hVal));
      aoImg.data[idx + 0] = aoByte;
      aoImg.data[idx + 1] = aoByte;
      aoImg.data[idx + 2] = aoByte;
      aoImg.data[idx + 3] = 255;

      // Basalt Normal
      const rkDx = (rockHeight[y * size + xp] - rockHeight[y * size + xm]) * rockStrength;
      const rkDy = (rockHeight[yp * size + x] - rockHeight[ym * size + x]) * rockStrength;
      const rkLen = Math.hypot(rkDx, rkDy, 1.0) || 1;
      rkImg.data[idx + 0] = Math.round(((-rkDx / rkLen) * 0.5 + 0.5) * 255);
      rkImg.data[idx + 1] = Math.round(((-rkDy / rkLen) * 0.5 + 0.5) * 255);
      rkImg.data[idx + 2] = Math.round(((1.0 / rkLen) * 0.5 + 0.5) * 255);
      rkImg.data[idx + 3] = 255;
    }
  }

  nCtx.putImageData(nImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  aoCtx.putImageData(aoImg, 0, 0);
  rkCtx.putImageData(rkImg, 0, 0);

  const configureMap = (canvas: HTMLCanvasElement, repeatVal = 2.0) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatVal, repeatVal);
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  };

  const normalMap = configureMap(normalCanvas, 2.0);
  const roughnessMap = configureMap(roughCanvas, 2.0);
  const aoMap = configureMap(aoCanvas, 2.0);
  const rockNormalMap = configureMap(rockCanvas, 3.0);

  const emblemCanvas = document.createElement('canvas');
  emblemCanvas.width = 256;
  emblemCanvas.height = 256;
  const eCtx = emblemCanvas.getContext('2d')!;
  eCtx.clearRect(0, 0, 256, 256);
  const cx = 128;
  const cy = 128;

  eCtx.strokeStyle = 'rgba(232, 240, 255, 0.74)';
  eCtx.lineWidth = 4;
  eCtx.beginPath();
  eCtx.ellipse(cx, cy, 86, 36, -0.35, 0, Math.PI * 2);
  eCtx.stroke();

  eCtx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  eCtx.beginPath();
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    const r = i % 2 === 0 ? (i === 0 || i === 4 ? 70 : 50) : 15;
    const px = cx + Math.sin(angle) * r;
    const py = cy + Math.cos(angle) * r;
    if (i === 0) eCtx.moveTo(px, py);
    else eCtx.lineTo(px, py);
  }
  eCtx.closePath();
  eCtx.fill();

  const emblemTexture = new THREE.CanvasTexture(emblemCanvas);
  emblemTexture.colorSpace = THREE.SRGBColorSpace;
  emblemTexture.generateMipmaps = true;
  emblemTexture.minFilter = THREE.LinearMipmapLinearFilter;

  cachedTextureSet = {
    normalMap,
    roughnessMap,
    aoMap,
    rockNormalMap,
    emblemTexture,
    dispose: () => {
      // Cached module-level procedural maps stay valid across component swaps cleanly
    },
  };
  return cachedTextureSet;
}

/**
 * Generates a high-contrast monochrome fashion studio softbox environment map via PMREMGenerator.
 */
export function createStudioLightingEnvironment(
  renderer: THREE.WebGLRenderer,
  chromeStudioWrap = false
): {
  envMap: THREE.Texture;
  dispose: () => void;
} {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(chromeStudioWrap ? '#06080d' : '#020305');

  const panelGeos: THREE.BufferGeometry[] = [];
  const panelMats: THREE.Material[] = [];

  const addSoftboxStrip = (
    w: number,
    h: number,
    pos: [number, number, number],
    rot: [number, number, number],
    colorHex: string,
    intensity: number
  ) => {
    const geo = new THREE.PlaneGeometry(w, h);
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(colorHex).multiplyScalar(intensity),
      side: THREE.DoubleSide,
    });
    panelGeos.push(geo);
    panelMats.push(mat);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(...pos);
    mesh.rotation.set(...rot);
    envScene.add(mesh);
  };

  addSoftboxStrip(10, 4, [0, 8, -2.5], [Math.PI * 0.42, 0, 0], '#ffffff', 3.2);
  addSoftboxStrip(3.2, 9, [-8, 1.8, -3.5], [0, Math.PI * 0.42, 0], '#f0f5ff', 4.4);
  addSoftboxStrip(2.8, 9, [8, 2.2, -3.0], [0, -Math.PI * 0.44, 0], '#e6eefb', 3.6);
  addSoftboxStrip(12, 2.4, [0, -6, 2], [-Math.PI * 0.48, 0, 0], '#161b24', 0.7);

  if (chromeStudioWrap) {
    // Broad studio silver-white fill cards for liquid chrome rim gradients
    addSoftboxStrip(5.5, 7.0, [-6.5, 2.4, 5.2], [0, Math.PI * 0.72, 0], '#dbe7f8', 2.4);
    addSoftboxStrip(5.5, 7.0, [6.5, 1.8, 5.2], [0, -Math.PI * 0.72, 0], '#d5e3f6', 2.1);
    addSoftboxStrip(9.0, 2.5, [0, 7.5, 3.8], [Math.PI * 0.34, 0, 0], '#ffffff', 3.0);
    addSoftboxStrip(3.0, 4.0, [0, -2.0, -7.5], [0, 0, 0], '#ff3846', 1.2);
  }

  const renderTarget = pmrem.fromScene(envScene, 0.04);

  panelGeos.forEach((g) => g.dispose());
  panelMats.forEach((m) => m.dispose());
  pmrem.dispose();

  return {
    envMap: renderTarget.texture,
    dispose: () => renderTarget.dispose(),
  };
}
