import React, { useRef, useEffect, useCallback } from 'react';
import { useMotionValue, useTransform } from 'framer-motion';
import { HeroSection } from './HeroSection';
import { ServicesSection } from './ServicesSection';

import type { ServiceItem } from '../types';

interface HeroServicesStageProps {
  onOpenVideoModal?: (title: string, videoUrl?: string) => void;
  onSelectServiceForContact?: (serviceName: string) => void;
  onExploreService?: (service: ServiceItem) => void;
}

/**
 * Unified scroll-synchronized stage coordinating the Homepage Hero video zoom-out,
 * hero text fade, gravity-inspired 3D falling card entrance, and 6-card 3D carousel.
 * Uses a single sticky viewport and one continuous scroll timeline (0 -> 1).
 */
export const HeroServicesStage: React.FC<HeroServicesStageProps> = ({
  onOpenVideoModal,
  onSelectServiceForContact,
  onExploreService,
}) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const stageProgress = useMotionValue(0);

  // Timeline breakpoints (total stage = 580vh, maxScroll = 480vh):
  // 0.00 - 0.19: Hero video zoom-out + hero text fade
  // 0.06 - 0.23: Service cards descend from above & land into 3D stack
  // 0.23 - 1.00: Active 3D Services carousel across all 6 services
  const HERO_END = 0.19;
  const ENTER_START = 0.06;
  const ENTER_END = 0.23;
  const CAROUSEL_START = 0.23;

  useEffect(() => {
    const updateProgress = () => {
      if (!stageRef.current) return;
      const rect = stageRef.current.getBoundingClientRect();
      const totalHeight = stageRef.current.offsetHeight;
      const maxScroll = totalHeight - window.innerHeight;
      if (maxScroll <= 0) {
        stageProgress.set(0);
        return;
      }
      const scrolled = Math.max(0, -rect.top);
      const progress = Math.max(0, Math.min(1, scrolled / maxScroll));
      stageProgress.set(progress);
    };

    updateProgress();
    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateProgress);
      window.removeEventListener('resize', updateProgress);
    };
  }, [stageProgress]);

  // 1. Hero timeline (0 -> 1 over P: 0.00 -> 0.19)
  const heroProgress = useTransform(stageProgress, [0, HERO_END], [0, 1], { clamp: true });

  // 2. Services falling-card entrance timeline (0 -> 1 over P: 0.06 -> 0.23)
  const enterProgress = useTransform(stageProgress, [ENTER_START, ENTER_END], [0, 1], { clamp: true });

  // 3. Services 3D carousel timeline (0 -> 1 over P: 0.23 -> 1.00)
  const carouselProgress = useTransform(stageProgress, [CAROUSEL_START, 1.0], [0, 1], { clamp: true });

  // 4. Pointer-events handoff: Hero interactive while < 0.13, Services interactive >= 0.13
  const heroPointerEvents = useTransform(stageProgress, (p): 'auto' | 'none' => (p < 0.13 ? 'auto' : 'none'));
  const servicesPointerEvents = useTransform(stageProgress, (p): 'auto' | 'none' => (p >= 0.13 ? 'auto' : 'none'));

  // Jump directly to a specific service card (0..5)
  const handleJumpToService = useCallback((idx: number, totalServices: number) => {
    if (!stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const stageTop = window.scrollY + rect.top;
    const maxScroll = stageRef.current.offsetHeight - window.innerHeight;
    const svcProgress = CAROUSEL_START + (idx / Math.max(1, totalServices - 1)) * (1 - CAROUSEL_START);
    const targetY = stageTop + svcProgress * maxScroll;
    window.scrollTo({ top: targetY, behavior: 'smooth' });
  }, []);

  return (
    <div
      ref={stageRef}
      className="relative w-full bg-[#070707]"
      style={{ height: '580vh' }}
    >
      {/* Navigation & Section Tracking Anchors */}
      <div
        id="home"
        className="absolute top-0 inset-x-0 h-[110vh] pointer-events-none"
        aria-hidden="true"
      />
      <div
        id="services"
        className="absolute top-[110vh] inset-x-0 h-[470vh] pointer-events-none scroll-mt-0"
        aria-hidden="true"
      />

      {/* Single Unified Sticky Viewport Stage */}
      <div className="sticky top-0 h-[100dvh] w-full overflow-hidden touch-pan-y">
        {/* Layer 1: Homepage Hero (Video Zoom-Out + Fading Typography) */}
        <div className="absolute inset-0 w-full h-full z-10">
          <HeroSection
            isUnifiedStage={true}
            externalScrollProgress={heroProgress}
            externalPointerEvents={heroPointerEvents}
          />
        </div>

        {/* Layer 2: Services 3D Stacked Carousel (Falling Entrance from Above) */}
        <div className="absolute inset-0 w-full h-full z-20 pointer-events-none">
          <ServicesSection
            isUnifiedStage={true}
            externalEnterProgress={enterProgress}
            externalCarouselProgress={carouselProgress}
            externalPointerEvents={servicesPointerEvents}
            onJumpToServiceOverride={handleJumpToService}
            onOpenVideoModal={onOpenVideoModal}
            onSelectServiceForContact={onSelectServiceForContact}
            onExploreService={onExploreService}
          />
        </div>
      </div>
    </div>
  );
};
