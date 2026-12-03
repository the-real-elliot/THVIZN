import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import {
  createStudioLightingEnvironment,
  createTechnicalClothTextureSet,
} from './clothTextures';
import { build3DLogoEmblem } from './logoEmblemBuilder';

interface Hero3DLogoSceneProps {
  impulseKey?: string | number;
  alt: string;
}

const VOLUMETRIC_BEAM_VERTEX = `
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPosition.xyz;
    vNormalView = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const VOLUMETRIC_BEAM_FRAGMENT = `
  uniform float uTime;
  uniform float uIntensity;
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  void main() {
    vec3 viewDir = normalize(vViewPos);
    float edgeFade = pow(abs(dot(normalize(vNormalView), viewDir)), 1.9);
    float topFade = smoothstep(0.02, 0.25, 1.0 - vUv.y);
    float bottomFade = smoothstep(0.0, 0.65, vUv.y);

    float rayStreaks = noise(vec2(vUv.x * 16.0 + uTime * 0.06, vUv.y * 2.2 - uTime * 0.03));
    float alpha = edgeFade * topFade * bottomFade * (0.45 + 0.55 * rayStreaks) * uIntensity;

    vec3 col = mix(vec3(0.76, 0.84, 0.96), vec3(1.0, 1.0, 1.0), edgeFade);
    gl_FragColor = vec4(col, alpha);
  }
`;

const ATMOSPHERE_FOG_VERTEX = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const ATMOSPHERE_FOG_FRAGMENT = `
  uniform float uTime;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 4; i++) {
      v += amp * noise(p);
      p *= 2.03;
      amp *= 0.5;
    }
    return v;
  }

  void main() {
    float n1 = fbm(vUv * vec2(3.4, 2.2) + vec2(uTime * 0.04, -uTime * 0.01));
    float n2 = fbm(vUv * vec2(6.8, 3.6) - vec2(uTime * 0.028, 0.0));
    float vapor = smoothstep(0.28, 0.84, n1 * 0.6 + n2 * 0.4);

    float vMask = smoothstep(0.02, 0.42, vUv.y) * smoothstep(0.98, 0.25, vUv.y);
    float hMask = smoothstep(0.0, 0.24, vUv.x) * smoothstep(1.0, 0.76, vUv.x);

    vec3 fogTone = mix(vec3(0.05, 0.07, 0.11), vec3(0.84, 0.88, 0.94), vapor);
    gl_FragColor = vec4(fogTone, vapor * vMask * hMask * 0.34);
  }
