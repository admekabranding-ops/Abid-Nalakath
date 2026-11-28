import React, { useState, useEffect, useRef } from 'react';
import { motion, useScroll, useTransform, MotionValue } from 'framer-motion';
import { usePortfolioContent } from '../context/ContentContext';
import { EditableElement } from '../admin/EditableElement';
import { Sparkles } from 'lucide-react';
import type { ServiceItem } from '../types';

interface ServicesSectionProps {
  onOpenVideoModal?: (title: string, videoUrl?: string) => void;
  onSelectServiceForContact?: (serviceName: string) => void;
}

// ---------------------------------------------------------------------------
// Service Glow Themes (Strictly Abid Nalakath Brand Colors: #F4510B, #FF9D00, #C63D08, #651B0D)
// ---------------------------------------------------------------------------
interface GlowTheme {
  primary: string;
  secondary: string;
  rgb: { r: number; g: number; b: number };
}

const SERVICE_GLOW_THEMES: GlowTheme[] = [
  {
    // 01 Graphic Design: Warm Tangerine Flame
    primary: '#F4510B',
    secondary: '#FF9D00',
    rgb: { r: 244, g: 81, b: 11 },
  },
  {
    // 02 Brand Identity: Vibrant Radiant Orange
    primary: '#FF5A1F',
    secondary: '#FF9D00',
    rgb: { r: 255, g: 90, b: 31 },
  },
  {
    // 03 AI Video Production: Golden Amber Flare
    primary: '#FF9D00',
    secondary: '#C63D08',
    rgb: { r: 255, g: 157, b: 0 },
  },
  {
    // 04 Web Experiences: Electric Bright Orange
    primary: '#F4510B',
    secondary: '#FFFFFF',
    rgb: { r: 244, g: 81, b: 11 },
  },
  {
    // 05 Application Design: Deep Burnt Crimson
    primary: '#C63D08',
    secondary: '#FF9D00',
    rgb: { r: 198, g: 61, b: 8 },
  },
  {
    // 06 Performance Marketing: Solar Orange
    primary: '#FF5A1F',
    secondary: '#F4510B',
    rgb: { r: 255, g: 90, b: 31 },
  },
];

const getGlowTheme = (index: number): GlowTheme => {
  return SERVICE_GLOW_THEMES[index % SERVICE_GLOW_THEMES.length];
};

// ---------------------------------------------------------------------------
// 1. Fullscreen Blurred Background Layer
// Synchronized with the active 3D card via smooth continuous crossfading
// ---------------------------------------------------------------------------
interface BackgroundLayerProps {
  service: ServiceItem;
  index: number;
  totalServices: number;
  scrollYProgress: MotionValue<number>;
}

const BackgroundLayer: React.FC<BackgroundLayerProps> = ({
  service,
  index,
  totalServices,
  scrollYProgress,
}) => {
  const theme = getGlowTheme(index);

  // Calculate continuous opacity based on distance from current float index
  const opacity = useTransform(scrollYProgress, (p) => {
    const floatIndex = p * Math.max(1, totalServices - 1);
    const dist = Math.abs(floatIndex - index);
    if (dist >= 1.0) return 0;
    return Math.max(0, 1 - dist);
  });

  const imageSrc = service.bgImage || service.cardImage || '/images/editorial-jacket.png';
  const overlayOpacity = service.overlayOpacity ?? 0.68;

  return (
    <motion.div
      style={{ opacity }}
      className="absolute inset-0 w-full h-full pointer-events-none overflow-hidden select-none will-change-transform"
    >
      {/* Background Image with Heavy Gaussian Blur & Scale */}
      <img
        src={imageSrc}
        alt=""
        aria-hidden="true"
        className="w-full h-full object-cover scale-125 filter blur-[70px] opacity-90 transition-transform duration-700"
        loading={index <= 1 ? 'eager' : 'lazy'}
      />

      {/* Dark overlay for rich cinematic atmosphere and high text contrast */}
      <div 
        className="absolute inset-0 bg-black" 
        style={{ opacity: overlayOpacity }} 
      />

      {/* Radial vignette: deep center, darker towards edges */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(7,7,7,0.72)_65%,#070707_100%)]" />

      {/* Synchronized brand-colored ambient bloom behind the 3D stack */}
      <div 
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[720px] h-[720px] rounded-full blur-[140px] pointer-events-none"
        style={{ backgroundColor: `${theme.primary}22` }}
      />
      <div 
        className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] rounded-full blur-[130px] pointer-events-none"
        style={{ backgroundColor: `${theme.secondary}15` }}
      />

      {/* Top and Bottom edge fades to blend with adjoining sections */}
      <div className="absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-[#0B0B0B] via-[#0B0B0B]/80 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-[#0B0B0B] via-[#0B0B0B]/80 to-transparent" />
    </motion.div>
  );
};

