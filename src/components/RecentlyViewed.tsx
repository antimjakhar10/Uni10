import React, { useState, useEffect } from 'react';
import { Link } from "react-router-dom";
import { Heart, History } from "lucide-react";
import { api } from "@/lib/api";
import { useWishlist } from "@/hooks/useWishlist";
import { useRecentlyViewed } from "@/hooks/useRecentlyViewed";

interface RecentProduct {
  _id?: string;
  id?: string;
  title?: string;
  name?: string;
  price?: number;
  image_url?: string;
  images?: string[];
  category?: string;
  stock?: number;
  slug?: string;
  discount?: { type: "flat" | "percentage"; value: number };
  isBestSeller?: boolean;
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
    }
    return s.startsWith("/") ? `/api${s}` : `/api/${s}`;
  }
  return s;
};

const calcFinalPrice = (price: number, discount?: { type: "flat" | "percentage"; value: number }) => {
  if (!discount || discount.value === 0) return price;
  if (discount.type === "percentage") return price - (price * discount.value) / 100;
  return price - discount.value;
};

export const RecentlyViewed = ({ excludeProductId }: { excludeProductId: string }) => {
  const { getList } = useRecentlyViewed();
  const [products, setProducts] = useState<RecentProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const { isInWishlist, toggleWishlist } = useWishlist();

  useEffect(() => {
    const loadRecent = async () => {
      const list = getList().filter((item) => String(item.id) !== String(excludeProductId));
      if (list.length === 0) { setProducts([]); setLoading(false); return; }
      try {
        setLoading(true);
        const results = await Promise.all(
          list.map(async (item) => {
            const idOrSlug = item.slug || item.id;
            const { ok, json } = await api(`/api/products/${idOrSlug}?_t=${Date.now()}`);
            if (ok && json?.data) return json.data as RecentProduct;
            return null;
          })
        );
        setProducts(results.filter((p): p is RecentProduct => p != null && !!(p._id || p.id)));
      } catch (e) {
        console.error("Failed to load recently viewed:", e);
        setProducts([]);
      } finally {
        setLoading(false);
      }
    };
    if (excludeProductId) loadRecent();
  }, [excludeProductId, getList]);

  const listToShow = getList().filter((item) => String(item.id) !== String(excludeProductId));
  if (listToShow.length === 0) return null;

  if (loading) {
    return (
      <div className="mt-12 pt-8 border-t border-border">
        <h2 className="text-xl font-bold tracking-tighter mb-6 flex items-center gap-2">
          <History className="h-5 w-5 text-muted-foreground" />
          Recently Viewed
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 sm:gap-3">
          {Array(4).fill(null).map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="aspect-[4/6] bg-muted rounded-xl mb-2" />
              <div className="h-3 bg-muted rounded mb-1" />
              <div className="h-3 w-2/3 bg-muted rounded" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (products.length === 0) return null;

  return (
    <div className="mt-12 pt-8 border-t border-border">
      <h2 className="text-xl font-bold tracking-tighter mb-6 flex items-center gap-2">
        <History className="h-5 w-5 text-muted-foreground" />
        Recently Viewed
      </h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 sm:gap-3">
        {products.map((product) => {
          const id = String(product._id || product.id || '');
          const slug = product.slug || "";
          const title = product.title || product.name || "Product";
          const price = Number(product.price || 0);
          const finalPrice = Math.round(calcFinalPrice(price, product.discount));
          const image = resolveImage(product.image_url || product.images?.[0]);
          const productLink = slug ? `/products/${slug}` : `/products/${id}`;
          const wishlisted = isInWishlist(id);

          const src = (() => {
            if (image && image.includes("cloudinary")) {
              if (image.includes("/w_") || image.includes("/h_") || image.includes("/c_")) return image;
              return image.replace("/upload/", "/upload/w_800,h_900,c_fill,q_auto,f_auto/");
            }
            return image;
          })();

          const handleWishlistClick = (e: React.MouseEvent) => {
            e.preventDefault();
            e.stopPropagation();
            toggleWishlist(id);
          };

          return (
            <div key={id} className="group w-full bg-white  px-1 sm:px-1 md:px-1 ">
              <Link to={productLink} className="block">

                {/* Image — same as ProductCard */}
                <div className="relative w-full aspect-[4/6] overflow-hidden rounded-xl bg-gray-100">
                  <img
                    src={src}
                    alt={title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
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
                  {product.isBestSeller && (
                    <div className="absolute top-3 left-3 z-10 bg-black text-white text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full">
                      Best Seller
                    </div>
                  )}
                </div>

                {/* Info below image — same as ProductCard */}
                <div className="pt-2.5 pb-2">
                  <h3 className="text-sm font-medium text-gray-900 truncate leading-snug mb-1">
                    {title}
                  </h3>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-gray-900">
                      ₹{finalPrice.toLocaleString("en-IN")}
                    </span>
                    {product.discount && product.discount.value > 0 && (
                      <>
                        <span className="text-xs text-gray-400 line-through">
                          ₹{price.toLocaleString("en-IN")}
                        </span>
                        <span className="text-xs font-medium text-green-600">
                          {product.discount.type === 'percentage'
                            ? `${product.discount.value}% off`
                            : `₹${product.discount.value} off`}
                        </span>
                      </>
                    )}
                  </div>
                </div>

              </Link>
            </div>
          );
        })}
      </div>
    </div>
  );
};