`;

const DUST_VERTEX = `
  attribute float aScale;
  attribute float aPhase;
  uniform float uTime;
  uniform float uPixelRatio;
  varying float vAlpha;

  void main() {
    vec3 p = position;
    p.y += sin(uTime * 0.4 + aPhase) * 0.18;
    p.x += cos(uTime * 0.28 + aPhase * 1.3) * 0.14;
    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    vAlpha = 0.35 + 0.65 * sin(uTime * 1.1 + aPhase);
    gl_PointSize = clamp(aScale * uPixelRatio * (14.0 / max(-mvPos.z, 1.0)), 1.0, 5.5);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const DUST_FRAGMENT = `
  varying float vAlpha;
  void main() {
    float d = distance(gl_PointCoord, vec2(0.5));
    if (d > 0.5) discard;
    float falloff = pow(1.0 - d * 2.0, 2.4);
    gl_FragColor = vec4(vec3(0.92, 0.95, 1.0), falloff * vAlpha * 0.58);
  }
`;

function createAngularDebrisGeometry(params: {
  seed: number;
  width: number;
  height: number;
  depth: number;
}): THREE.BufferGeometry {
  const { seed, width, height, depth } = params;
  const geo = new THREE.DodecahedronGeometry(0.65, 1);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const crease1 = Math.sin(x * 3.8 + seed * 2.1) * Math.cos(y * 3.2 - seed * 1.4);
    const crease2 = Math.cos(z * 4.1 + seed * 3.3);
    const chisel = 0.78 + crease1 * 0.28 + crease2 * 0.14;

    x *= width * chisel;
    y *= height * (y > 0 ? 1.15 : 0.85) * chisel;
    z *= depth * chisel;

    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Genuine Three.js 3D Hero Stage centered on the sculptural Chrome & Crimson-Ruby THVIZN Emblem
 * floating inside an atmospheric black volcanic cavern with volumetric rays & mirror ground.
 */
export const Hero3DLogoScene: React.FC<Hero3DLogoSceneProps> = ({ impulseKey, alt }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const spinVelocityRef = useRef(0);
  const prevImpulseRef = useRef(impulseKey);
  const [useFallback, setUseFallback] = useState(false);

  useEffect(() => {
    if (prevImpulseRef.current !== impulseKey) {
      prevImpulseRef.current = impulseKey;
      spinVelocityRef.current = 0.09;
    }
  }, [impulseKey]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isMobile = window.innerWidth < 768;
    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isMobile,
        alpha: false,
        powerPreference: isMobile ? 'low-power' : 'high-performance',
      });
    } catch {
      return;
    }

    const gl = renderer.getContext();
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    const glRenderer = debugInfo ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || '') : '';
    const isSoftwareGpu = /swiftshader|llvmpipe|softpipe|basic render/i.test(glRenderer);

    const dpr = isSoftwareGpu ? 1 : Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 2);
    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.22;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const canvas = renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(canvas);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setUseFallback(true);
    };
    canvas.addEventListener('webglcontextlost', onContextLost);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#020305');
    scene.fog = new THREE.FogExp2('#030407', 0.06);

    const studioEnv = createStudioLightingEnvironment(renderer, true);
    scene.environment = studioEnv.envMap;

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 60);
    camera.position.set(0.08, 0.12, isMobile ? 6.8 : 5.6);

    // High-contrast Monochrome Studio & Subtle Crimson Glint Lighting Rig
    const hemiLight = new THREE.HemisphereLight('#9fb0ca', '#020305', 0.25);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#ffffff', 2.8);
    keyLight.position.set(-3.4, 4.8, 2.4);
    keyLight.castShadow = !isSoftwareGpu;
    keyLight.shadow.mapSize.set(isMobile ? 512 : 1024, isMobile ? 512 : 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 16;
    keyLight.shadow.camera.left = -4;
    keyLight.shadow.camera.right = 4;
    keyLight.shadow.camera.top = 4;
    keyLight.shadow.camera.bottom = -4;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLeft = new THREE.DirectionalLight('#f4f8ff', 4.8);
    rimLeft.position.set(-4.8, 2.4, -3.2);
    scene.add(rimLeft);

    const rimRight = new THREE.SpotLight('#ffffff', 58, 20, Math.PI * 0.34, 0.58);
    rimRight.position.set(3.8, 2.6, -2.8);
    scene.add(rimRight);

    const rubyGlow = new THREE.PointLight('#ff2233', 7.5, 9.5);
    rubyGlow.position.set(0.2, -0.35, -1.1);
    scene.add(rubyGlow);

    const floorGlowSpot = new THREE.SpotLight('#dce7fa', 34, 16, Math.PI * 0.36, 0.85);
    floorGlowSpot.position.set(0.2, 3.8, -3.6);
    floorGlowSpot.target.position.set(0.2, -1.94, 0.2);
    scene.add(floorGlowSpot);
    scene.add(floorGlowSpot.target);

    const ownedGeometries: THREE.BufferGeometry[] = [];
    const ownedMaterials: THREE.Material[] = [];

    // Wet Obsidian Mirror Ground Reflector
    const mirrorGeo = new THREE.PlaneGeometry(36, 26);
    const reflector = new Reflector(mirrorGeo, {
      clipBias: 0.003,
      textureWidth: isMobile || isSoftwareGpu ? 256 : 512,
      textureHeight: isMobile || isSoftwareGpu ? 256 : 512,
      color: 0x262d38,
    });
    reflector.rotation.x = -Math.PI * 0.5;
    reflector.position.set(0, -1.96, -1.5);
    reflector.visible = !isSoftwareGpu;
    scene.add(reflector);
    ownedGeometries.push(mirrorGeo);

    const groundOverlayGeo = new THREE.PlaneGeometry(36, 26, 48, 36);
    groundOverlayGeo.rotateX(-Math.PI * 0.5);
    const gPos = groundOverlayGeo.attributes.position;
    for (let i = 0; i < gPos.count; i++) {
      const gx = gPos.getX(i);
      const gz = gPos.getZ(i);
      const radiusFactor = THREE.MathUtils.clamp(Math.hypot(gx * 0.35, gz * 0.4) - 0.85, 0, 2.2);
      const h =
        (Math.sin(gx * 0.7) * Math.cos(gz * 0.65) * 0.22 +
          Math.sin(gx * 1.8 + gz * 1.4) * 0.08) *
        radiusFactor;
      gPos.setY(i, h);
    }
    groundOverlayGeo.computeVertexNormals();
    ownedGeometries.push(groundOverlayGeo);

    const groundOverlayMat = new THREE.MeshStandardMaterial({
      color: '#030407',
      roughness: 0.14,
      metalness: 0.78,
      transparent: true,
      opacity: isSoftwareGpu ? 0.92 : 0.74,
    });
    ownedMaterials.push(groundOverlayMat);

    const groundOverlayMesh = new THREE.Mesh(groundOverlayGeo, groundOverlayMat);
    groundOverlayMesh.position.set(0, -1.94, -1.5);
    groundOverlayMesh.receiveShadow = true;
    scene.add(groundOverlayMesh);

    const texSet = createTechnicalClothTextureSet();
    const shardMat = new THREE.MeshPhysicalMaterial({
      color: '#030407',
      roughness: 0.34,
      metalness: 0.38,
      clearcoat: 0.22,
      clearcoatRoughness: 0.32,
      normalMap: texSet.rockNormalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      flatShading: true,
      envMapIntensity: 0.75,
    });
    ownedMaterials.push(shardMat);

    const crags: { w: number; h: number; d: number; pos: [number, number, number]; rot: [number, number, number]; seed: number }[] = [
      { w: 2.9, h: 1.65, d: 2.1, pos: [-4.8, -1.78, -2.9], rot: [0.1, 0.4, -0.22], seed: 1.4 },
      { w: 3.1, h: 1.95, d: 2.3, pos: [4.85, -1.6, -3.1], rot: [-0.08, -0.5, 0.24], seed: 2.8 },
      { w: 2.2, h: 1.3, d: 1.8, pos: [-2.65, -1.86, -5.6], rot: [0.12, 0.8, 0.14], seed: 4.1 },
      { w: 2.6, h: 1.9, d: 2.0, pos: [2.85, -1.62, -5.9], rot: [-0.1, -0.35, -0.16], seed: 5.9 },
    ];
    crags.forEach((c) => {
      const geo = createAngularDebrisGeometry({ seed: c.seed, width: c.w, height: c.h, depth: c.d });
      ownedGeometries.push(geo);
      const mesh = new THREE.Mesh(geo, shardMat);
      mesh.position.set(...c.pos);
      mesh.rotation.set(...c.rot);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      scene.add(mesh);
    });

    interface FloatingShard {
      mesh: THREE.Mesh;
      baseY: number;
      speed: number;
      phase: number;
      rotVel: number;
    }

    const shardConfigs = isMobile
      ? [
          { w: 0.65, h: 1.15, d: 0.55, pos: [-2.1, 1.35, -2.6] as [number, number, number], rot: [0.3, 0.5, 0.4] as [number, number, number], seed: 11, speed: 0.5, phase: 0.4, rotVel: 0.12 },
          { w: 0.78, h: 1.35, d: 0.62, pos: [2.2, 1.25, -2.3] as [number, number, number], rot: [-0.2, 1.1, -0.3] as [number, number, number], seed: 19, speed: 0.42, phase: 1.7, rotVel: -0.1 },
          { w: 0.34, h: 0.62, d: 0.3, pos: [1.55, -0.88, -0.8] as [number, number, number], rot: [0.5, 0.2, 0.3] as [number, number, number], seed: 27, speed: 0.65, phase: 2.9, rotVel: 0.18 },
        ]
      : [
          { w: 1.2, h: 2.1, d: 1.0, pos: [3.25, 1.5, -2.2] as [number, number, number], rot: [0.28, -0.6, -0.34] as [number, number, number], seed: 11, speed: 0.45, phase: 0.4, rotVel: 0.08 },
          { w: 0.9, h: 1.6, d: 0.72, pos: [-3.15, 1.35, -2.9] as [number, number, number], rot: [-0.24, 0.85, 0.38] as [number, number, number], seed: 19, speed: 0.48, phase: 1.8, rotVel: -0.09 },
          { w: 0.4, h: 0.78, d: 0.35, pos: [2.6, -1.25, -1.2] as [number, number, number], rot: [0.42, 0.35, -0.25] as [number, number, number], seed: 27, speed: 0.62, phase: 2.9, rotVel: 0.15 },
          { w: 0.34, h: 0.68, d: 0.3, pos: [-1.6, -1.06, -1.35] as [number, number, number], rot: [-0.3, -0.4, 0.5] as [number, number, number], seed: 35, speed: 0.56, phase: 2.1, rotVel: -0.14 },
        ];

    const shards: FloatingShard[] = shardConfigs.map((cfg) => {
      const geo = createAngularDebrisGeometry({ seed: cfg.seed, width: cfg.w, height: cfg.h, depth: cfg.d });
      ownedGeometries.push(geo);
      const mesh = new THREE.Mesh(geo, shardMat);
      mesh.position.set(...cfg.pos);
      mesh.rotation.set(...cfg.rot);
      mesh.castShadow = true;
      scene.add(mesh);
      return {
        mesh,
        baseY: cfg.pos[1],
        speed: cfg.speed,
        phase: cfg.phase,
        rotVel: cfg.rotVel,
      };
    });

    // Volumetric Studio Light Shafts
    const beamUniforms1 = { uTime: { value: 0 }, uIntensity: { value: 0.24 } };
    const beamUniforms2 = { uTime: { value: 0 }, uIntensity: { value: 0.17 } };

    const beamGeo1 = new THREE.CylinderGeometry(0.45, 3.8, 12, 36, 1, true);
    const beamMat1 = new THREE.ShaderMaterial({
      vertexShader: VOLUMETRIC_BEAM_VERTEX,
      fragmentShader: VOLUMETRIC_BEAM_FRAGMENT,
      uniforms: beamUniforms1,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const beam1 = new THREE.Mesh(beamGeo1, beamMat1);
    beam1.position.set(-0.35, 2.3, -2.5);
    beam1.rotation.z = -0.24;
    scene.add(beam1);

    const beamGeo2 = new THREE.CylinderGeometry(0.35, 3.0, 11, 36, 1, true);
    const beamMat2 = new THREE.ShaderMaterial({
      vertexShader: VOLUMETRIC_BEAM_VERTEX,
      fragmentShader: VOLUMETRIC_BEAM_FRAGMENT,
      uniforms: beamUniforms2,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const beam2 = new THREE.Mesh(beamGeo2, beamMat2);
    beam2.position.set(1.25, 2.4, -3.2);
    beam2.rotation.z = 0.2;
    scene.add(beam2);

    ownedGeometries.push(beamGeo1, beamGeo2);
    ownedMaterials.push(beamMat1, beamMat2);

    const mistGeo = new THREE.PlaneGeometry(18, 6.2);
    const mistUniforms = { uTime: { value: 0 } };
    const mistMat = new THREE.ShaderMaterial({
      vertexShader: ATMOSPHERE_FOG_VERTEX,
      fragmentShader: ATMOSPHERE_FOG_FRAGMENT,
      uniforms: mistUniforms,
      transparent: true,
      depthWrite: false,
    });
    const mistMesh = new THREE.Mesh(mistGeo, mistMat);
    mistMesh.position.set(0, -0.95, -2.3);
    scene.add(mistMesh);
    ownedGeometries.push(mistGeo);
    ownedMaterials.push(mistMat);

    const dustCount = isMobile ? 80 : 180;
    const dPos = new Float32Array(dustCount * 3);
    const dScale = new Float32Array(dustCount);
    const dPhase = new Float32Array(dustCount);
    for (let i = 0; i < dustCount; i++) {
      dPos[i * 3 + 0] = (Math.random() - 0.5) * 12;
      dPos[i * 3 + 1] = (Math.random() - 0.4) * 6.8;
      dPos[i * 3 + 2] = -Math.random() * 8.0 + 1.4;
      dScale[i] = 0.6 + Math.random() * 1.4;
      dPhase[i] = Math.random() * Math.PI * 2;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
    dustGeo.setAttribute('aScale', new THREE.BufferAttribute(dScale, 1));
    dustGeo.setAttribute('aPhase', new THREE.BufferAttribute(dPhase, 1));
    const dustUniforms = { uTime: { value: 0 }, uPixelRatio: { value: dpr } };
    const dustMat = new THREE.ShaderMaterial({
      vertexShader: DUST_VERTEX,
      fragmentShader: DUST_FRAGMENT,
      uniforms: dustUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    scene.add(dustPoints);
    ownedGeometries.push(dustGeo);
    ownedMaterials.push(dustMat);

    // 3D Sculpted THVIZN Chrome + Crimson Starburst Centerpiece
    const logoAnchor = new THREE.Group();
    logoAnchor.position.set(isMobile ? 0 : 0.2, isMobile ? 0.78 : 0.14, 0.35);
    logoAnchor.scale.setScalar(isMobile ? 0.58 : 0.9);
    scene.add(logoAnchor);

    const emblem = build3DLogoEmblem();
    logoAnchor.add(emblem.group);

    let composer: EffectComposer | null = null;
    let usePostComposer = false;
    if (!isMobile && !isSoftwareGpu) {
      try {
        composer = new EffectComposer(renderer);
        composer.setSize(width, height);
        composer.setPixelRatio(dpr);
        composer.addPass(new RenderPass(scene, camera));
        const bloom = new UnrealBloomPass(new THREE.Vector2(width, height), 0.22, 0.45, 0.86);
        composer.addPass(bloom);
        composer.addPass(new OutputPass());
        usePostComposer = true;
      } catch {
        composer = null;
        usePostComposer = false;
      }
    }

    let pointerX = 0;
    let pointerY = 0;
    let smoothX = 0;
    let smoothY = 0;
    let spinAccum = 0;
    let scrollRatio = 0;
    let isVisible = true;
    let rafId = 0;
    let elapsedSec = 0;
    let lastPerf = performance.now();

    const onPointerMove = (e: PointerEvent) => {
      if (!canHover) return;
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };

    const onScroll = () => {
      const h = Math.max(container.clientHeight, window.innerHeight);
      scrollRatio = THREE.MathUtils.clamp(window.scrollY / h, 0, 1);
    };

    const onResize = () => {
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      const mobileNow = window.innerWidth < 768;
      renderer.setSize(w, h, false);
      if (composer) composer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      logoAnchor.position.x = mobileNow ? 0 : 0.2;
      logoAnchor.position.y = mobileNow ? 0.78 : 0.14;
      logoAnchor.scale.setScalar(mobileNow ? 0.58 : 0.9);
    };

    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);

    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    io.observe(container);

    if (canHover) window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });

    const renderScene = (t: number) => {
      mistUniforms.uTime.value = t;
      beamUniforms1.uTime.value = t;
      beamUniforms2.uTime.value = t * 1.1;
      dustUniforms.uTime.value = t;

      if (!reducedMotion) {
        smoothX += (pointerX - smoothX) * 0.055;
        smoothY += (pointerY - smoothY) * 0.055;

        if (spinVelocityRef.current > 0.0005) {
          spinAccum += spinVelocityRef.current;
          spinVelocityRef.current *= 0.92;
        }

        logoAnchor.position.y = (isMobile ? 0.78 : 0.14) + Math.sin(t * 0.95) * 0.065 - scrollRatio * 0.32;
        logoAnchor.rotation.y = Math.sin(t * 0.42) * 0.34 + smoothX * 0.32 + spinAccum;
        logoAnchor.rotation.x = 0.055 + smoothY * 0.14;
        logoAnchor.rotation.z = Math.sin(t * 0.58) * 0.035;

        for (let i = 0; i < shards.length; i++) {
          const s = shards[i];
          s.mesh.position.y = s.baseY + Math.sin(t * s.speed + s.phase) * 0.1;
          s.mesh.rotation.y += s.rotVel * 0.0035;
        }

        camera.position.x = 0.08 + smoothX * 0.32;
        camera.position.y = 0.12 - smoothY * 0.15 - scrollRatio * 0.25;
        camera.position.z = (isMobile ? 6.8 : 5.6) - scrollRatio * 0.45;
        camera.lookAt(isMobile ? 0 : 0.1, 0.0, 0);
      } else {
        logoAnchor.rotation.y = -0.28;
        logoAnchor.rotation.x = 0.055;
        camera.lookAt(isMobile ? 0 : 0.1, 0.0, 0);
      }

      if (usePostComposer && composer) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }
    };

    let isLowPowerGpu = isSoftwareGpu;
    let slowFrameStreak = 0;

    renderScene(0.7);
    let lastRenderPerf = performance.now();

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const now = performance.now();
      const rawDt = now - lastPerf;
      const dt = Math.min(0.05, rawDt * 0.001);
      lastPerf = now;
      if (!isVisible || document.hidden) return;

      if (!isLowPowerGpu && rawDt > 85) {
        slowFrameStreak++;
        if (slowFrameStreak >= 2) {
          isLowPowerGpu = true;
          reflector.visible = false;
          groundOverlayMat.opacity = 0.94;
          usePostComposer = false;
        }
      }

      if (isSoftwareGpu && now - lastRenderPerf < 420) {
        return;
      }

      elapsedSec += dt;
      renderScene(elapsedSec);
      lastRenderPerf = performance.now();
    };

    if (!reducedMotion) {
      rafId = window.requestAnimationFrame(animate);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      io.disconnect();
      resizeObserver.disconnect();
      canvas.removeEventListener('webglcontextlost', onContextLost);
      if (canHover) window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('scroll', onScroll);

      emblem.dispose();
      reflector.dispose();
      studioEnv.dispose();
      if (composer) composer.dispose();
      ownedGeometries.forEach((g) => g.dispose());
      ownedMaterials.forEach((m) => m.dispose());
      renderer.dispose();
    };
  }, []);

  if (useFallback) {
    return (
      <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#020305]">
        <img
          src="/logos/thvizn-emblem.png"
          alt={alt}
          className="h-64 w-64 object-contain opacity-90 drop-shadow-[0_0_40px_rgba(255,44,44,0.3)]"
        />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      aria-label={alt}
      role="img"
      className="relative h-full w-full select-none bg-[#020305]"
    />
  );
};

export default Hero3DLogoScene;
