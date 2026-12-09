/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Layer 0: The Void (Three.js / WebGL Interactive Background Canvas)
 * SGX Grimoire v2026.5 · Deep Charcoal Blue #244156 · Constellation Nodes · Industrial Grid
 */

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { IS_DEBUG_MODE, pushVoidDebugSnapshot } from '../debug/debugTelemetry';
import { disposeObject3D } from '../utils/threeDispose';

export interface IguanaVoidCanvasProps {
  maxPixelRatio?: number;
  particleCount?: number;
  paused?: boolean;
  onContextLost?: () => void;
}

const MAX_VOID_PARTICLES = 240;

export const IguanaVoidCanvas: React.FC<IguanaVoidCanvasProps> = ({
  maxPixelRatio = 1.5,
  particleCount = MAX_VOID_PARTICLES,
  paused = false,
  onContextLost
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const dynamicRefs = useRef<{
    renderer: THREE.WebGLRenderer | null;
    particleGeo: THREE.BufferGeometry | null;
    maxPixelRatio: number;
    particleCount: number;
    paused: boolean;
    onContextLost?: () => void;
    emitVoidDebug: (() => void) | null;
    syncLoopState: (() => void) | null;
  }>({
    renderer: null,
    particleGeo: null,
    maxPixelRatio,
    particleCount,
    paused,
    onContextLost,
    emitVoidDebug: null,
    syncLoopState: null
  });

  dynamicRefs.current.maxPixelRatio = maxPixelRatio;
  dynamicRefs.current.particleCount = Math.max(0, Math.min(MAX_VOID_PARTICLES, particleCount));
  dynamicRefs.current.paused = paused;
  dynamicRefs.current.onContextLost = onContextLost;

  useEffect(() => {
    const renderer = dynamicRefs.current.renderer;
    const container = mountRef.current;
    if (renderer && container) {
      const nextPr = Math.min(window.devicePixelRatio || 1, maxPixelRatio);
      if (renderer.getPixelRatio() !== nextPr) {
        renderer.setPixelRatio(nextPr);
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || window.innerHeight;
        if (w > 0 && h > 0) {
          renderer.setSize(w, h, false);
        }
        dynamicRefs.current.emitVoidDebug?.();
      }
    }
    const geo = dynamicRefs.current.particleGeo;
    if (geo) {
      geo.setDrawRange(0, Math.max(0, Math.min(MAX_VOID_PARTICLES, particleCount)));
    }
  }, [maxPixelRatio, particleCount]);

  useEffect(() => {
    dynamicRefs.current.syncLoopState?.();
  }, [paused]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // 1. Scene setup
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x244156);
    scene.fog = new THREE.FogExp2(0x162937, 0.025);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 100);
    camera.position.set(0, 4, 18);
    camera.lookAt(0, 0, 0);

    let renderer: THREE.WebGLRenderer | null = null;
    let voidLostCount = 0;
    let voidRestoredCount = 0;
    let isVoidLost = false;
    let isIntersecting = true;
    let isDisposed = false;
    let animId = 0;
    const clock = new THREE.Clock();

    const emitVoidDebug = () => {
      if (!IS_DEBUG_MODE || !renderer) return;
      pushVoidDebugSnapshot({
        devicePixelRatio:
          typeof window !== 'undefined' && Number.isFinite(window.devicePixelRatio)
            ? window.devicePixelRatio
            : 1,
        appliedPixelRatio: renderer.getPixelRatio(),
        canvasWidthPx: renderer.domElement.width,
        canvasHeightPx: renderer.domElement.height,
        contextLostCount: voidLostCount,
        contextRestoredCount: voidRestoredCount,
        isContextLost: isVoidLost,
        updatedAtMs: performance.now()
      });
    };

    const canAnimate = () =>
      !isDisposed &&
      !isVoidLost &&
      isIntersecting &&
      !dynamicRefs.current.paused &&
      !(typeof document !== 'undefined' && document.hidden);

    const animate = () => {
      if (!canAnimate() || !renderer) {
        animId = 0;
        return;
      }

      // Clamp delta so resuming after pause never causes a sudden camera or rotation jump
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;

      // Gentle orbital drifts
      particles.rotation.y = elapsed * 0.04;
      particles.rotation.x = Math.sin(elapsed * 0.03) * 0.1;
      gridHelper.rotation.y = elapsed * 0.015;

      // Camera parallax damping
      camera.position.x = THREE.MathUtils.damp(camera.position.x, targetX * 3, 2.5, delta);
      camera.position.y = THREE.MathUtils.damp(
        camera.position.y,
        4 - targetY * 2 - scrollY * 0.003,
        2.5,
        delta
      );
      camera.lookAt(0, -scrollY * 0.002, 0);

      renderer.render(scene, camera);
      animId = 0;
      if (canAnimate()) {
        animId = requestAnimationFrame(animate);
      }
    };

    const syncLoopState = () => {
      if (!canAnimate()) {
        if (animId !== 0) {
          cancelAnimationFrame(animId);
          animId = 0;
        }
      } else if (animId === 0) {
        clock.getDelta();
        animId = requestAnimationFrame(animate);
      }
    };
    dynamicRefs.current.syncLoopState = syncLoopState;

    const handleVoidContextLost = (e: Event) => {
      e.preventDefault();
      isVoidLost = true;
      voidLostCount += 1;
      console.warn('IguanaVoidCanvas: WebGL context lost.');
      syncLoopState();
      dynamicRefs.current.onContextLost?.();
      emitVoidDebug();
    };

    const handleVoidContextRestored = () => {
      isVoidLost = false;
      voidRestoredCount += 1;
      emitVoidDebug();
      syncLoopState();
    };

    try {
      renderer = new THREE.WebGLRenderer({
        powerPreference: 'high-performance',
        antialias: false,
        alpha: false
      });
      renderer.setSize(width, height, false);
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.display = 'block';
      renderer.setPixelRatio(
        Math.min(window.devicePixelRatio || 1, dynamicRefs.current.maxPixelRatio)
      );
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.0;

      renderer.domElement.addEventListener('webglcontextlost', handleVoidContextLost, false);
      renderer.domElement.addEventListener('webglcontextrestored', handleVoidContextRestored, false);

      container.appendChild(renderer.domElement);
      dynamicRefs.current.renderer = renderer;
      dynamicRefs.current.emitVoidDebug = emitVoidDebug;
      emitVoidDebug();
    } catch (err) {
      console.warn('IguanaVoidCanvas: WebGLRenderer unavailable. Falling back gracefully.', err);
      return;
    }

    // 3. Industrial Coordinate Grid Floor
    const gridHelper = new THREE.GridHelper(60, 40, 0x99eeff, 0x162937);
    gridHelper.position.y = -6;
    scene.add(gridHelper);

    // Second elevated grid ceiling
    const ceilingGrid = new THREE.GridHelper(60, 40, 0xf57e00, 0x162937);
    ceilingGrid.position.y = 14;
    scene.add(ceilingGrid);

    // 4. Floating Cyber Constellation (Instanced Geometry / Particles)
    const particleGeo = new THREE.BufferGeometry();
    const positions = new Float32Array(MAX_VOID_PARTICLES * 3);
    const colors = new Float32Array(MAX_VOID_PARTICLES * 3);

    const tealColor = new THREE.Color(0x99eeff);
    const tangerineColor = new THREE.Color(0xf57e00);

    for (let i = 0; i < MAX_VOID_PARTICLES; i++) {
      const i3 = i * 3;
      positions[i3] = (Math.random() - 0.5) * 50;
      positions[i3 + 1] = (Math.random() - 0.5) * 24;
      positions[i3 + 2] = (Math.random() - 0.5) * 40;

      const c = Math.random() > 0.35 ? tealColor : tangerineColor;
      colors[i3] = c.r;
      colors[i3 + 1] = c.g;
      colors[i3 + 2] = c.b;
    }

    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    particleGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    particleGeo.setDrawRange(0, dynamicRefs.current.particleCount);
    dynamicRefs.current.particleGeo = particleGeo;

    // Procedural glowing circular particle texture
    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 32;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const grad = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
      grad.addColorStop(0, 'rgba(255,255,255,1)');
      grad.addColorStop(0.3, 'rgba(153,238,255,0.8)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 32, 32);
    }
    const particleTexture = new THREE.CanvasTexture(canvas);
    particleTexture.colorSpace = THREE.SRGBColorSpace;

    const particleMat = new THREE.PointsMaterial({
      size: 0.65,
      map: particleTexture,
      transparent: true,
      vertexColors: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    // 5. Ambient and directional rim lighting
    const ambientLight = new THREE.AmbientLight(0x244156, 1.2);
    scene.add(ambientLight);

    const rimLight = new THREE.DirectionalLight(0x99eeff, 1.0);
    rimLight.position.set(10, 15, 10);
    scene.add(rimLight);

    const amberLight = new THREE.DirectionalLight(0xf57e00, 0.8);
    amberLight.position.set(-10, -5, -10);
    scene.add(amberLight);

    // Mouse parallax tracking
    let targetX = 0;
    let targetY = 0;
    const handleMouseMove = (e: MouseEvent) => {
      targetX = (e.clientX / window.innerWidth - 0.5) * 2;
      targetY = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('mousemove', handleMouseMove, { passive: true });

    // Scroll parallax tracking
    let scrollY = 0;
    const handleScroll = () => {
      scrollY = window.scrollY || document.documentElement.scrollTop;
    };
    window.addEventListener('scroll', handleScroll, { passive: true });

    syncLoopState();

    const handleVisibilityChange = () => {
      syncLoopState();
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        isIntersecting = entry.isIntersecting;
        syncLoopState();
      },
      { threshold: 0.01 }
    );
    intersectionObserver.observe(container);

    // Resize handling: ResizeObserver + visualViewport backup with short debounce + rAF alignment
    let resizeDebounceId = 0;
    let resizeRafId = 0;
    let lastObservedWidth = Math.round(container.clientWidth || width);
    let lastObservedHeight = Math.round(container.clientHeight || height);
    let lastObservedPr = renderer.getPixelRatio();

    const applyResize = () => {
      if (isDisposed || !renderer) return;
      const rect = container.getBoundingClientRect();
      const nextWidth = Math.round(container.clientWidth || rect.width || window.innerWidth);
      const nextHeight = Math.round(container.clientHeight || rect.height || window.innerHeight);
      if (nextWidth <= 0 || nextHeight <= 0) return;

      const nextPr = Math.min(window.devicePixelRatio || 1, dynamicRefs.current.maxPixelRatio);
      if (
        nextWidth === lastObservedWidth &&
        nextHeight === lastObservedHeight &&
        nextPr === lastObservedPr
      ) {
        return;
      }

      lastObservedWidth = nextWidth;
      lastObservedHeight = nextHeight;
      lastObservedPr = nextPr;

      if (renderer.getPixelRatio() !== nextPr) {
        renderer.setPixelRatio(nextPr);
      }
      camera.aspect = nextWidth / nextHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(nextWidth, nextHeight, false);
      if (canAnimate()) {
        renderer.render(scene, camera);
      }
      emitVoidDebug();
    };

    const scheduleDebouncedResize = () => {
      window.clearTimeout(resizeDebounceId);
      resizeDebounceId = window.setTimeout(() => {
        resizeDebounceId = 0;
        cancelAnimationFrame(resizeRafId);
        resizeRafId = requestAnimationFrame(() => {
          resizeRafId = 0;
          applyResize();
        });
      }, 80);
    };

    const resizeObserver = new ResizeObserver(() => {
      scheduleDebouncedResize();
    });
    resizeObserver.observe(container);
    window.visualViewport?.addEventListener('resize', scheduleDebouncedResize);
    window.addEventListener('orientationchange', scheduleDebouncedResize);

    return () => {
      isDisposed = true;
      window.clearTimeout(resizeDebounceId);
      cancelAnimationFrame(resizeRafId);
      if (animId !== 0) cancelAnimationFrame(animId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      intersectionObserver.disconnect();
      resizeObserver.disconnect();
      window.visualViewport?.removeEventListener('resize', scheduleDebouncedResize);
      window.removeEventListener('orientationchange', scheduleDebouncedResize);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('scroll', handleScroll);

      dynamicRefs.current.renderer = null;
      dynamicRefs.current.particleGeo = null;
      dynamicRefs.current.emitVoidDebug = null;
      dynamicRefs.current.syncLoopState = null;

      gridHelper.dispose();
      ceilingGrid.dispose();
      disposeObject3D(scene);

      if (renderer) {
        renderer.domElement.removeEventListener('webglcontextlost', handleVoidContextLost);
        renderer.domElement.removeEventListener('webglcontextrestored', handleVoidContextRestored);
        try {
          renderer.dispose();
        } catch (e) {
          console.warn('IguanaVoidCanvas dispose:', e);
        }
        if (container.contains(renderer.domElement)) {
          container.removeChild(renderer.domElement);
        }
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className="fixed inset-0 z-0 pointer-events-none select-none overflow-hidden"
      style={{ zIndex: 0 }}
      aria-hidden="true"
    />
  );
};

export default IguanaVoidCanvas;
