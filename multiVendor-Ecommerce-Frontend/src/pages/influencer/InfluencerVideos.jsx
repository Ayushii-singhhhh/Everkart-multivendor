// src/pages/influencer/InfluencerVideos.jsx
import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import {
  Video,
  Plus,
  Trash2,
  Edit2,
  ExternalLink,
  Sparkles,
  Play,
  Search,
  Eye,
  Share2,
  Heart,
  MessageSquare,
  Check,
  X,
  Layers,
  ArrowRight,
  SlidersHorizontal,
  AlertTriangle,
} from 'lucide-react';
import { InstagramIcon, YoutubeIcon, FacebookIcon } from '../../components/common/SocialIcons';
import { useAppDispatch, useAppSelector } from '../../hooks/reduxHooks';
import { getInfluencerKycState } from '../../utils/influencerKyc';
import {
  fetchInfluencerVideos,
  addInfluencerVideo,
  updateInfluencerVideo,
  deleteInfluencerVideo,
  fetchInfluencerKyc,
} from '../../redux/influencer/influencerApi';
import { useToast } from '../../context/ToastContext';

export const VIDEO_CATEGORIES = [
  'All',
  'Fashion',
  'Beauty & Skincare',
  'Electronics',
  'Home & Living',
  'Sports & Fitness',
  'Jewellery & Watches',
];

// Curated Editorial Lookbook & Styling Videos with Category Mapping
const DEFAULT_EDITORIAL_VIDEOS = [];

