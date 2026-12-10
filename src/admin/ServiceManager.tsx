import React, { useState, useRef } from 'react';
import { usePortfolioContent } from '../context/ContentContext';
import type { ServiceItem, ServiceVideoItem, PortfolioCategory } from '../types';
import { ServiceVideoShowcase } from '../components/ServiceVideoShowcase';
import { 
  Plus, 
  Trash2, 
  ArrowUp, 
  ArrowDown, 
  Edit3, 
  X, 
  Palette, 
  Sparkles, 
  Video, 
  Layers, 
  Globe, 
  TrendingUp, 
  Compass, 
  Lightbulb, 
  Target,
  Upload,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Star,
  Film
} from 'lucide-react';

const ICON_OPTIONS = [
  { name: 'Palette', icon: <Palette className="w-4 h-4" /> },
  { name: 'Sparkles', icon: <Sparkles className="w-4 h-4" /> },
  { name: 'Video', icon: <Video className="w-4 h-4" /> },
  { name: 'Layers', icon: <Layers className="w-4 h-4" /> },
  { name: 'Globe', icon: <Globe className="w-4 h-4" /> },
  { name: 'TrendingUp', icon: <TrendingUp className="w-4 h-4" /> },
  { name: 'Compass', icon: <Compass className="w-4 h-4" /> },
  { name: 'Lightbulb', icon: <Lightbulb className="w-4 h-4" /> },
  { name: 'Target', icon: <Target className="w-4 h-4" /> },
];

