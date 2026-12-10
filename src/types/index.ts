export type ServiceCategory = 
  | 'Brand Identity'
  | 'Graphic Design'
  | 'Social Media Design'
  | 'Advertising Creatives'
  | 'Logo Design'
  | 'Promotional Design'
  | 'Graphic Designing'
  | 'Branding & Identity'
  | 'AI Video Creation'
  | 'Application Development'
  | 'Website Design & Development'
  | 'Digital Marketing & SEO'
  | string;

export type PortfolioCategory = 
  | 'All'
  | 'Graphic Design'
  | 'Branding'
  | 'AI Videos'
  | 'Applications'
  | 'Websites'
  | 'Digital Marketing';

export interface ServiceVideoItem {
  id: string;
  title: string;
  url: string;
  poster: string;
  featured?: boolean;
}

export interface ServiceItem {
  id: string;
  number: string;
  title: string;
  shortTitle: string;
  subtitle?: string;
  category: ServiceCategory;
  projectCategory?: PortfolioCategory;
  exploreLink?: string;
  accentColor?: string;
  description: string;
  deliverables: string[];
  visualDirection: string;
  iconName: string;
  accentGradient: string;
  bgImage?: string;
  bgVideo?: string;
  cardImage?: string;
  videos?: ServiceVideoItem[];
  visible?: boolean;
  overlayOpacity?: number;
  centralWord?: {
    first: string;
    second: string;
    full: string;
  };
  featuredMockup: {
    title: string;
    subtitle: string;
    badge: string;
  };
}

export interface ProjectItem {
  id: string;
  title: string;
  category: PortfolioCategory;
  categoryLabel: string;
  year: string;
  client: string;
  shortDescription: string;
  fullDescription: string;
  creativeApproach: string;
  challenge: string;
  solution: string;
  deliverables: string[];
  tags: string[];
  color: string;
  image: string;
  galleryImages: string[];
  aspectRatio?: 'tall' | 'wide' | 'square';
  videoPreview?: boolean;
}

export interface ProcessStep {
  number: string;
  title: string;
  tagline: string;
  description: string;
  deliverables: string[];
  icon: string;
}

export interface SocialLink {
  name: string;
  url: string;
  icon: string;
  displayValue?: string;
}
