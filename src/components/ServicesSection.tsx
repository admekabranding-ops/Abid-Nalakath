import React, { useState, useEffect, useRef } from 'react';
import { motion, useScroll, useTransform, MotionValue } from 'framer-motion';
import { usePortfolioContent } from '../context/ContentContext';
import { EditableElement } from '../admin/EditableElement';
import { 
  Sparkles
} from 'lucide-react';
import type { ServiceItem } from '../types';

interface ServicesSectionProps {
  onOpenVideoModal?: (title: string, videoUrl?: string) => void;
  onSelectServiceForContact?: (serviceName: string) => void;
}

// ---------------------------------------------------------------------------
// 1. Fullscreen Blurred Background Layer for each Service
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
  const step = 1 / totalServices;
  const start = index * step;
  const end = (index + 1) * step;
  const enterStart = Math.max(0, start - 0.04);
  const enterFull = start + 0.02;
  const exitStart = end - 0.02;
  const exitEnd = Math.min(1, end + 0.04);

  const opacity =
    index === 0
      ? useTransform(scrollYProgress, [0, exitStart, exitEnd], [1, 1, 0])
      : index === totalServices - 1
      ? useTransform(scrollYProgress, [enterStart, enterFull, 1], [0, 1, 1])
      : useTransform(scrollYProgress, [enterStart, enterFull, exitStart, exitEnd], [0, 1, 1, 0]);

  const imageSrc = service.bgImage || service.cardImage || '/images/editorial-jacket.png';
  const overlayOpacity = service.overlayOpacity ?? 0.65;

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
        className="w-full h-full object-cover scale-125 filter blur-[60px] opacity-90 transition-transform duration-700"
        loading={index <= 1 ? 'eager' : 'lazy'}
      />

      {/* Dark overlay for rich cinematic atmosphere and high text contrast */}
      <div 
        className="absolute inset-0 bg-black" 
        style={{ opacity: overlayOpacity }} 
      />

      {/* Radial vignette: deep center, darker towards edges */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(7,7,7,0.7)_65%,#070707_100%)]" />

      {/* Ambient warm orange and golden glows */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[650px] h-[650px] rounded-full bg-[#F4510B]/12 blur-[130px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-[450px] h-[450px] rounded-full bg-[#FF9D00]/10 blur-[130px] pointer-events-none" />

      {/* Top and Bottom edge fades to blend with adjoining sections */}
      <div className="absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-[#0B0B0B] via-[#0B0B0B]/80 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-[#0B0B0B] via-[#0B0B0B]/80 to-transparent" />
    </motion.div>
  );
};

// ---------------------------------------------------------------------------
// 2. Centered Floating Service Card
// ---------------------------------------------------------------------------
interface FloatingCardProps {
  service: ServiceItem;
  index: number;
  totalServices: number;
  scrollYProgress: MotionValue<number>;
  onSelectServiceForContact?: (category: string) => void;
}

const FloatingCard: React.FC<FloatingCardProps> = ({
  service,
  index,
  totalServices,
  scrollYProgress,
  onSelectServiceForContact,
}) => {
  const step = 1 / totalServices;
  const start = index * step;
  const center = (index + 0.5) * step;
  const end = (index + 1) * step;
  const enterStart = Math.max(0, start - 0.04);
  const enterFull = start + 0.02;
  const exitStart = end - 0.02;
  const exitEnd = Math.min(1, end + 0.04);

  // Card Opacity
  const opacity =
    index === 0
      ? useTransform(scrollYProgress, [0, exitStart, exitEnd], [1, 1, 0])
      : index === totalServices - 1
      ? useTransform(scrollYProgress, [enterStart, enterFull, 1], [0, 1, 1])
      : useTransform(scrollYProgress, [enterStart, enterFull, exitStart, exitEnd], [0, 1, 1, 0]);

  // Click / interaction availability: only when visible
  const pointerEvents = useTransform(opacity, (val) => (val > 0.4 ? 'auto' : 'none'));

  // Distinct entrance and exit animation dynamics for each of the 6 cards
  const cardY =
    index === 0
      ? useTransform(scrollYProgress, [0, center, exitEnd], [0, 0, -45])
      : index === 1
      ? useTransform(scrollYProgress, [enterStart, center, exitEnd], [40, 0, -35])
      : index === 2
      ? useTransform(scrollYProgress, [enterStart, center, exitEnd], [45, 0, -45])
      : index === 3
      ? useTransform(scrollYProgress, [enterStart, center, exitEnd], [35, 0, -35])
      : index === 4
      ? useTransform(scrollYProgress, [enterStart, center, exitEnd], [60, 0, -50])
      : useTransform(scrollYProgress, [enterStart, center, 1], [50, 0, 0]);

  const cardX =
    index === 1
      ? useTransform(scrollYProgress, [enterStart, center, exitEnd], [-35, 0, 35])
      : index === 3
      ? useTransform(scrollYProgress, [enterStart, center, exitEnd], [35, 0, -35])
      : 0;

  const cardRotateZ =
    index === 1
      ? useTransform(scrollYProgress, [enterStart, center, exitEnd], [-2.5, 0, 2.5])
      : index === 3
      ? useTransform(scrollYProgress, [enterStart, center, exitEnd], [2.5, 0, -2.5])
      : 0;

  const cardRotateX =
    index === 2
      ? useTransform(scrollYProgress, [enterStart, center, exitEnd], [6, 0, -6])
      : 0;

  const cardScale =
    index === 0
      ? useTransform(scrollYProgress, [0, center, exitEnd], [1, 1, 0.94])
      : index === 2
      ? useTransform(scrollYProgress, [enterStart, center, exitEnd], [0.88, 1, 0.92])
      : index === 5
      ? useTransform(scrollYProgress, [enterStart, center, 1], [0.90, 1, 1])
      : useTransform(scrollYProgress, [enterStart, center, exitEnd], [0.92, 1, 0.94]);

  const cardImageSrc = service.cardImage || service.bgImage || '/images/editorial-jacket.png';

  return (
    <motion.div
      style={{
        opacity,
        y: cardY,
        x: cardX,
        rotateZ: cardRotateZ,
        rotateX: cardRotateX,
        scale: cardScale,
        pointerEvents,
      }}
      className="absolute inset-0 flex items-center justify-center p-3 sm:p-4 will-change-transform"
    >
      {/* Outer Card Shell with Glassmorphism, Border & Ambient Glow */}
      <div className="relative w-[88vw] sm:w-[400px] lg:w-[440px] xl:w-[460px] max-w-[460px] h-[min(550px,72dvh)] sm:h-[min(620px,76dvh)] min-h-[460px] rounded-[28px] sm:rounded-[36px] overflow-hidden border border-white/20 shadow-[0_25px_80px_rgba(0,0,0,0.85),0_0_50px_rgba(244,81,11,0.22)] backdrop-blur-xl bg-white/[0.03] flex flex-col justify-between p-5 sm:p-7 select-none transition-shadow duration-500">
        
        {/* Full Card Photograph Layer */}
        <div className="absolute inset-0 w-full h-full pointer-events-none overflow-hidden">
          <img
            src={cardImageSrc}
            alt={service.title}
            className="w-full h-full object-cover transform scale-105 transition-transform duration-1000 ease-out"
            loading={index <= 1 ? 'eager' : 'lazy'}
          />

          {/* Dual Protective Scrim Gradients */}
          <div className="absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-black/90 via-black/45 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-64 bg-gradient-to-t from-black/95 via-black/70 to-transparent" />

          {/* Inner Border Rim Glow */}
          <div className="absolute inset-0 rounded-[28px] sm:rounded-[36px] ring-1 ring-inset ring-white/15 pointer-events-none" />
        </div>

        {/* TOP SECTION: Category Badge, Number, Title & Status Indicator */}
        <div className="relative z-10">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-[10px] sm:text-[11px] font-mono font-bold tracking-widest text-[#FF9D00] uppercase shadow-sm">
              <span className="w-1.5 h-1.5 rounded-full bg-[#F4510B] animate-pulse" />
              <span>{service.category}</span>
            </div>
            <span className="text-xs font-mono font-bold text-white/75 bg-black/45 px-2.5 py-1 rounded-full border border-white/10 backdrop-blur-sm">
              0{index + 1}
            </span>
          </div>

          {/* Service Title */}
          <EditableElement
            id={`svc-title-${service.id}`}
            section="services"
            type="text"
            label={`Service Title 0${index + 1}`}
            propertyPath={`servicesData.${index}.title`}
            currentValue={service.title}
          >
            <h3 className="text-2xl sm:text-3xl lg:text-[2rem] font-black uppercase tracking-tight text-white mt-3 drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)] leading-tight">
              {service.title}
            </h3>
          </EditableElement>

          {/* Status Indicator (inspired by reference image) */}
          <div className="inline-flex items-center gap-2 mt-1.5 text-white/80">
            <span className="inline-block w-3 h-3 rounded-full border-2 border-[#FF9D00] border-t-transparent animate-spin" />
            <span className="text-[11px] font-mono tracking-wider uppercase text-white/75">
              Studio Capability · 2026
            </span>
          </div>
        </div>

        {/* MIDDLE SECTION: Description & Deliverable Highlights */}
        <div className="relative z-10 mt-auto mb-4">
          <EditableElement
            id={`svc-desc-${service.id}`}
            section="services"
            type="text"
            label={`Service Description 0${index + 1}`}
            propertyPath={`servicesData.${index}.description`}
            currentValue={service.description}
            options={{ multiline: true }}
          >
            <p className="text-xs sm:text-[13px] text-white/90 leading-relaxed drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] line-clamp-3 font-normal">
              {service.description}
            </p>
          </EditableElement>

          {/* Deliverables Tags Preview */}
          {service.deliverables && service.deliverables.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-2.5">
              {service.deliverables.slice(0, 2).map((deliv, dIdx) => (
                <span
                  key={dIdx}
                  className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-black/50 backdrop-blur-md border border-white/10 text-white/80 truncate max-w-[210px]"
                >
                  ✦ {deliv}
                </span>
              ))}
              {service.deliverables.length > 2 && (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/10 border border-white/10 text-white/60">
                  +{service.deliverables.length - 2} more
                </span>
              )}
            </div>
          )}
        </div>

        {/* BOTTOM ACTION BAR: Designer Identity & Action Pill Button */}
        <div className="relative z-10 flex items-center justify-between gap-3 pt-3 border-t border-white/15">
          {/* Identity Handle (matching reference image) */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full overflow-hidden border border-white/30 bg-black/40 shrink-0">
              <img 
                src="/images/abid-portrait.png" 
                alt="Abid Nalakath" 
                className="w-full h-full object-cover" 
              />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-white tracking-wide truncate">@abid_nalakath</p>
              <p className="text-[10px] font-mono text-white/60 truncate">Active Creative</p>
            </div>
          </div>

          {/* White Pill Action Button (matching reference image) */}
          <a
            href="#contact"
            onClick={() => {
              if (onSelectServiceForContact) {
                onSelectServiceForContact(service.category);
              }
            }}
            className="inline-flex items-center gap-1.5 px-4 sm:px-5 py-2 sm:py-2.5 rounded-full bg-white hover:bg-[#F4510B] text-black hover:text-white font-bold text-xs uppercase tracking-wider shadow-lg hover:shadow-[#F4510B]/35 hover:scale-105 active:scale-95 transition-all shrink-0"
          >
            <span className="text-base font-light leading-none">+</span>
            <span>More Info</span>
          </a>
        </div>
      </div>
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
  // Filter visible services (default to all if not set)
  const services = rawServices.filter((s) => s.visible !== false);
  const totalServices = services.length || 6;

  const sectionRef = useRef<HTMLElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const manualOverrideRef = useRef(false);

  // Framer Motion scroll tracking over the tall scroll track
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end end'],
  });

  // Calculate active index continuously from scroll position
  useEffect(() => {
    const unsubscribe = scrollYProgress.on('change', (latest) => {
      if (manualOverrideRef.current) return;
      const idx = Math.min(totalServices - 1, Math.max(0, Math.floor(latest * totalServices)));
      setActiveIndex(idx);
    });
    return () => unsubscribe();
  }, [scrollYProgress, totalServices]);

  // Jump to service directly via click/tap on navigation pills
  const handleJumpToService = (idx: number) => {
    manualOverrideRef.current = true;
    setActiveIndex(idx);
    if (sectionRef.current) {
      const rect = sectionRef.current.getBoundingClientRect();
      const scrollTop = window.scrollY + rect.top;
      const scrollHeight = sectionRef.current.offsetHeight - window.innerHeight;
      const targetScroll = scrollTop + (idx / Math.max(1, totalServices - 0.5)) * scrollHeight;
      window.scrollTo({ top: targetScroll, behavior: 'smooth' });
    }
    setTimeout(() => {
      manualOverrideRef.current = false;
    }, 1200);
  };

  const progressPercent = Math.round(((activeIndex + 1) / totalServices) * 100);

  return (
    <section
      ref={sectionRef}
      id="services"
      className="relative w-full bg-[#070707] text-white selection:bg-[#F4510B] selection:text-white overflow-visible touch-pan-y scroll-mt-20"
    >
      {/* ========================================================= */}
      {/* FULLSCREEN IMMERSIVE BLURRED BACKGROUND MEDIA STACK       */}
      {/* Matches the active card's image with Gaussian blur        */}
      {/* ========================================================= */}
      <div className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none">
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

      {/* ========================================================= */}
      {/* TALL SCROLL TRACK: Each service has its dedicated window  */}
      {/* ========================================================= */}
      <div className="relative min-h-[500vh] sm:min-h-[540vh] lg:min-h-[580vh]">
        {/* Sticky Viewport Stage: Centered and pinned during scroll */}
        <div className="sticky top-0 h-[100dvh] w-full flex flex-col justify-between overflow-hidden px-4 sm:px-6 lg:px-8 xl:px-12 pt-20 sm:pt-22 pb-5 sm:pb-6 relative z-20 touch-pan-y">
          
          {/* TOP BAR: Section Badge & Fast Jump Navigation */}
          <header className="relative z-30 flex items-center justify-between gap-3 border-b border-white/10 pb-4 max-w-7xl mx-auto w-full">
            <div className="flex items-center gap-2.5">
              <span className="w-2 h-2 rounded-full bg-[#F4510B] animate-pulse" />
              <span className="text-[11px] sm:text-xs uppercase tracking-widest text-[#F4510B] font-bold flex items-center gap-1.5 font-mono">
                <Sparkles className="w-3.5 h-3.5" />
                <span>IMMERSIVE CREATIVE SERVICES</span>
              </span>
              <span className="text-white/30 hidden sm:inline">|</span>
              <span className="text-[11px] font-mono font-bold text-[#FF9D00] hidden sm:inline">
                0{activeIndex + 1} / 0{totalServices}
              </span>
            </div>

            {/* Direct Service Selector Buttons */}
            <div className="flex items-center gap-1.5 bg-black/60 border border-white/10 p-1 rounded-full backdrop-blur-md shadow-2xl overflow-x-auto no-scrollbar">
              {services.map((svc, idx) => {
                const isActive = activeIndex === idx;
                return (
                  <button
                    key={svc.id}
                    type="button"
                    onClick={() => handleJumpToService(idx)}
                    className={`px-3 py-1 rounded-full text-xs font-mono font-bold transition-all duration-300 flex items-center gap-1.5 shrink-0 ${
                      isActive
                        ? 'bg-[#F4510B] text-white shadow-lg shadow-[#F4510B]/40 scale-105'
                        : 'text-white/50 hover:text-white hover:bg-white/5'
                    }`}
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

          {/* MAIN STAGE: Centered Floating Service Card Experience */}
          <div className="flex-1 flex items-center justify-center relative z-20 my-auto w-full">
            {services.map((svc, idx) => (
              <FloatingCard
                key={svc.id}
                service={svc}
                index={idx}
                totalServices={totalServices}
                scrollYProgress={scrollYProgress}
                onSelectServiceForContact={onSelectServiceForContact}
              />
            ))}
          </div>

          {/* BOTTOM BAR: Designer Pill & Scroll Progress Indicator */}
          <footer className="relative z-30 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-mono text-white/50 pt-3 border-t border-white/10 max-w-7xl mx-auto w-full">
            {/* Identity pill inspired by reference image */}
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

            {/* Scroll Progress Indicator */}
            <div className="flex items-center gap-3">
              <span className="text-[11px] text-[#FF9D00] flex items-center gap-1.5 font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-[#FF9D00] animate-pulse" />
                SCROLL TO EXPLORE
              </span>
              <div className="w-24 sm:w-32 h-1 bg-white/15 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#F4510B] to-[#FF9D00] transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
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
