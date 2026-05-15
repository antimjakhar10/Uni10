import React, { useState, useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, Heart, Share2 } from 'lucide-react';
import { cn } from '@/lib/utils';

const galleryStyles = `
  .gallery-icon-btn,
  .gallery-nav-btn {
    background-color: transparent !important;
    background: transparent !important;
    -webkit-tap-highlight-color: transparent;
    -webkit-touch-callout: none;
    -webkit-user-select: none;
    user-select: none;
  }
  .gallery-icon-btn:hover,
  .gallery-nav-btn:hover {
    background-color: transparent !important;
    background: transparent !important;
  }
  .gallery-icon-btn:active,
  .gallery-nav-btn:active {
    background-color: transparent !important;
    background: transparent !important;
    -webkit-transform: scale(0.95);
    transform: scale(0.95);
  }
  .gallery-icon-btn:focus,
  .gallery-nav-btn:focus {
    background-color: transparent !important;
    background: transparent !important;
    outline: none !important;
  }
  @media (max-width: 768px) {
    body .gallery-icon-btn,
    body .gallery-nav-btn {
      background-color: transparent !important;
      background: transparent !important;
      background-image: none !important;
      box-shadow: none !important;
      -webkit-tap-highlight-color: transparent;
      -webkit-touch-callout: none;
      -webkit-appearance: none;
      appearance: none;
    }
    body .gallery-nav-btn {
      touch-action: manipulation;
    }
  }
`;

interface ProductImageGalleryProps {
  images?: string[];
  productTitle?: string;
  selectedColor?: string;
  colorImages?: Record<string, string[]>;
  colorVariants?: Array<{
    colorName: string;
    colorCode?: string;
    images: string[];
    primaryImageIndex?: number;
  }>;
  productId?: string;
  showWishlistButton?: boolean;
  showShareButton?: boolean;
  onWishlistClick?: () => void;
  onShareClick?: () => void;
  isInWishlist?: boolean;
}

const API_BASE = import.meta.env.VITE_API_BASE_URL || "";
const resolveImage = (src?: string) => {
  const s = String(src || "");
  if (!s) return "/placeholder.svg";
  if (s.startsWith("http")) return s;
  const isLocalBase = (() => {
    try { return API_BASE.includes("localhost") || API_BASE.includes("127.0.0.1"); }
    catch { return false; }
  })();
  const isHttpsPage = (() => {
    try { return location.protocol === "https:"; }
    catch { return false; }
  })();
  if (s.startsWith("/uploads") || s.startsWith("uploads")) {
    if (API_BASE && !(isLocalBase && isHttpsPage)) {
      const base = API_BASE.endsWith("/") ? API_BASE.slice(0, -1) : API_BASE;
      return s.startsWith("/") ? `${base}${s}` : `${base}/${s}`;
    } else {
      return s.startsWith("/") ? `/api${s}` : `/api/${s}`;
    }
  }
  return s;
};

