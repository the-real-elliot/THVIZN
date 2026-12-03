import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

const CLOTH_VERTEX = `
  uniform float uTime;
  uniform vec2 uMouse;
  varying float vWave;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;

    float fold1 = sin(pos.x * 1.45 + uTime * 0.55) * cos(pos.y * 1.1 + uTime * 0.35) * 0.22;
    float fold2 = sin((pos.x + pos.y) * 2.1 - uTime * 0.4) * 0.09;
    float mousePull = exp(-distance(uv, uMouse) * 4.0) * 0.14;

    pos.z += fold1 + fold2 + mousePull;
    vWave = fold1 + fold2 + mousePull;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const CLOTH_FRAGMENT = `
  uniform float uTime;
  varying float vWave;
  varying vec2 vUv;

  void main() {
    // Midnight obsidian matte cloth shading with cold slate highlights
    vec3 shadow = vec3(0.024, 0.032, 0.055);
    vec3 mid = vec3(0.055, 0.082, 0.135);
    vec3 highlight = vec3(0.145, 0.21, 0.32);

    float light = clamp(vWave * 2.3 + 0.45, 0.0, 1.0);
    vec3 col = mix(shadow, mid, smoothstep(0.0, 0.55, light));
    col = mix(col, highlight, smoothstep(0.55, 1.0, light));

    // Restrained crimson rim whisper only on steep crest edges
    float crest = smoothstep(0.24, 0.36, vWave);
    col = mix(col, vec3(0.42, 0.07, 0.09), crest * 0.14);

    // Subtle fabric weave scanline
    float weave = sin(vUv.x * 260.0) * sin(vUv.y * 260.0) * 0.015;
    col += weave;

    gl_FragColor = vec4(col, 0.85);
  }
`;

/**
 * Architectural monochrome 3D undulating textile surface using Three.js.
 * Pauses automatically outside viewport and disables on reduced motion or mobile.
 */
export const FabricShaderCanvas: React.FC<{ className?: string }> = ({ className = '' }) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [disabled, setDisabled] = useState(false);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || window.innerWidth < 768) {
      setDisabled(true);
      return;
    }

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, powerPreference: 'low-power' });
    } catch {
      setDisabled(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      42,
      Math.max(container.clientWidth, 1) / Math.max(container.clientHeight, 1),
      0.1,
      20
    );
    camera.position.z = 3.2;

    const uniforms = {
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) },
    };

    const geometry = new THREE.PlaneGeometry(7.2, 4.2, 44, 28);
    const material = new THREE.ShaderMaterial({
      vertexShader: CLOTH_VERTEX,
      fragmentShader: CLOTH_FRAGMENT,
      uniforms,
      transparent: true,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.rotation.x = -0.18;
    scene.add(mesh);

    let isVisible = false;
    let disposed = false;
    let rafId = 0;

    const obs = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
      },
      { threshold: 0.01 }
    );
    obs.observe(container);

    const onMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      uniforms.uMouse.value.x = (e.clientX - rect.left) / Math.max(rect.width, 1);
      uniforms.uMouse.value.y = 1.0 - (e.clientY - rect.top) / Math.max(rect.height, 1);
    };

    const onResize = () => {
      if (!renderer || !container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / Math.max(h, 1);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('resize', onResize);

    const start = performance.now();
    const animate = () => {
      if (disposed) return;
      rafId = window.requestAnimationFrame(animate);
      if (!isVisible || document.hidden) return;
      uniforms.uTime.value = (performance.now() - start) * 0.001;
      renderer?.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      obs.disconnect();
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('resize', onResize);
      geometry.dispose();
      material.dispose();
      renderer?.dispose();
      if (renderer?.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (disabled) return null;

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden opacity-75 ${className}`}
    />
  );
};
