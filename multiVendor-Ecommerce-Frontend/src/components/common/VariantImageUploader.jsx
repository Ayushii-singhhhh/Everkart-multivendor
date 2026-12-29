import React, { useEffect, useId, useMemo, useState } from 'react';
import { ImagePlus, X, AlertCircle } from 'lucide-react';
import { extractSingleImageUrl } from '../../utils/productImage';

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const ALLOWED_EXT_REGEX = /\.(jpe?g|png|webp)$/i;
export const VARIANT_IMAGE_MAX_BYTES = 5 * 1024 * 1024; // 5 MB (matches product upload validation)
export const VARIANT_IMAGE_ACCEPT = '.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp';

/**
 * Validates selected variant image files (JPG/PNG/WEBP, max 5 MB each).
 * Returns `{ validFiles, error }`.
 */
export function validateVariantImageFiles(fileList) {
  const validFiles = [];
  const rejected = [];

  Array.from(fileList || []).forEach((file) => {
    if (!file) return;
    const typeOk =
      ALLOWED_MIME_TYPES.includes(String(file.type || '').toLowerCase()) ||
      ALLOWED_EXT_REGEX.test(file.name || '');

    if (!typeOk) {
      rejected.push(`${file.name || 'File'}: only JPG, PNG, and WEBP images are allowed`);
      return;
    }

    if (typeof file.size === 'number' && file.size > VARIANT_IMAGE_MAX_BYTES) {
      rejected.push(`${file.name || 'File'}: exceeds maximum size of 5 MB`);
      return;
    }

    validFiles.push(file);
  });

  return {
    validFiles,
    error: rejected.length > 0 ? rejected.join('; ') : '',
  };
}

/**
 * Shared multi-file variant image uploader used across Admin & Vendor product/variant forms.
 * Shows existing persisted images read-only (no per-image delete endpoint in backend)
 * plus staged local files with thumbnail previews and remove-before-upload controls.
 */
export default function VariantImageUploader({
  existingImages = [],
  files = [],
  onChange,
  onError,
  disabled = false,
  compact = false,
  label = 'Variant Images',
  helperText = '',
  uploadButtonLabel = 'Upload Images',
  maxFiles = 10,
}) {
  const inputId = useId();
  const [localError, setLocalError] = useState('');

  const normalizedExisting = useMemo(() => {
    if (!Array.isArray(existingImages)) return [];
    const seen = new Set();
    return existingImages
      .map((item) => extractSingleImageUrl(item))
      .filter((url) => {
        if (!url || seen.has(url)) return false;
        seen.add(url);
        return true;
      });
  }, [existingImages]);

  const [stagedPreviews, setStagedPreviews] = useState([]);

  useEffect(() => {
    const next = (Array.isArray(files) ? files : []).map((file, idx) => ({
      key: `${file.name}-${file.size}-${file.lastModified}-${idx}`,
      name: file.name || `image-${idx + 1}`,
      url: URL.createObjectURL(file),
    }));
    setStagedPreviews(next);

    return () => {
      next.forEach((item) => URL.revokeObjectURL(item.url));
    };
  }, [files]);

  const handleFileSelect = (e) => {
    const selected = Array.from(e.target.files || []);
    e.target.value = '';
    if (selected.length === 0) return;

    const { validFiles, error } = validateVariantImageFiles(selected);
    if (error) {
      setLocalError(error);
      onError?.(error);
    } else {
      setLocalError('');
    }

    if (validFiles.length === 0) return;

    const current = Array.isArray(files) ? files : [];
    const combined = [...current, ...validFiles];
    if (combined.length > maxFiles) {
      const capMsg = `Maximum ${maxFiles} images can be staged per upload.`;
      setLocalError(capMsg);
      onError?.(capMsg);
      onChange?.(combined.slice(0, maxFiles));
      return;
    }

    onChange?.(combined);
  };

  const handleRemoveStaged = (indexToRemove) => {
    const current = Array.isArray(files) ? files : [];
    setLocalError('');
    onChange?.(current.filter((_, idx) => idx !== indexToRemove));
  };

  const thumbSize = compact ? 'w-11 h-11' : 'w-14 h-14';

  return (
    <div className={compact ? 'space-y-2' : 'space-y-2.5'}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
            {label}
          </span>
          {helperText && (
            <span className="block text-[11px] text-slate-500 leading-snug mt-0.5">
              {helperText}
            </span>
          )}
        </div>

        <label
          htmlFor={inputId}
          className={`inline-flex items-center gap-1.5 rounded-lg border border-dashed px-2.5 py-1.5 text-[11px] font-bold transition-all ${
            disabled
              ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
              : 'bg-white text-emerald-700 border-emerald-300 hover:bg-emerald-50 hover:border-emerald-400 cursor-pointer'
          }`}
        >
          <ImagePlus className="w-3.5 h-3.5 shrink-0" />
          <span>{uploadButtonLabel}</span>
          <input
            id={inputId}
            type="file"
            accept={VARIANT_IMAGE_ACCEPT}
            multiple
            disabled={disabled}
            onChange={handleFileSelect}
            className="hidden"
          />
        </label>
      </div>

      {(normalizedExisting.length > 0 || stagedPreviews.length > 0) && (
        <div className="flex flex-wrap items-center gap-2">
          {normalizedExisting.map((url, idx) => (
            <div
              key={`saved-${url}-${idx}`}
              className={`relative ${thumbSize} rounded-lg overflow-hidden border border-slate-200 bg-slate-50 shrink-0`}
              title="Saved variant image"
            >
              <img
                src={url}
                alt={`Saved variant image ${idx + 1}`}
                className="w-full h-full object-cover"
              />
              <span className="absolute bottom-0 inset-x-0 bg-slate-900/65 text-[8px] font-bold text-white text-center leading-tight py-0.5">
                Saved
              </span>
            </div>
          ))}

          {stagedPreviews.map((item, idx) => (
            <div
              key={item.key}
              className={`relative ${thumbSize} rounded-lg overflow-hidden border border-emerald-300 bg-emerald-50 shrink-0 group`}
              title={item.name}
            >
              <img
                src={item.url}
                alt={item.name}
                className="w-full h-full object-cover"
              />
              <span className="absolute bottom-0 inset-x-0 bg-emerald-700/80 text-[8px] font-bold text-white text-center leading-tight py-0.5">
                New
              </span>
              {!disabled && (
                <button
                  type="button"
                  onClick={() => handleRemoveStaged(idx)}
                  aria-label={`Remove ${item.name}`}
                  className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-rose-600 text-white flex items-center justify-center shadow hover:bg-rose-700 transition-colors"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {localError && (
        <p className="flex items-start gap-1.5 text-[11px] font-medium text-rose-600">
          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>{localError}</span>
        </p>
      )}
    </div>
  );
}