export const InfluencerVideos = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { toast } = useToast();
  const backendVideos = useAppSelector((state) => state.influencer?.videos) || [];
  const influencerProfile = useAppSelector((state) => state.influencer?.profile);
  const kyc = useAppSelector((state) => state.influencer?.kyc);

  const {
    isApproved: isKycApproved,
    isRejected: isKycRejected,
    isPending: isKycPending,
    isNotSubmitted: isKycNotSubmitted,
    isProfileApproved,
    isProfilePending,
    isProfileRejected,
    canUploadReel,
  } = useMemo(() => getInfluencerKycState(kyc, influencerProfile), [kyc, influencerProfile]);

  const creatorName = influencerProfile?.name || 'Jessica Parker';
  const creatorHandle = influencerProfile?.socialLinks?.instagram
    ? `@${influencerProfile.socialLinks.instagram.replace(/.*instagram\.com\//, '').replace(/\//g, '')}`
    : '@rahul_style';

  // Search & Filter State
  const [searchParams, setSearchParams] = useSearchParams();
  const categoryParam = searchParams.get('category');
  const [selectedCategory, setSelectedCategory] = useState(categoryParam || 'All');

  useEffect(() => {
    if (categoryParam) {
      setSelectedCategory(categoryParam);
    } else {
      setSelectedCategory('All');
    }
  }, [categoryParam]);

  const handleSelectCategory = (cat) => {
    setSelectedCategory(cat);
    if (cat === 'All') {
      const newParams = new URLSearchParams(searchParams);
      newParams.delete('category');
      setSearchParams(newParams);
    } else {
      setSearchParams({ category: cat });
    }
  };

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingVideo, setEditingVideo] = useState(null);
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [productTag, setProductTag] = useState('Aura Silk Dress (Gold)');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeVideoPlayer, setActiveVideoPlayer] = useState(null);

  useEffect(() => {
    dispatch(fetchInfluencerVideos());
    dispatch(fetchInfluencerKyc());
  }, [dispatch]);

  const detectPlatform = (videoUrl = '') => {
    const u = videoUrl.toLowerCase();
    if (u.includes('youtube') || u.includes('youtu.be')) return 'YouTube';
    if (u.includes('instagram')) return 'Instagram';
    if (u.includes('facebook') || u.includes('fb.watch')) return 'Facebook';
    return 'Instagram';
  };

  const getPlatformIcon = (platform) => {
    switch (platform) {
      case 'YouTube':
        return <YoutubeIcon className="w-3.5 h-3.5 text-red-500" />;
      case 'Instagram':
        return <InstagramIcon className="w-3.5 h-3.5 text-pink-500" />;
      case 'Facebook':
        return <FacebookIcon className="w-3.5 h-3.5 text-blue-500" />;
      default:
        return <InstagramIcon className="w-3.5 h-3.5 text-pink-500" />;
    }
  };

  // 100% Dynamic Influencer Videos from Backend API
  const allVideos = useMemo(() => {
    return (Array.isArray(backendVideos) ? backendVideos : []).map((v, idx) => ({
      id: v._id || v.id || `video-${idx}`,
      title: v.title || 'Creator Shoppable Reel',
      category: v.category || 'Fashion',
      handle: creatorHandle,
      platform: detectPlatform(v.url),
      views: v.views ? `${v.views}` : '0',
      likes: v.likes ? `${v.likes}` : '0',
      comments: v.comments ? `${v.comments}` : '0',
      productTag: v.productTag || 'Featured Product',
      aspectRatio: 'aspect-[3/4]',
      colSpan: 'sm:col-span-4 lg:col-span-4',
      image: v.thumbnail || 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?q=80&w=800&auto=format&fit=crop',
      url: v.url || '',
      isCustom: true,
      raw: v,
    }));
  }, [backendVideos, creatorHandle]);

  // Filter videos by selected category
  const filteredVideos = useMemo(() => {
    if (!selectedCategory || selectedCategory === 'All') return allVideos;
    const target = selectedCategory.toLowerCase();
    return allVideos.filter((v) => {
      const vCat = (v.category || '').toLowerCase();
      const pTag = (v.productTag || '').toLowerCase();
      const title = (v.title || '').toLowerCase();
      return (
        vCat.includes(target) ||
        target.includes(vCat) ||
        pTag.includes(target) ||
        title.includes(target)
      );
    });
  }, [allVideos, selectedCategory]);

  const handleOpenAddModal = () => {
    // 1. Profile approval gate
    if (!isProfileApproved) {
      if (isProfileRejected) {
        toast.error(
          influencerProfile?.rejectionReason || 'Your creator profile was rejected. Promotional reel publishing is disabled.',
          'Profile Rejected'
        );
        return;
      }
      toast.warning(
        'Profile Approval Pending: Your account is awaiting admin approval. Video publishing unlocks after profile and KYC approvals.',
        'Profile Approval Required'
      );
      navigate('/influencer/profile');
      return;
    }

    // 2. KYC approval gate
    if (!isKycApproved) {
      if (isKycRejected) {
        toast.error('Your KYC was rejected. Please re-submit your KYC documents to enable video uploads.', 'KYC Action Required');
        navigate('/influencer/kyc?action=resubmit');
        return;
      }
      if (isKycPending) {
        toast.info('Your KYC documents are currently under review by Admin. You can publish reels once approved.', 'KYC Pending');
        navigate('/influencer/kyc');
        return;
      }
      toast.warning('Please upload your KYC documents first to unlock promotional reel publishing.', 'KYC Required');
      navigate('/influencer/kyc?action=upload');
      return;
    }
    setEditingVideo(null);
    setTitle('');
    setUrl('');
    setProductTag('Aura Silk Dress (Gold)');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (vid) => {
    setEditingVideo(vid);
    setTitle(vid.title || '');
    setUrl(vid.url || '');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !url.trim()) {
      toast.warning('Title and video URL are required');
      return;
    }

    if (!canUploadReel) {
      toast.error('Video publishing requires both Profile Approval and Approved KYC.', 'Permission Denied');
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingVideo && editingVideo.raw) {
        await dispatch(
          updateInfluencerVideo({
            videoId: editingVideo.raw._id || editingVideo.raw.id,
            data: { title, url },
          })
        ).unwrap();
        toast.success('Promotional video updated successfully!');
      } else {
        await dispatch(addInfluencerVideo({ title, url })).unwrap();
        toast.success('New video published to creator showcase! (Max 15)');
      }
      setIsModalOpen(false);
      dispatch(fetchInfluencerVideos());
    } catch (err) {
      toast.error(typeof err === 'string' ? err : err?.message || 'Failed to save video');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (vid) => {
    if (!window.confirm(`Are you sure you want to remove "${vid.title}"?`)) return;
    try {
      if (vid.raw) {
        await dispatch(deleteInfluencerVideo(vid.raw._id || vid.raw.id)).unwrap();
        toast.success('Video removed from your showcase');
        dispatch(fetchInfluencerVideos());
      } else {
        toast.info('Sample video removed from showcase view');
      }
    } catch (err) {
      toast.error(err?.message || 'Failed to delete video');
    }
  };

  return (
    <div className="space-y-5 max-w-7xl mx-auto pb-16 font-sans text-slate-900">
      {/* ==================================================================== */}
      {/* 1. SLIM TOP HEADER CARD: "Styled by [Creator Name]" & "+ New Video"  */}
      {/* Professional unified sans-serif font & clean slots badge             */}
      {/* ==================================================================== */}
      <div className="bg-white rounded-2xl py-3 px-4 sm:px-6 border border-[#ECEEF5] shadow-2xs flex items-center justify-between gap-3 flex-wrap sm:flex-nowrap">
        <div className="flex items-center gap-2.5">
          <div className="w-2.5 h-2.5 rounded-full bg-[#FA2D48] animate-pulse shrink-0" />
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight flex items-center gap-1.5 leading-snug">
              <span>Styled by</span>
              <span className="text-[#FA2D48]">{creatorName}</span>
            </h1>
            <span className="px-2.5 py-0.5 rounded-full bg-[#FFF1F3] text-[#FA2D48] text-[11px] font-bold tracking-wide">
              {allVideos.length}/15 Slots
            </span>
          </div>
        </div>

        {/* Top Action: "New Video" with sleek Lucide Icon */}
        <button
          type="button"
          onClick={handleOpenAddModal}
          className="group relative px-4 py-2 rounded-xl bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FA2D48] hover:from-[#E01E38] hover:to-[#E01E38] text-white text-xs font-bold shadow-md shadow-rose-500/25 hover:shadow-lg hover:shadow-rose-500/35 flex items-center gap-2 transition-all duration-200 cursor-pointer active:scale-95 shrink-0"
        >
          <div className="w-5 h-5 rounded-lg bg-white/20 flex items-center justify-center group-hover:rotate-90 transition-transform duration-300">
            <Plus className="w-3.5 h-3.5 text-white stroke-[2.5]" />
          </div>
          <span>New Video</span>
          {!isKycApproved && (
            <span className="w-2 h-2 rounded-full bg-amber-300 animate-ping" title="KYC Verification Required" />
          )}
        </button>
      </div>

      {/* Step 1: Profile Approval Banner */}
      {!isProfileApproved ? (
        <div className="p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs bg-amber-50 border border-amber-300 text-amber-950">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 bg-amber-500 text-white">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs sm:text-sm font-bold text-amber-900">
                Profile Approval Pending (Step 1 of 2)
              </h4>
              <p className="text-[11px] text-amber-800 leading-relaxed mt-0.5">
                Your influencer profile is under review by admin. Video publishing unlocks after your profile is approved and statutory KYC verification is completed.
              </p>
            </div>
          </div>
          <Link
            to="/influencer/profile"
            className="px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 shadow-2xs bg-amber-600 hover:bg-amber-700 text-white transition-all"
          >
            <span>View Profile Status</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      ) : !isKycApproved ? (
        /* Step 2: KYC Alert Banner when profile is approved but KYC is not approved */
        <div className={`p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs ${
          isKycRejected
            ? 'bg-rose-50 border border-rose-300 text-rose-950'
            : isKycPending
            ? 'bg-amber-50 border border-amber-300 text-amber-950'
            : 'bg-rose-50/70 border border-rose-200 text-slate-900'
        }`}>
          <div className="flex items-start gap-3">
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
              isKycRejected ? 'bg-rose-600 text-white' : isKycPending ? 'bg-amber-500 text-white' : 'bg-[#FA2D48] text-white'
            }`}>
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs sm:text-sm font-bold">
                {isKycRejected
                  ? 'KYC Verification Rejected'
                  : isKycPending
                  ? 'KYC Verification Pending Approval'
                  : 'KYC Required to Publish Reels'}
              </h4>
              <p className="text-[11px] leading-relaxed mt-0.5 opacity-90">
                {isKycRejected
                  ? 'Profile is approved! Update PAN and bank details to unlock video uploads.'
                  : isKycPending
                  ? 'Profile is approved! Statutory KYC is under review. Video uploads will unlock once KYC is approved.'
                  : 'Profile is approved! Upload PAN and bank details to publish promotional reels.'}
              </p>
            </div>
          </div>
          <Link
            to={
              isKycRejected
                ? '/influencer/kyc?action=resubmit'
                : isKycPending
                ? '/influencer/kyc'
                : '/influencer/kyc?action=upload'
            }
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 shadow-2xs transition-all ${
              isKycRejected
                ? 'bg-rose-600 hover:bg-rose-700 text-white'
                : isKycPending
                ? 'bg-amber-600 hover:bg-amber-700 text-white'
                : 'bg-gradient-to-r from-[#FA2D48] to-[#FF3B56] hover:from-[#E01E38] hover:to-[#FA2D48] text-white'
            }`}
          >
            <span>
              {isKycRejected
                ? 'Fix KYC Now'
                : isKycPending
                ? 'View KYC Status'
                : 'Upload KYC Documents'}
            </span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      ) : null}

      {/* ==================================================================== */}
      {/* 2. CATEGORY FILTER TABS (All, Fashion, Beauty, Electronics, etc.)    */}
      {/* Routed directly from Overview "Reels by Product Category" cards       */}
      {/* ==================================================================== */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {VIDEO_CATEGORIES.map((cat) => {
          const isSelected = selectedCategory.toLowerCase() === cat.toLowerCase();
          const count =
            cat === 'All'
              ? allVideos.length
              : allVideos.filter((v) => {
                  const vCat = (v.category || '').toLowerCase();
                  const target = cat.toLowerCase();
                  return (
                    vCat.includes(target) ||
                    target.includes(vCat) ||
                    (v.productTag || '').toLowerCase().includes(target)
                  );
                }).length;

          return (
            <button
              key={cat}
              type="button"
              onClick={() => handleSelectCategory(cat)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all shrink-0 cursor-pointer flex items-center gap-1.5 ${
                isSelected
                  ? 'bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] text-white shadow-sm shadow-rose-500/25 ring-2 ring-[#FA2D48]/30'
                  : 'bg-white text-slate-600 hover:text-slate-900 border border-[#ECEEF5] hover:bg-slate-50'
              }`}
            >
              <span>{cat}</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                  isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* ==================================================================== */}
      {/* 3. UNIFORM VIDEO SHOWCASE GRID (Consistent Size, Sequence & No Gaps) */}
      {/* 3-Column Balanced Portrait Grid matching luxury creator lookbook     */}
      {/* ==================================================================== */}
      {filteredVideos.length === 0 ? (
        <div className="bg-white rounded-3xl p-10 border border-[#ECEEF5] text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#FFF1F3] text-[#FA2D48] mx-auto flex items-center justify-center">
            <Video className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900">
            No videos in "{selectedCategory}" yet
          </h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Choose another category or click below to view all creator videos.
          </p>
          <button
            type="button"
            onClick={() => handleSelectCategory('All')}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] text-white text-xs font-bold hover:from-[#E01E38] hover:to-[#FA2D48] shadow-md shadow-rose-500/25 transition-all cursor-pointer inline-flex items-center gap-1.5"
          >
            <span>Show All Videos</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {filteredVideos.map((video) => (
            <div
              key={video.id}
              className="group relative rounded-2xl sm:rounded-3xl overflow-hidden bg-slate-900 border border-[#ECEEF5] shadow-2xs hover:shadow-xl transition-all duration-300 flex flex-col justify-end cursor-pointer aspect-[3/4] w-full"
              onClick={() => setActiveVideoPlayer(video)}
            >
              {/* Background Image / Thumbnail with aspect ratio */}
              <div className="w-full h-full relative overflow-hidden">
                <img
                  src={video.image}
                  alt={video.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/30" />

                {/* Center Play Button Overlay */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-12 h-12 rounded-full bg-white/30 backdrop-blur-md border border-white/60 flex items-center justify-center text-white shadow-lg group-hover:scale-110 group-hover:bg-[#FA2D48] transition-all">
                    <Play className="w-5 h-5 fill-white ml-0.5" />
                  </div>
                </div>

                {/* Top Bar Badges */}
                <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-none">
                  {/* Platform Badge */}
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-black/60 backdrop-blur-md text-white flex items-center gap-1.5 shadow-2xs pointer-events-auto">
                    {getPlatformIcon(video.platform)}
                    <span>{video.platform}</span>
                  </span>

                  {/* Edit / Delete on hover for custom videos */}
                  <div className="flex items-center gap-1 pointer-events-auto opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenEditModal(video);
                      }}
                      className="w-7 h-7 rounded-full bg-black/60 backdrop-blur-md text-white hover:bg-[#FA2D48] flex items-center justify-center cursor-pointer"
                    >
                      <Edit2 className="w-3 h-3" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(video);
                      }}
                      className="w-7 h-7 rounded-full bg-black/60 backdrop-blur-md text-white hover:bg-rose-600 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                {/* Bottom Details Overlay */}
                <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-5 space-y-2 pointer-events-none">
                  <span className="px-2.5 py-0.5 rounded-full text-[9.5px] font-bold bg-[#FFF1F3]/90 text-[#FA2D48] backdrop-blur-md inline-block">
                    {video.productTag}
                  </span>

                  <h3 className="text-white font-bold text-sm sm:text-base leading-snug line-clamp-2 drop-shadow-sm">
                    {video.title}
                  </h3>

                  {/* Social Proof Interaction Counters */}
                  <div className="flex items-center gap-3 pt-1 text-[11px] font-mono text-white/90">
                    <span className="flex items-center gap-1">
                      <Play className="w-3 h-3 fill-white" />
                      <strong>{video.views}</strong>
                    </span>
                    <span className="flex items-center gap-1">
                      <Heart className="w-3 h-3 fill-rose-500 text-rose-500" />
                      <span>{video.likes}</span>
                    </span>
                    <span className="flex items-center gap-1">
                      <MessageSquare className="w-3 h-3 fill-white" />
                      <span>{video.comments}</span>
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ==================================================================== */}
      {/* 4. MODAL: ADD / EDIT VIDEO MODAL (Connected to API)                  */}
      {/* ==================================================================== */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 border border-[#ECEEF5] shadow-2xl space-y-5">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[11px] font-bold text-[#FA2D48] uppercase tracking-wider">
                  Promotional Video Uploader
                </span>
                <h3 className="text-lg font-black text-slate-900 tracking-tight mt-0.5">
                  {editingVideo ? 'Update Promotional Video' : 'Add New Video to Showcase'}
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Video Title / Hook
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Luxury Handbag Unboxing & Outfit Pairing"
                  className="w-full py-2.5 px-3 bg-[#F8F9FD] border border-[#ECEEF5] rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-[#FA2D48]"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Video URL (YouTube, Instagram Reel, Facebook)
                </label>
                <input
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://www.instagram.com/reel/VIDEO_ID/ or https://youtube.com/..."
                  className="w-full py-2.5 px-3 bg-[#F8F9FD] border border-[#ECEEF5] rounded-xl text-xs font-mono font-medium text-slate-900 focus:outline-none focus:border-[#FA2D48]"
                />
                <span className="text-[10px] text-slate-400 font-medium block mt-1">
                  Supported: Instagram Reels, YouTube Shorts/Videos, Facebook Videos. Max 15 slots.
                </span>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Linked Store Product Tag
                </label>
                <select
                  value={productTag}
                  onChange={(e) => setProductTag(e.target.value)}
                  className="w-full py-2.5 px-3 bg-[#F8F9FD] border border-[#ECEEF5] rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-[#FA2D48]"
                >
                  <option value="Aura Silk Dress (Gold)">Aura Silk Dress (Gold Edition)</option>
                  <option value="Birkin 30 Leather Bag">Birkin 30 Togo Leather Bag</option>
                  <option value="Sapphire Heart Earrings">Sapphire Heart Gold Earrings</option>
                  <option value="Vendor Musk Extrait">Vendor Musk 1793441423</option>
                  <option value="Studio Pro Headphones">Studio Pro Wireless Headphones</option>
                </select>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#ECEEF5] text-slate-600 font-bold text-xs hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] hover:from-[#E01E38] hover:to-[#FA2D48] text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-rose-500/25 active:scale-95 cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <span>Publishing Video...</span>
                  ) : (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>{editingVideo ? 'Update Video' : 'Publish to Showcase'}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* 5. MODAL: VIDEO PREVIEW PLAYER                                       */}
      {/* ==================================================================== */}
      {activeVideoPlayer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in duration-200">
          <div className="bg-slate-900 rounded-3xl max-w-lg w-full overflow-hidden border border-white/20 shadow-2xl relative">
            <button
              onClick={() => setActiveVideoPlayer(null)}
              className="absolute top-4 right-4 z-20 w-8 h-8 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/90 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="relative aspect-[9/16] max-h-[75vh] w-full bg-black mx-auto overflow-hidden">
              <img
                src={activeVideoPlayer.image}
                alt={activeVideoPlayer.title}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-black/40" />

              <div className="absolute inset-0 flex items-center justify-center">
                <a
                  href={activeVideoPlayer.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-6 py-3 rounded-full bg-gradient-to-r from-[#FA2D48] via-[#FF3B56] to-[#FF546F] hover:from-[#E01E38] hover:to-[#FA2D48] text-white font-bold text-xs flex items-center gap-2 shadow-xl hover:scale-105 transition-all cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-white" />
                  <span>Open & Watch on {activeVideoPlayer.platform} ↗</span>
                </a>
              </div>

              <div className="absolute bottom-6 left-6 right-6 space-y-2 text-white">
                <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#FA2D48] text-white">
                  {activeVideoPlayer.productTag}
                </span>
                <h3 className="font-bold text-base">{activeVideoPlayer.title}</h3>
                <p className="text-xs text-white/80 font-mono">
                  {activeVideoPlayer.views} views · {activeVideoPlayer.likes} likes
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default InfluencerVideos;
