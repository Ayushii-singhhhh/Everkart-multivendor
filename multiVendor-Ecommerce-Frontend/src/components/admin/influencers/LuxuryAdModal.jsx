// src/components/admin/influencers/LuxuryAdModal.jsx
import React, { useState, useEffect } from 'react';
import { X, Sparkles, Plus, Edit2, Trash2, ExternalLink, Film, CheckCircle2, AlertCircle } from 'lucide-react';
import { toast } from '../../../context/ToastContext';
import LuxuryAdForm from './LuxuryAdForm';
import {
  getLuxuryAds,
  addLuxuryAd,
  updateLuxuryAd,
  deleteLuxuryAd,
  isDirectVideo,
} from '../../../services/luxuryAdsStore';

/**
 * LuxuryAdModal
 * Accessible from /admin/influencers/videos via "Luxury Advertisement" button.
 * Includes "Slides List" tab and "Add/Edit Slide" tab.
 */
export const LuxuryAdModal = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState('list'); // 'list' | 'create'
  const [slides, setSlides] = useState([]);
  const [editingSlide, setEditingSlide] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  const loadSlides = async () => {
    setIsLoading(true);
    try {
      const data = await getLuxuryAds();
      setSlides(data || []);
    } catch (e) {
      toast.error('Failed to load luxury ads.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadSlides();
      setActiveTab('list');
      setEditingSlide(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const activeCount = slides.filter((s) => s.isActive).length;

  const handleSave = async (formData) => {
    try {
      if (editingSlide) {
        await updateLuxuryAd(editingSlide.id, formData);
        toast.success(`Updated slide "${formData.title}" successfully.`);
      } else {
        await addLuxuryAd(formData);
        toast.success(`Created luxury ad "${formData.title}".`);
      }
      setEditingSlide(null);
      setActiveTab('list');
      loadSlides();
    } catch (err) {
      toast.error(err.message || 'Error saving luxury ad.');
    }
  };

  const handleDelete = async (id, title) => {
    if (!window.confirm(`Are you sure you want to delete "${title}"?`)) return;
    try {
      await deleteLuxuryAd(id);
      toast.success(`Deleted slide "${title}".`);
      loadSlides();
    } catch (err) {
      toast.error('Failed to delete slide.');
    }
  };

  const handleToggleActive = async (slide) => {
    try {
      if (!slide.isActive && activeCount >= 4) {
        toast.warning('Maximum 4 admin-added active luxury slides allowed. Turn off another slide first.');
        return;
      }
      await updateLuxuryAd(slide.id, { isActive: !slide.isActive });
      toast.success(`Slide "${slide.title}" is now ${!slide.isActive ? 'Active' : 'Inactive'}.`);
      loadSlides();
    } catch (err) {
      toast.error('Failed to toggle status.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in">
      <div className="bg-white w-full max-w-3xl rounded-2xl shadow-2xl border border-stone-200/90 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-[#0A1128] via-[#101A38] to-[#0A1128] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-400 text-stone-950 flex items-center justify-center shadow-xs">
              <Sparkles className="w-4 h-4 fill-current" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold font-sans flex items-center gap-2">
                <span>Luxury Advertisements</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-400/20 text-amber-300 border border-amber-400/40">
                  /luxury-store Hero
                </span>
              </h2>
              <p className="text-[11px] text-slate-300 mt-0.5">
                Manage hero carousel video slides, editorial copy, and theme colors
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Tabs Bar */}
        <div className="px-5 pt-3 pb-0 bg-stone-50 border-b border-stone-200 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setActiveTab('list');
                setEditingSlide(null);
              }}
              className={`px-3 py-2 text-xs font-bold border-b-2 transition-all cursor-pointer ${
                activeTab === 'list'
                  ? 'border-amber-500 text-amber-700 bg-white rounded-t-lg'
                  : 'border-transparent text-stone-500 hover:text-stone-800'
              }`}
            >
              All Luxury Slides ({slides.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('create');
                setEditingSlide(null);
              }}
              className={`px-3 py-2 text-xs font-bold border-b-2 transition-all flex items-center gap-1 cursor-pointer ${
                activeTab === 'create'
                  ? 'border-amber-500 text-amber-700 bg-white rounded-t-lg'
                  : 'border-transparent text-stone-500 hover:text-stone-800'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{editingSlide ? 'Edit Slide' : 'Add New Slide'}</span>
            </button>
          </div>

          <div className="text-[11px] font-semibold text-stone-500 pb-2">
            Active admin slides: <span className="text-amber-700 font-bold">{activeCount}/4</span>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto flex-1">
          {activeTab === 'list' ? (
            <div className="space-y-3">
              {slides.length === 0 ? (
                <div className="text-center py-12 bg-stone-50 rounded-xl border border-dashed border-stone-200">
                  <Film className="w-8 h-8 text-stone-400 mx-auto mb-2" />
                  <p className="text-xs font-bold text-stone-700">No luxury slides yet</p>
                  <p className="text-[11px] text-stone-400 mt-0.5">Click "Add New Slide" to create your first reel.</p>
                </div>
              ) : (
                slides.map((s, idx) => {
                  const directVid = isDirectVideo(s.videoUrl);
                  return (
                    <div
                      key={s.id || idx}
                      className="p-3.5 rounded-xl border border-stone-200 bg-white hover:border-amber-400/60 shadow-2xs transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3.5"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {/* Color swatch & rank */}
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border shadow-2xs font-mono text-xs font-bold"
                          style={{
                            backgroundColor: s.bgColor,
                            color: s.textColor,
                            borderColor: s.textColor + '44',
                          }}
                        >
                          0{idx + 1}
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="text-xs font-bold text-stone-900 truncate max-w-sm">
                              {s.title}
                            </h4>
                            <span
                              className={`px-2 py-0.2 rounded-full text-[10px] font-bold ${
                                s.isActive
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-stone-100 text-stone-500'
                              }`}
                            >
                              {s.isActive ? 'Active' : 'Draft'}
                            </span>
                            {directVid ? (
                              <span className="px-1.5 py-0.2 rounded text-[9px] font-mono bg-sky-50 text-sky-700 border border-sky-200">
                                Direct MP4
                              </span>
                            ) : (
                              <span className="px-1.5 py-0.2 rounded text-[9px] font-mono bg-amber-50 text-amber-800 border border-amber-200">
                                Pinterest Link
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-stone-500 truncate max-w-md mt-0.5">
                            {s.subtitle}
                          </p>
                          <div className="flex items-center gap-3 text-[10.5px] text-stone-400 mt-1">
                            <span className="font-mono">{s.productLink}</span>
                            <span>&bull;</span>
                            <span className="flex items-center gap-1">
                              <span className="w-2.5 h-2.5 rounded-full inline-block border border-stone-300" style={{ backgroundColor: s.bgColor }} />
                              <span className="font-mono">{s.bgColor}</span>
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Action buttons */}
                      <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                        <button
                          type="button"
                          onClick={() => handleToggleActive(s)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-semibold border cursor-pointer transition-all ${
                            s.isActive
                              ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-300'
                              : 'bg-stone-50 hover:bg-stone-100 text-stone-600 border-stone-200'
                          }`}
                        >
                          {s.isActive ? 'Active' : 'Make Active'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingSlide(s);
                            setActiveTab('create');
                          }}
                          className="p-1.5 rounded-lg border border-stone-200 hover:bg-amber-50 hover:text-amber-700 text-stone-600 transition-colors cursor-pointer"
                          title="Edit Slide"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(s.id, s.title)}
                          className="p-1.5 rounded-lg border border-stone-200 hover:bg-rose-50 hover:text-rose-700 text-stone-600 transition-colors cursor-pointer"
                          title="Delete Slide"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          ) : (
            <LuxuryAdForm
              initialData={editingSlide}
              onSave={handleSave}
              onCancel={() => {
                setActiveTab('list');
                setEditingSlide(null);
              }}
              activeCount={activeCount}
              isEdit={Boolean(editingSlide)}
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default LuxuryAdModal;
