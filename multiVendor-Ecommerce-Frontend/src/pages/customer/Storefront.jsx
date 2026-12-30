import { useEffect, useRef, useMemo } from 'react';
import { Link } from 'react-router-dom';
import CategoryBento from '../../components/customer/CategoryBento';
import ShopByCategoryRow from '../../components/customer/ShopByCategoryRow';
import PromoBannerCarousel from '../../components/customer/PromoBannerCarousel';
import MenWomen from '../../components/customer/MenWomen';
import ProductSlider from '../../components/customer/ProductSlider';
import BestSellingSection from '../../components/customer/BestSellingSection';
import VideoPromotion from '../../components/customer/VideoPromotion';
import GiftGuideCommunitySection from '../../components/customer/GiftGuideCommunitySection';
import useStorefrontProducts from '../../hooks/useStorefrontProducts';
import { useAppDispatch, useAppSelector } from '../../hooks/reduxHooks';
import {
  fetchCustomerCategories,
  fetchHomeCategories,
  fetchProducts,
  fetchCustomerBanners,
} from '../../redux/customer/customerSlice';

const extractCatImg = (cat) => {
  if (!cat) return '';
  if (typeof cat.image === 'string') return cat.image;
  return cat.image?.url || cat.image?.secure_url || cat.imageUrl || '';
};

export const Storefront = () => {
  const dispatch = useAppDispatch();
  const categories = useAppSelector((state) => state.customer.categories) || [];
  const homeCategories = useAppSelector((state) => state.customer.homeCategories) || [];

  // Use centralized storefront hook for Featured Products & all latest existing products
  const {
    products: featuredProducts,
    hasMore: hasMoreFeatured,
    totalCount: totalFeatured,
  } = useStorefrontProducts({ isFeatured: true, maxDisplay: 10 });

  const { products: latestExistingProducts } = useStorefrontProducts({ maxDisplay: 20 });

  // If fewer than 4 featured products, fill row with latest existing products (no duplicates, no dummy products)
  const displayFeaturedProducts = useMemo(() => {
    const base = Array.isArray(featuredProducts) ? [...featuredProducts] : [];
    if (base.length >= 4) return base;
    const seen = new Set(base.map((p) => String(p._id || p.id || '')));
    const sortedLatest = [...(latestExistingProducts || [])].sort(
      (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
    );
    for (const item of sortedLatest) {
      if (base.length >= 4) break;
      const id = String(item._id || item.id || '');
      if (id && !seen.has(id)) {
        seen.add(id);
        base.push(item);
      }
    }
    return base;
  }, [featuredProducts, latestExistingProducts]);

  const roundCategories = useMemo(() => {
    const list = homeCategories.length > 0 ? homeCategories : categories;
    return Array.isArray(list) ? list : [];
  }, [homeCategories, categories]);

  const initializedRef = useRef(false);

  // Fetch live categories, home bento categories, store products, and banners on mount
  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;
    dispatch(fetchCustomerCategories());
    dispatch(fetchHomeCategories());
    dispatch(fetchProducts({ page: 1, limit: 50 }));
    dispatch(fetchCustomerBanners({ type: 'classic' }));
  }, [dispatch]);

  return (
    <div className="w-full max-w-full overflow-x-clip bg-[#F5F7FB]">
      <PromoBannerCarousel />

      {/* ================= Featured Products ================= */}
      <section className="w-full bg-[#F5F7FB] pt-3 pb-6 border-none overflow-x-clip">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ProductSlider
            title="Featured Products"
            subtitle="Handpicked for you"
            products={displayFeaturedProducts}
            hasMore={hasMoreFeatured}
            totalCount={totalFeatured}
            showRank={false}
            showVipBadge={true}
            compactActionButtons={true}
            viewAllLink="/customer/categories?featured=true"
            viewAllText="Explore All"
          />
        </div>
      </section>

      {/* ================= Shop by Category (Rectangular 2:1 Cards) ================= */}
      <ShopByCategoryRow categories={roundCategories} />

      <MenWomen />

      {/* ================= Shop by Category (Bento Grid) ================= */}
      <CategoryBento />

      {/* ================= Best Selling Section ================= */}
      <BestSellingSection />

      {/* ================= Video Promotion ================= */}
      <VideoPromotion />

      {/* ================= Gift Guide & Community ================= */}
      <GiftGuideCommunitySection />
    </div>
  );
};

export default Storefront;
