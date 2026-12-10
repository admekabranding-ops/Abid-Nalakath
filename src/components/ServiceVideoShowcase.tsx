import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, Maximize2, ChevronLeft, ChevronRight, Film } from 'lucide-react';
import type { ServiceVideoItem } from '../types';

interface ServiceVideoShowcaseProps {
  videos: ServiceVideoItem[];
  isCardActive: boolean;
  accentColor?: string;
  onOpenVideoModal?: (title: string, videoUrl?: string) => void;
  compact?: boolean;
}

export const ServiceVideoShowcase: React.FC<ServiceVideoShowcaseProps> = ({
  videos,
  isCardActive,
  accentColor = '#F4510B',
  onOpenVideoModal,
  compact = false,
}) => {
  const featuredIdx = Math.max(
    0,
    videos.findIndex((v) => v.featured)
  );
  const [selectedIdx, setSelectedIdx] = useState<number>(featuredIdx);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [hoveredSlot, setHoveredSlot] = useState<'left' | 'right' | null>(null);

  const centerVideoRef = useRef<HTMLVideoElement | null>(null);
  const leftVideoRef = useRef<HTMLVideoElement | null>(null);
  const rightVideoRef = useRef<HTMLVideoElement | null>(null);

  // Keep selectedIdx in bounds if videos are edited in Admin
  useEffect(() => {
    if (selectedIdx >= videos.length) {
      setSelectedIdx(Math.max(0, videos.length - 1));
    }
  }, [videos.length, selectedIdx]);

  // Sync featured video when videos prop changes (e.g. Admin sets featured)
  useEffect(() => {
    const nextFeatured = videos.findIndex((v) => v.featured);
    if (nextFeatured >= 0) {
      setSelectedIdx(nextFeatured);
    }
  }, [videos]);

  // Control center video playback based on card active state & play/pause toggle
  useEffect(() => {
    const vid = centerVideoRef.current;
    if (!vid) return;

    if (isCardActive && isPlaying) {
      const playPromise = vid.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // Autoplay may be blocked in some environments; poster remains visible
        });
      }
    } else {
      vid.pause();
    }
  }, [isCardActive, isPlaying, selectedIdx]);

  // Pause side videos whenever card becomes inactive
  useEffect(() => {
    if (!isCardActive) {
      leftVideoRef.current?.pause();
      rightVideoRef.current?.pause();
      setHoveredSlot(null);
    }
  }, [isCardActive]);

  if (!videos || videos.length === 0) return null;

  const total = videos.length;
  const centerVideo = videos[selectedIdx] || videos[0];
  const leftIdx = (selectedIdx - 1 + total) % total;
  const rightIdx = (selectedIdx + 1) % total;
  const leftVideo = total > 1 ? videos[leftIdx] : null;
  const rightVideo = total > 2 ? videos[rightIdx] : null;

  const handlePrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedIdx((prev) => (prev - 1 + total) % total);
    setIsPlaying(true);
  };

  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedIdx((prev) => (prev + 1) % total);
    setIsPlaying(true);
  };

  const handleSideHover = (slot: 'left' | 'right', enter: boolean) => {
    if (!isCardActive) return;
    const ref = slot === 'left' ? leftVideoRef.current : rightVideoRef.current;
    if (enter) {
      setHoveredSlot(slot);
      if (ref) {
        const p = ref.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      }
    } else {
      setHoveredSlot(null);
      if (ref) {
        ref.pause();
      }
    }
  };

  const handleSideClick = (e: React.MouseEvent, targetIdx: number) => {
    e.stopPropagation();
    if (!isCardActive) return;
    setSelectedIdx(targetIdx);
    setIsPlaying(true);
  };

  const handleTogglePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsPlaying((prev) => !prev);
  };

  const handleOpenLarge = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onOpenVideoModal) {
      onOpenVideoModal(centerVideo.title, centerVideo.url);
    }
  };

  return (
    <div
      className={`relative w-full flex flex-col items-center justify-center select-none ${
        compact ? 'h-[195px] px-2' : 'flex-1 min-h-[210px] sm:min-h-[250px] px-3 sm:px-4'
      }`}
      onClick={(e) => isCardActive && e.stopPropagation()}
    >
      {/* Multi-Video Overlapping 3D Cluster */}
      <div
        className="relative w-full h-full flex items-center justify-center"
        style={{ perspective: '900px', transformStyle: 'preserve-3d' }}
      >
        {/* LEFT SIDE VIDEO PREVIEW */}
        {leftVideo && (
          <div
            role="button"
            tabIndex={isCardActive ? 0 : -1}
            aria-label={`Preview ${leftVideo.title}`}
            onMouseEnter={() => handleSideHover('left', true)}
            onMouseLeave={() => handleSideHover('left', false)}
            onClick={(e) => handleSideClick(e, leftIdx)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setSelectedIdx(leftIdx);
                setIsPlaying(true);
              }
            }}
            className="absolute left-1 sm:left-2.5 w-[38%] h-[72%] rounded-xl sm:rounded-2xl overflow-hidden cursor-pointer transition-all duration-300 ease-out bg-black/90"
            style={{
              transform: `translateZ(-28px) rotateY(16deg) scale(${hoveredSlot === 'left' ? 0.98 : 0.92})`,
              zIndex: hoveredSlot === 'left' ? 28 : 15,
              border: `1px solid ${hoveredSlot === 'left' ? accentColor : 'rgba(255, 157, 0, 0.32)'}`,
              boxShadow:
                hoveredSlot === 'left'
                  ? `0 12px 28px rgba(0,0,0,0.75), 0 0 18px ${accentColor}55`
                  : '0 10px 24px rgba(0,0,0,0.65)',
              opacity: hoveredSlot === 'left' ? 1 : 0.78,
            }}
          >
            <video
              ref={leftVideoRef}
              src={leftVideo.url}
              poster={leftVideo.poster}
              muted
              loop
              playsInline
              preload="none"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/30 pointer-events-none" />
            <span className="absolute bottom-1.5 left-2 text-[9px] font-mono text-white/80 bg-black/55 px-1.5 py-0.5 rounded">
              {String(leftIdx + 1).padStart(2, '0')}
            </span>
          </div>
        )}

        {/* RIGHT SIDE VIDEO PREVIEW */}
        {rightVideo && (
          <div
            role="button"
            tabIndex={isCardActive ? 0 : -1}
            aria-label={`Preview ${rightVideo.title}`}
            onMouseEnter={() => handleSideHover('right', true)}
            onMouseLeave={() => handleSideHover('right', false)}
            onClick={(e) => handleSideClick(e, rightIdx)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setSelectedIdx(rightIdx);
                setIsPlaying(true);
              }
            }}
            className="absolute right-1 sm:right-2.5 w-[38%] h-[72%] rounded-xl sm:rounded-2xl overflow-hidden cursor-pointer transition-all duration-300 ease-out bg-black/90"
            style={{
              transform: `translateZ(-28px) rotateY(-16deg) scale(${hoveredSlot === 'right' ? 0.98 : 0.92})`,
              zIndex: hoveredSlot === 'right' ? 28 : 15,
              border: `1px solid ${hoveredSlot === 'right' ? accentColor : 'rgba(255, 157, 0, 0.32)'}`,
              boxShadow:
                hoveredSlot === 'right'
                  ? `0 12px 28px rgba(0,0,0,0.75), 0 0 18px ${accentColor}55`
                  : '0 10px 24px rgba(0,0,0,0.65)',
              opacity: hoveredSlot === 'right' ? 1 : 0.78,
            }}
          >
            <video
              ref={rightVideoRef}
              src={rightVideo.url}
              poster={rightVideo.poster}
              muted
              loop
              playsInline
              preload="none"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/30 pointer-events-none" />
            <span className="absolute bottom-1.5 right-2 text-[9px] font-mono text-white/80 bg-black/55 px-1.5 py-0.5 rounded">
              {String(rightIdx + 1).padStart(2, '0')}
            </span>
          </div>
        )}

        {/* CENTER FEATURED VIDEO PREVIEW */}
        <div
          className="relative w-[56%] sm:w-[54%] h-[90%] rounded-2xl overflow-hidden bg-black transition-all duration-300 group/vid"
          style={{
            zIndex: 25,
            border: `1.5px solid ${accentColor}`,
            boxShadow: `0 18px 40px rgba(0,0,0,0.85), 0 0 24px ${accentColor}45`,
          }}
        >
          <video
            key={centerVideo.url}
            ref={centerVideoRef}
            src={centerVideo.url}
            poster={centerVideo.poster}
            muted
            loop
            playsInline
            autoPlay={isCardActive && isPlaying}
            preload={isCardActive ? 'metadata' : 'none'}
            onClick={handleOpenLarge}
            className="w-full h-full object-cover cursor-pointer"
          />

          {/* Subtle cinematic edge vignette */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/25 pointer-events-none" />

          {/* Top Left: Video Number Indicator */}
          <div className="absolute top-2 left-2 z-10 flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/65 backdrop-blur-md border border-white/15 text-[9px] font-mono text-white/90">
            <Film className="w-2.5 h-2.5 text-[#FF9D00]" />
            <span>
              {String(selectedIdx + 1).padStart(2, '0')}/{String(total).padStart(2, '0')}
            </span>
          </div>

          {/* Top Right: Expand to Large Preview Modal */}
          {onOpenVideoModal && (
            <button
              type="button"
              onClick={handleOpenLarge}
              aria-label="Open full video preview"
              className="absolute top-2 right-2 z-10 w-7 h-7 rounded-full bg-black/65 hover:bg-[#F4510B] backdrop-blur-md border border-white/20 text-white flex items-center justify-center transition-colors"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          )}

          {/* Bottom Controls: Play/Pause + Label */}
          <div className="absolute bottom-2 inset-x-2 z-10 flex items-center justify-between gap-1.5">
            <button
              type="button"
              onClick={handleTogglePlay}
              aria-label={isPlaying ? 'Pause video preview' : 'Play video preview'}
              className="w-7 h-7 rounded-full bg-black/70 hover:bg-[#F4510B] backdrop-blur-md border border-white/25 text-white flex items-center justify-center transition-colors shrink-0"
            >
              {isPlaying ? (
                <Pause className="w-3 h-3 fill-current" />
              ) : (
                <Play className="w-3 h-3 fill-current ml-0.5" />
              )}
            </button>

            <span className="text-[10px] font-medium text-white/90 truncate px-2 py-0.5 rounded-full bg-black/60 backdrop-blur-sm border border-white/10">
              {centerVideo.title}
            </span>
          </div>
        </div>
      </div>

      {/* Compact Video Navigation Strip */}
      {total > 1 && (
        <div className="relative z-30 mt-2 flex items-center justify-center gap-1.5">
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous AI video"
            className="w-6 h-6 rounded-full bg-black/60 hover:bg-[#F4510B] border border-white/15 text-white flex items-center justify-center transition-colors"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>

          <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-black/55 backdrop-blur-md border border-white/10">
            {videos.map((vid, idx) => (
              <button
                key={vid.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedIdx(idx);
                  setIsPlaying(true);
                }}
                aria-label={`Select ${vid.title}`}
                className={`h-1.5 rounded-full transition-all ${
                  idx === selectedIdx
                    ? 'w-4 bg-[#FF9D00]'
                    : 'w-1.5 bg-white/30 hover:bg-white/60'
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={handleNext}
            aria-label="Next AI video"
            className="w-6 h-6 rounded-full bg-black/60 hover:bg-[#F4510B] border border-white/15 text-white flex items-center justify-center transition-colors"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
