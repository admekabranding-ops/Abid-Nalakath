import React, { useState, useEffect, useRef } from 'react';
import { motion, useScroll, useTransform, useSpring, MotionValue } from 'framer-motion';
import { usePortfolioContent } from '../context/ContentContext';
import { EditableElement } from '../admin/EditableElement';
import { Sparkles } from 'lucide-react';
import type { ServiceItem } from '../types';

interface ServicesSectionProps {
  onOpenVideoModal?: (title: string, videoUrl?: string) => void;
  onSelectServiceForContact?: (serviceName: string) => void;
  isUnifiedStage?: boolean;
  externalEnterProgress?: MotionValue<number>;
  externalCarouselProgress?: MotionValue<number>;
  externalPointerEvents?: MotionValue<'auto' | 'none'>;
  onJumpToServiceOverride?: (idx: number, totalServices: number) => void;
}

// ---------------------------------------------------------------------------
// Circular shortest distance helper so both Left & Right sides always show cards
// ---------------------------------------------------------------------------
const getCircularDiff = (floatIndex: number, index: number, total: number): number => {
  if (total <= 1) return 0;
  const half = total / 2;
  let diff = floatIndex - index;
  diff = (((diff + half) % total) + total) % total - half;
  return diff;
};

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
    primary: '#F4510B',
    secondary: '#FF9D00',
    rgb: { r: 244, g: 81, b: 11 },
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
    // 06 Performance Marketing: Radiant Amber-Orange
    primary: '#F4510B',
    secondary: '#FF9D00',
    rgb: { r: 244, g: 81, b: 11 },
  },
];

const getGlowTheme = (index: number): GlowTheme => {
  return SERVICE_GLOW_THEMES[index % SERVICE_GLOW_THEMES.length];
};

// ---------------------------------------------------------------------------
// 1. Fullscreen Blurred Background Layer
// Synchronized with the active 3D card & entrance phase via smooth crossfading
// ---------------------------------------------------------------------------
interface BackgroundLayerProps {
  service: ServiceItem;
  index: number;
  totalServices: number;
  scrollYProgress: MotionValue<number>;
  enterProgress: MotionValue<number>;
}

