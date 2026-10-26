import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import {
  Eye,
  Image,
  Sparkles,
  Save,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Plus,
  Trash2,
  ExternalLink,
  Layers,
  Globe,
  Radio,
  FileText,
  Sliders,
  Check,
  Building2
} from 'lucide-react';

export function CmsContentTab({ showFeedback, isSuperAdmin }) {
  const [contentList, setContentList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeSectionKey, setActiveSectionKey] = useState('hero_banner');

  // Hero form state
  const [heroForm, setHeroForm] = useState({
    title: '',
    subtitle: '',
    content_text: '',
    image_urls: [],
    badge: 'Ministry of Industry — Sri Lanka',
    announcementTicker: '',
    callToActionText: 'Explore Academic Catalog',
    academicYear: '2026/2027',
    is_published: true
  });

  // Mission form state
  const [missionForm, setMissionForm] = useState({
    title: 'Institutional Mission',
    subtitle: '',
    content_text: '',
    is_published: true
  });

  // Vision form state
  const [visionForm, setVisionForm] = useState({
    title: 'Vision & Strategic Mandate',
    subtitle: '',
    content_text: '',
    legalAct: 'Act No. 40 of 2009',
    establishedYear: '2009',
    is_published: true
  });

  // Temporary new image input
  const [newImageUrl, setNewImageUrl] = useState('');
  const [previewCarouselIndex, setPreviewCarouselIndex] = useState(0);

  const curatedPresets = [
    {
      title: 'Apparel CAD/CAM Studio',
      url: 'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=1600&q=80'
    },
    {
      title: 'Textile Physical Testing Lab',
      url: 'https://images.unsplash.com/photo-1581092335397-9583fe92d232?auto=format&fit=crop&w=1600&q=80'
    },
    {
      title: 'Industrial Garment Pilot Plant',
      url: 'https://images.unsplash.com/photo-1504917599217-d4dc5ebe6122?auto=format&fit=crop&w=1600&q=80'
    },
    {
      title: 'Fabric Inspection & Weaving Facility',
      url: 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=1600&q=80'
    }
  ];

  useEffect(() => {
    loadContent();
  }, []);

  async function loadContent() {
    setLoading(true);
    try {
      const res = await api.get('/content');
      const list = res.data?.list || [];
      setContentList(list);

      const hero = list.find((c) => c.section_key === 'hero_banner');
      if (hero) {
        const meta = typeof hero.meta_data === 'object' ? hero.meta_data : JSON.parse(hero.meta_data || '{}');
        const imgs = Array.isArray(hero.image_urls) ? hero.image_urls : JSON.parse(hero.image_urls || '[]');
        setHeroForm({
          title: hero.title || '',
          subtitle: hero.subtitle || '',
          content_text: hero.content_text || '',
          image_urls: imgs,
          badge: meta.badge || 'Ministry of Industry — Sri Lanka',
          announcementTicker: meta.announcementTicker || '',
          callToActionText: meta.callToActionText || 'Explore Academic Catalog',
          academicYear: meta.academicYear || '2026/2027',
          is_published: hero.is_published
        });
      }

      const mission = list.find((c) => c.section_key === 'institutional_mission');
      if (mission) {
        setMissionForm({
          title: mission.title || 'Institutional Mission',
          subtitle: mission.subtitle || '',
          content_text: mission.content_text || '',
          is_published: mission.is_published
        });
      }

      const vision = list.find((c) => c.section_key === 'institutional_vision');
      if (vision) {
        const meta = typeof vision.meta_data === 'object' ? vision.meta_data : JSON.parse(vision.meta_data || '{}');
        setVisionForm({
          title: vision.title || 'Vision & Strategic Mandate',
          subtitle: vision.subtitle || '',
          content_text: vision.content_text || '',
          legalAct: meta.legalAct || 'Act No. 40 of 2009',
          establishedYear: meta.establishedYear || '2009',
          is_published: vision.is_published
        });
      }
    } catch (err) {
      showFeedback('error', 'Failed to load CMS content: ' + (err.response?.data?.error || err.message));
    } finally {
      setLoading(false);
    }
  }

  function handleAddImage(urlToAdd) {
    const targetUrl = urlToAdd || newImageUrl;
    if (!targetUrl || !targetUrl.trim()) return;

    if (heroForm.image_urls.includes(targetUrl.trim())) {
      showFeedback('error', 'This image URL is already in the banner rotation.');
      return;
    }

    setHeroForm((prev) => ({
      ...prev,
      image_urls: [...prev.image_urls, targetUrl.trim()]
    }));
    setNewImageUrl('');
    showFeedback('success', 'Image added to front page banner carousel.');
  }

  function handleRemoveImage(index) {
    setHeroForm((prev) => {
      const updated = prev.image_urls.filter((_, i) => i !== index);
      if (previewCarouselIndex >= updated.length) {
        setPreviewCarouselIndex(Math.max(0, updated.length - 1));
      }
      return { ...prev, image_urls: updated };
    });
  }

  async function handleSaveSection(sectionKey) {
    if (!isSuperAdmin) {
      showFeedback('error', 'Super Admin privilege required to update CMS content.');
      return;
    }

    setSaving(true);
    try {
      let payload = {};
      if (sectionKey === 'hero_banner') {
        payload = {
          title: heroForm.title,
          subtitle: heroForm.subtitle,
          content_text: heroForm.content_text,
          image_urls: heroForm.image_urls,
          meta_data: {
            badge: heroForm.badge,
            announcementTicker: heroForm.announcementTicker,
            callToActionText: heroForm.callToActionText,
            academicYear: heroForm.academicYear
          },
          is_published: heroForm.is_published
        };
      } else if (sectionKey === 'institutional_mission') {
        payload = {
          title: missionForm.title,
          subtitle: missionForm.subtitle,
          content_text: missionForm.content_text,
          image_urls: [],
          meta_data: {},
          is_published: missionForm.is_published
        };
      } else if (sectionKey === 'institutional_vision') {
        payload = {
          title: visionForm.title,
          subtitle: visionForm.subtitle,
          content_text: visionForm.content_text,
          image_urls: [],
          meta_data: {
            legalAct: visionForm.legalAct,
            establishedYear: visionForm.establishedYear
          },
          is_published: visionForm.is_published
        };
      }

      await api.put(`/content/${sectionKey}`, payload);
      showFeedback('success', `Front page content for "${sectionKey.replace('_', ' ').toUpperCase()}" updated successfully.`);
      loadContent();
    } catch (err) {
      showFeedback('error', err.response?.data?.error || err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="py-12 flex flex-col items-center justify-center space-y-2 text-slate-400">
        <RefreshCw className="w-6 h-6 animate-spin text-sky-500" />
        <span className="text-xs font-medium">Loading front page CMS contents...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* CMS Navigation Tabs */}
      <div className="flex border-b border-slate-200 gap-2">
        <button
          onClick={() => setActiveSectionKey('hero_banner')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer ${
            activeSectionKey === 'hero_banner'
              ? 'border-sky-600 text-sky-700 bg-sky-50/50'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Image className="w-4 h-4" />
          Front Page Hero Banner & Images
        </button>

        <button
          onClick={() => setActiveSectionKey('institutional_mission')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer ${
            activeSectionKey === 'institutional_mission'
              ? 'border-sky-600 text-sky-700 bg-sky-50/50'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <FileText className="w-4 h-4" />
          Institutional Mission
        </button>

        <button
          onClick={() => setActiveSectionKey('institutional_vision')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer ${
            activeSectionKey === 'institutional_vision'
              ? 'border-sky-600 text-sky-700 bg-sky-50/50'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Building2 className="w-4 h-4" />
          Vision & Strategic Mandate
        </button>
      </div>

      {/* SECTION 1: HERO BANNER & IMAGES */}
      {activeSectionKey === 'hero_banner' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Editor Form */}
          <div className="lg:col-span-7 space-y-4">
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-sky-600" />
                  Hero Banner Titles & Tickers
                </h3>
                <span className="text-[10px] font-bold text-sky-700 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded">
                  Super Admin Exclusive
                </span>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1 uppercase tracking-wide">
                  Top Ministry / Institutional Badge
                </label>
                <input
                  value={heroForm.badge}
                  onChange={(e) => setHeroForm({ ...heroForm, badge: e.target.value })}
                  placeholder="Ministry of Industry — Sri Lanka"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/50"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1 uppercase tracking-wide">
                  Main Front Page Hero Title <span className="text-rose-500">*</span>
                </label>
                <input
                  required
                  value={heroForm.title}
                  onChange={(e) => setHeroForm({ ...heroForm, title: e.target.value })}
                  placeholder="Empowering the Future of Textile & Apparel Excellence"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/50 font-bold"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1 uppercase tracking-wide">
                  Subtitle / Institutional Designation
                </label>
                <input
                  value={heroForm.subtitle}
                  onChange={(e) => setHeroForm({ ...heroForm, subtitle: e.target.value })}
                  placeholder="Sri Lanka Institute of Textile & Apparel - Premier National Technical Education & Testing Institute"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/50"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1 uppercase tracking-wide">
                  Front Page Motto / Overview Description
                </label>
                <textarea
                  rows="3"
                  value={heroForm.content_text}
                  onChange={(e) => setHeroForm({ ...heroForm, content_text: e.target.value })}
                  placeholder="SLITA provides world-class technical education, laboratory testing, industrial research, and corporate training..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/50"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1 uppercase tracking-wide">
                    Live Announcement Ticker Banner
                  </label>
                  <input
                    value={heroForm.announcementTicker}
                    onChange={(e) => setHeroForm({ ...heroForm, announcementTicker: e.target.value })}
                    placeholder="Admissions Open: National Diploma in Textile Technology 2026/2027!"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/50"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1 uppercase tracking-wide">
                    Academic Year Intake Tag
                  </label>
                  <input
                    value={heroForm.academicYear}
                    onChange={(e) => setHeroForm({ ...heroForm, academicYear: e.target.value })}
                    placeholder="2026/2027"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/50"
                  />
                </div>
              </div>
            </div>

            {/* Banner Images Carousel Manager */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Image className="w-4 h-4 text-sky-600" />
                    Front Page Banner Images ({heroForm.image_urls.length})
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    High-definition images displayed on the institutional welcome portal carousel.
                  </p>
                </div>
              </div>

              {/* Add Custom Image URL */}
              <div className="flex gap-2">
                <input
                  type="url"
                  placeholder="Paste direct image URL (https://...)"
                  value={newImageUrl}
                  onChange={(e) => setNewImageUrl(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/50 font-mono"
                />
                <button
                  type="button"
                  onClick={() => handleAddImage(newImageUrl)}
                  className="px-3.5 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-semibold text-xs shadow-sm transition-all flex items-center gap-1 shrink-0"
                >
                  <Plus className="w-4 h-4" /> Add Image
                </button>
              </div>

              {/* Recommended Presets */}
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                  Institutional Photo Presets (Click to Add):
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {curatedPresets.map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleAddImage(preset.url)}
                      className="p-1.5 rounded-lg border border-slate-200 hover:border-sky-400 hover:bg-sky-50 text-left transition-all group"
                    >
                      <img
                        src={preset.url}
                        alt={preset.title}
                        className="w-full h-14 object-cover rounded mb-1 border border-slate-100 group-hover:scale-[1.02] transition-transform"
                      />
                      <div className="text-[10px] font-medium text-slate-700 truncate">{preset.title}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Current Image List */}
              <div className="space-y-2 pt-2">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Active Banner Sequence:
                </span>
                {heroForm.image_urls.length === 0 ? (
                  <div className="text-center py-6 text-slate-400 text-xs border border-dashed rounded-lg">
                    No images in rotation. Add an image URL above.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {heroForm.image_urls.map((url, idx) => (
                      <div
                        key={idx}
                        className={`flex items-center gap-3 p-2 rounded-lg border transition-all ${
                          previewCarouselIndex === idx ? 'border-sky-400 bg-sky-50/40' : 'border-slate-200 bg-white'
                        }`}
                      >
                        <img
                          src={url}
                          alt={`Banner ${idx + 1}`}
                          className="w-14 h-10 object-cover rounded border border-slate-200 shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="text-[11px] font-mono text-slate-800 truncate">{url}</div>
                          <div className="text-[10px] text-slate-400">Position #{idx + 1}</div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => setPreviewCarouselIndex(idx)}
                            className="p-1 rounded text-slate-500 hover:text-sky-600 hover:bg-sky-50"
                            title="Preview this banner"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveImage(idx)}
                            className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                            title="Remove image"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Action Button */}
              <div className="pt-4 border-t border-slate-100 flex justify-end">
                <button
                  type="button"
                  onClick={() => handleSaveSection('hero_banner')}
                  disabled={saving}
                  className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  {saving ? 'Saving...' : 'Save & Publish Hero Banner'}
                </button>
              </div>
            </div>
          </div>

          {/* Live Preview Column */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden shadow-2xl text-white sticky top-6">
              <div className="p-3 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                  <div className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  <span className="font-semibold text-slate-400 ml-2 text-[11px]">Live Front Page Preview</span>
                </div>
                <span className="text-[10px] font-mono text-sky-400">slita.ac.lk</span>
              </div>

              {/* Simulated Ticker */}
              {heroForm.announcementTicker && (
                <div className="bg-sky-600/90 text-white px-3 py-1.5 text-[11px] font-semibold flex items-center gap-2">
                  <Radio className="w-3 h-3 animate-pulse text-amber-300" />
                  <span className="truncate">{heroForm.announcementTicker}</span>
                </div>
              )}

              {/* Simulated Banner Container */}
              <div className="relative min-h-[320px] p-6 flex flex-col justify-end overflow-hidden">
                {heroForm.image_urls.length > 0 ? (
                  <img
                    src={heroForm.image_urls[previewCarouselIndex] || heroForm.image_urls[0]}
                    alt="Live Hero Preview"
                    className="absolute inset-0 w-full h-full object-cover transition-opacity duration-500 brightness-[0.35]"
                  />
                ) : (
                  <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950" />
                )}

                <div className="relative z-10 space-y-3">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-sky-500/30 text-sky-300 border border-sky-400/30 backdrop-blur-sm">
                    {heroForm.badge}
                  </div>

                  <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight leading-snug">
                    {heroForm.title || 'Institutional Title'}
                  </h2>

                  <p className="text-xs text-slate-200 line-clamp-3 leading-relaxed">
                    {heroForm.subtitle || heroForm.content_text}
                  </p>

                  <div className="pt-2 flex items-center gap-2">
                    <span className="px-3 py-1.5 rounded-lg bg-sky-500 text-white font-bold text-xs shadow-md">
                      {heroForm.callToActionText}
                    </span>
                    <span className="px-3 py-1.5 rounded-lg bg-white/10 text-white font-medium text-xs backdrop-blur-sm border border-white/20">
                      Intake {heroForm.academicYear}
                    </span>
                  </div>
                </div>

                {/* Carousel Pager Dots */}
                {heroForm.image_urls.length > 1 && (
                  <div className="relative z-10 flex items-center justify-center gap-1.5 pt-4">
                    {heroForm.image_urls.map((_, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setPreviewCarouselIndex(i)}
                        className={`w-2 h-2 rounded-full transition-all ${
                          previewCarouselIndex === i ? 'bg-sky-400 w-5' : 'bg-white/40'
                        }`}
                      />
                    ))}
                  </div>
                )}
              </div>

              <div className="p-3 bg-slate-950 text-slate-400 text-[10px] text-center border-t border-slate-800">
                Preview updates instantly as you edit text and images on the left.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: INSTITUTIONAL MISSION */}
      {activeSectionKey === 'institutional_mission' && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs max-w-3xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Institutional Mission Statement</h3>
              <p className="text-xs text-slate-500">Core mandate guiding SLITA engineering and educational operations.</p>
            </div>
            <span className="text-[10px] font-bold text-sky-700 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded">
              Super Admin Exclusive
            </span>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1 uppercase tracking-wide">
              Heading Title
            </label>
            <input
              value={missionForm.title}
              onChange={(e) => setMissionForm({ ...missionForm, title: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/50"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1 uppercase tracking-wide">
              Subtitle / Theme
            </label>
            <input
              value={missionForm.subtitle}
              onChange={(e) => setMissionForm({ ...missionForm, subtitle: e.target.value })}
              placeholder="e.g. Propelling National Industrial Competitiveness"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/50"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1 uppercase tracking-wide">
              Mission Statement Text
            </label>
            <textarea
              rows="5"
              value={missionForm.content_text}
              onChange={(e) => setMissionForm({ ...missionForm, content_text: e.target.value })}
              placeholder="To advance industrial competitiveness by producing industry-ready technical leaders..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/50 leading-relaxed"
            />
          </div>

          <div className="pt-4 border-t border-slate-100 flex justify-end">
            <button
              type="button"
              onClick={() => handleSaveSection('institutional_mission')}
              disabled={saving}
              className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save & Publish Mission'}
            </button>
          </div>
        </div>
      )}

      {/* SECTION 3: VISION & STRATEGIC MANDATE */}
      {activeSectionKey === 'institutional_vision' && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs max-w-3xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Vision & Statutory Governance</h3>
              <p className="text-xs text-slate-500">Parliamentary act citation and long-term vision for SLITA.</p>
            </div>
            <span className="text-[10px] font-bold text-sky-700 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded">
              Super Admin Exclusive
            </span>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1 uppercase tracking-wide">
              Heading Title
            </label>
            <input
              value={visionForm.title}
              onChange={(e) => setVisionForm({ ...visionForm, title: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/50"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1 uppercase tracking-wide">
              Subtitle
            </label>
            <input
              value={visionForm.subtitle}
              onChange={(e) => setVisionForm({ ...visionForm, subtitle: e.target.value })}
              placeholder="e.g. Center of Excellence in South Asia"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/50"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1 uppercase tracking-wide">
              Vision Statement Text
            </label>
            <textarea
              rows="4"
              value={visionForm.content_text}
              onChange={(e) => setVisionForm({ ...visionForm, content_text: e.target.value })}
              placeholder="To be the premier center of technical excellence in South Asia for textile, apparel, and footwear technology..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/50 leading-relaxed"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1 uppercase tracking-wide">
                Parliamentary Act Reference
              </label>
              <input
                value={visionForm.legalAct}
                onChange={(e) => setVisionForm({ ...visionForm, legalAct: e.target.value })}
                placeholder="Act No. 40 of 2009"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/50"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1 uppercase tracking-wide">
                Establishment Year
              </label>
              <input
                value={visionForm.establishedYear}
                onChange={(e) => setVisionForm({ ...visionForm, establishedYear: e.target.value })}
                placeholder="2009"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/50"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex justify-end">
            <button
              type="button"
              onClick={() => handleSaveSection('institutional_vision')}
              disabled={saving}
              className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save & Publish Vision'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default CmsContentTab;
