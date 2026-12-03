import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

interface HeroWebGLCanvasProps {
  imageSrc: string;
  alt: string;
}

const VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  uniform sampler2D uTexture;
  uniform vec2 uResolution;
  uniform vec2 uImageRes;
  uniform vec2 uMouse;
  uniform float uHover;
  uniform float uTime;
  uniform float uScroll;
  uniform float uReveal;

  varying vec2 vUv;

  // Lightweight hash grain
  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  // Object-fit: cover UV mapping preserving exact aspect ratio
  vec2 getCoverUv(vec2 uv, vec2 res, vec2 imgRes) {
    vec2 s = res;
    vec2 i = imgRes;
    float rs = s.x / max(s.y, 1.0);
    float ri = i.x / max(i.y, 1.0);
    vec2 newUv = uv;
    if (rs > ri) {
      float scale = rs / ri;
      newUv.y = (uv.y - 0.5) / scale + 0.5;
    } else {
      float scale = ri / rs;
      newUv.x = (uv.x - 0.5) / scale + 0.5;
    }
    return newUv;
  }

  void main() {
    vec2 uv = getCoverUv(vUv, uResolution, uImageRes);

    // Subtle scroll depth zoom + downward parallax
    float zoom = 1.0 + uScroll * 0.08 + (1.0 - uReveal) * 0.07;
    uv = (uv - 0.5) / zoom + 0.5;
    uv.y += uScroll * 0.04;

    // Cursor liquid displacement ripple
    float dist = distance(vUv, uMouse);
    float ripple = exp(-dist * 5.2) * uHover;
    float wave = sin(dist * 24.0 - uTime * 3.2) * 0.008 * ripple;
    vec2 dir = normalize(vUv - uMouse + 0.0001);

    // Entrance displacement curtain
    float revealWave = sin(vUv.y * 8.0 + uTime * 2.0) * 0.025 * (1.0 - uReveal);
    vec2 displacedUv = clamp(uv + dir * wave + vec2(revealWave, 0.0), 0.001, 0.999);

    // Subtle chromatic micro-separation on cursor movement
    float shift = 0.0022 * ripple;
    float r = texture2D(uTexture, displacedUv + vec2(shift, 0.0)).r;
    float g = texture2D(uTexture, displacedUv).g;
    float b = texture2D(uTexture, displacedUv - vec2(shift, 0.0)).b;
    vec3 color = vec3(r, g, b);

    // Monochrome film grain & contrast grade
    float grain = (hash(vUv * uResolution + fract(uTime) * 100.0) - 0.5) * 0.032;
    color += grain;

    // Smooth atmospheric vignette
    float vig = smoothstep(1.15, 0.25, length(vUv - 0.5));
    color *= mix(0.84, 1.0, vig);

    // Reveal fade from dark concrete tone
    vec3 baseConcrete = vec3(0.08, 0.08, 0.085);
    color = mix(baseConcrete, color, smoothstep(0.0, 1.0, uReveal));

    gl_FragColor = vec4(color, 1.0);
  }
`;

/**
 * Full-bleed WebGL campaign canvas with liquid displacement shader,
 * scroll-reactive zoom, analog grain, offscreen pause, and instant static fallback.
 */
export const HeroWebGLCanvas: React.FC<HeroWebGLCanvasProps> = ({ imageSrc, alt }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [useFallback, setUseFallback] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isSmallDevice = window.innerWidth < 768;
    if (reducedMotion || isSmallDevice) {
      setUseFallback(true);
      return;
    }

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: false,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      setUseFallback(true);
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    renderer.setPixelRatio(dpr);
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.domElement.className = 'block h-full w-full';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const uniforms = {
      uTexture: { value: null as THREE.Texture | null },
      uResolution: { value: new THREE.Vector2(container.clientWidth, container.clientHeight) },
      uImageRes: { value: new THREE.Vector2(1376, 768) },
      uMouse: { value: new THREE.Vector2(0.55, 0.5) },
      uHover: { value: 0 },
      uTime: { value: 0 },
      uScroll: { value: 0 },
      uReveal: { value: 0 },
    };

    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms,
      depthTest: false,
      depthWrite: false,
    });

    const geometry = new THREE.PlaneGeometry(2, 2);
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    const textureLoader = new THREE.TextureLoader();
    let disposed = false;

    textureLoader.load(
      imageSrc,
      (tex) => {
        if (disposed) {
          tex.dispose();
          return;
        }
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.generateMipmaps = false;
        uniforms.uTexture.value = tex;
        if (tex.image) {
          uniforms.uImageRes.value.set(tex.image.width || 1376, tex.image.height || 768);
        }
      },
      undefined,
      () => {
        if (!disposed) setUseFallback(true);
      }
    );

    let targetMouseX = 0.55;
    let targetMouseY = 0.5;
    let targetHover = 0;
    let isVisible = true;
    let rafId = 0;

    const onPointerMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      targetMouseX = (e.clientX - rect.left) / Math.max(rect.width, 1);
      targetMouseY = 1.0 - (e.clientY - rect.top) / Math.max(rect.height, 1);
      targetHover = 1;
    };

    const onPointerLeave = () => {
      targetHover = 0;
    };

    const onScroll = () => {
      const rect = container.getBoundingClientRect();
      const progress = Math.min(1, Math.max(0, -rect.top / Math.max(rect.height, 1)));
      uniforms.uScroll.value = progress;
    };

    const onResize = () => {
      if (!renderer || !container) return;
      renderer.setSize(container.clientWidth, container.clientHeight);
      uniforms.uResolution.value.set(container.clientWidth, container.clientHeight);
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
      },
      { threshold: 0.02 }
    );
    observer.observe(container);

    container.addEventListener('mousemove', onPointerMove, { passive: true });
    container.addEventListener('mouseleave', onPointerLeave);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);

    const startTime = performance.now();
    const render = () => {
      if (disposed) return;
      rafId = window.requestAnimationFrame(render);
      if (!isVisible || document.hidden || !uniforms.uTexture.value) return;

      const elapsed = (performance.now() - startTime) * 0.001;
      uniforms.uTime.value = elapsed;
      uniforms.uReveal.value += (1 - uniforms.uReveal.value) * 0.065;
      uniforms.uMouse.value.x += (targetMouseX - uniforms.uMouse.value.x) * 0.09;
      uniforms.uMouse.value.y += (targetMouseY - uniforms.uMouse.value.y) * 0.09;
      uniforms.uHover.value += (targetHover - uniforms.uHover.value) * 0.08;

      renderer?.render(scene, camera);
    };
    render();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
      container.removeEventListener('mousemove', onPointerMove);
      container.removeEventListener('mouseleave', onPointerLeave);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      uniforms.uTexture.value?.dispose();
      geometry.dispose();
      material.dispose();
      renderer?.dispose();
    };
  }, [imageSrc]);

  if (useFallback) {
    return (
      <img
        src={imageSrc}
        alt={alt}
        loading="eager"
        decoding="sync"
        className="h-full w-full object-cover object-center sm:object-[60%_center] transition-transform duration-700"
      />
    );
  }

  return (
    <div ref={containerRef} className="h-full w-full bg-[#121212]" role="img" aria-label={alt}>
      <img
        src={imageSrc}
        alt={alt}
        className="h-full w-full object-cover object-center opacity-40"
      />
    </div>
  );
};