const BackgroundLayer: React.FC<BackgroundLayerProps> = ({
  service,
  index,
  totalServices,
  scrollYProgress,
  enterProgress,
}) => {
  const theme = getGlowTheme(index);

  // Calculate continuous opacity based on circular distance and entrance fade-in
  const opacity = useTransform([scrollYProgress, enterProgress], ([p, ent]) => {
    const floatIndex = Number(p) * Math.max(1, totalServices - 1);
    const dist = Math.abs(getCircularDiff(floatIndex, index, totalServices));
    if (dist >= 1.0) return 0;
    const baseOpacity = Math.max(0, 1 - dist);
    const enterFade = Math.min(1, Math.max(0, (Number(ent) - 0.25) / 0.60));
    return baseOpacity * enterFade;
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
        loading={index <= 2 ? 'eager' : 'lazy'}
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
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[780px] h-[780px] rounded-full blur-[150px] pointer-events-none"
        style={{ backgroundColor: `${theme.primary}26` }}
      />
      <div 
        className="absolute bottom-1/4 right-1/4 w-[520px] h-[520px] rounded-full blur-[140px] pointer-events-none"
        style={{ backgroundColor: `${theme.secondary}18` }}
      />

      {/* Top and Bottom edge fades to blend with adjoining sections */}
      <div className="absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-[#0B0B0B] via-[#0B0B0B]/80 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-[#0B0B0B] via-[#0B0B0B]/80 to-transparent" />
    </motion.div>
  );
};

// ---------------------------------------------------------------------------
// 2. 3D Perspective Glowing Stacked Card Component
// Multi-card circular 3D carousel + gravity-inspired falling entrance
// ---------------------------------------------------------------------------
interface Card3DProps {
  service: ServiceItem;
  index: number;
  totalServices: number;
  scrollYProgress: MotionValue<number>;
  smoothEnter: MotionValue<number>;
  prefersReducedMotion: boolean;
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
  smoothEnter,
  prefersReducedMotion,
  isMobile,
  windowWidth,
  onSelectServiceForContact,
  onCardClick,
}) => {
  const theme = getGlowTheme(index);
  const floatIndex = useTransform(scrollYProgress, (p) => p * Math.max(1, totalServices - 1));

  // Individualized entrance characteristics for each card (0..5)
  const initialDist = Math.abs(getCircularDiff(0, index, totalServices));
  const staggerStart = initialDist * 0.06;
  const staggerEnd = Math.min(0.98, 0.80 + initialDist * 0.06);

  const rotDir = index % 2 === 0 ? 1 : -1;
  const basePitch = 14 + (index % 3) * 4; // 14° - 22° forward pitch during descent
  const baseRoll = rotDir * (6 + (index % 3) * 2.5); // ±6° - ±11° roll
  const baseYawOffset = rotDir * (10 + (index % 2) * 6); // ±10° - ±16° yaw offset

  // Normalized falling progress t (staggered [0..1], preserving subtle spring settle > 1.0)
  const getFallT = (ent: number) => {
    if (prefersReducedMotion) return 1;
    if (ent >= 1) return ent;
    return Math.max(0, Math.min(1, (ent - staggerStart) / Math.max(0.1, staggerEnd - staggerStart)));
  };

  // Closeness to center (1.0 = dead center, 0.0 = >= 1 step away), glow ramps as card lands
  const closeness = useTransform([floatIndex, smoothEnter], ([fIdx, ent]) => {
    const diff = Math.abs(getCircularDiff(Number(fIdx), index, totalServices));
    const baseClose = Math.max(0, 1 - diff);
    const t = Math.min(1, getFallT(Number(ent)));
    const glowRamp = t < 0.6 ? 0.15 : 0.15 + ((t - 0.6) / 0.4) * 0.85;
    return baseClose * glowRamp;
  });

  // 1. Horizontal X translation in circular 3D fan + controlled horizontal descent arc
  const x = useTransform([floatIndex, smoothEnter], ([fIdx, ent]) => {
    const diff = getCircularDiff(Number(fIdx), index, totalServices);
    let targetX = 0;
    if (isMobile) {
      const mobileSpacing = Math.min(148, Math.max(122, windowWidth * 0.36));
      if (Math.abs(diff) <= 1) targetX = -diff * mobileSpacing;
      else {
        const sign = Math.sign(diff);
        const extra = Math.abs(diff) - 1;
        targetX = -sign * (mobileSpacing + extra * (mobileSpacing * 0.72));
      }
    } else {
      const baseSpacing = Math.min(295, Math.max(235, windowWidth * 0.19));
      if (Math.abs(diff) <= 1) targetX = -diff * baseSpacing;
      else {
        const sign = Math.sign(diff);
        const extra = Math.abs(diff) - 1;
        targetX = -sign * (baseSpacing + extra * (baseSpacing * 0.76));
      }
    }

    if (prefersReducedMotion) return targetX;
    const t = Math.min(1, getFallT(Number(ent)));
    const xDrift = (1 - t) * rotDir * (isMobile ? 24 : 48);
    return targetX + xDrift;
  });

  // 2. Vertical Y translation (Starts outside top edge of viewport and descends smoothly)
  const y = useTransform(smoothEnter, (ent) => {
    if (prefersReducedMotion) return 0;
    const t = getFallT(Number(ent));
    const vh = typeof window !== 'undefined' ? window.innerHeight : 900;
    const dropFactor = isMobile
      ? 0.90 + (index % 3) * 0.08 + initialDist * 0.05
      : 0.95 + (index % 3) * 0.10 + initialDist * 0.06;
    const dropHeight = -vh * dropFactor;
    return (1 - t) * dropHeight;
  });

  // 3. Z depth translation: center card pops forward (+65px), side cards step back
  const z = useTransform(floatIndex, (fIdx) => {
    const diff = getCircularDiff(Number(fIdx), index, totalServices);
    const absDiff = Math.abs(diff);
    if (isMobile) {
      return 35 - absDiff * 95;
    }
    if (absDiff < 0.4) {
      return 65 - absDiff * 35;
    }
    return 45 - absDiff * 145;
  });

  // 4. 3D rotation around Y axis (carousel angle + descent yaw + subtle mid-air shake)
  const rotateY = useTransform([floatIndex, smoothEnter], ([fIdx, ent]) => {
    const diff = getCircularDiff(Number(fIdx), index, totalServices);
    const absDiff = Math.abs(diff);
    const maxRot = isMobile ? 18 : 36;
    let targetRot = 0;
    if (absDiff >= 0.05) {
      const sign = Math.sign(diff);
      const rot = Math.min(maxRot, 14 + (absDiff - 0.05) * 14);
      targetRot = sign * rot;
    }

    if (prefersReducedMotion) return targetRot;
    const t = Math.min(1, getFallT(Number(ent)));
    const shakeEnv = t > 0.02 && t < 0.98 ? Math.sin(t * Math.PI) * (1 - t * 0.35) : 0;
    const shakeY = shakeEnv * Math.cos(t * Math.PI * 3.0 + index * 0.9) * (isMobile ? 3.0 : 5.0);
    return targetRot + (1 - t) * baseYawOffset * (isMobile ? 0.6 : 1) + shakeY;
  });

  // 5. Individual 3D pitch & roll + subtle rotational shaking during descent, settling to 0deg
  const rotateX = useTransform(smoothEnter, (ent) => {
    if (prefersReducedMotion) return 0;
    const t = Math.min(1.03, getFallT(Number(ent)));
    return (1 - t) * basePitch * (isMobile ? 0.65 : 1);
  });

  const rotateZ = useTransform(smoothEnter, (ent) => {
    if (prefersReducedMotion) return 0;
    const t = getFallT(Number(ent));
    const clampedT = Math.min(1.03, t);
    const shakeEnv = t > 0.02 && t < 0.98 ? Math.sin(Math.min(1, t) * Math.PI) * (1 - Math.min(1, t) * 0.4) : 0;
    const shakeZ = shakeEnv * Math.sin(Math.min(1, t) * Math.PI * 3.5 + index * 1.3) * (isMobile ? 2.2 : 3.5);
    return (1 - clampedT) * baseRoll * (isMobile ? 0.65 : 1) + shakeZ;
  });

  // 6. Progressive Scale (Center: 1.0, Side 1: 0.87, Side 2: 0.75) + gentle landing scale
  const scale = useTransform([floatIndex, smoothEnter], ([fIdx, ent]) => {
    const diff = getCircularDiff(Number(fIdx), index, totalServices);
    const absDiff = Math.abs(diff);
    const carouselScale = isMobile
      ? Math.max(0.72, 1 - absDiff * 0.16)
      : Math.max(0.70, 1 - absDiff * 0.13);

    if (prefersReducedMotion) return carouselScale;
    const t = Math.min(1.02, getFallT(Number(ent)));
    const enterScale = 0.88 + t * 0.12;
    return carouselScale * enterScale;
  });

  // 7. Opacity: fades in smoothly as cards enter from top edge of viewport
  const opacity = useTransform([floatIndex, smoothEnter], ([fIdx, ent]) => {
    const diff = getCircularDiff(Number(fIdx), index, totalServices);
    const absDiff = Math.abs(diff);

    let carouselOpacity = 1;
    if (isMobile) {
      if (absDiff > 1.7) carouselOpacity = 0;
      else if (absDiff <= 0.15) carouselOpacity = 1;
      else if (absDiff <= 1.0) carouselOpacity = 1 - (absDiff - 0.15) * 0.38;
      else carouselOpacity = Math.max(0, 0.68 - (absDiff - 1.0) * 0.95);
    } else {
      if (absDiff > 2.65) carouselOpacity = 0;
      else if (absDiff <= 0.15) carouselOpacity = 1;
      else if (absDiff <= 1.0) carouselOpacity = 1 - (absDiff - 0.15) * 0.36;
      else if (absDiff <= 2.0) carouselOpacity = 0.69 - (absDiff - 1.0) * 0.13;
      else carouselOpacity = Math.max(0, 0.56 - (absDiff - 2.0) * 0.88);
    }

    if (prefersReducedMotion) return carouselOpacity;
    const t = Math.min(1, Math.max(0, getFallT(Number(ent))));
    const fallOpacity = Math.min(1, t * 2.2);
    return carouselOpacity * fallOpacity;
  });

  // 8. Dynamic Z-Index: Center card sits at highest elevation (50), sides at 40, 30...
  const zIndex = useTransform(floatIndex, (fIdx) => {
    const diff = getCircularDiff(Number(fIdx), index, totalServices);
    const absDiff = Math.abs(diff);
    return Math.round(50 - absDiff * 10);
  });

  // 9. Depth Scrim & Lighting Filter:
  // Center card is 100% sharp and bright. Side cards are slightly darker with minimal blur
  const filter = useTransform(floatIndex, (fIdx) => {
    const diff = getCircularDiff(Number(fIdx), index, totalServices);
    const absDiff = Math.abs(diff);
    const brightness = Math.max(0.52, 1 - absDiff * 0.24);
    const blur = absDiff <= 0.2 ? 0 : Math.min(isMobile ? 0.8 : 1.2, (absDiff - 0.2) * 0.55);
    return `brightness(${brightness.toFixed(2)}) blur(${blur.toFixed(1)}px)`;
  });

  // 10. Dynamic Luminous Glow & Illuminated Border
  const boxShadow = useTransform(closeness, (c) => {
    const { r, g, b } = theme.rgb;
    if (c > 0.45) {
      const t = (c - 0.45) / 0.55;
      const spread1 = Math.round(28 + t * 44);
      const spread2 = Math.round(55 + t * 75);
      const alpha1 = (0.24 + t * 0.28).toFixed(2);
      const alpha2 = (0.12 + t * 0.18).toFixed(2);
      const rimAlpha = (0.40 + t * 0.45).toFixed(2);

      return `0 0 0 1.5px rgba(${r},${g},${b},${rimAlpha}), 0 0 ${spread1}px 4px rgba(${r},${g},${b},${alpha1}), 0 0 ${spread2}px 16px rgba(${r},${g},${b},${alpha2}), 0 32px 75px -15px rgba(0,0,0,0.95)`;
    } else {
      const t = c / 0.45;
      const spread = Math.round(14 * t);
      const alpha = (0.10 * t).toFixed(2);
      const rimAlpha = (0.14 + t * 0.16).toFixed(2);

      return `0 0 0 1px rgba(255,255,255,${rimAlpha}), 0 0 ${spread}px rgba(${r},${g},${b},${alpha}), 0 18px 45px rgba(0,0,0,0.85)`;
    }
  });

  const borderColor = useTransform(closeness, (c) => {
    const { r, g, b } = theme.rgb;
    if (c > 0.45) {
      const t = (c - 0.45) / 0.55;
      return `rgba(${r},${g},${b},${(0.45 + t * 0.5).toFixed(2)})`;
    }
    return 'rgba(255,255,255,0.14)';
  });

  const ambientAuraOpacity = useTransform(closeness, (c) => {
    return c > 0.3 ? ((c - 0.3) / 0.7) * 0.7 : 0;
  });

  const ambientAuraScale = useTransform(closeness, [0, 1], [0.85, 1.18]);

  const cursor = useTransform(floatIndex, (fIdx) => {
    const diff = Math.abs(getCircularDiff(Number(fIdx), index, totalServices));
    return diff > 0.3 ? 'pointer' : 'default';
  });

  const cardImageSrc = service.cardImage || service.bgImage || '/images/editorial-jacket.png';

  const handleClick = (e: React.MouseEvent) => {
    const currentFloat = scrollYProgress.get() * Math.max(1, totalServices - 1);
    const diff = Math.abs(getCircularDiff(currentFloat, index, totalServices));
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
        y,
        z,
        rotateY,
        rotateX,
        rotateZ,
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
          background: `radial-gradient(ellipse at center, ${theme.primary} 0%, ${theme.secondary}35 45%, transparent 72%)`,
        }}
        className="absolute -inset-12 -z-10 rounded-[52px] blur-3xl pointer-events-none will-change-transform"
      />

      {/* 3D Glassmorphic Card Frame with Illuminated Border & Dynamic Glow */}
      <motion.div
        style={{ 
          boxShadow,
          borderColor,
        }}
        className="relative w-[78vw] sm:w-[390px] lg:w-[420px] xl:w-[445px] max-w-[445px] h-[min(470px,61dvh)] sm:h-[min(560px,68dvh)] min-h-[410px] rounded-[28px] sm:rounded-[32px] bg-gradient-to-b from-[#141418]/95 via-[#0E0E12]/95 to-[#09090C]/98 border p-4 sm:p-5 flex flex-col justify-between overflow-hidden backdrop-blur-2xl transition-[border-color,background-color] duration-300"
      >
        {/* Subtle Top-Edge Highlight Sheen & Diagonal Glass Reflection */}
        <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent pointer-events-none z-10" />
        <div className="absolute -inset-1/2 bg-gradient-to-br from-white/[0.04] via-transparent to-transparent rotate-12 pointer-events-none z-10" />

        {/* Top Photographic Artwork Container (Album Card Visual) */}
        <div className="relative w-full aspect-[4/3] sm:aspect-[1.18/1] rounded-[20px] sm:rounded-[24px] overflow-hidden bg-black/60 shrink-0">
          <img
            src={cardImageSrc}
            alt={service.title}
            className="w-full h-full object-cover transform scale-105 transition-transform duration-700 ease-out"
            loading={index <= 2 ? 'eager' : 'lazy'}
          />

          {/* Dual Protective Scrim Gradients */}
          <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/80 via-black/30 to-transparent pointer-events-none" />
          <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/85 via-black/40 to-transparent pointer-events-none" />

          {/* Stylized Number Watermark (Top Left) */}
          <span className="absolute top-3 left-3 text-3xl sm:text-4xl font-black text-white/35 font-mono drop-shadow-md select-none pointer-events-none">
            0{index + 1}
          </span>

          {/* Category Pill with Ambient Pulse (Top Right) */}
          <div 
            className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-black/65 backdrop-blur-md border border-white/15 text-[10px] font-mono font-bold tracking-widest uppercase shadow-sm flex items-center gap-1.5 pointer-events-none"
            style={{ color: theme.secondary }}
          >
            <span 
              className="w-1.5 h-1.5 rounded-full animate-pulse" 
              style={{ backgroundColor: theme.primary }}
            />
            <span>{service.category}</span>
          </div>

          {/* Inner Border Rim */}
          <div className="absolute inset-0 rounded-[20px] sm:rounded-[24px] ring-1 ring-inset ring-white/15 pointer-events-none" />
        </div>

        {/* Middle Typography Section (Below Artwork) */}
        <div className="mt-3.5 flex-1 flex flex-col justify-center min-w-0 relative z-10">
          {/* Service Title */}
          <EditableElement
            id={`svc-title-${service.id}`}
            section="services"
            type="text"
            label={`Service Title 0${index + 1}`}
            propertyPath={`servicesData.${index}.title`}
            currentValue={service.title}
          >
            <h3 className="text-xl sm:text-2xl md:text-[26px] font-black uppercase tracking-tight text-white truncate drop-shadow-sm leading-tight">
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
            <p className="text-xs sm:text-[13.5px] text-white/75 line-clamp-2 mt-1.5 leading-relaxed">
              {service.description}
            </p>
          </EditableElement>

          {/* Deliverables Mini Tag Preview */}
          {service.deliverables && service.deliverables.length > 0 && (
            <div className="flex items-center gap-1.5 mt-2.5 overflow-hidden">
              <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-md bg-white/5 border border-white/10 text-white/80 truncate">
                ✦ {service.deliverables[0]}
              </span>
              {service.deliverables.length > 1 && (
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-md bg-white/5 text-white/50 shrink-0">
                  +{service.deliverables.length - 1}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Bottom Action Row: Artist Identity & Pill Button */}
        <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-3 shrink-0 relative z-10">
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
            className="inline-flex items-center gap-1 px-4 sm:px-4.5 py-1.5 sm:py-2 rounded-full bg-white hover:bg-[#F4510B] text-black hover:text-white font-bold text-[11px] sm:text-xs uppercase tracking-wider shadow-md hover:shadow-[#F4510B]/35 hover:scale-105 active:scale-95 transition-all shrink-0"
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
  onSelectServiceForContact,
  isUnifiedStage = false,
  externalEnterProgress,
  externalCarouselProgress,
  externalPointerEvents,
  onJumpToServiceOverride,
}) => {
  const { content } = usePortfolioContent();
  const rawServices = content.servicesData || [];
  const services = rawServices.filter((s) => s.visible !== false);
  const totalServices = services.length || 6;

  const sectionRef = useRef<HTMLElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const manualOverrideRef = useRef(false);

  // Accessibility & Responsive state
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [windowWidth, setWindowWidth] = useState(typeof window !== 'undefined' ? window.innerWidth : 1200);
  const isMobile = windowWidth < 768;

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);
    const onMqChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener('change', onMqChange);

    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => {
      mq.removeEventListener('change', onMqChange);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  // Preload upcoming service card images to prevent blank flashes
  useEffect(() => {
    const nextIdx = (activeIndex + 1) % totalServices;
    const prevIdx = (activeIndex - 1 + totalServices) % totalServices;
    [nextIdx, prevIdx].forEach((idx) => {
      const svc = services[idx];
      if (svc?.cardImage) {
        const img = new Image();
        img.src = svc.cardImage;
      }
    });
  }, [activeIndex, services, totalServices]);

  // 1. Entrance scroll progress (Homepage -> Services falling cards)
  const { scrollYProgress: internalEnterProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'start start'],
  });
  const enterProgress = externalEnterProgress || internalEnterProgress;

  // Smooth spring-like interpolation with controlled damping and subtle landing bounce
  const smoothEnter = useSpring(enterProgress, {
    stiffness: 78,
    damping: 14,
    mass: 1.0,
  });

  // 2. Carousel scroll progress (Scrubbing through all 6 services)
  const { scrollYProgress: internalScrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end end'],
  });
  const scrollYProgress = externalCarouselProgress || internalScrollYProgress;

  // Services header/footer UI fades in cleanly as cards land
  const servicesUiOpacity = useTransform(enterProgress, [0.65, 0.95], isUnifiedStage ? [0, 1] : [1, 1], { clamp: true });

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
    if (onJumpToServiceOverride) {
      onJumpToServiceOverride(idx, totalServices);
    } else if (sectionRef.current) {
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

  const stageContent = (
    <motion.div
      style={externalPointerEvents ? { pointerEvents: externalPointerEvents as any } : undefined}
      className={`${isUnifiedStage ? 'relative h-full w-full' : 'sticky top-0 h-[100dvh] w-full'} flex flex-col justify-between overflow-hidden px-4 sm:px-6 lg:px-8 xl:px-12 pt-20 sm:pt-22 pb-5 sm:pb-6 z-20 touch-pan-y`}
    >
          
          {/* FULLSCREEN IMMERSIVE BLURRED BACKGROUND MEDIA STACK */}
          <div className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none z-0">
            {services.map((svc, idx) => (
              <BackgroundLayer
                key={svc.id}
                service={svc}
                index={idx}
                totalServices={totalServices}
                scrollYProgress={scrollYProgress}
                enterProgress={enterProgress}
              />
            ))}
          </div>
          
          {/* TOP BAR: Section Title & Fast Jump Navigation */}
          <motion.header
            style={{ opacity: servicesUiOpacity }}
            className="relative z-30 flex items-center justify-between gap-3 border-b border-white/10 pb-4 max-w-7xl mx-auto w-full"
          >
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
          </motion.header>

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
                smoothEnter={smoothEnter}
                prefersReducedMotion={prefersReducedMotion}
                isMobile={isMobile}
                windowWidth={windowWidth}
                onSelectServiceForContact={onSelectServiceForContact}
                onCardClick={handleJumpToService}
              />
            ))}
          </div>

          {/* BOTTOM BAR: Designer Pill & Scroll Progress Indicator */}
          <motion.footer
            style={{ opacity: servicesUiOpacity }}
            className="relative z-30 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-mono text-white/50 pt-3 border-t border-white/10 max-w-7xl mx-auto w-full"
          >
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
          </motion.footer>
    </motion.div>
  );

  if (isUnifiedStage) {
    return stageContent;
  }

  return (
    <section
      ref={sectionRef}
      id="services"
      className="relative w-full bg-[#070707] text-white selection:bg-[#F4510B] selection:text-white overflow-visible touch-pan-y scroll-mt-20"
    >
      <div className="relative min-h-[480vh] sm:min-h-[520vh] lg:min-h-[560vh]">
        {stageContent}
      </div>
    </section>
  );
};
