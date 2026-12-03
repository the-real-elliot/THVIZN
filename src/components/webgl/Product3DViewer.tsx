import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RotateCcw } from 'lucide-react';
import type { ProductCategory } from '../../types/store';
import { createStudioLightingEnvironment } from './clothTextures';
import {
  build3DGarmentGroup,
  mapCategoryToSilhouette,
  type GarmentBuildResult,
} from './garmentMeshBuilder';

interface Product3DViewerProps {
  category: ProductCategory;
  colorHex: string;
  productName: string;
  fallbackImage: string;
}

/**
 * Interactive Three.js 3D garment turntable for the Product Detail Page.
 * Uses soft studio HDR lightbox reflections, hollow sculpted cloth garments,
 * OrbitControls, and clean resource cleanup.
 */
export const Product3DViewer: React.FC<Product3DViewerProps> = ({
  category,
  colorHex,
  productName,
  fallbackImage,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const slotRef = useRef<THREE.Group | null>(null);
  const garmentRef = useRef<GarmentBuildResult | null>(null);
  const currentSilhouetteRef = useRef<string | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const [useFallback, setUseFallback] = useState(false);

  const silhouette = mapCategoryToSilhouette(category);

  useEffect(() => {
    const slot = slotRef.current;
    if (!slot || useFallback) return;

    if (currentSilhouetteRef.current === silhouette && garmentRef.current) {
      garmentRef.current.setColorHex(colorHex);
      return;
    }

    if (garmentRef.current) {
      slot.clear();
      garmentRef.current.dispose();
      garmentRef.current = null;
    }

    const built = build3DGarmentGroup({ silhouette, colorHex });
    slot.add(built.group);
    garmentRef.current = built;
    currentSilhouetteRef.current = silhouette;
  }, [silhouette, colorHex, useFallback]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isMobile = window.innerWidth < 768;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: isMobile ? 'low-power' : 'high-performance',
      });
    } catch {
      return;
    }

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);
    const gl = renderer.getContext();
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    const glRenderer = debugInfo ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || '') : '';
    const isSoftwareGpu = /swiftshader|llvmpipe|softpipe|basic render/i.test(glRenderer);
    const dpr = isSoftwareGpu ? 1 : Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 2);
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
    canvas.style.touchAction = 'none';
    container.innerHTML = '';
    container.appendChild(canvas);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setUseFallback(true);
    };
    canvas.addEventListener('webglcontextlost', onContextLost);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#040508');
    scene.fog = new THREE.FogExp2('#040508', 0.046);

    const studioEnv = createStudioLightingEnvironment(renderer);
    scene.environment = studioEnv.envMap;

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 40);
    camera.position.set(0.32, 0.25, isMobile ? 5.8 : 5.4);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 3.2;
    controls.maxDistance = 7.4;
    controls.minPolarAngle = Math.PI * 0.24;
    controls.maxPolarAngle = Math.PI * 0.68;
    controls.autoRotate = !reducedMotion;
    controls.autoRotateSpeed = 0.72;
    controlsRef.current = controls;

    scene.add(new THREE.HemisphereLight('#c4d2e5', '#030407', 0.6));

    const keyLight = new THREE.DirectionalLight('#ffffff', 4.2);
    keyLight.position.set(2.5, 4.5, 3.8);
    keyLight.castShadow = true;
    scene.add(keyLight);

    const rimLeft = new THREE.DirectionalLight('#f2f6ff', 4.0);
    rimLeft.position.set(-4.2, 2.0, -2.5);
    scene.add(rimLeft);

    const rimRight = new THREE.PointLight('#eef4ff', 14, 15);
    rimRight.position.set(2.6, 2.0, -2.8);
    scene.add(rimRight);

    const plinthGeo = new THREE.CircleGeometry(1.45, 48);
    plinthGeo.rotateX(-Math.PI * 0.5);
    const plinthMat = new THREE.MeshStandardMaterial({
      color: '#080b10',
      roughness: 0.18,
      metalness: 0.72,
    });
    const plinth = new THREE.Mesh(plinthGeo, plinthMat);
    plinth.position.y = -1.45;
    plinth.receiveShadow = true;
    scene.add(plinth);

    const slot = new THREE.Group();
    slot.position.y = 0.06;
    scene.add(slot);
    slotRef.current = slot;

    const built = build3DGarmentGroup({ silhouette, colorHex });
    slot.add(built.group);
    garmentRef.current = built;
    currentSilhouetteRef.current = silhouette;

    let isVisible = true;
    let rafId = 0;
    let elapsedSec = 0;
    let lastPerf = performance.now();

    const onResize = () => {
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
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

    let lastRenderPerf = performance.now();
    renderer.render(scene, camera);

    const loop = () => {
      rafId = window.requestAnimationFrame(loop);
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastPerf) * 0.001);
      lastPerf = now;
      if (!isVisible || document.hidden) return;
      if (isSoftwareGpu && now - lastRenderPerf < 180) return;
      elapsedSec += dt;
      garmentRef.current?.update(elapsedSec);
      if (!reducedMotion) {
        slot.position.y = 0.06 + Math.sin(elapsedSec * 1.25) * 0.045;
      }
      controls.update();
      renderer.render(scene, camera);
      lastRenderPerf = performance.now();
    };
    rafId = window.requestAnimationFrame(loop);

    return () => {
      window.cancelAnimationFrame(rafId);
      io.disconnect();
      resizeObserver.disconnect();
      canvas.removeEventListener('webglcontextlost', onContextLost);
      controls.dispose();
      controlsRef.current = null;
      cameraRef.current = null;
      if (garmentRef.current) {
        garmentRef.current.dispose();
        garmentRef.current = null;
      }
      slotRef.current = null;
      studioEnv.dispose();
      plinthGeo.dispose();
      plinthMat.dispose();
      renderer.dispose();
    };
  }, []);

  const handleResetCamera = () => {
    if (!cameraRef.current || !controlsRef.current) return;
    cameraRef.current.position.set(0.32, 0.25, window.innerWidth < 768 ? 5.8 : 5.4);
    controlsRef.current.target.set(0, 0, 0);
    controlsRef.current.update();
  };

  if (useFallback) {
    return (
      <div className="relative h-full w-full overflow-hidden bg-[#040508]">
        <img src={fallbackImage} alt={productName} className="h-full w-full object-cover object-center" />
      </div>
    );
  }

  return (
    <div className="relative h-full w-full select-none bg-[#040508]">
      <div
        ref={containerRef}
        aria-label={`Interactive 3D view of ${productName}`}
        className="h-full w-full cursor-grab active:cursor-grabbing"
      />
      <div className="pointer-events-none absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2 text-[10px] tracking-[0.14em] uppercase text-[#9fb0c8]">
        <span className="border border-white/15 bg-[#040508]/85 px-2.5 py-1 backdrop-blur-sm">
          Drag to orbit · Scroll / Pinch
        </span>
        <button
          type="button"
          onClick={handleResetCamera}
          className="pointer-events-auto inline-flex items-center gap-1.5 border border-white/20 bg-[#040508]/85 px-2.5 py-1 text-white backdrop-blur-sm hover:border-white transition-colors"
        >
          <RotateCcw className="h-3 w-3" /> Reset
        </button>
      </div>
    </div>
  );
};

export default Product3DViewer;
