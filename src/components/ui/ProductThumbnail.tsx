import { useState } from 'react';
import { Box, Cog, Layers, Package, Wrench } from 'lucide-react';
import { ProductCategory } from '../../types/inventory';

interface ProductThumbnailProps {
  imageUrl?: string;
  name: string;
  category: ProductCategory;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASS = {
  sm: 'w-9 h-9 rounded-md',
  md: 'w-12 h-12 rounded-md',
  lg: 'w-20 h-20 rounded-lg',
};

const ICON_SIZE = {
  sm: 'w-4 h-4',
  md: 'w-5 h-5',
  lg: 'w-7 h-7',
};

export function ProductThumbnail({
  imageUrl,
  name,
  category,
  size = 'sm',
}: ProductThumbnailProps) {
  const [imgError, setImgError] = useState(false);

  if (imageUrl && !imgError) {
    return (
      <div
        className={`${SIZE_CLASS[size]} overflow-hidden bg-slate-100 border border-slate-200 shrink-0`}
      >
        <img
          src={imageUrl}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  const CategoryIcon =
    category === 'Raw Materials'
      ? Layers
      : category === 'Components'
      ? Cog
      : category === 'Finished Goods'
      ? Box
      : category === 'Packaging'
      ? Package
      : Wrench;

  return (
    <div
      className={`${SIZE_CLASS[size]} bg-slate-100 border border-slate-200/90 flex items-center justify-center text-slate-500 shrink-0`}
      aria-label={name}
    >
      <CategoryIcon className={ICON_SIZE[size]} />
    </div>
  );
}
