"use client"

import React from "react"
import MorphGallery from "@/components/ui/morph-gallery"

const ITEMS = [
  {
    src: "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=1200&q=80",
    thumb: "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=200&q=80",
    alt: "Haute Joaillerie Gold & Diamonds",
  },
  {
    src: "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=1200&q=80",
    thumb: "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=200&q=80",
    alt: "Tom Ford Luxury Fragrance Flacon",
  },
  {
    src: "https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=1200&q=80",
    thumb: "https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=200&q=80",
    alt: "Swiss Haute Horology Chronograph",
  },
  {
    src: "https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=1200&q=80",
    thumb: "https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=200&q=80",
    alt: "Couture Handcrafted Designer Bag",
  },
  {
    src: "https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=1200&q=80",
    thumb: "https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=200&q=80",
    alt: "Soleste Diamond & Sapphire Halo Ring",
  },
]

export default function MorphGalleryDemo() {
  return (
    <div className="relative w-full rounded-2xl overflow-hidden shadow-2xl">
      <MorphGallery
        items={ITEMS}
        autoplay={4500}
        height="560px"
        orientation="vertical"
      />
    </div>
  )
}

