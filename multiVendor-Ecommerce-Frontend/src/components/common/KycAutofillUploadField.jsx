// src/components/common/KycAutofillUploadField.jsx
import React, { useState } from 'react';
import { Loader2, Sparkles, CheckCircle2, FileCheck, CreditCard, QrCode, UploadCloud, AlertCircle } from 'lucide-react';
import { extractPanFromFile, extractAadhaarFromFile, extractUpiFromQrFile } from '../../utils/kycOcr';
import { useToast } from '../../context/ToastContext';

/**
 * Reusable KYC Autofill & Document Upload Field.
 * Can be used seamlessly in both Influencer KYC and Vendor KYC pages.
 *
 * Automatically detects and extracts numbers from uploaded images, PDFs, and QR codes.
 * Shows real-time scanning indicators and "✨ Auto-detected" badges.
 * Never inserts fake fallback numbers.
 */
export const KycAutofillUploadField = ({
  type = 'pan', // 'pan' | 'aadhaar' | 'upi'
  label,
  subLabel,
  value = '',
  onChangeValue,
  file = null,
  onFileSelect,
  fileLabel,
  accept = '.pdf,image/*',
  placeholder,
  maxLength,
  disabled = false,
  theme = 'influencer', // 'influencer' (rose/red) | 'vendor' (teal/emerald)
  extraFileInput = null,
  statusBadge = null,
  required = false,
  containerClassName = '',
}) => {
  const toast = useToast();
  const [isScanning, setIsScanning] = useState(false);
  const [autoDetected, setAutoDetected] = useState(false);

  const isVendor = theme === 'vendor';

  // Dynamic theme tokens
  const accentColor = isVendor ? '#0EA5A4' : '#FA2D48';
  const accentFocusBorder = isVendor ? 'focus:border-[#0EA5A4]' : 'focus:border-[#FA2D48]';
  const accentRing = isVendor ? 'focus:ring-[#0EA5A4]/15' : 'focus:ring-[#FA2D48]/15';
  const fileButtonClass = isVendor
    ? 'file:bg-[#E6F7F6] file:text-[#0F766E] hover:file:bg-[#D0F2EF]'
    : 'file:bg-rose-50 file:text-[#FA2D48] hover:file:bg-rose-100';

  // Default icons per type
  const getIcon = () => {
    switch (type) {
      case 'pan':
        return <CreditCard className="w-3.5 h-3.5" style={{ color: accentColor }} />;
      case 'aadhaar':
        return <FileCheck className="w-3.5 h-3.5 text-blue-600" />;
      case 'upi':
        return <QrCode className="w-3.5 h-3.5 text-purple-600" />;
      default:
        return <UploadCloud className="w-3.5 h-3.5 text-slate-500" />;
    }
  };

  const defaultPlaceholder = () => {
    if (placeholder) return placeholder;
    switch (type) {
      case 'pan':
        return 'ABCDE1234F';
      case 'aadhaar':
        return 'XXXX XXXX XXXX';
      case 'upi':
        return 'yourname@okhdfcbank';
      default:
        return '';
    }
  };

  const handleInputChange = (e) => {
    const rawVal = e.target.value;
    setAutoDetected(false);

    if (type === 'pan') {
      const cleanPan = rawVal.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
      onChangeValue?.(cleanPan);
    } else if (type === 'aadhaar') {
      const cleanDigits = rawVal.replace(/\D/g, '').slice(0, 12);
      const formatted = cleanDigits.replace(/(\d{4})(?=\d)/g, '$1 ');
      onChangeValue?.(formatted);
    } else {
      onChangeValue?.(rawVal);
    }
  };

  const handleFileChange = async (e) => {
    const selectedFile = e.target.files?.[0] || null;
    onFileSelect?.(selectedFile);

    if (!selectedFile) return;

    // Always clear previous input value when a new document is uploaded so stale numbers never persist
    setAutoDetected(false);
    onChangeValue?.('');

    setIsScanning(true);
    try {
      let detectedResult = null;
      if (type === 'aadhaar') {
        detectedResult = await extractAadhaarFromFile(selectedFile);
      } else if (type === 'pan') {
        detectedResult = await extractPanFromFile(selectedFile);
      } else if (type === 'upi') {
        detectedResult = await extractUpiFromQrFile(selectedFile);
      }

      if (detectedResult) {
        onChangeValue?.(detectedResult);
        setAutoDetected(true);
        const name = type === 'aadhaar' ? 'Aadhaar Number' : type === 'pan' ? 'PAN Number' : 'UPI VPA';
        if (toast?.success) {
          toast.success(`✨ Auto-detected ${name}: ${detectedResult}`, 'Document Read Successfully');
        }
      } else {
        setAutoDetected(false);
        const name = type === 'aadhaar' ? '12-digit Aadhaar number' : type === 'pan' ? '10-character PAN' : 'UPI ID';
        if (toast?.info) {
          toast.info(
            `Document ${selectedFile.name} attached! Please enter or verify your ${name}.`,
            'Document Attached'
          );
        }
      }
    } catch (err) {
      setAutoDetected(false);
    } finally {
      setIsScanning(false);
    }
  };

  return (
    <div className={`space-y-3 ${containerClassName}`}>
      {/* Optional Top Header Row (if label & subLabel provided as section header) */}
      {(label || subLabel || statusBadge) && (
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
            {getIcon()}
            <span>{label}</span>
            {required && <span className="text-rose-500">*</span>}
          </span>
          <div className="flex items-center gap-2">
            {statusBadge}
            {subLabel && <span className="text-[11px] font-medium text-slate-500">{subLabel}</span>}
          </div>
        </div>
      )}

      {/* Inputs Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Number Input Column */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-[11px] font-bold text-slate-700">
              {type === 'aadhaar'
                ? 'Aadhaar 12-Digit Number'
                : type === 'pan'
                ? 'PAN Card Number'
                : 'UPI VPA'}
              {required && <span className="text-rose-500 ml-0.5">*</span>}
            </label>

            {/* Scanning or Auto-Detected Badge */}
            {isScanning ? (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-blue-600 animate-pulse">
                <Loader2 className="w-2.5 h-2.5 animate-spin" />
                <span>{type === 'upi' ? 'Decoding QR...' : 'Reading document...'}</span>
              </span>
            ) : autoDetected ? (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-md border border-emerald-200 shadow-2xs">
                <Sparkles className="w-2.5 h-2.5 text-emerald-600" />
                <span>{type === 'upi' ? 'Decoded from QR' : 'Auto-detected'}</span>
              </span>
            ) : null}
          </div>

          <input
            type="text"
            name={`kyc_${type}_number`}
            autoComplete="new-password"
            data-lpignore="true"
            data-form-type="other"
            disabled={disabled}
            maxLength={maxLength || (type === 'pan' ? 10 : type === 'aadhaar' ? 14 : undefined)}
            value={value}
            onChange={handleInputChange}
            placeholder={defaultPlaceholder()}
            className={`w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-200 bg-white text-slate-900 ${accentFocusBorder} focus:ring-2 ${accentRing} outline-none transition-all disabled:bg-slate-50 disabled:text-slate-500 ${
              type === 'pan' ? 'uppercase' : ''
            }`}
          />

          {/* Helper feedback underneath input */}
          {file && !isScanning && (
            <div className="mt-1.5">
              {autoDetected ? (
                <p className="text-[10.5px] font-medium text-emerald-700 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                  <span>Auto-filled from attached file ({file.name})</span>
                </p>
              ) : !value ? (
                <p className="text-[10.5px] font-medium text-amber-800 bg-amber-50/80 p-1.5 rounded-lg border border-amber-200 flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>
                    File attached! Please enter your{' '}
                    <strong>{type === 'aadhaar' ? '12-digit Aadhaar' : type === 'pan' ? '10-character PAN' : 'UPI ID'}</strong>{' '}
                    above.
                  </span>
                </p>
              ) : null}
            </div>
          )}
        </div>

        {/* File Upload Column */}
        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1">
            {fileLabel ||
              (type === 'aadhaar'
                ? 'Aadhaar Card Photo / Document'
                : type === 'pan'
                ? 'PAN Card Photo / Document'
                : 'Upload UPI QR Code (Optional)')}
          </label>

          <input
            type="file"
            disabled={disabled}
            accept={accept}
            onClick={(e) => {
              e.target.value = '';
            }}
            onChange={handleFileChange}
            className={`w-full text-xs text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold ${fileButtonClass} cursor-pointer disabled:cursor-not-allowed`}
          />

          {file && (
            <span className="text-[10px] text-slate-500 font-medium block mt-1 truncate">
              Attached: <span className="font-semibold text-slate-700">{file.name}</span>
            </span>
          )}
        </div>
      </div>

      {/* Extra File Input (e.g. Aadhaar Back Side) */}
      {extraFileInput && <div className="mt-2">{extraFileInput}</div>}
    </div>
  );
};

export default KycAutofillUploadField;
