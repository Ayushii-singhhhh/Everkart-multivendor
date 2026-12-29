// src/pages/influencer/MediaGallery.jsx
import React from 'react';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { Video, Film, Eye } from 'lucide-react';

const MEDIA_ASSETS = [
  {
    id: 'MED-1',
    title: 'Tourbillon 360° Macro Focus Reel',
    views: '142K',
    engagement: '8.4%',
    approvedByBrand: true,
  },
  {
    id: 'MED-2',
    title: 'Solstice White Truffle Cellular Unboxing',
    views: '98K',
    engagement: '7.1%',
    approvedByBrand: true,
  },
];

export const MediaGallery = () => {
  return (
    <div className="max-w-7xl mx-auto space-y-6 sm:space-y-8 select-none font-sans">
      <div className="flex items-center justify-between pb-2 border-b border-stone-200/80">
        <div>
          <h1 className="text-2xl sm:text-3xl font-sans font-bold text-slate-900 tracking-tight">360° Media Vault</h1>
          <p className="text-sm font-sans text-slate-500 font-normal mt-1">
            Approved interactive media assets and macro high-definition unboxings
          </p>
        </div>
        <Button variant="gold" size="sm">
          + Upload 360° Asset
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {MEDIA_ASSETS.map((asset) => (
          <Card key={asset.id} className="space-y-4">
            <div className="aspect-video bg-surface rounded flex items-center justify-center border border-dashed border-black/15 text-text-secondary">
              <div className="text-center">
                <Film className="w-8 h-8 text-prime-gold mx-auto mb-1" />
                <span className="text-xs font-mono">360° Interactive Feed</span>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <Badge variant="success">Brand Approved</Badge>
                <div className="flex items-center gap-1 text-xs text-text-secondary">
                  <Eye className="w-3.5 h-3.5" />
                  <span>{asset.views} views</span>
                </div>
              </div>
              <h4 className="font-sans font-bold text-slate-900 mt-2">{asset.title}</h4>
              <p className="text-xs text-text-secondary mt-0.5">Engagement Rate: {asset.engagement}</p>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default MediaGallery;

