// src/components/ProductCard.tsx
// FIX: Replaced OptimizedImage with native <img>.
// OptimizedImage set opacity:0 until JS loaded — Lighthouse saw blank cards = LCP 43s.
// Native <img> with loading="lazy" + explicit width/height is correct here.
// Cloudinary still handles the actual image optimization via cloudinary.productCard().

import { Link, useNavigate } from "react-router-dom";
import { Heart } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/contexts/CartContext";
import { useWishlist } from "@/hooks/useWishlist";
import { toast } from "sonner";
import { cloudinary } from "@/lib/cloudinary";

interface ProductCardProps {
  id: string;
  name: string;
  price: number;
  originalPrice?: number;
  discountedPrice?: number;
  discountPercentage?: number;
  discountAmount?: number;
  image: string;
  category: string;
  to?: string;
  slug?: string;
  images?: string[];
  rating?: number;
  isBestSeller?: boolean;
}

export const ProductCard = ({
  id,
  name,
  price,
  originalPrice,
  image,
  category,
  to,
  slug,
  images,
  rating,
  isBestSeller,
}: ProductCardProps) => {
  const { user } = useAuth();
  const { addToCart } = (() => {
    try { return useCart(); }
    catch { return { addToCart: () => {} } as any; }
  })();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const navigate = useNavigate();

  const primaryImage = images && images.length > 0 ? images[0] : image;

  const handleAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    const item = { id, title: name, price, image: primaryImage };
    if (!user) {
      try { localStorage.setItem("uni_add_intent", JSON.stringify({ item, qty: 1 })); } catch {}
      navigate("/auth");
      return;
    }
    addToCart(item, 1);
    toast.success("Added to cart");
  };

  // Cloudinary optimization (no-op for non-Cloudinary URLs)
  const src = cloudinary.productCard(primaryImage || image);

  const linkTo = to || (slug && String(slug).trim() ? `/products/${slug}` : `/products/${id}`);

  const handleWishlistClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(id);
  };

  const wishlisted = isInWishlist(id);

  return (
    <div className="group w-full bg-white">
      <Link to={linkTo} className="block">

        {/* Image container */}
        <div className="relative w-full aspect-[4/6] md:aspect-[3/4] overflow-hidden rounded-xl bg-gray-100">
          {/* 
            Native <img> — NOT OptimizedImage.
            - loading="lazy" defers off-screen images
            - explicit width/height prevents CLS
            - Browser handles rendering immediately (no JS opacity trick)
            - Cloudinary URL already serves WebP + compressed
          */}
          <img
            src={src}
            alt={name}
            width={400}
            height={600}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />

          {/* Wishlist Button */}
          <button
            onClick={handleWishlistClick}
            className="absolute top-1 -right-1 z-20 w-9 h-9 flex items-center justify-center rounded-full transition-all duration-200 hover:scale-110 active:scale-95"
            aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
          >
            <Heart
              className="h-5 w-5 transition-all drop-shadow-md"
              fill={wishlisted ? "#ffffff" : "none"}
              color="#ffffff"
              strokeWidth={2.5}
            />
          </button>

          {/* Best Seller Badge */}
          {isBestSeller && (
            <div className="absolute top-3 left-3 z-10 bg-black text-white text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full">
              Best Seller
            </div>
          )}
        </div>

        {/* Info */}
        <div className="pt-2.5 pb-2 md:pt-1.5 md:pb-1">
          <h3 className="text-sm font-medium text-gray-900 truncate leading-snug mb-1 md:text-xs md:mb-0.5">
            {name}
          </h3>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 md:gap-1.5">
              <span className="text-sm font-semibold text-gray-900 md:text-xs">
                ₹{price.toLocaleString("en-IN")}
              </span>
              {originalPrice && originalPrice > price && (
                <>
                  <span className="text-xs text-gray-400 line-through md:text-[10px]">
                    ₹{originalPrice.toLocaleString("en-IN")}
                  </span>
                  <span className="text-xs font-medium text-green-600 md:text-[10px]">
                    {Math.round(((originalPrice - price) / originalPrice) * 100)}% off
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

      </Link>
    </div>
  );
};