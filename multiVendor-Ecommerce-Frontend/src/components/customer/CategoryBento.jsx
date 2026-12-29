// src/components/customer/CategoryBento.jsx
import React, { useMemo, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, ArrowUpRight, Play, Layers } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../hooks/reduxHooks';
import { fetchHomeCategories, fetchCustomerCategories } from '../../redux/customer/customerSlice';
import CategoryMedia, { extractMediaUrl } from '../common/CategoryMedia';

const MEDIA_OVERRIDE_STORAGE_KEY = 'home_categories_media_overrides';

const getStoredMediaOverrides = () => {
  try {
    const raw = localStorage.getItem(MEDIA_OVERRIDE_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch (err) {
    return {};
  }
};

/**
 * Normalizes a category item from the API into a standard display object.
 */
const normalizeCategoryItem = (item, index = 0, overrides = {}) => {
  if (!item || typeof item !== 'object') return null;

  const nestedCat =
    typeof item.category === 'object' && item.category !== null
      ? item.category
      : typeof item.categoryId === 'object' && item.categoryId !== null
        ? item.categoryId
        : item;

  const rawCatId =
    typeof item.categoryId === 'string'
      ? item.categoryId
      : typeof item.categoryId?._id === 'string'
        ? item.categoryId._id
        : typeof nestedCat?._id === 'string'
          ? nestedCat._id
          : typeof nestedCat?.id === 'string'
            ? nestedCat.id
            : typeof item._id === 'string'
              ? item._id
              : `bento-cat-${index}`;

  const categoryId = String(rawCatId);

  const rawName = nestedCat?.name || nestedCat?.title || item.name || item.title || 'Category';
  const name = typeof rawName === 'string' && rawName.trim() ? rawName.trim() : 'Category';

  const defaultImage =
    extractMediaUrl(nestedCat?.image) ||
    extractMediaUrl(nestedCat?.imageUrl) ||
    extractMediaUrl(nestedCat?.thumbnail) ||
    extractMediaUrl(item.image) ||
    extractMediaUrl(item.imageUrl) ||
    '';

  const defaultVideo =
    extractMediaUrl(nestedCat?.video) ||
    extractMediaUrl(nestedCat?.videoUrl) ||
    extractMediaUrl(item.video) ||
    extractMediaUrl(item.videoUrl) ||
    '';

  // Check explicit chosen media from backend response or local overrides
  const explicitMediaType = item.mediaType || nestedCat?.mediaType;
  const explicitMediaUrl = extractMediaUrl(item.mediaUrl || nestedCat?.mediaUrl);

  const override = overrides[categoryId] || (item._id ? overrides[String(item._id)] : null);

  let chosenType = '';
  let chosenUrl = '';

  if (override?.type && override?.url) {
    chosenType = override.type;
    chosenUrl = override.url;
  } else if (explicitMediaType && explicitMediaUrl) {
    chosenType = explicitMediaType;
    chosenUrl = explicitMediaUrl;
  }

  let finalImage = defaultImage;
  let finalVideo = defaultVideo;

  if (chosenType === 'image') {
    finalImage = chosenUrl;
    finalVideo = ''; // STRICT SEPARATION: never play video if image was explicitly picked
  } else if (chosenType === 'video') {
    finalVideo = chosenUrl;
  }

  const order = Number(item.order ?? item.position ?? index + 1) || index + 1;

  const rawType = nestedCat?.type || item?.type || item?.category?.type || '';
  const type = String(rawType).toLowerCase().trim();
  const isLuxury = Boolean(
    type === 'luxury' ||
    nestedCat?.isLuxury === true ||
    item?.isLuxury === true ||
    item?.category?.isLuxury === true
  );

  const link = categoryId && !categoryId.startsWith('bento-cat-')
    ? `/customer/categories?categoryId=${categoryId}&category=${encodeURIComponent(name)}${isLuxury ? '&luxury=true' : ''}`
    : `/customer/categories?category=${encodeURIComponent(name.toLowerCase())}${isLuxury ? '&luxury=true' : ''}`;

  return {
    id: categoryId,
    name,
    image: finalImage,
    video: finalVideo,
    order,
    link,
    type: type || (isLuxury ? 'luxury' : 'classic'),
    isLuxury,
  };
};

/**
 * Specifications for the 14 slots in the full 5-column desktop bento grid.
 */
const DESKTOP_SLOT_CONFIGS = [
  // Column 1 (4 items)
  { col: 0, height: 'h-[13.5rem]', labelPos: 'bottom-4 left-4', labelSize: 'text-sm' },
  { col: 0, height: 'h-[18rem]', labelPos: 'top-4 left-4', labelSize: 'text-sm' },
  { col: 0, height: 'h-[14rem]', labelPos: 'bottom-4 left-4', labelSize: 'text-sm' },
  { col: 0, height: 'h-[15.5rem]', labelPos: 'bottom-4 left-4', labelSize: 'text-sm' },

  // Column 2 (3 items)
  { col: 1, height: 'h-[23.5rem]', labelPos: 'top-5 left-5', labelSize: 'text-base' },
  { col: 1, height: 'h-[14.5rem]', labelPos: 'top-4 left-1/2 -translate-x-1/2', labelSize: 'text-sm' },
  { col: 1, height: 'h-[24rem]', labelPos: 'bottom-5 left-1/2 -translate-x-1/2', labelSize: 'text-sm' },

  // Column 3 (Centerpiece Hero - 3 items)
  { col: 2, height: 'h-[32rem]', labelPos: 'top-6 left-1/2 -translate-x-1/2', labelSize: 'text-xl', isCenterHero: true },
  { col: 2, height: 'h-[15rem]', labelPos: 'top-4 left-1/2 -translate-x-1/2', labelSize: 'text-sm' },
  { col: 2, height: 'h-[15rem]', labelPos: 'bottom-4 left-1/2 -translate-x-1/2', labelSize: 'text-sm' },

  // Column 4 (2 items)
  { col: 3, height: 'h-[34rem]', labelPos: 'bottom-5 left-5', labelSize: 'text-sm', isReel: true },
  { col: 3, height: 'h-[29rem]', labelPos: 'bottom-5 left-1/2 -translate-x-1/2', labelSize: 'text-sm' },

  // Column 5 (2 items)
  { col: 4, height: 'h-[29rem]', labelPos: 'top-5 left-5', labelSize: 'text-base' },
  { col: 4, height: 'h-[34rem]', labelPos: 'bottom-5 right-5', labelSize: 'text-base' },
];

export const CategoryBento = () => {
  const dispatch = useAppDispatch();
  const reduxHomeCategories = useAppSelector((state) => state.customer?.homeCategories || []);
  const reduxCategories = useAppSelector((state) => state.customer?.categories || []);
  const loading = useAppSelector((state) => state.customer?.loading);
  const fetchedRef = useRef(false);

  // Strictly fetch latest home categories and standard categories
  useEffect(() => {
    if (!fetchedRef.current) {
      fetchedRef.current = true;
      dispatch(fetchHomeCategories());
      dispatch(fetchCustomerCategories());
    }
  }, [dispatch]);

  const categories = useMemo(() => {
    // 1. Build category type map from reduxCategories (source of truth for category type: classic vs luxury)
    const categoryTypeMap = new Map();
    (reduxCategories || []).forEach((c) => {
      if (!c) return;
      const cType = String(c.type || (c.isLuxury ? 'luxury' : '')).toLowerCase().trim();
      const cId = String(c._id || c.id || '');
      const cName = String(c.name || '').toLowerCase().trim();
      if (cId && cType) categoryTypeMap.set(cId, cType);
      if (cName && cType) categoryTypeMap.set(cName, cType);
    });

    // Prioritize dedicated homeCategories configured in Admin Storefront Home Bento Slots
    const hasExplicitHomeCategories =
      Array.isArray(reduxHomeCategories) && reduxHomeCategories.length > 0;
    const sourceList = hasExplicitHomeCategories ? reduxHomeCategories : reduxCategories;

    const overrides = getStoredMediaOverrides();
    const seenIds = new Set();

    return (sourceList || [])
      .map((item, idx) => normalizeCategoryItem(item, idx, overrides))
      .filter(Boolean)
      .map((cat) => {
        const lookupType =
          categoryTypeMap.get(String(cat.id)) ||
          categoryTypeMap.get(String(cat.name).toLowerCase().trim()) ||
          cat.type ||
          '';
        const isLux = Boolean(
          cat.isLuxury === true ||
          lookupType === 'luxury' ||
          cat.type === 'luxury'
        );
        if (isLux === cat.isLuxury) return cat;
        const sep = cat.link.includes('?') ? '&' : '?';
        return {
          ...cat,
          isLuxury: isLux,
          type: lookupType || (isLux ? 'luxury' : 'classic'),
          link: isLux && !cat.link.includes('luxury=true') ? `${cat.link}${sep}luxury=true` : cat.link,
        };
      })
      .filter((cat) => {
        // Deduplicate by ID
        if (seenIds.has(cat.id)) return false;
        seenIds.add(cat.id);

        // When Admin explicitly added slots to Storefront Home Bento Slots (/api/categories/home),
        // render ALL of them (up to 14 slots) regardless of whether initial page-1 products
        // happen to include items for every category or their catalog type tag.
        if (hasExplicitHomeCategories) {
          return true;
        }

        // Fallback mode (no homeCategories configured): keep classic categories only
        return !cat.isLuxury && (!cat.type || cat.type === 'classic');
      })
      .sort((a, b) => a.order - b.order)
      .slice(0, 14);
  }, [reduxHomeCategories, reduxCategories]);

  const totalCategories = categories.length;

  return (
    <section className="w-full bg-[#F5F7FB] pt-6 pb-4 border-none relative overflow-x-clip">
      {/* Container for header & content */}
      <div className="w-full max-w-[calc(100%-48px)] 2xl:max-w-[1680px] mx-auto px-0 md:px-0">
        {/* Section Header */}
        <div className="text-center mb-6 sm:mb-8 lg:mb-10 px-4 md:px-0">
          <h2 className="font-sans font-bold text-2xl sm:text-3xl text-[#2A160E] tracking-tight">
            Shop by Category
          </h2>
          <p className="text-xs sm:text-sm lg:text-base font-normal text-[#6B5A4E] max-w-xl mx-auto mt-1.5 font-sans px-2">
            Discover verified couture beauty, fine jewellery, niche parfums, iconic sneakers & haute horology
          </p>
        </div>

        {/* Loading Skeleton */}
        {loading && totalCategories === 0 && (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4 md:gap-6 animate-pulse px-4 md:px-0">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-56 sm:h-72 md:h-[32rem] rounded-2xl md:rounded-3xl bg-stone-300/60 border border-white/20"
              />
            ))}
          </div>
        )}

        {/* Empty State */}
        {!loading && totalCategories === 0 && (
          <div className="py-16 text-center text-stone-500 font-sans px-4 md:px-0">
            <Layers className="w-10 h-10 mx-auto text-stone-400 stroke-1 mb-2" />
            <p className="text-sm font-semibold">No featured categories available.</p>
            <p className="text-xs text-stone-400 mt-1">Configure categories in Admin Home Categories Showcase.</p>
          </div>
        )}

        {/* Dynamic Display when categories exist */}
        {!loading && totalCategories > 0 && (
          <div className="w-screen relative left-1/2 -translate-x-1/2 md:w-full md:relative md:left-auto md:translate-x-0 overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:overflow-visible">
            <div className="w-max md:w-full px-3 md:px-0">
              {/* Case 1: When categories count is 1 */}
              {totalCategories === 1 && (
                <div className="max-w-4xl mx-auto">
                  <CategoryCard cat={categories[0]} height="h-[34rem]" />
                </div>
              )}

              {/* Case 2: When categories count is 2 */}
              {totalCategories === 2 && (
                <div className="grid grid-cols-2 gap-5 items-stretch">
                  <CategoryCard cat={categories[0]} height="h-[34rem]" />
                  <CategoryCard cat={categories[1]} height="h-[34rem]" />
                </div>
              )}

              {/* Case 3: When categories count is 3 (Current user showcase) */}
              {totalCategories === 3 && (
                <div className="grid grid-cols-3 gap-5 items-stretch">
                  <CategoryCard cat={categories[0]} height="h-[34rem]" labelSize="text-lg" />
                  <CategoryCard cat={categories[1]} height="h-[34rem]" labelSize="text-lg" />
                  <CategoryCard cat={categories[2]} height="h-[34rem]" labelSize="text-lg" />
                </div>
              )}

              {/* Case 4: When categories count is 4 */}
              {totalCategories === 4 && (
                <div className="grid grid-cols-4 gap-4 items-stretch">
                  {categories.map((cat) => (
                    <CategoryCard key={cat.id} cat={cat} height="h-[32rem]" />
                  ))}
                </div>
              )}

              {/* Case 5: When categories count is 5 */}
              {totalCategories === 5 && (
                <div className="grid grid-cols-5 gap-4 items-stretch">
                  {categories.map((cat) => (
                    <CategoryCard key={cat.id} cat={cat} height="h-[32rem]" />
                  ))}
                </div>
              )}

              {/* Case 6: When categories count is 6 */}
              {totalCategories === 6 && (
                <div className="grid grid-cols-3 gap-4 items-stretch">
                  {categories.map((cat) => (
                    <CategoryCard key={cat.id} cat={cat} height="h-[26rem]" />
                  ))}
                </div>
              )}

              {/* Case 7: 7 or more categories (Full 5-column luxury bento grid) */}
              {totalCategories >= 7 && (
                <FullBentoGrid categories={categories} />
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

/**
 * Single Category Card for balanced grid layouts (< 7 categories).
 */
const CategoryCard = ({ cat, height = 'h-[32rem]', labelSize = 'text-base' }) => {
  if (!cat) return null;

  return (
    <Link
      to={cat.link}
      className={`group relative ${height} rounded-3xl overflow-hidden bg-stone-900 shadow-sm hover:shadow-2xl transition-all duration-500 border border-white/20`}
    >
      <CategoryMedia
        image={cat.image}
        video={cat.video}
        alt={cat.name}
        className="w-full h-full"
        mediaClassName="group-hover:scale-106 transition-transform duration-700 ease-out"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent pointer-events-none" />

      {cat.video && (
        <div className="absolute top-4 left-4 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/40 backdrop-blur-md border border-white/20 text-[10px] font-mono font-bold uppercase tracking-wider text-white">
          <Play className="w-2.5 h-2.5 fill-white text-white" />
          <span>REEL</span>
        </div>
      )}

      <span className={`notranslate absolute bottom-6 left-6 font-sans font-extrabold ${labelSize} tracking-[0.22em] text-[#F3E9D2] uppercase drop-shadow-md`}>
        {cat.name}
      </span>

      <div className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/25 backdrop-blur-md flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
        <ArrowUpRight className="w-4 h-4 text-white" />
      </div>
    </Link>
  );
};

/**
 * 5-Column 14-Slot Bento Grid for 7+ categories.
 */
const FullBentoGrid = ({ categories = [] }) => {
  // Distribute categories into 5 columns
  const col1 = [categories[0], categories[1], categories[2], categories[3]].filter(Boolean);
  const col2 = [categories[4], categories[5], categories[6]].filter(Boolean);
  const col3 = [categories[7], categories[8], categories[9]].filter(Boolean);
  const col4 = [categories[10], categories[11]].filter(Boolean);
  const col5 = [categories[12], categories[13]].filter(Boolean);

  return (
    <div className="grid grid-cols-[12.8rem_14.08rem_17.66rem_14.08rem_12.8rem] md:grid-cols-[1fr_1.1fr_1.38fr_1.1fr_1fr] gap-4 items-stretch">
      {/* Column 1 */}
      <div className="flex flex-col gap-4">
        {col1.map((cat, idx) => {
          const cfg = DESKTOP_SLOT_CONFIGS[idx] || { height: 'h-[16rem]', labelPos: 'bottom-4 left-4', labelSize: 'text-sm' };
          return <SlotCard key={cat.id || idx} cat={cat} cfg={cfg} />;
        })}
      </div>

      {/* Column 2 */}
      <div className="flex flex-col gap-4">
        {col2.map((cat, idx) => {
          const cfg = DESKTOP_SLOT_CONFIGS[4 + idx] || { height: 'h-[20rem]', labelPos: 'bottom-4 left-4', labelSize: 'text-sm' };
          return <SlotCard key={cat.id || idx} cat={cat} cfg={cfg} />;
        })}
      </div>

      {/* Column 3 (Centerpiece Hero) */}
      <div className="flex flex-col gap-4">
        {col3.map((cat, idx) => {
          const cfg = DESKTOP_SLOT_CONFIGS[7 + idx] || { height: 'h-[20rem]', labelPos: 'bottom-4 left-4', labelSize: 'text-sm' };
          return <SlotCard key={cat.id || idx} cat={cat} cfg={cfg} />;
        })}
      </div>

      {/* Column 4 */}
      <div className="flex flex-col gap-4">
        {col4.map((cat, idx) => {
          const cfg = DESKTOP_SLOT_CONFIGS[10 + idx] || { height: 'h-[30rem]', labelPos: 'bottom-4 left-4', labelSize: 'text-sm' };
          return <SlotCard key={cat.id || idx} cat={cat} cfg={cfg} />;
        })}
      </div>

      {/* Column 5 */}
      <div className="flex flex-col gap-4">
        {col5.map((cat, idx) => {
          const cfg = DESKTOP_SLOT_CONFIGS[12 + idx] || { height: 'h-[30rem]', labelPos: 'bottom-4 left-4', labelSize: 'text-sm' };
          return <SlotCard key={cat.id || idx} cat={cat} cfg={cfg} />;
        })}
      </div>
    </div>
  );
};

/**
 * Individual slot card in the full 5-column bento.
 */
const SlotCard = ({ cat, cfg }) => {
  if (!cat) return null;

  return (
    <Link
      to={cat.link}
      className={`group relative ${cfg.height} rounded-3xl overflow-hidden bg-stone-900 shadow-sm hover:shadow-2xl transition-all duration-500 border border-white/20`}
    >
      <CategoryMedia
        image={cat.image}
        video={cat.video}
        alt={cat.name}
        className="w-full h-full"
        mediaClassName="group-hover:scale-106 transition-transform duration-700 ease-out"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-black/25 pointer-events-none" />

      {/* Video Badge */}
      {(cfg.isReel || cat.video) && (
        <div className="absolute top-4 left-4 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/40 backdrop-blur-md border border-white/20 text-[10px] font-mono font-bold uppercase tracking-wider text-white">
          <Play className="w-2.5 h-2.5 fill-white text-white" />
          <span>{cfg.isReel ? 'COUTURE FILM' : 'REEL'}</span>
        </div>
      )}

      {/* Label */}
      <span className={`notranslate absolute ${cfg.labelPos} font-sans font-extrabold ${cfg.labelSize} tracking-[0.22em] text-[#F3E9D2] uppercase drop-shadow-md`}>
        {cat.name}
      </span>

      {/* Arrow Button */}
      <div className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/25 backdrop-blur-md flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
        <ArrowUpRight className="w-3.5 h-3.5 text-white" />
      </div>
    </Link>
  );
};

export default CategoryBento;
