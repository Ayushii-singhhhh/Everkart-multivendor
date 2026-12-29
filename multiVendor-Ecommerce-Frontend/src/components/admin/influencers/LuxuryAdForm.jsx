// src/components/admin/influencers/LuxuryAdForm.jsx
import React, { useState, useEffect } from 'react';
import { Upload, AlertCircle, Sparkles, Check, X, Film, Link as LinkIcon, Palette } from 'lucide-react';
import { isDirectVideo } from '../../../services/luxuryAdsStore';

/**
 * Form for adding or editing a Luxury Advertisement Slide.
 * Includes live preview box showing left panel background and text colors.
 */
export const LuxuryAdForm = ({ initialData, onSave, onCancel, activeCount, isEdit }) => {
  const [videoUrl, setVideoUrl] = useState(initialData?.videoUrl || '');
  const [videoFile, setVideoFile] = useState(null);
  const [videoPreview, setVideoPreview] = useState(initialData?.videoUrl || '');
  const [title, setTitle] = useState(initialData?.title || '');
  const [subtitle, setSubtitle] = useState(initialData?.subtitle || '');
  const [productLink, setProductLink] = useState(initialData?.productLink || '/product/1');
  const [bgColor, setBgColor] = useState(initialData?.bgColor || '#1E0D05');
  const [textColor, setTextColor] = useState(initialData?.textColor || '#FAF7F2');
  const [accentColor, setAccentColor] = useState(initialData?.accentColor || '#C5A25D');
  const [isActive, setIsActive] = useState(initialData?.isActive !== false);

  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (initialData) {
      setVideoUrl(initialData.videoUrl || '');
      setVideoPreview(initialData.videoUrl || '');
      setTitle(initialData.title || '');
      setSubtitle(initialData.subtitle || '');
      setProductLink(initialData.productLink || '/product/1');
      setBgColor(initialData.bgColor || '#1E0D05');
      setTextColor(initialData.textColor || '#FAF7F2');
      setAccentColor(initialData.accentColor || '#C5A25D');
      setIsActive(initialData.isActive !== false);
    }
  }, [initialData]);

  // Handle local video file upload (preview using createObjectURL)
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('video/')) {
        setErrors((prev) => ({ ...prev, videoUrl: 'Please select a valid video file.' }));
        return;
      }
      setVideoFile(file);
      const objectUrl = URL.createObjectURL(file);
      setVideoPreview(objectUrl);
      setVideoUrl(objectUrl);
      setErrors((prev) => ({ ...prev, videoUrl: null }));
    }
  };

  const validate = () => {
    const newErrors = {};
    if (!videoUrl.trim()) {
      newErrors.videoUrl = 'Video URL or uploaded video is required.';
    }

    if (!title.trim()) {
      newErrors.title = 'Title is required.';
    }

    if (!subtitle.trim()) {
      newErrors.subtitle = 'Subtitle is required.';
    }

    if (!productLink.trim()) {
      newErrors.productLink = 'Product link is required.';
    } else {
      const link = productLink.trim();
      const isValidRel = link.startsWith('/');
      const isValidAbs = /^https?:\/\/.+/i.test(link);
      if (!isValidRel && !isValidAbs) {
        newErrors.productLink = 'Must be a valid relative path starting with "/" or an absolute URL (https://).';
      }
    }

    // Active limit check: max 4 admin-added active slides (default hero slide is not counted)
    if (isActive && !isEdit && activeCount >= 4) {
      newErrors.activeLimit = 'Maximum 4 active admin slides allowed. Toggle inactive or unpublish another slide first.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    onSave({
      videoUrl: videoUrl.trim(),
      title: title.trim(),
      subtitle: subtitle.trim(),
      productLink: productLink.trim(),
      bgColor,
      textColor,
      accentColor,
      isActive,
      videoFile,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {errors.activeLimit && (
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
          <span>{errors.activeLimit}</span>
        </div>
      )}

      {/* Video Source */}
      <div className="space-y-2">
        <label className="text-xs font-bold text-stone-800 flex items-center gap-1.5">
          <Film className="w-3.5 h-3.5 text-amber-600" />
          <span>Video Source <span className="text-rose-500">*</span></span>
        </label>
        <div className="space-y-2">
          <input
            type="text"
            value={videoUrl}
            onChange={(e) => {
              setVideoUrl(e.target.value);
              setVideoPreview(e.target.value);
              if (errors.videoUrl) setErrors((prev) => ({ ...prev, videoUrl: null }));
            }}
            placeholder="e.g. https://pin.it/1bxWtK4jr or direct video link .mp4"
            className={`w-full px-3.5 py-2 text-xs rounded-xl border bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/40 transition-all ${
              errors.videoUrl ? 'border-rose-400 bg-rose-50/20' : 'border-stone-200'
            }`}
          />
          {errors.videoUrl && (
            <p className="text-[11px] text-rose-500 font-medium">{errors.videoUrl}</p>
          )}

          {/* Optional file upload */}
          <div className="flex items-center gap-2">
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 text-xs font-semibold cursor-pointer shadow-2xs transition-all">
              <Upload className="w-3.5 h-3.5 text-stone-500" />
              <span>Or Upload Video File</span>
              <input
                type="file"
                accept="video/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
            {videoFile && (
              <span className="text-xs text-stone-500 truncate max-w-xs">
                {videoFile.name} ({(videoFile.size / (1024 * 1024)).toFixed(1)} MB)
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Title & Subtitle */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-stone-800">
            Slide Title <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (errors.title) setErrors((prev) => ({ ...prev, title: null }));
            }}
            placeholder="e.g. The Art of Fine Fragrance"
            className={`w-full px-3.5 py-2 text-xs rounded-xl border bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/40 transition-all ${
              errors.title ? 'border-rose-400 bg-rose-50/20' : 'border-stone-200'
            }`}
          />
          {errors.title && (
            <p className="text-[11px] text-rose-500 font-medium">{errors.title}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-bold text-stone-800 flex items-center gap-1">
            <LinkIcon className="w-3 h-3 text-stone-400" />
            <span>Product Destination Link <span className="text-rose-500">*</span></span>
          </label>
          <input
            type="text"
            value={productLink}
            onChange={(e) => {
              setProductLink(e.target.value);
              if (errors.productLink) setErrors((prev) => ({ ...prev, productLink: null }));
            }}
            placeholder="e.g. /product/1 or /customer/categories?vertical=perfumes"
            className={`w-full px-3.5 py-2 text-xs rounded-xl border bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/40 transition-all ${
              errors.productLink ? 'border-rose-400 bg-rose-50/20' : 'border-stone-200'
            }`}
          />
          {errors.productLink && (
            <p className="text-[11px] text-rose-500 font-medium">{errors.productLink}</p>
          )}
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-bold text-stone-800">
          Subtitle / Editorial Description <span className="text-rose-500">*</span>
        </label>
        <textarea
          rows={2}
          value={subtitle}
          onChange={(e) => {
            setSubtitle(e.target.value);
            if (errors.subtitle) setErrors((prev) => ({ ...prev, subtitle: null }));
          }}
          placeholder="Evocative description celebrating fine materials and artisanal craftsmanship..."
          className={`w-full px-3.5 py-2 text-xs rounded-xl border bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/40 transition-all ${
            errors.subtitle ? 'border-rose-400 bg-rose-50/20' : 'border-stone-200'
          }`}
        />
        {errors.subtitle && (
          <p className="text-[11px] text-rose-500 font-medium">{errors.subtitle}</p>
        )}
      </div>

      {/* Color Palettes & Active Toggle */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 bg-stone-50 rounded-xl border border-stone-200/80">
        <div className="space-y-1">
          <label className="text-[11px] font-bold text-stone-700 flex items-center gap-1">
            <Palette className="w-3 h-3 text-amber-600" />
            <span>Left Panel BG Color</span>
          </label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={bgColor}
              onChange={(e) => setBgColor(e.target.value)}
              className="w-7 h-7 rounded-lg border border-stone-300 p-0.5 cursor-pointer"
            />
            <input
              type="text"
              value={bgColor}
              onChange={(e) => setBgColor(e.target.value)}
              className="w-24 px-2 py-1 text-xs font-mono rounded border border-stone-300 bg-white"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-bold text-stone-700 flex items-center gap-1">
            <Palette className="w-3 h-3 text-amber-600" />
            <span>Text & Border Color</span>
          </label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={textColor}
              onChange={(e) => setTextColor(e.target.value)}
              className="w-7 h-7 rounded-lg border border-stone-300 p-0.5 cursor-pointer"
            />
            <input
              type="text"
              value={textColor}
              onChange={(e) => setTextColor(e.target.value)}
              className="w-24 px-2 py-1 text-xs font-mono rounded border border-stone-300 bg-white"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-bold text-stone-700 block">Status</label>
          <div className="pt-1 flex items-center gap-2">
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-stone-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-stone-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-amber-500" />
            </label>
            <span className="text-xs font-semibold text-stone-800">
              {isActive ? 'Active on Store' : 'Draft / Inactive'}
            </span>
          </div>
        </div>
      </div>

      {/* Live Preview Box */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-stone-800 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#C5A25D]" />
            <span>Live Panel Preview</span>
          </span>
          <span className="text-[10px] text-stone-400 font-mono">Real-time theme preview</span>
        </div>
        <div
          className="rounded-xl p-5 border transition-all duration-300 shadow-inner flex flex-col justify-between min-h-[140px]"
          style={{ backgroundColor: bgColor, color: textColor, borderColor: textColor + '33' }}
        >
          <div>
            <span
              className="text-[9px] font-mono tracking-[0.2em] uppercase font-bold block opacity-90"
              style={{ color: accentColor }}
            >
              PREVIEW &bull; MASTER PERFUMERY
            </span>
            <h3 className="font-serif text-lg font-normal mt-1 leading-snug">
              {title || 'The Art of Fine Fragrance'}
            </h3>
            <p className="text-xs mt-1 leading-relaxed opacity-80 line-clamp-2">
              {subtitle || 'Evocative description celebrating fine materials and artisanal craftsmanship...'}
            </p>
          </div>
          <div className="pt-3 flex items-center justify-between">
            <span
              className="text-[9.5px] font-mono font-bold tracking-widest uppercase border px-3 py-1"
              style={{ borderColor: textColor, color: textColor }}
            >
              EXPLORE THE FRAGRANCES &rarr;
            </span>
            {isDirectVideo(videoUrl) ? (
              <span className="text-[10px] font-mono opacity-70">Direct Video Ready</span>
            ) : (
              <span className="text-[10px] font-mono opacity-70">External Link Fallback</span>
            )}
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-stone-200">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 rounded-xl border border-stone-200 hover:bg-stone-100 text-stone-700 text-xs font-bold transition-all cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="px-5 py-2 rounded-xl bg-[#FF5A00] hover:bg-[#1E293B] text-amber-300 text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
        >
          <Check className="w-4 h-4" />
          <span>{isEdit ? 'Update Slide' : 'Save Luxury Slide'}</span>
        </button>
      </div>
    </form>
  );
};

export default LuxuryAdForm;