export const ProductImageGallery: React.FC<ProductImageGalleryProps> = ({
  images = [],
  productTitle = 'Product',
  selectedColor,
  colorImages,
  colorVariants,
  productId,
  showWishlistButton = false,
  showShareButton = false,
  onWishlistClick,
  onShareClick,
  isInWishlist = false,
}) => {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [thumbnailIndex, setThumbnailIndex] = useState(0);
  const [isMobile, setIsMobile] = useState(false);
  const [thumbScrollPos, setThumbScrollPos] = useState(0);
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);
  const minSwipeDistance = 50;

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const getImagesForSelectedColor = (): string[] => {
    if (selectedColor) {
      if (colorVariants && Array.isArray(colorVariants)) {
        const variant = colorVariants.find(cv => cv.colorName === selectedColor);
        if (variant && Array.isArray(variant.images) && variant.images.length > 0) {
          return variant.images;
        }
      }
      if (colorImages && typeof colorImages === 'object' && colorImages[selectedColor]?.length > 0) {
        const primaryColorImage = colorImages[selectedColor][0];
        const filteredGeneralImages = images.filter(img => img !== primaryColorImage);
        return [primaryColorImage, ...filteredGeneralImages];
      }
    }
    return images;
  };

  const getPrimaryImageIndex = (): number => {
    if (!selectedColor || !colorVariants) return 0;
    const variant = colorVariants.find(cv => cv.colorName === selectedColor);
    return variant?.primaryImageIndex ?? 0;
  };

  const getThumbnailImages = (): string[] => {
    // Always show general product images in thumbnails, not color-specific images
    return images;
  };

  const imagesToUse = getImagesForSelectedColor();
  const primaryIndex = getPrimaryImageIndex();
  const generalThumbnailImages = getThumbnailImages();

  useEffect(() => {
    setSelectedIndex(primaryIndex);
    setThumbnailIndex(0);
  }, [selectedColor, primaryIndex]);

  // Sync thumbnailIndex with selectedIndex when no color is selected
  useEffect(() => {
    if (!selectedColor) {
      setThumbnailIndex(selectedIndex);
    }
  }, [selectedIndex, selectedColor]);

  const validImages = imagesToUse
    .filter((img) => img && String(img).length > 0)
    .map(resolveImage);

  const validThumbnailImages = generalThumbnailImages
    .filter((img) => img && String(img).length > 0)
    .map(resolveImage);

  if (validThumbnailImages.length === 0 || validImages.length === 0) {
    return (
      <div className="w-full bg-white flex items-center justify-center" style={{ aspectRatio: '4/5' }}>
        <div className="text-center">
          <img src="/placeholder.svg" alt={productTitle} className="w-32 h-32 object-contain mx-auto opacity-50" />
          <p className="text-muted-foreground text-sm mt-2">No image available</p>
        </div>
      </div>
    );
  }

  const mainImage = validImages[selectedIndex];
  const hasMultiple = validThumbnailImages.length > 1;
  const thumbnailImages = validThumbnailImages.filter((_, idx) => idx !== thumbnailIndex);

  const handlePrevThumbnail = () => {
    if (thumbScrollPos > 0) setThumbScrollPos(Math.max(0, thumbScrollPos - 100));
  };

  const handleNextThumbnail = () => {
    const maxScroll = Math.max(0, validThumbnailImages.length * 100 - 400);
    if (thumbScrollPos < maxScroll) setThumbScrollPos(Math.min(maxScroll, thumbScrollPos + 100));
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      setTouchEnd(null);
      setTouchStart(e.targetTouches[0].clientX);
    }
  };

  const handleTouchEnd = () => {
    if (!touchStart || !touchEnd) return;
    const distance = touchStart - touchEnd;
    if (distance > minSwipeDistance && validImages.length > 1) setSelectedIndex((i) => (i + 1) % validImages.length);
    if (distance < -minSwipeDistance && validImages.length > 1) setSelectedIndex((i) => (i - 1 + validImages.length) % validImages.length);
    setTouchStart(null);
    setTouchEnd(null);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchStart) setTouchEnd(e.targetTouches[0].clientX);
  };

  return (
    <>
      <style>{galleryStyles}</style>
      <div className="w-full space-y-3 " data-gallery="true">

        {/* Main Image: full-width, rounded, tall ratio */}
        <div
          className="relative w-full overflow-hidden group cursor-zoom-in rounded-lg"
          style={{ aspectRatio: '4/5', touchAction: 'pan-y' }}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          <img
            src={mainImage}
            alt={productTitle}
            className="w-full h-full object-cover transition-transform duration-300 ease-in-out group-hover:scale-105"
          />

          {/* Wishlist + Share overlay buttons */}
          <div className="absolute top-3 right-3 flex flex-col items-center gap-3 z-10">
            {showWishlistButton && (
              <button
                onClick={(e) => { e.preventDefault(); e.stopPropagation(); onWishlistClick?.(); }}
                className="gallery-icon-btn p-1.5"
                aria-label="Add to wishlist"
              >
                <Heart
                  className="h-6 w-6 drop-shadow-lg transition-all"
                  fill={isInWishlist ? '#ffffff' : 'none'}
                  color="#ffffff"
                  strokeWidth={2}
                />
              </button>
            )}

            <span className="text-white text-xs font-semibold drop-shadow-md">4.8k</span>

            {showShareButton && (
              <button
                onClick={(e) => { e.preventDefault(); e.stopPropagation(); onShareClick?.(); }}
                className="gallery-icon-btn p-1.5"
                aria-label="Share product"
              >
                <Share2 className="h-5 w-5 text-white drop-shadow-md" />
              </button>
            )}
          </div>

          {/* Image counter pill */}
          {hasMultiple && (
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 text-xs px-3 py-1 rounded-full bg-black/50 text-white font-medium">
              {thumbnailIndex + 1} / {validThumbnailImages.length}
            </div>
          )}
        </div>

        {/* ── Thumbnails ── */}
        {hasMultiple && (
          <div>
            {isMobile ? (
              /* Mobile: horizontal scroll row */
              <div className="flex gap-2 overflow-x-auto pb-1 px-4 sm:px-6">
                {validThumbnailImages.map((img, idx) => (
                  <button
                    key={img}
                    onClick={() => {
                      setThumbnailIndex(idx);
                      if (!selectedColor) setSelectedIndex(idx);
                    }}
                    className={cn(
                      'flex-shrink-0 w-16 h-16 overflow-hidden border-2 transition-all',
                      thumbnailIndex === idx
                        ? 'border-gray-900'
                        : 'border-gray-200 hover:border-gray-400'
                    )}
                  >
                    <img src={img} alt={`Thumb ${idx + 1}`} className="w-full h-full object-cover" loading="lazy" />
                  </button>
                ))}
              </div>
            ) : (
              /* Desktop: scrollable row with arrows */
              <div className="relative flex items-center gap-2 px-10">
                <button
                  onClick={handlePrevThumbnail}
                  className={cn(
                    "absolute left-0 top-1/2 -translate-y-1/2 p-2 rounded-full border border-border transition-all z-10",
                    thumbScrollPos > 0 ? "opacity-100" : "opacity-0 pointer-events-none"
                  )}
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                <div className="flex-1 overflow-hidden">
                  <div
                    className="flex gap-2 transition-transform duration-200"
                    style={{ transform: `translateX(-${thumbScrollPos}px)` }}
                  >
                    {validThumbnailImages.map((img, idx) => (
                      <button
                        key={img}
                        onClick={() => {
                          setThumbnailIndex(idx);
                          if (!selectedColor) setSelectedIndex(idx);
                        }}
                        className={cn(
                          'flex-shrink-0 w-20 h-20 overflow-hidden border-2 transition-all',
                          thumbnailIndex === idx
                            ? 'border-gray-900 shadow-md'
                            : 'border-gray-200 hover:border-gray-400'
                        )}
                      >
                        <img src={img} alt={`Thumb ${idx + 1}`} className="w-full h-full object-cover" loading="lazy" />
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  onClick={handleNextThumbnail}
                  className={cn(
                    "absolute right-0 top-1/2 -translate-y-1/2 p-2 rounded-full border border-border transition-all z-10",
                    thumbScrollPos < Math.max(0, validThumbnailImages.length * 88 - 400) ? "opacity-100" : "opacity-0 pointer-events-none"
                  )}
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        )}

      </div>
    </>
  );
};