// ---------------------------------------------------------------------------
// 2. 3D Perspective Glowing Stacked Card Component
// Multi-card arrangement matching Spotify-style stacked album reference
// ---------------------------------------------------------------------------
interface Card3DProps {
  service: ServiceItem;
  index: number;
  totalServices: number;
  scrollYProgress: MotionValue<number>;
  isMobile: boolean;
  windowWidth: number;
  onSelectServiceForContact?: (category: string) => void;
  onCardClick: (index: number) => void;
}

const Card3D: React.FC<Card3DProps> = ({
  service,
  index,
  totalServices,
  scrollYProgress,
  isMobile,
  windowWidth,
  onSelectServiceForContact,
  onCardClick,
}) => {
  const theme = getGlowTheme(index);
  const floatIndex = useTransform(scrollYProgress, (p) => p * Math.max(1, totalServices - 1));

  // Closeness to center (1.0 = dead center, 0.0 = >= 1 step away)
  const closeness = useTransform(floatIndex, (fIdx) => {
    const diff = Math.abs(fIdx - index);
    return Math.max(0, 1 - diff);
  });

  // 1. Horizontal X translation:
  // Desktop: Fanned out with progressive spacing so 5 cards are simultaneously visible
  // Mobile: Center card prominent, immediate neighbors peek in without horizontal overflow
  const x = useTransform(floatIndex, (fIdx) => {
    const diff = fIdx - index;
    if (isMobile) {
      const mobileSpacing = Math.min(145, Math.max(120, windowWidth * 0.36));
      return -diff * mobileSpacing;
    }

    // Desktop 5-card fan spacing
    const baseSpacing = Math.min(260, Math.max(220, windowWidth * 0.17));
    if (Math.abs(diff) <= 1) {
      return -diff * baseSpacing;
    }
    const sign = Math.sign(diff);
    const extra = Math.abs(diff) - 1;
    return -sign * (baseSpacing + extra * (baseSpacing * 0.78));
  });

  // 2. Z depth translation:
  // Center card pops forward (+50px), side cards step back into deep perspective
  const z = useTransform(floatIndex, (fIdx) => {
    const diff = fIdx - index;
    const absDiff = Math.abs(diff);
    if (isMobile) {
      return 30 - absDiff * 90;
    }
    // Desktop:
    // Center: +50px
    // 1st side card (absDiff = 1): -120px
    // 2nd side card (absDiff = 2): -260px
    if (absDiff < 0.4) {
      return 50 - absDiff * 30;
    }
    return 40 - absDiff * 145;
  });

  // 3. 3D rotation around Y axis:
  // Center card: 0deg (perfectly flat facing viewer)
  // Left cards (diff > 0): positive rotateY (turned inward toward center)
  // Right cards (diff < 0): negative rotateY (turned inward toward center)
  const rotateY = useTransform(floatIndex, (fIdx) => {
    const diff = fIdx - index;
    const absDiff = Math.abs(diff);
    const maxRot = isMobile ? 18 : 36;
    if (absDiff < 0.05) return 0;
    const sign = Math.sign(diff);
    const rot = Math.min(maxRot, 14 + (absDiff - 0.05) * 16);
    return sign * rot;
  });

  // 4. Progressive Scale:
  // Center: 1.0, 1st side: ~0.84, 2nd side: ~0.70
  const scale = useTransform(floatIndex, (fIdx) => {
    const diff = fIdx - index;
    const absDiff = Math.abs(diff);
    if (isMobile) {
      return Math.max(0.82, 1 - absDiff * 0.14);
    }
    return Math.max(0.66, 1 - absDiff * 0.16);
  });

  // 5. Visibility / Opacity:
  // Desktop: 5 cards (absDiff <= 2.2) visible in stack
  // Mobile: Center + 2 immediate neighbors visible (absDiff <= 1.25)
  const opacity = useTransform(floatIndex, (fIdx) => {
    const diff = fIdx - index;
    const absDiff = Math.abs(diff);
    if (isMobile) {
      if (absDiff > 1.35) return 0;
      if (absDiff <= 0.8) return 1;
      return Math.max(0, 1 - (absDiff - 0.8) * 1.8);
    }
    // Desktop
    if (absDiff > 2.8) return 0;
    if (absDiff <= 1.2) return 1;
    return Math.max(0, 1 - (absDiff - 1.2) * 0.65);
  });

  // 6. Dynamic Z-Index:
  // Center card: 50, 1st neighbors: 40, 2nd neighbors: 30
  const zIndex = useTransform(floatIndex, (fIdx) => {
    const diff = fIdx - index;
    const absDiff = Math.abs(diff);
    return Math.round(50 - absDiff * 10);
  });

  // 7. Depth Scrim & Lighting Filter:
  // Center card is 100% sharp and bright.
  // Side cards receive soft atmospheric dimming and subtle depth blur
  const filter = useTransform(floatIndex, (fIdx) => {
    const diff = fIdx - index;
    const absDiff = Math.abs(diff);
    const brightness = Math.max(0.48, 1 - absDiff * 0.28);
    const blur = Math.min(isMobile ? 1.0 : 1.8, absDiff * 0.6);
    return `brightness(${brightness.toFixed(2)}) blur(${blur.toFixed(1)}px)`;
  });

  // 8. DYNAMIC LUMINOUS GLOW EFFECT (CRITICAL REQUIREMENT):
  // Strong luminous ambient glow and illuminated edge when center
  // Soft, subtle glow when pushed back into side stacks
  const boxShadow = useTransform(closeness, (c) => {
    const { r, g, b } = theme.rgb;
    if (c > 0.5) {
      // Transitioning to active center card: intense multi-tiered luminous glow
      const t = (c - 0.5) / 0.5;
      const spread1 = Math.round(25 + t * 40); // 25px -> 65px
      const spread2 = Math.round(50 + t * 70); // 50px -> 120px
      const alpha1 = (0.22 + t * 0.28).toFixed(2); // 0.22 -> 0.50
      const alpha2 = (0.10 + t * 0.18).toFixed(2); // 0.10 -> 0.28
      const rimAlpha = (0.35 + t * 0.45).toFixed(2); // 0.35 -> 0.80

      return `0 0 0 1px rgba(${r},${g},${b},${rimAlpha}), 0 0 ${spread1}px 4px rgba(${r},${g},${b},${alpha1}), 0 0 ${spread2}px 15px rgba(${r},${g},${b},${alpha2}), 0 30px 70px -15px rgba(0,0,0,0.95)`;
    } else {
      // Side cards: gentle, subdued illuminated rim and subtle depth shadow
      const t = c / 0.5;
      const { r, g, b } = theme.rgb;
      const spread = Math.round(15 * t);
      const alpha = (0.12 * t).toFixed(2);
      const rimAlpha = (0.12 + t * 0.15).toFixed(2);

      return `0 0 0 1px rgba(255,255,255,${rimAlpha}), 0 0 ${spread}px rgba(${r},${g},${b},${alpha}), 0 18px 45px rgba(0,0,0,0.85)`;
    }
  });

  // Dynamic Border Color: illuminates vibrantly in active service brand color
  const borderColor = useTransform(closeness, (c) => {
    const { r, g, b } = theme.rgb;
    if (c > 0.5) {
      const t = (c - 0.5) / 0.5;
      return `rgba(${r},${g},${b},${(0.4 + t * 0.55).toFixed(2)})`;
    }
    return 'rgba(255,255,255,0.12)';
  });

  // Background Ambient Disc behind card
  const ambientAuraOpacity = useTransform(closeness, (c) => {
    return c > 0.3 ? (c - 0.3) / 0.7 * 0.65 : 0;
  });

  const ambientAuraScale = useTransform(closeness, [0, 1], [0.85, 1.15]);

  const cursor = useTransform(floatIndex, (fIdx) => {
    const diff = fIdx - index;
    return Math.abs(diff) > 0.3 ? 'pointer' : 'default';
  });

  const cardImageSrc = service.cardImage || service.bgImage || '/images/editorial-jacket.png';

  const handleClick = (e: React.MouseEvent) => {
    const currentFloat = scrollYProgress.get() * Math.max(1, totalServices - 1);
    const diff = Math.abs(currentFloat - index);
    if (diff > 0.3) {
      e.stopPropagation();
      onCardClick(index);
    }
  };

  return (
    <motion.div
      onClick={handleClick}
      style={{
        x,
        z,
        rotateY,
        scale,
        opacity,
        zIndex,
        filter,
        cursor,
        transformStyle: 'preserve-3d',
      }}
      className="absolute flex items-center justify-center will-change-transform select-none"
    >
      {/* Dynamic Ambient Light Aura Behind Card */}
      <motion.div
        style={{
          opacity: ambientAuraOpacity,
          scale: ambientAuraScale,
          background: `radial-gradient(ellipse at center, ${theme.primary} 0%, ${theme.secondary}30 45%, transparent 70%)`,
        }}
        className="absolute -inset-10 -z-10 rounded-[48px] blur-3xl pointer-events-none will-change-transform"
      />

      {/* 3D Glassmorphic Card Frame with Illuminated Border & Dynamic Glow */}
      <motion.div
        style={{ 
          boxShadow,
          borderColor,
        }}
        className="relative w-[78vw] sm:w-[360px] lg:w-[380px] xl:w-[400px] max-w-[400px] h-[min(510px,65dvh)] sm:h-[min(580px,72dvh)] min-h-[440px] rounded-[26px] sm:rounded-[32px] bg-[#0E0E12]/95 border p-4 sm:p-5 flex flex-col justify-between overflow-hidden backdrop-blur-2xl transition-[border-color,background-color] duration-300"
      >
        {/* Subtle Top-Edge Highlight Sheen (Glassmorphic Polish) */}
        <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/35 to-transparent pointer-events-none z-10" />

        {/* Top Photographic Artwork Container (Album Card Visual) */}
        <div className="relative w-full aspect-[4/3] sm:aspect-[1.18/1] rounded-[18px] sm:rounded-[22px] overflow-hidden bg-black/60 shrink-0">
          <img
            src={cardImageSrc}
            alt={service.title}
            className="w-full h-full object-cover transform scale-105 transition-transform duration-700 ease-out"
            loading={index <= 1 ? 'eager' : 'lazy'}
          />

          {/* Dual Protective Scrim Gradients */}
          <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/80 via-black/30 to-transparent pointer-events-none" />
          <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/85 via-black/40 to-transparent pointer-events-none" />

          {/* Stylized Number Watermark (Top Left - matching reference image) */}
          <span className="absolute top-3 left-3 text-3xl sm:text-4xl font-black text-white/35 font-mono drop-shadow-md select-none pointer-events-none">
            0{index + 1}
          </span>

          {/* Category Pill with Ambient Pulse (Top Right) */}
          <div 
            className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md border border-white/15 text-[10px] font-mono font-bold tracking-widest uppercase shadow-sm flex items-center gap-1.5 pointer-events-none"
            style={{ color: theme.secondary }}
          >
            <span 
              className="w-1.5 h-1.5 rounded-full animate-pulse" 
              style={{ backgroundColor: theme.primary }}
            />
            <span>{service.category}</span>
          </div>

          {/* Inner Border Rim */}
          <div className="absolute inset-0 rounded-[18px] sm:rounded-[22px] ring-1 ring-inset ring-white/15 pointer-events-none" />
        </div>

        {/* Middle Typography Section (Below Artwork) */}
        <div className="mt-3 flex-1 flex flex-col justify-center min-w-0">
          {/* Service Title */}
          <EditableElement
            id={`svc-title-${service.id}`}
            section="services"
            type="text"
            label={`Service Title 0${index + 1}`}
            propertyPath={`servicesData.${index}.title`}
            currentValue={service.title}
          >
            <h3 className="text-lg sm:text-xl md:text-2xl font-black uppercase tracking-tight text-white truncate drop-shadow-sm leading-tight">
              {service.title}
            </h3>
          </EditableElement>

          {/* Short Description */}
          <EditableElement
            id={`svc-desc-${service.id}`}
            section="services"
            type="text"
            label={`Service Description 0${index + 1}`}
            propertyPath={`servicesData.${index}.description`}
            currentValue={service.description}
            options={{ multiline: true }}
          >
            <p className="text-xs sm:text-[13px] text-white/70 line-clamp-2 mt-1 leading-relaxed">
              {service.description}
            </p>
          </EditableElement>

          {/* Deliverables Mini Tag Preview */}
          {service.deliverables && service.deliverables.length > 0 && (
            <div className="flex items-center gap-1.5 mt-2 overflow-hidden">
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-white/75 truncate">
                ✦ {service.deliverables[0]}
              </span>
              {service.deliverables.length > 1 && (
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-md bg-white/5 text-white/45 shrink-0">
                  +{service.deliverables.length - 1}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Bottom Action Row: Artist Identity & Pill Button */}
        <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-3 shrink-0">
          {/* Studio / Designer Badge */}
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-full overflow-hidden border border-white/25 bg-black/40 shrink-0">
              <img 
                src="/images/abid-portrait.png" 
                alt="Abid Nalakath" 
                className="w-full h-full object-cover" 
              />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-white tracking-wide truncate">@abid_nalakath</p>
              <p className="text-[9px] font-mono text-white/50 truncate">Creative Designer</p>
            </div>
          </div>

          {/* Action CTA Pill */}
          <a
            href="#contact"
            onClick={(e) => {
              e.stopPropagation();
              if (onSelectServiceForContact) {
                onSelectServiceForContact(service.category);
              }
            }}
            className="inline-flex items-center gap-1 px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full bg-white hover:bg-[#F4510B] text-black hover:text-white font-bold text-[11px] sm:text-xs uppercase tracking-wider shadow-md hover:shadow-[#F4510B]/35 hover:scale-105 active:scale-95 transition-all shrink-0"
          >
            <span className="text-sm font-light leading-none">+</span>
            <span>More Info</span>
          </a>
        </div>
      </motion.div>
    </motion.div>
  );
};

// ---------------------------------------------------------------------------
// 3. Main ServicesSection Component
// ---------------------------------------------------------------------------
export const ServicesSection: React.FC<ServicesSectionProps> = ({ 
  onSelectServiceForContact 
}) => {
  const { content } = usePortfolioContent();
  const rawServices = content.servicesData || [];
  const services = rawServices.filter((s) => s.visible !== false);
  const totalServices = services.length || 6;

  const sectionRef = useRef<HTMLElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const manualOverrideRef = useRef(false);

  // Responsive state for perspective spacing
  const [windowWidth, setWindowWidth] = useState(typeof window !== 'undefined' ? window.innerWidth : 1200);
  const isMobile = windowWidth < 768;

  useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Framer Motion scroll tracking
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end end'],
  });

  // Calculate active index continuously from scroll position
  useEffect(() => {
    const unsubscribe = scrollYProgress.on('change', (latest) => {
      if (manualOverrideRef.current) return;
      const idx = Math.min(
        totalServices - 1, 
        Math.max(0, Math.round(latest * (totalServices - 1)))
      );
      setActiveIndex(idx);
    });
    return () => unsubscribe();
  }, [scrollYProgress, totalServices]);

  // Jump directly to a service via clicking side cards or fast-jump pills
  const handleJumpToService = (idx: number) => {
    manualOverrideRef.current = true;
    setActiveIndex(idx);
    if (sectionRef.current) {
      const rect = sectionRef.current.getBoundingClientRect();
      const scrollTop = window.scrollY + rect.top;
      const scrollHeight = sectionRef.current.offsetHeight - window.innerHeight;
      const targetScroll = scrollTop + (idx / Math.max(1, totalServices - 1)) * scrollHeight;
      window.scrollTo({ top: targetScroll, behavior: 'smooth' });
    }
    setTimeout(() => {
      manualOverrideRef.current = false;
    }, 1000);
  };

  const progressPercent = Math.round(((activeIndex + 1) / totalServices) * 100);
  const activeTheme = getGlowTheme(activeIndex);

  return (
    <section
      ref={sectionRef}
      id="services"
      className="relative w-full bg-[#070707] text-white selection:bg-[#F4510B] selection:text-white overflow-visible touch-pan-y scroll-mt-20"
    >
      {/* ========================================================= */}
      {/* TALL SCROLL TRACK: Each service has its dedicated window  */}
      {/* ========================================================= */}
      <div className="relative min-h-[480vh] sm:min-h-[520vh] lg:min-h-[560vh]">
        {/* Sticky Viewport Stage: Pinned in viewport during scroll */}
        <div className="sticky top-0 h-[100dvh] w-full flex flex-col justify-between overflow-hidden px-4 sm:px-6 lg:px-8 xl:px-12 pt-20 sm:pt-22 pb-5 sm:pb-6 relative z-20 touch-pan-y">
          
          {/* FULLSCREEN IMMERSIVE BLURRED BACKGROUND MEDIA STACK */}
          {/* Pinned inside the sticky stage so it covers the viewport throughout scroll */}
          <div className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none z-0">
            {services.map((svc, idx) => (
              <BackgroundLayer
                key={svc.id}
                service={svc}
                index={idx}
                totalServices={totalServices}
                scrollYProgress={scrollYProgress}
              />
            ))}
          </div>
          
          {/* TOP BAR: Section Title & Fast Jump Navigation */}
          <header className="relative z-30 flex items-center justify-between gap-3 border-b border-white/10 pb-4 max-w-7xl mx-auto w-full">
            <div className="flex items-center gap-2.5">
              <span 
                className="w-2 h-2 rounded-full animate-pulse transition-colors duration-300" 
                style={{ backgroundColor: activeTheme.primary }}
              />
              <span 
                className="text-[11px] sm:text-xs uppercase tracking-widest font-bold flex items-center gap-1.5 font-mono transition-colors duration-300"
                style={{ color: activeTheme.primary }}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>3D GLOWING SERVICES</span>
              </span>
              <span className="text-white/30 hidden sm:inline">|</span>
              <span 
                className="text-[11px] font-mono font-bold hidden sm:inline transition-colors duration-300"
                style={{ color: activeTheme.secondary }}
              >
                0{activeIndex + 1} / 0{totalServices}
              </span>
            </div>

            {/* Direct Service Selector Buttons */}
            <div className="flex items-center gap-1.5 bg-black/60 border border-white/10 p-1 rounded-full backdrop-blur-md shadow-2xl overflow-x-auto no-scrollbar">
              {services.map((svc, idx) => {
                const isActive = activeIndex === idx;
                const theme = getGlowTheme(idx);
                return (
                  <button
                    key={svc.id}
                    type="button"
                    onClick={() => handleJumpToService(idx)}
                    className={`px-3 py-1 rounded-full text-xs font-mono font-bold transition-all duration-300 flex items-center gap-1.5 shrink-0 ${
                      isActive
                        ? 'text-white shadow-lg scale-105'
                        : 'text-white/50 hover:text-white hover:bg-white/5'
                    }`}
                    style={isActive ? {
                      backgroundColor: theme.primary,
                      boxShadow: `0 4px 16px ${theme.primary}60`,
                    } : {}}
                  >
                    <span>0{idx + 1}</span>
                    <span className="hidden xl:inline text-[11px] font-sans font-semibold">
                      {svc.shortTitle || svc.title.split(' ')[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          </header>

          {/* MAIN 3D PERSPECTIVE STACKED CAROUSEL STAGE */}
          <div 
            className="flex-1 flex items-center justify-center relative z-20 my-auto w-full overflow-visible"
            style={{
              perspective: isMobile ? '1000px' : '1500px',
              perspectiveOrigin: '50% 50%',
              transformStyle: 'preserve-3d',
            }}
          >
            {services.map((svc, idx) => (
              <Card3D
                key={svc.id}
                service={svc}
                index={idx}
                totalServices={totalServices}
                scrollYProgress={scrollYProgress}
                isMobile={isMobile}
                windowWidth={windowWidth}
                onSelectServiceForContact={onSelectServiceForContact}
                onCardClick={handleJumpToService}
              />
            ))}
          </div>

          {/* BOTTOM BAR: Designer Pill & Scroll Progress Indicator */}
          <footer className="relative z-30 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-mono text-white/50 pt-3 border-t border-white/10 max-w-7xl mx-auto w-full">
            {/* Identity pill */}
            <div className="flex items-center gap-2.5">
              <div className="w-6 h-6 rounded-full overflow-hidden border border-white/20 bg-white/5 shrink-0">
                <img 
                  src="/images/abid-portrait.png" 
                  alt="Abid Nalakath" 
                  className="w-full h-full object-cover" 
                />
              </div>
              <div className="flex items-center gap-2">
                <span className="text-white/80 font-bold">@abid_nalakath</span>
                <span className="text-white/30">·</span>
                <span className="text-white/50 text-[11px]">Creative Direction</span>
              </div>
            </div>

            {/* Scroll Progress Indicator with Dynamic Active Glow */}
            <div className="flex items-center gap-3">
              <span 
                className="text-[11px] flex items-center gap-1.5 font-bold transition-colors duration-300"
                style={{ color: activeTheme.secondary }}
              >
                <span 
                  className="w-1.5 h-1.5 rounded-full animate-pulse transition-colors duration-300" 
                  style={{ backgroundColor: activeTheme.primary }}
                />
                3D GLOW CAROUSEL · SCROLL OR CLICK
              </span>
              <div className="w-24 sm:w-32 h-1 bg-white/15 rounded-full overflow-hidden">
                <div
                  className="h-full transition-all duration-300"
                  style={{ 
                    width: `${progressPercent}%`,
                    background: `linear-gradient(to right, ${activeTheme.primary}, ${activeTheme.secondary})`,
                  }}
                />
              </div>
              <span className="text-[11px] font-mono text-white/70">
                0{activeIndex + 1} / 0{totalServices}
              </span>
            </div>
          </footer>
        </div>
      </div>
    </section>
  );
};