export const ServiceManager: React.FC = () => {
  const { content, updateContent, saveDraft } = usePortfolioContent();
  const services = content.servicesData || [];

  const [editingService, setEditingService] = useState<ServiceItem | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [deliverablesText, setDeliverablesText] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [newVideoUrl, setNewVideoUrl] = useState('');
  const [newVideoTitle, setNewVideoTitle] = useState('');

  const cardFileInputRef = useRef<HTMLInputElement>(null);
  const bgFileInputRef = useRef<HTMLInputElement>(null);
  const videoFileInputRef = useRef<HTMLInputElement>(null);

  const openNewService = () => {
    const nextNum = (services.length + 1).toString().padStart(2, '0');
    const newSvc: ServiceItem = {
      id: 'svc-' + Date.now().toString(36),
      number: `#${nextNum}`,
      title: 'New Creative Service',
      shortTitle: 'Service',
      subtitle: 'Creative Portfolio Showcase',
      category: 'Graphic Design',
      projectCategory: 'Graphic Design',
      exploreLink: '#projects',
      accentColor: '#F4510B',
      description: 'Creating impactful visual compositions, creative campaigns and professional graphic artwork.',
      deliverables: [
        'Strategic consultation & discovery roadmap',
        'Creative art direction & visual assets',
        'Design guidelines & production assets',
        'Multi-platform collateral deployment',
        'Performance optimization & testing',
        'Dedicated post-launch design support',
      ],
      visualDirection: 'Visual exploration, typography systems, and modern digital art direction.',
      iconName: 'Sparkles',
      accentGradient: 'from-[#FF5A1F] to-[#EA580C]',
      cardImage: 'https://images.unsplash.com/photo-1626785774573-4b799315345d?auto=format&fit=crop&w=2000&q=85',
      bgImage: 'https://images.unsplash.com/photo-1626785774573-4b799315345d?auto=format&fit=crop&w=2000&q=85',
      visible: true,
      overlayOpacity: 0.65,
      featuredMockup: {
        title: 'Bespoke Solutions',
        subtitle: 'Scalable visual architecture',
        badge: 'Craft & Code',
      },
    };
    setEditingService(newSvc);
    setDeliverablesText(newSvc.deliverables.join('\n'));
  };

  const startEdit = (svc: ServiceItem) => {
    setEditingService({ 
      ...svc,
      cardImage: svc.cardImage || svc.bgImage || '',
      visible: svc.visible !== undefined ? svc.visible : true,
    });
    setDeliverablesText((svc.deliverables || []).join('\n'));
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, targetField: 'cardImage' | 'bgImage') => {
    const file = e.target.files?.[0];
    if (!file || !editingService) return;

    setIsUploading(true);
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        const base64Data = reader.result as string;
        try {
          const res = await fetch('/api/admin/upload', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              filename: file.name,
              base64Data,
              category: 'Services',
            }),
          });
          if (res.ok) {
            const data = await res.json();
            const uploadedUrl = data.asset.url;
            setEditingService((prev) => {
              if (!prev) return null;
              const updated = { ...prev, [targetField]: uploadedUrl };
              // If target is cardImage and bgImage is empty or matches previous, sync both
              if (targetField === 'cardImage' && (!prev.bgImage || prev.bgImage === prev.cardImage)) {
                updated.bgImage = uploadedUrl;
              }
              return updated;
            });
          } else {
            // Fallback to data URL
            setEditingService((prev) => {
              if (!prev) return null;
              const updated = { ...prev, [targetField]: base64Data };
              if (targetField === 'cardImage' && (!prev.bgImage || prev.bgImage === prev.cardImage)) {
                updated.bgImage = base64Data;
              }
              return updated;
            });
          }
        } catch {
          // Fallback to data URL
          setEditingService((prev) => {
            if (!prev) return null;
            const updated = { ...prev, [targetField]: base64Data };
            if (targetField === 'cardImage' && (!prev.bgImage || prev.bgImage === prev.cardImage)) {
              updated.bgImage = base64Data;
            }
            return updated;
          });
        } finally {
          setIsUploading(false);
        }
      };
      reader.readAsDataURL(file);
    } catch {
      setIsUploading(false);
    }
  };

  const handleMultiVideoUpload = async (files: FileList) => {
    if (!files || files.length === 0 || !editingService) return;
    setIsUploading(true);
    try {
      const addedVideos: ServiceVideoItem[] = [];
      for (const file of Array.from(files)) {
        const uploadedUrl = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = async (ev) => {
            const base64Data = ev.target?.result as string;
            try {
              const res = await fetch('/api/admin/upload', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  filename: file.name,
                  data: base64Data,
                  folder: 'videos',
                }),
              });
              if (res.ok) {
                const json = await res.json();
                resolve(json.url || base64Data);
              } else {
                resolve(URL.createObjectURL(file));
              }
            } catch {
              resolve(URL.createObjectURL(file));
            }
          };
          reader.readAsDataURL(file);
        });
        addedVideos.push({
          id: 'vid-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
          title: file.name.replace(/\.[^.]+$/, ''),
          url: uploadedUrl,
          poster: editingService.cardImage || '/Videos/ai-videos/poster-01.webp',
          featured: false,
        });
      }
      setEditingService((prev) => {
        if (!prev) return null;
        const existing = prev.videos || [];
        const combined = [...existing, ...addedVideos];
        if (!combined.some((v) => v.featured) && combined.length > 0) {
          combined[0] = { ...combined[0], featured: true };
        }
        return { ...prev, videos: combined };
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleAddVideoByUrl = () => {
    if (!newVideoUrl.trim() || !editingService) return;
    const url = newVideoUrl.trim();
    const title = newVideoTitle.trim() || `AI Video ${(editingService.videos?.length || 0) + 1}`;
    const newVid: ServiceVideoItem = {
      id: 'vid-' + Date.now().toString(36),
      title,
      url,
      poster: editingService.cardImage || '/Videos/ai-videos/poster-01.webp',
      featured: (editingService.videos?.length || 0) === 0,
    };
    setEditingService((prev) => (prev ? { ...prev, videos: [...(prev.videos || []), newVid] } : null));
    setNewVideoUrl('');
    setNewVideoTitle('');
  };

  const moveVideo = (idx: number, dir: -1 | 1) => {
    setEditingService((prev) => {
      if (!prev || !prev.videos) return prev;
      const target = idx + dir;
      if (target < 0 || target >= prev.videos.length) return prev;
      const arr = [...prev.videos];
      const [item] = arr.splice(idx, 1);
      arr.splice(target, 0, item);
      return { ...prev, videos: arr };
    });
  };

  const removeVideo = (id: string) => {
    setEditingService((prev) => {
      if (!prev || !prev.videos) return prev;
      const arr = prev.videos.filter((v) => v.id !== id);
      if (arr.length > 0 && !arr.some((v) => v.featured)) {
        arr[0] = { ...arr[0], featured: true };
      }
      return { ...prev, videos: arr };
    });
  };

  const setFeaturedVideo = (id: string) => {
    setEditingService((prev) => {
      if (!prev || !prev.videos) return prev;
      const arr = prev.videos.map((v) => ({ ...v, featured: v.id === id }));
      const featured = arr.find((v) => v.id === id);
      return {
        ...prev,
        videos: arr,
        bgVideo: featured?.url || prev.bgVideo,
        cardImage: featured?.poster || prev.cardImage,
        bgImage: featured?.poster || prev.bgImage,
      };
    });
  };

  const saveService = () => {
    if (!editingService) return;

    const delivArray = deliverablesText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    // If bgImage is not set or empty, automatically sync with cardImage
    const finalCardImage = editingService.cardImage || editingService.bgImage || '';
    const finalBgImage = editingService.bgImage || finalCardImage;

    const updatedService: ServiceItem = {
      ...editingService,
      cardImage: finalCardImage,
      bgImage: finalBgImage,
      visible: editingService.visible !== undefined ? editingService.visible : true,
      deliverables: delivArray.length > 0 ? delivArray : editingService.deliverables,
    };

    updateContent((prev) => {
      const exists = prev.servicesData.some((s) => s.id === updatedService.id);
      let updated: ServiceItem[];
      if (exists) {
        updated = prev.servicesData.map((s) => (s.id === updatedService.id ? updatedService : s));
      } else {
        updated = [...prev.servicesData, updatedService];
      }
      return { ...prev, servicesData: updated };
    });

    setEditingService(null);
    setTimeout(() => saveDraft(), 100);
  };

  const toggleVisibility = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    updateContent((prev) => ({
      ...prev,
      servicesData: prev.servicesData.map((s) =>
        s.id === id ? { ...s, visible: s.visible === false ? true : false } : s
      ),
    }));
    setTimeout(() => saveDraft(), 100);
  };

  const moveService = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= services.length) return;

    updateContent((prev) => {
      const list = [...prev.servicesData];
      const temp = list[index];
      list[index] = list[targetIndex];
      list[targetIndex] = temp;
      return { ...prev, servicesData: list };
    });
    setTimeout(() => saveDraft(), 100);
  };

  const deleteService = (id: string) => {
    updateContent((prev) => ({
      ...prev,
      servicesData: prev.servicesData.filter((s) => s.id !== id),
    }));
    setDeleteConfirmId(null);
    setTimeout(() => saveDraft(), 100);
  };

  return (
    <div className="p-6 md:p-10 max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/10">
        <div>
          <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Manage Service Cards ({services.length})
          </h2>
          <p className="text-sm text-white/50 mt-1">
            Customize foreground service cards, blurred background photographs, ordering, and visibility.
          </p>
        </div>

        <button
          type="button"
          onClick={openNewService}
          className="px-5 py-2.5 rounded-xl bg-[#FF5A1F] hover:bg-[#FF5A1F]/90 text-white text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-[#FF5A1F]/20 hover:scale-105 transition-all self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Service Card</span>
        </button>
      </div>

      {/* Services Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {services.map((svc, idx) => {
          const isVisible = svc.visible !== false;
          const displayImage = svc.cardImage || svc.bgImage || '/images/editorial-jacket.png';

          return (
            <div
              key={svc.id}
              className={`group p-5 rounded-2xl bg-[#141414] border transition-all flex flex-col justify-between shadow-md ${
                isVisible ? 'border-white/10 hover:border-[#FF5A1F]/50' : 'border-white/5 opacity-60'
              }`}
            >
              <div>
                {/* Top Item Bar */}
                <div className="flex items-center justify-between pb-3 border-b border-white/10 mb-3">
                  <div className="flex items-center gap-2.5">
                    <span className="text-xs font-mono font-bold text-[#FF5A1F]">
                      {svc.number}
                    </span>
                    <span className="text-xs text-white/40 font-mono">({svc.iconName})</span>
                    {/* Visibility Badge */}
                    <button
                      type="button"
                      onClick={(e) => toggleVisibility(svc.id, e)}
                      className={`text-[10px] font-mono px-2 py-0.5 rounded-full flex items-center gap-1 transition-colors ${
                        isVisible
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          : 'bg-white/10 text-white/40 border border-white/10'
                      }`}
                      title={isVisible ? 'Visible in Showcase' : 'Hidden from Showcase'}
                    >
                      {isVisible ? <Eye className="w-2.5 h-2.5" /> : <EyeOff className="w-2.5 h-2.5" />}
                      <span>{isVisible ? 'Visible' : 'Hidden'}</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveService(idx, 'up')}
                      className="p-1 text-white/30 hover:text-white disabled:opacity-20"
                      title="Move Up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === services.length - 1}
                      onClick={() => moveService(idx, 'down')}
                      className="p-1 text-white/30 hover:text-white disabled:opacity-20"
                      title="Move Down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Card Thumbnail & Info */}
                <div className="flex gap-4">
                  <div className="w-20 h-28 rounded-xl overflow-hidden bg-black/40 border border-white/10 shrink-0 relative">
                    <img
                      src={displayImage}
                      alt={svc.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                    <span className="absolute bottom-1 left-1.5 text-[9px] font-mono text-white/70">
                      0{idx + 1}
                    </span>
                  </div>

                  <div className="flex-1 min-w-0">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#FF9D00]">
                      {svc.category}
                    </span>
                    <h4 className="text-base font-bold text-white group-hover:text-[#FF5A1F] transition-colors truncate">
                      {svc.title}
                    </h4>
                    <p className="text-xs text-white/60 mt-1 leading-relaxed line-clamp-2">
                      {svc.description}
                    </p>

                    <p className="text-[10px] font-mono text-white/40 mt-2 truncate">
                      Image: {displayImage.split('/').pop()}
                    </p>
                  </div>
                </div>
              </div>

              {/* Bottom Actions */}
              <div className="mt-5 pt-3 border-t border-white/10 flex items-center justify-between">
                <span className="text-[11px] text-white/40 italic truncate max-w-[55%]">
                  {svc.visualDirection || 'Cinematic service presentation'}
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => startEdit(svc)}
                    className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
                  >
                    <Edit3 className="w-3 h-3 text-[#FF5A1F]" />
                    <span>Edit Card</span>
                  </button>

                  {deleteConfirmId === svc.id ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => deleteService(svc.id)}
                        className="px-2 py-1 rounded bg-red-600 text-white text-xs font-bold"
                      >
                        Yes
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteConfirmId(null)}
                        className="px-2 py-1 rounded bg-white/10 text-white text-xs"
                      >
                        No
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setDeleteConfirmId(svc.id)}
                      className="p-1.5 rounded-lg bg-white/5 hover:bg-red-500/20 text-white/30 hover:text-red-400 transition-colors"
                      title="Delete Service"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Edit Service Modal */}
      {editingService && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 md:p-8">
          <div className="w-full max-w-2xl max-h-[92vh] bg-[#141414] border border-white/10 rounded-3xl overflow-hidden shadow-2xl flex flex-col">
            <div className="p-5 border-b border-white/10 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-white">
                  {editingService.id.startsWith('svc-') ? 'Add New Service Card' : 'Edit Service Card'}
                </h3>
                <p className="text-xs text-white/50">
                  Configure card visual, matching blurred background, copy and category.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingService(null)}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/60 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto flex-1 text-xs">
              {/* Row 1: Number, Title, Visibility */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-white/60 mb-1.5 font-semibold font-mono uppercase tracking-wider">
                    Number
                  </label>
                  <input
                    type="text"
                    value={editingService.number}
                    onChange={(e) => setEditingService({ ...editingService, number: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 focus:border-[#FF5A1F] text-white text-sm focus:outline-none"
                    placeholder="#01"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-white/60 mb-1.5 font-semibold font-mono uppercase tracking-wider">
                    Service Title
                  </label>
                  <input
                    type="text"
                    value={editingService.title}
                    onChange={(e) => setEditingService({ ...editingService, title: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 focus:border-[#FF5A1F] text-white text-sm focus:outline-none"
                    placeholder="e.g. Graphic Design"
                  />
                </div>

                <div>
                  <label className="block text-white/60 mb-1.5 font-semibold font-mono uppercase tracking-wider">
                    Visibility
                  </label>
                  <button
                    type="button"
                    onClick={() => setEditingService({ ...editingService, visible: editingService.visible === false ? true : false })}
                    className={`w-full py-2.5 rounded-xl border flex items-center justify-center gap-1.5 font-semibold text-xs transition-colors ${
                      editingService.visible !== false
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                        : 'bg-white/5 text-white/50 border-white/10'
                    }`}
                  >
                    {editingService.visible !== false ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    <span>{editingService.visible !== false ? 'Visible' : 'Hidden'}</span>
                  </button>
                </div>
              </div>

              {/* Subtitle & Category */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-white/60 mb-1.5 font-semibold font-mono uppercase tracking-wider">
                    Card Subtitle
                  </label>
                  <input
                    type="text"
                    value={editingService.subtitle || ''}
                    onChange={(e) => setEditingService({ ...editingService, subtitle: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 focus:border-[#FF5A1F] text-white text-xs focus:outline-none"
                    placeholder="e.g. Visuals That Make an Impact"
                  />
                </div>

                <div>
                  <label className="block text-white/60 mb-1.5 font-semibold font-mono uppercase tracking-wider">
                    Category Label
                  </label>
                  <input
                    type="text"
                    value={editingService.category}
                    onChange={(e) => setEditingService({ ...editingService, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 focus:border-[#FF5A1F] text-white text-xs focus:outline-none"
                    placeholder="e.g. Graphic Design"
                  />
                </div>
              </div>

              {/* Project Category, Explore Link & Accent Color */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-white/60 mb-1.5 font-semibold font-mono uppercase tracking-wider">
                    Project Filter Category
                  </label>
                  <select
                    value={editingService.projectCategory || 'All'}
                    onChange={(e) => setEditingService({ ...editingService, projectCategory: e.target.value as PortfolioCategory })}
                    className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 focus:border-[#FF5A1F] text-white text-xs focus:outline-none"
                  >
                    <option value="All">All</option>
                    <option value="Graphic Design">Graphic Design</option>
                    <option value="Branding">Branding</option>
                    <option value="AI Videos">AI Videos</option>
                    <option value="Websites">Websites</option>
                    <option value="Applications">Applications</option>
                    <option value="Digital Marketing">Digital Marketing</option>
                  </select>
                </div>

                <div>
                  <label className="block text-white/60 mb-1.5 font-semibold font-mono uppercase tracking-wider">
                    Explore Destination
                  </label>
                  <input
                    type="text"
                    value={editingService.exploreLink || '#projects'}
                    onChange={(e) => setEditingService({ ...editingService, exploreLink: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 focus:border-[#FF5A1F] text-white text-xs focus:outline-none"
                    placeholder="#projects"
                  />
                </div>

                <div>
                  <label className="block text-white/60 mb-1.5 font-semibold font-mono uppercase tracking-wider">
                    Accent Glow Color
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={editingService.accentColor || '#F4510B'}
                      onChange={(e) => setEditingService({ ...editingService, accentColor: e.target.value })}
                      className="w-9 h-8 rounded-lg bg-black/40 border border-white/10 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={editingService.accentColor || '#F4510B'}
                      onChange={(e) => setEditingService({ ...editingService, accentColor: e.target.value })}
                      className="flex-1 px-2.5 py-2 rounded-xl bg-black/40 border border-white/10 focus:border-[#FF5A1F] text-white text-xs font-mono focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Service Description */}
              <div>
                <label className="block text-white/60 mb-1.5 font-semibold font-mono uppercase tracking-wider">
                  Description
                </label>
                <textarea
                  value={editingService.description}
                  onChange={(e) => setEditingService({ ...editingService, description: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 focus:border-[#FF5A1F] text-white text-xs focus:outline-none leading-relaxed"
                />
              </div>

              {/* ---------------------------------------------------- */}
              {/* IMAGE MANAGEMENT: Foreground Card & Blurred Background */}
              {/* ---------------------------------------------------- */}
              <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-[#FF5A1F] font-bold flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5" />
                    Card Photograph & Matching Blurred Background
                  </span>
                  <span className="text-[10px] text-white/40 font-mono">
                    Default: Same image shared by card and background
                  </span>
                </div>

                {/* Main Card Image */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-white/70 font-semibold font-mono uppercase tracking-wider">
                      Main Card Image URL
                    </label>
                    <button
                      type="button"
                      onClick={() => cardFileInputRef.current?.click()}
                      disabled={isUploading}
                      className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] font-semibold flex items-center gap-1 transition-colors"
                    >
                      <Upload className="w-3 h-3 text-[#FF5A1F]" />
                      <span>{isUploading ? 'Uploading...' : 'Upload Image'}</span>
                    </button>
                    <input
                      ref={cardFileInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleFileUpload(e, 'cardImage')}
                    />
                  </div>

                  <input
                    type="text"
                    value={editingService.cardImage || ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      setEditingService({
                        ...editingService,
                        cardImage: val,
                        // By default sync bgImage if not explicitly customized
                        bgImage: (!editingService.bgImage || editingService.bgImage === editingService.cardImage) ? val : editingService.bgImage,
                      });
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 focus:border-[#FF5A1F] text-white text-xs focus:outline-none font-mono"
                    placeholder="https://images.unsplash.com/... or /images/..."
                  />

                  {/* Preview Thumbnail */}
                  {editingService.cardImage && (
                    <div className="mt-2.5 flex items-center gap-3 p-2 rounded-xl bg-black/40 border border-white/10">
                      <img
                        src={editingService.cardImage}
                        alt="Card Preview"
                        className="w-14 h-18 object-cover rounded-lg border border-white/10"
                      />
                      <div className="text-[11px] text-white/60">
                        <p className="font-semibold text-white">Foreground Card Preview</p>
                        <p className="truncate max-w-xs">{editingService.cardImage}</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Optional Separate Background Image */}
                <div className="pt-3 border-t border-white/10">
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-white/70 font-semibold font-mono uppercase tracking-wider">
                      Blurred Background Image (Optional Custom)
                    </label>
                    <button
                      type="button"
                      onClick={() => bgFileInputRef.current?.click()}
                      disabled={isUploading}
                      className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] font-semibold flex items-center gap-1 transition-colors"
                    >
                      <Upload className="w-3 h-3 text-[#FF9D00]" />
                      <span>Upload Separate Bg</span>
                    </button>
                    <input
                      ref={bgFileInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleFileUpload(e, 'bgImage')}
                    />
                  </div>

                  <input
                    type="text"
                    value={editingService.bgImage || ''}
                    onChange={(e) => setEditingService({ ...editingService, bgImage: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 focus:border-[#FF5A1F] text-white text-xs focus:outline-none font-mono"
                    placeholder="Leave empty or set separate background image URL"
                  />
                  <p className="text-[10px] text-white/40 mt-1 italic">
                    If left identical to the Card Image, the card photo is reused as the blurred background.
                  </p>
                </div>

                {/* Overlay Darkness */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-white/60 font-semibold font-mono uppercase tracking-wider">
                      Background Dark Overlay Strength
                    </label>
                    <span className="text-white/80 font-mono text-xs">
                      {Math.round((editingService.overlayOpacity ?? 0.65) * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0.3"
                    max="0.95"
                    step="0.05"
                    value={editingService.overlayOpacity ?? 0.65}
                    onChange={(e) => setEditingService({ ...editingService, overlayOpacity: parseFloat(e.target.value) })}
                    className="w-full accent-[#FF5A1F]"
                  />
                </div>
              </div>

              {/* ---------------------------------------------------- */}
              {/* MULTI-VIDEO SHOWCASE & LIVE CARD PREVIEW             */}
              {/* ---------------------------------------------------- */}
              {(editingService.id === 'ai-video-production' || (editingService.videos && editingService.videos.length > 0)) && (
                <div className="p-4 rounded-2xl bg-white/[0.03] border border-[#FF5A1F]/25 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-white font-bold">
                      <Film className="w-4 h-4 text-[#FF9D00]" />
                      <span>Multi-Video Showcase ({editingService.videos?.length || 0} videos)</span>
                    </div>
                    <button
                      type="button"
                      disabled={isUploading}
                      onClick={() => videoFileInputRef.current?.click()}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FF5A1F] hover:bg-[#FF5A1F]/90 text-white text-[11px] font-bold transition-colors disabled:opacity-50"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{isUploading ? 'Uploading...' : 'Upload Videos'}</span>
                    </button>
                    <input
                      ref={videoFileInputRef}
                      type="file"
                      accept="video/mp4,video/webm,video/quicktime,video/*"
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files) handleMultiVideoUpload(e.target.files);
                        e.target.value = '';
                      }}
                    />
                  </div>

                  {/* Add Video by URL */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                    <input
                      type="text"
                      value={newVideoTitle}
                      onChange={(e) => setNewVideoTitle(e.target.value)}
                      placeholder="Video title (optional)"
                      className="sm:col-span-4 px-3 py-2 rounded-xl bg-black/40 border border-white/10 focus:border-[#FF5A1F] text-white text-xs focus:outline-none"
                    />
                    <input
                      type="text"
                      value={newVideoUrl}
                      onChange={(e) => setNewVideoUrl(e.target.value)}
                      placeholder="/Videos/ai-videos/ai-video-01.mp4 or https://..."
                      className="sm:col-span-6 px-3 py-2 rounded-xl bg-black/40 border border-white/10 focus:border-[#FF5A1F] text-white text-xs focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleAddVideoByUrl}
                      className="sm:col-span-2 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center justify-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add</span>
                    </button>
                  </div>

                  {/* Video List with Reorder, Featured Star, Thumbnail & Remove */}
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {(editingService.videos || []).map((vid, vIdx) => (
                      <div
                        key={vid.id}
                        className={`flex items-center gap-2.5 p-2 rounded-xl border transition-colors ${
                          vid.featured
                            ? 'bg-[#FF5A1F]/10 border-[#FF5A1F]/40'
                            : 'bg-black/40 border-white/10'
                        }`}
                      >
                        <video
                          src={vid.url}
                          poster={vid.poster}
                          muted
                          playsInline
                          preload="none"
                          className="w-10 h-14 rounded-lg object-cover bg-black shrink-0 border border-white/10"
                        />
                        <div className="flex-1 min-w-0">
                          <input
                            type="text"
                            value={vid.title}
                            onChange={(e) => {
                              const val = e.target.value;
                              setEditingService((prev) =>
                                prev && prev.videos
                                  ? {
                                      ...prev,
                                      videos: prev.videos.map((item) =>
                                        item.id === vid.id ? { ...item, title: val } : item
                                      ),
                                    }
                                  : prev
                              );
                            }}
                            className="w-full bg-transparent text-white text-xs font-semibold focus:outline-none border-b border-transparent focus:border-[#FF5A1F]"
                          />
                          <div className="text-[10px] font-mono text-white/40 truncate">{vid.url}</div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => setFeaturedVideo(vid.id)}
                            title={vid.featured ? 'Featured video' : 'Set as featured'}
                            className={`p-1.5 rounded-lg border text-xs transition-colors ${
                              vid.featured
                                ? 'bg-[#FF9D00]/20 border-[#FF9D00]/50 text-[#FF9D00]'
                                : 'bg-white/5 border-white/10 text-white/40 hover:text-white'
                            }`}
                          >
                            <Star className={`w-3.5 h-3.5 ${vid.featured ? 'fill-current' : ''}`} />
                          </button>
                          <button
                            type="button"
                            disabled={vIdx === 0}
                            onClick={() => moveVideo(vIdx, -1)}
                            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/70 disabled:opacity-30"
                            title="Move up"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={vIdx === (editingService.videos?.length || 0) - 1}
                            onClick={() => moveVideo(vIdx, 1)}
                            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/70 disabled:opacity-30"
                            title="Move down"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeVideo(vid.id)}
                            className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400"
                            title="Remove video"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* LIVE CARD PREVIEW BEFORE SAVING */}
                  {(editingService.videos?.length || 0) > 0 && (
                    <div className="pt-2 border-t border-white/10">
                      <div className="text-[11px] font-mono uppercase tracking-wider text-[#FF9D00] mb-2 flex items-center gap-1.5">
                        <Eye className="w-3.5 h-3.5" />
                        <span>Live Card Preview</span>
                      </div>
                      <div className="mx-auto w-[260px] h-[360px] rounded-[24px] overflow-hidden relative bg-[#120d0b] border border-[#F4510B]/60 shadow-[0_16px_40px_rgba(244,81,11,0.28)] flex flex-col justify-between">
                        {editingService.cardImage && (
                          <img
                            src={editingService.cardImage}
                            alt=""
                            className="absolute inset-0 w-full h-full object-cover opacity-35 blur-sm"
                          />
                        )}
                        <div className="relative z-10 pt-4 px-4 text-center">
                          <h4 className="text-base font-semibold text-white leading-tight">{editingService.title}</h4>
                          <p className="text-[10px] text-white/75 mt-0.5 truncate">{editingService.subtitle || editingService.description}</p>
                        </div>
                        <div className="relative z-10 flex-1 flex items-center">
                          <ServiceVideoShowcase
                            videos={editingService.videos || []}
                            isCardActive={true}
                            accentColor={editingService.accentColor || '#F4510B'}
                            compact={true}
                          />
                        </div>
                        <div className="relative z-10 pb-3 flex justify-center">
                          <span className="px-4 py-1.5 rounded-full bg-white text-[#121212] text-[11px] font-semibold">
                            Explore ↗
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Deliverables */}
              <div>
                <label className="block text-white/60 mb-1.5 font-semibold font-mono uppercase tracking-wider">
                  Deliverables (One per line)
                </label>
                <textarea
                  value={deliverablesText}
                  onChange={(e) => setDeliverablesText(e.target.value)}
                  rows={4}
                  className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 focus:border-[#FF5A1F] text-white text-xs focus:outline-none font-mono leading-relaxed"
                  placeholder="Enter each deliverable on a new line..."
                />
              </div>

              {/* Icon Selector */}
              <div>
                <label className="block text-white/60 mb-1.5 font-semibold font-mono uppercase tracking-wider">
                  Select Icon
                </label>
                <div className="flex flex-wrap gap-2">
                  {ICON_OPTIONS.map((item) => (
                    <button
                      key={item.name}
                      type="button"
                      onClick={() => setEditingService({ ...editingService, iconName: item.name })}
                      className={`px-3 py-1.5 rounded-xl border flex items-center gap-1.5 transition-colors ${
                        editingService.iconName === item.name
                          ? 'bg-[#FF5A1F] text-white border-[#FF5A1F]'
                          : 'bg-white/5 border-white/10 text-white/70 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      {item.icon}
                      <span className="text-[11px] font-mono">{item.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-white/10 flex items-center justify-end gap-2.5 bg-black/20">
              <button
                type="button"
                onClick={() => setEditingService(null)}
                className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-white text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={saveService}
                className="px-5 py-2 rounded-xl bg-[#FF5A1F] hover:bg-[#FF5A1F]/90 text-white text-xs font-bold uppercase tracking-wider shadow-lg shadow-[#FF5A1F]/20"
              >
                Save Service Card
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
