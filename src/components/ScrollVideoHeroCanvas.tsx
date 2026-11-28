import React, { useEffect, useRef, useState, useCallback } from 'react';
import type { MotionValue } from 'framer-motion';

interface ScrollVideoHeroCanvasProps {
  scrollYProgress: MotionValue<number>;
  className?: string;
  isMobileEditor?: boolean;
}

const TOTAL_ANIM_FRAMES = 106; // Frames 0 to 105 inclusive from video.mp4
const SCRUB_START_PROGRESS = 0.0; // 0%: Frame 0 close-up
const SCRUB_END_PROGRESS = 0.82; // 82% - 100%: Frame 105 completed zoom-out held steadily

const getFramePath = (index: number, useMobile: boolean): string => {
  const clamped = Math.max(0, Math.min(105, index));
  const padded = String(clamped).padStart(3, '0');
  const dir = useMobile ? '/Videos/home-hero-frames-mobile' : '/Videos/home-hero-frames';
  return `${dir}/frame-${padded}.webp`;
};

export const ScrollVideoHeroCanvas: React.FC<ScrollVideoHeroCanvasProps> = ({
  scrollYProgress,
  className = '',
  isMobileEditor = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imagesRef = useRef<(HTMLImageElement | null)[]>(new Array(TOTAL_ANIM_FRAMES).fill(null));
  const loadedIndicesRef = useRef<Set<number>>(new Set());
  
  const targetFrameRef = useRef<number>(0);
  const currentRenderedFrameRef = useRef<number>(-1);
  const rafIdRef = useRef<number | null>(null);
  const isComponentMountedRef = useRef<boolean>(true);

  const [initialFrameReady, setInitialFrameReady] = useState<boolean>(false);
  const [useMobileFrames, setUseMobileFrames] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return isMobileEditor || window.innerWidth < 768;
  });

  // Check screen width for mobile vs desktop frame set
  useEffect(() => {
    const checkViewport = () => {
      const isMobile = isMobileEditor || window.innerWidth < 768;
      setUseMobileFrames(isMobile);
    };
    checkViewport();
    window.addEventListener('resize', checkViewport, { passive: true });
    return () => window.removeEventListener('resize', checkViewport);
  }, [isMobileEditor]);

  // Responsive Cover Drawing Function
  const renderFrame = useCallback((frameIndex: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Find requested frame or fallback to closest loaded frame
    let imgToDraw = imagesRef.current[frameIndex];
    if (!imgToDraw || !imgToDraw.complete || imgToDraw.naturalWidth === 0) {
      const loaded = Array.from(loadedIndicesRef.current).sort(
        (a, b) => Math.abs(a - frameIndex) - Math.abs(b - frameIndex)
      );
      if (loaded.length > 0 && loaded[0] !== undefined) {
        imgToDraw = imagesRef.current[loaded[0]];
      }
    }

    if (!imgToDraw || !imgToDraw.complete || imgToDraw.naturalWidth === 0) {
      return;
    }

    const canvasWidth = canvas.width;
    const canvasHeight = canvas.height;
    if (canvasWidth === 0 || canvasHeight === 0) return;

    const imgWidth = imgToDraw.naturalWidth;
    const imgHeight = imgToDraw.naturalHeight;
    const canvasAspect = canvasWidth / canvasHeight;
    const imgAspect = imgWidth / imgHeight;

    // Responsive focal positioning
    // Desktop >= 1024px: 50% X, 38% Y (harmonizes with left text and right services)
    // Mobile < 1024px: 48% X, 28% Y (centers face in clear middle viewport)
    const isMobile = isMobileEditor || window.innerWidth < 1024;
    const focusX = isMobile ? 0.48 : 0.50;
    const focusY = isMobile ? 0.28 : 0.38;

    let renderWidth = canvasWidth;
    let renderHeight = canvasHeight;
    let offsetX = 0;
    let offsetY = 0;

    if (canvasAspect > imgAspect) {
      renderHeight = canvasWidth / imgAspect;
      offsetY = (canvasHeight - renderHeight) * focusY;
    } else {
      renderWidth = canvasHeight * imgAspect;
      offsetX = (canvasWidth - renderWidth) * focusX;
    }

    ctx.clearRect(0, 0, canvasWidth, canvasHeight);
    ctx.drawImage(imgToDraw, offsetX, offsetY, renderWidth, renderHeight);
    currentRenderedFrameRef.current = frameIndex;
  }, [isMobileEditor]);

  // Canvas Resize Handler (Retina / High-DPI support)
  const resizeCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const newWidth = Math.max(1, Math.floor(rect.width * dpr));
    const newHeight = Math.max(1, Math.floor(rect.height * dpr));

    if (canvas.width !== newWidth || canvas.height !== newHeight) {
      canvas.width = newWidth;
      canvas.height = newHeight;
      currentRenderedFrameRef.current = -1; // Force redraw on resize
    }
  }, []);

  // Frame animation trigger with RAF throttling
  const requestFrameRender = useCallback(() => {
    if (rafIdRef.current !== null) return;
    rafIdRef.current = requestAnimationFrame(() => {
      rafIdRef.current = null;
      if (!isComponentMountedRef.current) return;
      if (targetFrameRef.current !== currentRenderedFrameRef.current) {
        renderFrame(targetFrameRef.current);
      }
    });
  }, [renderFrame]);

  // Preload frames (Immediate Frame 0 + progressive background batches)
  useEffect(() => {
    isComponentMountedRef.current = true;
    resizeCanvas();

    // 1. Eagerly load Frame 0
    const img0 = new Image();
    img0.src = getFramePath(0, useMobileFrames);
    img0.onload = () => {
      if (!isComponentMountedRef.current) return;
      imagesRef.current[0] = img0;
      loadedIndicesRef.current.add(0);
      setInitialFrameReady(true);
      resizeCanvas();
      renderFrame(0);
    };
    img0.onerror = () => {
      // Fallback to desktop path if mobile path fails
      if (useMobileFrames) {
        img0.src = getFramePath(0, false);
      }
    };

    // 2. Progressive background preload of remaining frames
    let idleId: number | null = null;
    let timeoutId: NodeJS.Timeout | null = null;

    const loadBatch = (startIndex: number, batchSize: number) => {
      if (!isComponentMountedRef.current) return;
      const endIndex = Math.min(TOTAL_ANIM_FRAMES, startIndex + batchSize);

      for (let i = startIndex; i < endIndex; i++) {
        if (imagesRef.current[i]) continue;
        const img = new Image();
        img.src = getFramePath(i, useMobileFrames);
        const idx = i;
        img.onload = () => {
          if (!isComponentMountedRef.current) return;
          imagesRef.current[idx] = img;
          loadedIndicesRef.current.add(idx);
          if (targetFrameRef.current === idx) {
            requestFrameRender();
          }
        };
        img.onerror = () => {
          if (useMobileFrames) {
            img.src = getFramePath(idx, false);
          }
        };
      }

      if (endIndex < TOTAL_ANIM_FRAMES) {
        if ('requestIdleCallback' in window) {
          idleId = (window as Window & { requestIdleCallback: (cb: () => void) => number }).requestIdleCallback(() => {
            loadBatch(endIndex, batchSize);
          });
        } else {
          timeoutId = setTimeout(() => {
            loadBatch(endIndex, batchSize);
          }, 80);
        }
      }
    };

    // Load initial 15 frames quickly, then remaining in batches of 15
    loadBatch(1, 15);

    return () => {
      isComponentMountedRef.current = false;
      if (idleId !== null && 'cancelIdleCallback' in window) {
        (window as Window & { cancelIdleCallback: (id: number) => void }).cancelIdleCallback(idleId);
      }
      if (timeoutId !== null) {
        clearTimeout(timeoutId);
      }
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    };
  }, [renderFrame, resizeCanvas, requestFrameRender, useMobileFrames]);

  // Window Resize Listener
  useEffect(() => {
    const handleResize = () => {
      resizeCanvas();
      renderFrame(targetFrameRef.current);
    };
    window.addEventListener('resize', handleResize, { passive: true });
    return () => window.removeEventListener('resize', handleResize);
  }, [resizeCanvas, renderFrame]);

  // Scroll Progress Binding (Synchronized Zoom-Out)
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      targetFrameRef.current = 0;
      renderFrame(0);
      return;
    }

    const unsubscribe = scrollYProgress.on('change', (latest: number) => {
      // 0.0 to SCRUB_START_PROGRESS -> Frame 0
      // SCRUB_START_PROGRESS to SCRUB_END_PROGRESS (0% - 82%) -> Scrub frames 0 to 105
      // >= SCRUB_END_PROGRESS (82% - 100%) -> Hold Frame 105 as next section overlaps
      let calculatedFrame = 0;
      if (latest <= SCRUB_START_PROGRESS) {
        calculatedFrame = 0;
      } else if (latest >= SCRUB_END_PROGRESS) {
        calculatedFrame = 105;
      } else {
        const animProgress = (latest - SCRUB_START_PROGRESS) / (SCRUB_END_PROGRESS - SCRUB_START_PROGRESS);
        calculatedFrame = Math.min(105, Math.floor(animProgress * 105.999));
      }

      if (calculatedFrame !== targetFrameRef.current) {
        targetFrameRef.current = calculatedFrame;
        requestFrameRender();
      }
    });

    return () => unsubscribe();
  }, [scrollYProgress, renderFrame, requestFrameRender]);

  return (
    <div className={`relative w-full h-full overflow-hidden ${className}`}>
      {/* Hardware-Accelerated 2D Canvas */}
      <canvas
        ref={canvasRef}
        className={`w-full h-full block transition-opacity duration-300 ${
          initialFrameReady ? 'opacity-100' : 'opacity-0'
        }`}
        aria-label="Abid Nalakath — Cinematic Scroll-Controlled Zoom-Out Video Hero"
        role="img"
      />

      {/* Immediate Fallback Poster for Instant Paint before JS hydration */}
      {!initialFrameReady && (
        <img
          src={useMobileFrames ? '/Videos/home-hero-frames-mobile/frame-000.webp' : '/Videos/home-hero-frames/frame-000.webp'}
          alt="Abid Nalakath — Creative Designer"
          className="absolute inset-0 w-full h-full object-cover object-[50%_38%] pointer-events-none"
          loading="eager"
          fetchPriority="high"
        />
      )}
    </div>
  );
};
