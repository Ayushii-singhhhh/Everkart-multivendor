// src/components/customer/TrendingPerfumes.jsx
import React from 'react';
import ProductSlider from './ProductSlider';
import useStorefrontProducts from '../../hooks/useStorefrontProducts';

export const PERFUME_PRODUCTS = [
  /*
  {
    id: 'perfume-1',
    name: 'Tobacco Vanille Eau De Parfum',
    brand: 'Tom Ford',
    category: 'Perfumes',
    price: 28500,
    originalPrice: 33000,
    badgeType: 'BEST SELLER',
    image: 'https://i.pinimg.com/736x/49/1d/4d/491d4d462efc6e5d4327ac5393fcd7fb.jpg',
    description: 'Opulent warm tobacco leaf infused with creamy tonka bean, rich vanilla, cacao, and sweet wood sap.',
    isVipDrop: true,
    rank: 1,
  },
  {
    id: 'perfume-2',
    name: 'Baccarat Rouge 540 Extrait',
    brand: 'Maison Francis Kurkdjian',
    category: 'Perfumes',
    price: 38000,
    originalPrice: 44000,
    badgeType: 'EXCLUSIVE',
    image: 'https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=800&q=80',
    description: 'Luminous amber floral breeze with aerial facets of Egyptian jasmine grandiflorum and cedarwood.',
    isVipDrop: true,
    rank: 2,
  },
  {
    id: 'perfume-3',
    name: 'Aventus Millésime',
    brand: 'Creed',
    category: 'Perfumes',
    price: 34500,
    originalPrice: 41000,
    badgeType: 'PRICE DROP',
    image: 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=800&q=80',
    description: 'Legendary fruity chypre with blackcurrant, Italian bergamot, birch smoke, and clean oakmoss.',
    isVipDrop: false,
    rank: 3,
  },
  {
    id: 'perfume-4',
    name: 'Gypsy Water Eau De Parfum',
    brand: 'Byredo',
    category: 'Perfumes',
    price: 21000,
    originalPrice: 25000,
    badgeType: 'BEST SELLER',
    image: 'https://i.pinimg.com/736x/c2/0d/59/c20d59614f63926b5f49c856e188e4f8.jpg',
    description: 'Enchanting ode to Romany culture with pine needle, sandalwood, golden amber, and crisp citrus.',
    isVipDrop: false,
    rank: 4,
  },
  {
    id: 'perfume-5',
    name: 'Philosykos Eau De Parfum',
    brand: 'Diptyque',
    category: 'Perfumes',
    price: 19800,
    originalPrice: 23500,
    badgeType: 'PRICE DROP',
    image: 'https://images.unsplash.com/photo-1588405748880-12d1d2a59f75?auto=format&fit=crop&w=800&q=80',
    description: 'Sun-drenched Mediterranean fig leaf, white cedar bark, and fresh milky coconut sap.',
    isVipDrop: false,
    rank: 5,
  },
  {
    id: 'perfume-6',
    name: 'Elysium Pour Homme Parfum',
    brand: 'Roja Parfums',
    category: 'Perfumes',
    price: 42000,
    originalPrice: 48000,
    badgeType: 'EXCLUSIVE',
    image: 'https://i.pinimg.com/736x/ec/45/bd/ec45bd0705b6e50189eb48bf5e501cb6.jpg',
    description: 'Ultra-rare ultra-fresh citrus blend, vetiver, juniper berries, pink pepper, and refined ambergris.',
    isVipDrop: true,
    rank: 6,
  },
  {
    id: 'perfume-7',
    name: 'Santal 33 Eau De Parfum',
    brand: 'Le Labo',
    category: 'Perfumes',
    price: 26500,
    originalPrice: 31000,
    badgeType: 'BEST SELLER',
    image: 'https://images.unsplash.com/photo-1547887537-6158d64c35b3?auto=format&fit=crop&w=800&q=80',
    description: 'Cult iconic smoky cardamom, iris, violet, crackling leather, and Australian sandalwood.',
    isVipDrop: false,
    rank: 7,
  },
  {
    id: 'perfume-8',
    name: "Angels' Share Eau De Parfum",
    brand: 'Kilian Paris',
    category: 'Perfumes',
    price: 29000,
    originalPrice: 34000,
    badgeType: 'PRICE DROP',
    image: 'https://images.unsplash.com/photo-1616949755610-8c9bbc08f138?auto=format&fit=crop&w=800&q=80',
    description: 'Sensual cognac essence paired with oak absolute, cinnamon essence, and praline tonka.',
    isVipDrop: false,
    rank: 8,
  },
  {
    id: 'perfume-9',
    name: 'REPLICA By The Fireplace',
    brand: 'Maison Margiela',
    category: 'Perfumes',
    price: 14500,
    originalPrice: 17500,
    badgeType: 'BEST SELLER',
    image: 'https://images.unsplash.com/photo-1595425970377-c9703cf48b6d?auto=format&fit=crop&w=800&q=80',
    description: 'Comforting roasted chestnuts, burning wood accord, clove oil, and warm cozy vanilla.',
    isVipDrop: false,
    rank: 9,
  },
  {
    id: 'perfume-10',
    name: 'Delina Exclusif Parfum',
    brand: 'Parfums de Marly',
    category: 'Perfumes',
    price: 32000,
    originalPrice: 43000,
    badgeType: 'EXCLUSIVE',
    image: 'https://i.pinimg.com/736x/0c/e4/34/0ce434f4450518b35bf88be697fe73c8.jpg',
    description: 'Sensual Damascena Turkish rose essence, luminous lychee, amber, and mystical frankincense.',
    isVipDrop: true,
    rank: 10,
  },
  */
];

export const TrendingPerfumes = ({ onAddToCart, onBuyNow }) => {
  const { products, hasMore, totalCount, loading } = useStorefrontProducts({
    category: 'perfumes',
    maxDisplay: 10,
  });

  if (!loading && products.length === 0) return null;

  return (
    <section className="w-full bg-gradient-to-b from-[#FAF8F5] via-[#F6F4EE] to-[#FAF8F5] py-8 sm:py-12 border-none">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ProductSlider
          title="Trending in Perfumes"
          subtitle="Cold-pressed botanical extracts, rare Grasse flacons & timeless olfactory statements"
          products={products}
          hasMore={hasMore}
          totalCount={totalCount}
          showRank={true}
          showVipBadge={true}
          viewAllLink="/customer/categories?category=perfumes"
          viewAllText="Explore Perfumes"
          onAddToCart={onAddToCart}
          onBuyNow={onBuyNow}
        />
      </div>
    </section>
  );
};

export default TrendingPerfumes;
