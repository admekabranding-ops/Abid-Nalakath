import { useState, useEffect } from 'react';
import Lenis from 'lenis';
import { AuthProvider } from './context/AuthContext';
import { ContentProvider } from './context/ContentContext';
import { AdminRouter } from './admin/AdminRouter';
import { Navbar } from './components/Navbar';
import { HeroServicesStage } from './components/HeroServicesStage';
import { AboutSection } from './components/AboutSection';
import { AnimatedTypographyMarquee } from './components/AnimatedTypographyMarquee';
import { PortfolioSection } from './components/PortfolioSection';
import { ProcessSection } from './components/ProcessSection';
import { ContactSection } from './components/ContactSection';
import { Footer } from './components/Footer';
import { ProjectModal } from './components/ProjectModal';
import { VideoModal } from './components/VideoModal';
import { CustomCursor } from './components/CustomCursor';
import type { ProjectItem, PortfolioCategory, ServiceItem } from './types';

function PublicWebsite() {
  const [activeSection, setActiveSection] = useState('home');
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);
  const [videoModalTitle, setVideoModalTitle] = useState('AI Motion Cinema');
  const [videoModalUrl, setVideoModalUrl] = useState<string | undefined>(undefined);
  const [contactInitialService, setContactInitialService] = useState('Graphic Designing');
  const [selectedPortfolioCategory, setSelectedPortfolioCategory] = useState<PortfolioCategory>('All');

  // Initialize Lenis Ultra-Smooth Scrolling
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 1,
      touchMultiplier: 1.1,
    });

    let rafId: number;
    function raf(time: number) {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    }
    rafId = requestAnimationFrame(raf);

    // Smooth navigation anchor click handler
    const handleAnchorClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const anchor = target.closest('a');
      if (anchor && anchor.hash && anchor.origin === window.location.origin) {
        const targetElement = document.querySelector(anchor.hash);
        if (targetElement) {
          e.preventDefault();
          lenis.scrollTo(targetElement as HTMLElement, { offset: 0, duration: 1.2 });
        }
      }
    };

    document.addEventListener('click', handleAnchorClick);

    // Pause scroll when modal is open
    if (selectedProject || isVideoModalOpen) {
      lenis.stop();
    } else {
      lenis.start();
    }

    return () => {
      document.removeEventListener('click', handleAnchorClick);
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, [selectedProject, isVideoModalOpen]);

  // Section Tracking for Navbar
  useEffect(() => {
    const sectionIds = ['home', 'services', 'projects', 'process', 'contact', 'about'];
    const handleScroll = () => {
      const scrollPosition = window.scrollY + 200;

      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (el) {
          const top = el.offsetTop;
          const height = el.offsetHeight;
          if (scrollPosition >= top && scrollPosition < top + height) {
            setActiveSection(id);
            break;
          }
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleOpenVideoModal = (title: string, videoUrl?: string) => {
    setVideoModalTitle(title);
    setVideoModalUrl(videoUrl);
    setIsVideoModalOpen(true);
  };

  const handleSelectServiceForContact = (serviceName: string) => {
    setContactInitialService(serviceName);
    const contactEl = document.getElementById('contact');
    if (contactEl) {
      contactEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleExploreService = (service: ServiceItem) => {
    const fallbackMap: Record<string, PortfolioCategory> = {
      'graphic-design': 'Graphic Design',
      'brand-identity': 'Branding',
      'ai-video-production': 'AI Videos',
      'web-experiences': 'Websites',
      'application-design': 'Applications',
      'performance-marketing': 'Digital Marketing',
    };
    const targetCategory: PortfolioCategory = service.projectCategory || fallbackMap[service.id] || 'All';
    setSelectedPortfolioCategory(targetCategory);
    const targetSelector = service.exploreLink || '#projects';
    const targetEl = document.querySelector(targetSelector) || document.getElementById('projects');
    if (targetEl) {
      targetEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-white relative selection:bg-[#FF5A1F] selection:text-white">
      {/* Interactive Custom Cursor */}
      <CustomCursor />

      {/* Main Header / Navigation */}
      <Navbar activeSection={activeSection} />

      {/* Main Content Sections */}
      <main>
        {/* 1 & 2. UNIFIED HERO ZOOM-OUT TO FALLING 3D SERVICES STAGE */}
        <HeroServicesStage
          onOpenVideoModal={handleOpenVideoModal}
          onSelectServiceForContact={handleSelectServiceForContact}
          onExploreService={handleExploreService}
        />

        {/* 3. ANIMATED TYPOGRAPHY MARQUEE / CREATIVE SERVICES SHOWCASE */}
        <AnimatedTypographyMarquee />

        {/* 4. PROJECTS SECTION */}
        <PortfolioSection
          onSelectProject={setSelectedProject}
          selectedCategory={selectedPortfolioCategory}
          onSelectCategory={setSelectedPortfolioCategory}
        />

        {/* 5. PROCESS SECTION */}
        <ProcessSection />

        {/* 6. CONTACT SECTION */}
        <ContactSection initialService={contactInitialService} />

        {/* 7. ABOUT SECTION */}
        <AboutSection />
      </main>

      {/* Section 08: Minimal Premium Footer */}
      <Footer />

      {/* Modals */}
      <ProjectModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
        onOpenVideoModal={handleOpenVideoModal}
      />

      <VideoModal
        isOpen={isVideoModalOpen}
        title={videoModalTitle}
        videoUrl={videoModalUrl}
        onClose={() => {
          setIsVideoModalOpen(false);
          setVideoModalUrl(undefined);
        }}
      />
    </div>
  );
}

export function App() {
  const [isAdminPath, setIsAdminPath] = useState(
    window.location.pathname.startsWith('/admin') || window.location.hash.startsWith('#admin')
  );

  useEffect(() => {
    const checkRoute = () => {
      setIsAdminPath(
        window.location.pathname.startsWith('/admin') || window.location.hash.startsWith('#admin')
      );
    };

    window.addEventListener('popstate', checkRoute);
    window.addEventListener('hashchange', checkRoute);

    // Keyboard shortcut to toggle Admin Panel (Ctrl + Alt + A)
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.altKey && (e.key === 'a' || e.key === 'A')) {
        e.preventDefault();
        window.location.href = isAdminPath ? '/' : '/admin';
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('popstate', checkRoute);
      window.removeEventListener('hashchange', checkRoute);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isAdminPath]);

  if (isAdminPath) {
    return (
      <AuthProvider>
        <AdminRouter />
      </AuthProvider>
    );
  }

  return (
    <AuthProvider>
      <ContentProvider mode="published">
        <PublicWebsite />
      </ContentProvider>
    </AuthProvider>
  );
}

export default App;
