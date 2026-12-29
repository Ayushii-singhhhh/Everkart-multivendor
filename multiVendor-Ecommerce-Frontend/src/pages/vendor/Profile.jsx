// src/pages/vendor/Profile.jsx
import React, { useState, useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../../hooks/reduxHooks';
import { useAuth } from '../../hooks/useAuth';
import { fetchVendorProfile, updateVendorProfile } from '../../redux/vendor/vendorSlice';
import {
  Building2,
  User,
  Mail,
  Phone,
  MapPin,
  CheckCircle2,
  Edit3,
  Loader2,
  Save,
  X,
  ShieldCheck,
  Calendar,
  Hash,
} from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { Link } from 'react-router-dom';

export const VendorProfile = () => {
  const dispatch = useAppDispatch();
  const { user } = useAuth();
  const { toast } = useToast();

  const profile = useAppSelector((state) => state.vendor?.profile);
  const loading = useAppSelector((state) => state.vendor?.loading);

  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [companyName, setCompanyName] = useState('');
  const [vendorName, setVendorName] = useState('');
  const [phone, setPhone] = useState('');
  const [state, setState] = useState('');
  const [city, setCity] = useState('');
  const [pincode, setPincode] = useState('');
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);

  useEffect(() => {
    dispatch(fetchVendorProfile());
  }, [dispatch]);

  useEffect(() => {
    if (profile || user) {
      setCompanyName(profile?.companyName || user?.companyName || '');
      setVendorName(profile?.vendorName || user?.vendorName || user?.name || '');
      setPhone(profile?.phone || user?.phone || '');
      setState(profile?.state || user?.state || '');
      setCity(profile?.city || user?.city || '');
      setPincode(profile?.pincode || user?.pincode || '');
    }
  }, [profile, user]);

  const email = profile?.email || user?.email || '-';
  const vendorId = profile?._id || user?._id || '-';
  const createdAt = profile?.createdAt || user?.createdAt || '-';

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setIsUpdatingProfile(true);
    try {
      const payload = {
        companyName: companyName.trim(),
        vendorName: vendorName.trim(),
        phone: phone.trim(),
        state: state.trim(),
        city: city.trim(),
        pincode: pincode.trim(),
      };
      await dispatch(updateVendorProfile(payload)).unwrap();
      toast.success('Merchant profile credentials updated successfully');
      setIsEditingProfile(false);
      dispatch(fetchVendorProfile());
    } catch (err) {
      toast.error(typeof err === 'string' ? err : 'Failed to update profile');
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  return (
    <div className="space-y-3.5 sm:space-y-4 pb-8 font-sans text-[#0F172A] antialiased">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E5E9F0]">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-[#0F172A] tracking-tight">
            Merchant Business Profile
          </h1>
          <p className="text-[11px] sm:text-xs text-[#64748B] mt-0.5">
            Manage your registered corporate identity, authorized representative, and operational address
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            to="/vendor/kyc"
            className="px-3.5 py-2 rounded-xl bg-white border border-[#D8DEE9] hover:bg-[#F8FAFC] text-[#0F172A] text-xs font-semibold flex items-center gap-2 transition-colors shadow-2xs"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#0EA5A4]" />
            <span>KYC Verification →</span>
          </Link>

          <button
            type="button"
            onClick={() => setIsEditingProfile(true)}
            className="px-4 py-2 rounded-xl bg-[#FF5A00] hover:bg-[#E04F00] text-white text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer shadow-xs active:scale-95"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Edit Profile</span>
          </button>
        </div>
      </div>

      {/* Main Business Details Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left: Registered Business Information (2 cols) */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-5 sm:p-6 border border-[#E5E9F0] shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-[#E5E9F0]">
            <h3 className="font-semibold text-base text-[#0F172A]">
              Official Business Credentials
            </h3>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#ECFDF5] text-[#047857]">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981]" />
              Merchant Active
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E5E9F0]">
              <span className="text-[11px] uppercase tracking-wider font-semibold text-[#475569] block mb-1">
                Company / Trade Name
              </span>
              <p className="font-bold text-[#0F172A] text-sm flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#0EA5A4]" />
                {companyName}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E5E9F0]">
              <span className="text-[11px] uppercase tracking-wider font-semibold text-[#475569] block mb-1">
                Authorized Signatory / Owner
              </span>
              <p className="font-bold text-[#0F172A] text-sm flex items-center gap-2">
                <User className="w-4 h-4 text-[#0EA5A4]" />
                {vendorName}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E5E9F0]">
              <span className="text-[11px] uppercase tracking-wider font-semibold text-[#475569] block mb-1">
                Official Registered Email
              </span>
              <p className="font-bold text-[#0F172A] text-sm flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#0EA5A4]" />
                {email}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E5E9F0]">
              <span className="text-[11px] uppercase tracking-wider font-semibold text-[#475569] block mb-1">
                Primary Contact Number
              </span>
              <p className="font-bold text-[#0F172A] text-sm flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#0EA5A4]" />
                +91 {phone}
              </p>
            </div>

            <div className="sm:col-span-2 p-4 rounded-xl bg-[#F8FAFC] border border-[#E5E9F0]">
              <span className="text-[11px] uppercase tracking-wider font-semibold text-[#475569] block mb-1">
                Operational Business Address
              </span>
              <p className="font-bold text-[#0F172A] text-sm flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#0EA5A4]" />
                {city}, {state} — {pincode}, India
              </p>
            </div>
          </div>

          <div className="pt-3 border-t border-[#E5E9F0] flex flex-wrap items-center justify-between gap-2 text-xs text-[#94A3B8]">
            <span className="flex items-center gap-1.5">
              <Hash className="w-3.5 h-3.5 text-[#0EA5A4]" />
              <span>Vendor ID: <span className="font-mono text-[#0F172A] font-semibold">{vendorId}</span></span>
            </span>
            <span className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#0EA5A4]" />
              <span>Registered On: <span className="text-[#0F172A] font-medium">{new Date(createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</span></span>
            </span>
          </div>
        </div>

        {/* Right: Quick Compliance & Storefront Card */}
        <div className="bg-white rounded-2xl p-5 sm:p-6 border border-[#E5E9F0] shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_16px_rgba(15,23,42,0.04)] space-y-4">
          <div className="pb-3 border-b border-[#E5E9F0]">
            <h3 className="font-semibold text-base text-[#0F172A]">Account Overview</h3>
            <p className="text-xs text-[#94A3B8] mt-0.5">Commercial account status</p>
          </div>

          <div className="space-y-3 text-xs">
            <div className="p-3 bg-[#F8FAFC] rounded-xl flex items-center justify-between border border-[#E5E9F0]">
              <span className="text-[#475569] font-medium">Account Tier</span>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[#E6F7F6] text-[#0F766E]">
                Gold Merchant
              </span>
            </div>

            <div className="p-3 bg-[#F8FAFC] rounded-xl flex items-center justify-between border border-[#E5E9F0]">
              <span className="text-[#475569] font-medium">KYC Verification</span>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[#ECFDF5] text-[#047857]">
                Certified
              </span>
            </div>

            <div className="p-3 bg-[#F8FAFC] rounded-xl flex items-center justify-between border border-[#E5E9F0]">
              <span className="text-[#475569] font-medium">Public Storefront</span>
              <span className="text-[#0EA5A4] font-semibold">Active & Live</span>
            </div>
          </div>

          <div className="pt-2">
            <Link
              to="/vendor/security"
              className="w-full py-2.5 px-3 rounded-xl bg-[#F8FAFC] hover:bg-[#E5E9F0] text-[#0F172A] text-xs font-semibold transition-all flex items-center justify-center gap-2 border border-[#E5E9F0]"
            >
              <span>Manage Password & Security →</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Edit Profile Modal */}
      {isEditingProfile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs font-sans">
          <div className="w-full max-w-lg bg-white rounded-2xl p-6 sm:p-7 shadow-2xl border border-[#E5E9F0] max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#E5E9F0] mb-5">
              <div>
                <h3 className="font-bold text-base text-[#0F172A]">Edit Merchant Profile</h3>
                <p className="text-xs text-[#94A3B8]">Update official business contact & coordinates</p>
              </div>
              <button
                type="button"
                onClick={() => setIsEditingProfile(false)}
                className="p-1 rounded-lg text-[#94A3B8] hover:text-[#0F172A] hover:bg-[#F8FAFC]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
              <div>
                <label className="block text-[#475569] font-medium mb-1">Company / Merchant Name</label>
                <input
                  type="text"
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-[#D8DEE9] rounded-xl text-xs font-medium text-[#0F172A] outline-none focus:border-[#0EA5A4]"
                />
              </div>

              <div>
                <label className="block text-[#475569] font-medium mb-1">Authorized Signatory Name</label>
                <input
                  type="text"
                  required
                  value={vendorName}
                  onChange={(e) => setVendorName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-[#D8DEE9] rounded-xl text-xs font-medium text-[#0F172A] outline-none focus:border-[#0EA5A4]"
                />
              </div>

              <div>
                <label className="block text-[#475569] font-medium mb-1">Contact Phone Number</label>
                <input
                  type="text"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-[#D8DEE9] rounded-xl text-xs font-medium text-[#0F172A] outline-none focus:border-[#0EA5A4]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#475569] font-medium mb-1">City</label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-[#D8DEE9] rounded-xl text-xs font-medium text-[#0F172A] outline-none focus:border-[#0EA5A4]"
                  />
                </div>
                <div>
                  <label className="block text-[#475569] font-medium mb-1">Pincode</label>
                  <input
                    type="text"
                    required
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-[#D8DEE9] rounded-xl text-xs font-medium text-[#0F172A] outline-none focus:border-[#0EA5A4]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[#475569] font-medium mb-1">State / Province</label>
                <input
                  type="text"
                  required
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-[#D8DEE9] rounded-xl text-xs font-medium text-[#0F172A] outline-none focus:border-[#0EA5A4]"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsEditingProfile(false)}
                  className="px-4 py-2 rounded-xl border border-[#D8DEE9] text-[#475569] font-semibold hover:bg-[#F8FAFC]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingProfile}
                  className="px-5 py-2.5 rounded-xl bg-[#FF5A00] hover:bg-[#E04F00] text-white font-semibold flex items-center gap-2 shadow-xs cursor-pointer disabled:opacity-60"
                >
                  {isUpdatingProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default VendorProfile;

