import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { RunningText } from "@/components/RunningText";
import { ProductCard } from "@/components/ProductCard";
import { FeatureRow } from "@/components/FeatureRow";
import { PWAInstallPrompt } from "@/components/PWAInstallPrompt";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { Button } from "@/components/ui/button";
import { ArrowRight, ShoppingBag } from "lucide-react";
import { Link } from "react-router-dom";
import heroImg from "@/assets/hero-cosmic.jpg";
import { ProductSlider } from "@/components/ProductSlider";
import InfluencerSection from "@/components/InfluencerSection";
import InfluencerImageGrid from "@/components/InfluencerImageGrid";
import AboutUsSection from "@/components/AboutUsSection";
import { FeatureSection } from "@/components/FeatureSection";
import TShirtManufacturingProcess from "@/components/TShirtManufacturingProcess";
import RecentReviewsSection from "@/components/RecentReviewsSection";
import FAQSection from "@/components/FAQSection";
import BestSellerSection from "@/components/BestSellerSection";
// ✅ UPDATED FEATURE IMAGES
// HOODIES -> new image
import hoodiesFeatureImg from "@/assets/IMG_4100.jpg";
// LOWER -> previously denims image
import lowerFeatureImg from "@/assets/IMG_4099.jpg";
// CO-ORD
import coordFeatureImg from "@/assets/IMG_4098.jpg";

import { NewsTicker } from "@/components/NewsTicker";
import { useEffect, useMemo, useState, useRef } from "react";
import { api } from "@/lib/api";
import {  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";

// Types aligned with server payloads
type ProductRow = {
  _id?: string;
  id?: string;
  title?: string;
  name?: string;
  price?: number;
  category?: string;
  images?: string[];
  image_url?: string;
  slug?: string;
  createdAt?: string;
  reviews?: Array<{
    id: string;
    username: string;
    email: string;
    rating: number;
    text: string;
    status: string;
    createdAt: string;
  }>;
};

type CategoryRow = {
  _id?: string;
  id?: string;
  name?: string;
  imageUrl?: string;
  slug?: string;
  parent?: string | null;
  gender?: string;
};

type FeatureRowData = {
  key: string;
  title: string;
  link?: string;
  imageAlt?: string;
};

const API_BASE = import.meta.env.VITE_API_BASE_URL || "";
const HOME_DEBUG = !!import.meta.env.DEV;

function homeLog(...args: any[]) {
  if (!HOME_DEBUG) return;
  // eslint-disable-next-line no-console
  // Production: logs stripped by Terser
}

function homeWarn(...args: any[]) {
  if (!HOME_DEBUG) return;
  // eslint-disable-next-line no-console
  // Production: logs stripped by Terser
}

function homeError(...args: any[]) {
  if (!HOME_DEBUG) return;
  // eslint-disable-next-line no-console
  // Production: logs stripped by Terser
}

const resolveImage = (src?: string) => {
  const s = String(src || "");
  if (!s) return "/placeholder.svg";
  if (s.startsWith("http")) return s;

  const isLocalBase = (() => {
    try {
      return API_BASE.includes("localhost") || API_BASE.includes("127.0.0.1");
    } catch {
      return false;
    }
  })();

  const isHttpsPage = (() => {
    try {
      return location.protocol === "https:";
    } catch {
      return false;
    }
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

function slugify(input: string) {
  return String(input || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

const Index = () => {
  // Feature Rows state
  const [featureRows, setFeatureRows] = useState<FeatureRowData[]>([]);
  const [featureRowsLoading, setFeatureRowsLoading] = useState(true);

  /**
   * ✅ DEFAULT FEATURE ROWS (Final truth)
   * Homepage ke big titles ka base control yahi se hoga.
   */
  const defaultFeatureRows: FeatureRowData[] = [
    {
      key: "hoodies",
      title: "HOODIES",
      imageAlt: "Hoodies Collection",
    },
    {
      key: "lower",
      title: "BOTTOMS",
      imageAlt: "Lower Collection",
    },
    {
      key: "co-ord",
      title: "CO-ORD",
      imageAlt: "Co-ord Collection",
    },
  ];

  // Featured Products state
  const [featuredProducts, setFeaturedProducts] = useState<ProductRow[]>([]);
  const [featuredLoading, setFeaturedLoading] = useState(true);
  const [featuredError, setFeaturedError] = useState<string | null>(null);

  // New Arrivals state
  const [newArrivals, setNewArrivals] = useState<ProductRow[]>([]);
  const [newArrivalsLoading, setNewArrivalsLoading] = useState(true);
  const [newArrivalsError, setNewArrivalsError] = useState<string | null>(null);

  // Categories + mixed products state
  const [cats, setCats] = useState<CategoryRow[]>([]);
  const [catsLoading, setCatsLoading] = useState(true);
  const [catsError, setCatsError] = useState<string | null>(null);
  const [mixedProducts, setMixedProducts] = useState<ProductRow[]>([]);
  const [mixedLoading, setMixedLoading] = useState(true);
  const [mixedError, setMixedError] = useState<string | null>(null);
  const [categoryProducts, setCategoryProducts] = useState<
    Map<string, ProductRow>
  >(new Map());

  /**
   * ✅ Fetch Feature Rows from settings
   * - API title default ko blindly override nahi karega
   * - Title sirf tab override hoga jab key match ho
   */
  useEffect(() => {
    let ignore = false;

    (async () => {
      try {
        setFeatureRowsLoading(true);

        const { ok, json } = await api("/api/settings/home");
        if (!ok) throw new Error(json?.message || json?.error || "Failed");

        const rows = Array.isArray(json?.data?.featureRows)
          ? (json.data.featureRows as Partial<FeatureRowData>[])
          : [];

        if (ignore) return;

        const merged = defaultFeatureRows.map((def, idx) => {
          const byKey = rows.find((r) => r?.key && r.key === def.key);
          const fallback = rows[idx];
          const src = byKey || fallback || {};

          return {
            ...def,
            imageAlt: src.imageAlt ?? def.imageAlt,
            link: src.link ?? def.link,
            title:
              src.key && src.key === def.key && src.title
                ? String(src.title)
                : def.title,
          };
        });

        setFeatureRows(merged);
      } catch {
        if (!ignore) setFeatureRows(defaultFeatureRows);
      } finally {
        if (!ignore) setFeatureRowsLoading(false);
      }
    })();

    return () => {
      ignore = true;
    };
  }, []);

  // Single parallel fetch for all above-fold data
  useEffect(() => {
    let ignore = false;

    (async () => {
      try {
        // Set loading states
        setFeaturedLoading(true);
        setFeaturedError(null);
        setNewArrivalsLoading(true);
        setNewArrivalsError(null);
        setCatsLoading(true);
        setCatsError(null);
        setMixedLoading(true);
        setMixedError(null);

        // Parallel fetch all data
        const [settingsResult, featuredResult, arrivalsResult, categoriesResult] = await Promise.allSettled([
          api("/api/settings/home"),
          api("/api/products?featured=true&active=all"),
          api("/api/products?sort=createdAt:desc&limit=12&active=all"),
          api("/api/categories"),
        ]);

        if (ignore) return;

        // Process featured products
        if (featuredResult.status === "fulfilled") {
          const { ok, json } = featuredResult.value;
          if (ok && Array.isArray(json?.data)) {
            setFeaturedProducts(json.data as ProductRow[]);
          } else {
            setFeaturedError(json?.message || json?.error || "Failed to load");
          }
        } else {
          setFeaturedError("Failed to load featured products");
        }
        setFeaturedLoading(false);

        // Process new arrivals
        if (arrivalsResult.status === "fulfilled") {
          const { ok, json } = arrivalsResult.value;
          if (ok && Array.isArray(json?.data)) {
            let list = (json.data as ProductRow[]).sort((a, b) => {
              const da = new Date(a.createdAt || "").getTime();
              const db = new Date(b.createdAt || "").getTime();
              return db - da;
            });
            setNewArrivals(list.slice(0, 12));
          } else {
            setNewArrivalsError(json?.message || json?.error || "Failed to load");
          }
        } else {
          setNewArrivalsError("Failed to load new arrivals");
        }
        setNewArrivalsLoading(false);

        // Process categories
        if (categoriesResult.status === "fulfilled") {
          const { ok, json } = categoriesResult.value;
          if (ok && Array.isArray(json?.data)) {
            const list = json.data as CategoryRow[];
            const subcategories = list.filter(cat => {
              if (cat.parent !== null) {
                const categoryGender = cat.gender;
                if (Array.isArray(categoryGender)) {
                  return categoryGender.includes('male');
                } else {
                  return categoryGender === 'male';
                }
              }
              return false;
            });
            setCats(subcategories);

            const catIds = subcategories.map((cat) => cat.slug || cat.name || "");

            queueMicrotask(async () => {
              try {
                const productPromises = catIds.map((catId) =>
                  api(`/api/products?category=${encodeURIComponent(catId)}&limit=1&active=all`)
                );

                const results = await Promise.all(productPromises);
                if (ignore) return;

                const catMap = new Map<string, ProductRow>();
                results.forEach((res, index) => {
                  if (res.ok) {
                    const products = Array.isArray(res.json?.data)
                      ? (res.json.data as ProductRow[])
                      : [];
                    if (products.length > 0) {
                      catMap.set(catIds[index], products[0]);
                    }
                  }
                });

                setCategoryProducts(catMap);
              } catch (e: any) {
                if (!ignore) setCatsError(e?.message || "Failed to load");
              }
            });

            queueMicrotask(async () => {
              try {
                const preUrl = "/api/products?sort=createdAt:desc&limit=60&active=all";
                const pre = await api(preUrl);
                if (ignore) return;

                if (pre.ok && Array.isArray(pre.json?.data)) {
                  const productsAll = pre.json.data as ProductRow[];
                  const catNames = new Set<string>(catIds);
                  const filtered = productsAll.filter(
                    (p) => p.category && catNames.has(String(p.category))
                  );
                  const enriched = filtered.length ? filtered : productsAll;
                  const mixed = enriched
                    .filter(Boolean)
                    .sort(
                      (a, b) =>
                        new Date(b.createdAt || "").getTime() -
                        new Date(a.createdAt || "").getTime()
                    );
                  setMixedProducts(mixed);
                } else {
                  setMixedError(pre.json?.message || pre.json?.error || "Failed to load products");
                }
              } catch (e: any) {
                if (!ignore) setMixedError(e?.message || "Failed to load");
              }
            });
          } else {
            setCatsError(json?.message || json?.error || "Failed to load categories");
          }
        } else {
          setCatsError("Failed to load categories");
        }
        setCatsLoading(false);
        setMixedLoading(false);

      } catch (e: any) {
        homeError("[Index] Parallel fetch: error", e);
        if (!ignore) {
          setFeaturedError(e?.message || "Failed to load");
          setNewArrivalsError(e?.message || "Failed to load");
          setCatsError(e?.message || "Failed to load");
          setMixedError(e?.message || "Failed to load");
        }
      } finally {
        if (!ignore) {
          setFeaturedLoading(false);
          setNewArrivalsLoading(false);
          setCatsLoading(false);
          setMixedLoading(false);
        }
      }
    })();

    return () => {
      ignore = true;
    };
  }, []);


  // Handler to clear hover states on mobile after touch
  const clearHoverState = (e: React.TouchEvent<HTMLButtonElement> | React.MouseEvent<HTMLButtonElement>) => {
    if (!e?.currentTarget) return;
    
    const button = e.currentTarget;
    
    // Don't blur immediately - wait for click to complete
    setTimeout(() => {
      button.blur();
      requestAnimationFrame(() => {
        button.blur();
      });
    }, 100);
  };

  // Aggressive focus clearing for carousel buttons
  useEffect(() => {
    const handleButtonClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'BUTTON' && (
        target.className.includes('rounded-full') && 
        target.className.includes('h-10') && 
        target.className.includes('w-10')
      )) {
        // Immediate blur
        (target as HTMLElement).blur();
        
        // Prevent focus from returning
        setTimeout(() => {
          (target as HTMLElement).blur();
          (target as HTMLElement).setAttribute('tabindex', '-1');
        }, 5);
        
        // Restore tabindex after a short delay
        setTimeout(() => {
          (target as HTMLElement).removeAttribute('tabindex');
        }, 100);
      }
    };

    // Also handle touch events for mobile
    const handleTouchEnd = (e: TouchEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'BUTTON' && (
        target.className.includes('rounded-full') && 
        target.className.includes('h-10') && 
        target.className.includes('w-10')
      )) {
        // Immediate blur for touch
        (target as HTMLElement).blur();
        
        // Prevent focus from returning
        setTimeout(() => {
          (target as HTMLElement).blur();
          (target as HTMLElement).setAttribute('tabindex', '-1');
        }, 5);
        
        // Restore tabindex after a short delay
        setTimeout(() => {
          (target as HTMLElement).removeAttribute('tabindex');
        }, 100);
      }
    };

    document.addEventListener('click', handleButtonClick);
    document.addEventListener('touchend', handleTouchEnd);

    return () => {
      document.removeEventListener('click', handleButtonClick);
      document.removeEventListener('touchend', handleTouchEnd);
    };
  }, []);




  // Helpers to map product row to ProductCard props - memoized to prevent unnecessary recalculations
  const mapToCard = useMemo(() => (p: ProductRow) => {
    const id = String(p._id || p.id || "");
    const title = p.title || p.name || "";
    const rawImg =
      p.image_url ||
      (Array.isArray(p.images) ? p.images[0] : "") ||
      (p as any).image ||
      "/placeholder.svg";

    const img = resolveImage(rawImg);
    const originalPrice = Number(p.price || 0);
    const discountedPrice = Math.round(originalPrice * 0.8); // 20% discount for demonstration
    // Calculate rating from actual reviews
    let rating = "0.0";
    if (p.reviews && p.reviews.length > 0) {
      const totalRating = p.reviews.reduce((sum: number, review: any) => sum + review.rating, 0);
      rating = (totalRating / p.reviews.length).toFixed(1);
    }

    return {
      id,
      name: title,
      price: originalPrice,
      image: img,
      category: p.category || "",
      slug: p.slug || "",
      images: Array.isArray(p.images) ? p.images : [],
      discountedPrice: discountedPrice,
      rating: Number(rating),
    };
  }, [resolveImage]);

  const catSlugForProduct = (p: ProductRow) => {
    const cat = String(p.category || "");
    const found = cats.find((c) => c.slug === cat || c.name === cat);
    if (found?.slug) return found.slug;
    return slugify(cat);
  };

  const topCats = useMemo(() => cats.slice(0, 8), [cats]);

  /**
   * ✅ Helper: Feature Rows ke "View" button ke liye
   * - Pehle categories (cats) me se matching category dhoondta hai
   * - Agar mil jaye to `/collection/<slug>` pe le جاتا hai
   * - Warna `/shop?category=<fallbackTitle>` pe redirect
   */
  const getFeatureCategoryLink = (key: string, fallbackTitle: string) => {
    const k = key.toLowerCase();
    const fallback = fallbackTitle.toLowerCase();

    const match = cats.find((c) => {
      const name = (c.name || "").toLowerCase();

      if (k === "hoodies") {
        return name.includes("hood");
      }
      if (k === "lower") {
        return (
          name.includes("lower") ||
          name.includes("bottom") ||
          name.includes("bottoms") ||
          name.includes("denim")
        );
      }
      if (k === "co-ord" || k === "coord") {
        return name.includes("co-ord") || name.includes("coord");
      }

      // generic fallback – exact match on title text
      return name === fallback;
    });

    if (match) {
      const slug = match.slug || slugify(match.name || "");
      return `/collection/${slug}`;
    }

    // Fallback: old /shop?category= query approach
    return `/shop?category=${encodeURIComponent(fallbackTitle)}`;
  };

  // New arrivals marquee
  // ✅ Feature row titles + links ek jagah calculate kar liye
  const hoodiesTitle = featureRows[0]?.title || "HOODIES";
  const lowerTitle = featureRows[1]?.title || "BOTTOMS";
  const coordTitle = featureRows[2]?.title || "CO-ORD";

  const hoodiesLink = getFeatureCategoryLink("hoodies", hoodiesTitle);
  const lowerLink = getFeatureCategoryLink("lower", lowerTitle);
  const coordLink = getFeatureCategoryLink("co-ord", coordTitle);

  return (
    <div className="min-h-screen bg-white overflow-x-hidden sm:overflow-x-visible text-gray-800">
      <Navbar />
      <RunningText />

      {/* Ticker line – header ke niche */}

      {/* Product Slider Section */}
      <ProductSlider />
    

      {/* Featured Products */}
      <section className="bg-white md:px-8 py-6 sm:py-6 lg:py-8">
        {/* Header */}
        <div className="flex items-center mb-6 lg:mb-10 justify-center">
          <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-center">
            <span className="text-black">Collection</span>
          </h2>
        </div>

        {featuredLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="bg-white rounded-2xl overflow-hidden shadow-sm"
          >
            <div className="aspect-square bg-gray-200 animate-pulse" />
            <div className="p-4 space-y-3">
              <div className="h-4 bg-gray-200 rounded animate-pulse" />
              <div className="h-4 bg-gray-200 rounded w-2/3 animate-pulse" />
            </div>
          </div>
        ))}
          </div>
        ) : featuredError ? (
          <div className="text-center py-12 text-gray-500">
            {featuredError}
          </div>
        ) : (
          <div className="relative min-h-[300px]">
            <Carousel opts={{ align: "start", loop: true }} className="w-full">
              <CarouselContent className="-ml-1 md:-ml-2 mr-1 md:mr-2">
                {(featuredProducts.length
                  ? featuredProducts
                  : newArrivals
                ).map((product) => {
                  const card = mapToCard(product);
                  const to = `/product/${card.id}`;
                  return (
                    <CarouselItem
                      key={String(product._id || product.id)}
                      className="pl-2 basis-1/2 md:basis-1/3 lg:basis-1/4"
                    >
                      <ProductCard {...card} to={to} />
                    </CarouselItem>
                  );
                })}
              </CarouselContent>
              
              {/* Navigation Buttons - Desktop */}
              <div className="hidden sm:flex gap-2 absolute -top-[72px] right-0">
                <CarouselPrevious 
                  className="static translate-y-0 h-10 w-10 rounded-full border-2 border-gray-300 bg-white hover:border-[#ba8c5c] hover:bg-white hover:shadow-xl transition-all duration-200 shadow-md focus:outline-none focus:ring-0 active:scale-90 active:bg-gray-100 active:border-[#ba8c5c]" 
                  onMouseDown={(e) => setTimeout(() => e.currentTarget.blur(), 150)}
                />
                <CarouselNext 
                  className="static translate-y-0 h-10 w-10 rounded-full border-2 border-gray-300 bg-white hover:border-[#ba8c5c] hover:bg-white hover:shadow-xl transition-all duration-200 shadow-md focus:outline-none focus:ring-0 active:scale-90 active:bg-gray-100 active:border-[#ba8c5c]" 
                  onMouseDown={(e) => setTimeout(() => e.currentTarget.blur(), 150)}
                />
              </div>
              
              {/* Navigation Buttons - Mobile */}
              <div className="flex sm:hidden justify-center gap-2 mt-6">
                <CarouselPrevious 
                  className="static translate-y-0 h-10 w-10 rounded-full border-2 border-gray-300 bg-white hover:border-[#ba8c5c] hover:bg-white hover:shadow-xl transition-all duration-200 shadow-md focus:outline-none focus:ring-0 active:scale-90 active:bg-gray-100 active:border-[#ba8c5c]" 
                  onTouchEnd={(e) => setTimeout(() => e.currentTarget.blur(), 150)}
                />
                <CarouselNext 
                  className="static translate-y-0 h-10 w-10 rounded-full border-2 border-gray-300 bg-white hover:border-[#ba8c5c] hover:bg-white hover:shadow-xl transition-all duration-200 shadow-md focus:outline-none focus:ring-0 active:scale-90 active:bg-gray-100 active:border-[#ba8c5c]" 
                  onTouchEnd={(e) => setTimeout(() => e.currentTarget.blur(), 150)}
                />
              </div>
            </Carousel>
          </div>
        )}
      </section>

      {/* Categories grid with product showcase */}
        <section className="mx-auto py-0 sm:py-6 lg:py-2">
        <div className="text-center mb-6 lg:mb-10">
          <h2 className="text-2xl md:text-5xl lg:text-6xl font-extrabold tracking-tight mb-4 text-foreground">
            Shop By Categories
          </h2>
        </div>

        {catsLoading ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 sm:gap-6 mb-8 sm:mb-12 mt-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="aspect-square rounded-full bg-muted/40 animate-pulse border-4 border-black"
              />
            ))}
          </div>
        ) : catsError ? (
          <div className="text-center text-sm text-muted-foreground mb-12">
            {catsError}
          </div>
        ) : (
          <div className="flex justify-center items-center gap-4 sm:gap-6 md:gap-8 lg:gap-10 mt-6 mb-8 sm:mb-12">
            {topCats.slice(0, 2).map((c) => {
              const catId = c.slug || c.name || "";
              const prod = categoryProducts.get(catId);
              const to = `/collection/${c.slug || slugify(c.name || "")}`;

              return (
                <Link
                  key={String(c._id || c.id || c.slug || c.name)}
                  to={to}
                  className="flex flex-col items-center justify-center space-y-2 sm:space-y-3 group"
                >
                  <div className="w-24 h-24 sm:w-20 sm:h-20 md:w-24 md:h-24 lg:w-28 lg:h-28 rounded-full bg-white flex items-center justify-center shadow-md transition-all duration-300 hover:scale-105 group-hover:shadow-lg overflow-hidden">
                    <img
                      src={resolveImage(c.imageUrl || "/placeholder.svg")}
                      alt={c.name}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  </div>
                  <span className="text-xs sm:text-sm md:text-base lg:text-lg font-medium text-center text-gray-800 group-hover:text-black transition-colors">
                    {c.name}
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </section>

   {/* Banner Section */}
  {/* Banner Section */}

      

      {/* New Arrivals */}
      <section className="md:px-8 -mt-1 py-0 sm:py-1 lg:py-1 bg-white rounded-xl shadow-sm">
        <div className="text-center mb-6 lg:mb-10">
          <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight mb-4 text-foreground">
            New Arrivals
          </h2>
         
        </div>

        {newArrivalsLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 animate-pulse">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="aspect-square rounded-lg bg-gray-200"
              />
            ))}
          </div>
        ) : newArrivalsError ? (
          <div className="text-center py-12 text-destructive-foreground">
            {newArrivalsError}
          </div>
        ) : (
          <div className="relative min-h-[350px]">
            <Carousel opts={{ align: "start", loop: true }} className="w-full">
              <CarouselContent className="-ml-1 md:-ml-2 mr-1 md:mr-2">
                {newArrivals.map((product) => {
                  const card = mapToCard(product);
                  const to = `/product/${card.id}`;
                  return (
                    <CarouselItem
                      key={String(product._id || product.id)}
                      className="pl-2 basis-1/2 md:basis-1/3 lg:basis-1/4"
                    >
                      <ProductCard {...card} to={to} />
                    </CarouselItem>
                  );
                })}
              </CarouselContent>
              
              {/* Navigation Buttons - Desktop */}
              <div className="hidden sm:flex gap-2 absolute -top-[72px] right-0">
                <CarouselPrevious 
                  className="static translate-y-0 h-10 w-10 rounded-full border-2 border-gray-300 bg-white hover:border-[#ba8c5c] hover:bg-white hover:shadow-xl transition-all duration-200 shadow-md focus:outline-none focus:ring-0 active:scale-90 active:bg-gray-100 active:border-[#ba8c5c]" 
                  onMouseDown={(e) => setTimeout(() => e.currentTarget.blur(), 150)}
                />
                <CarouselNext 
                  className="static translate-y-0 h-10 w-10 rounded-full border-2 border-gray-300 bg-white hover:border-[#ba8c5c] hover:bg-white hover:shadow-xl transition-all duration-200 shadow-md focus:outline-none focus:ring-0 active:scale-90 active:bg-gray-100 active:border-[#ba8c5c]" 
                  onMouseDown={(e) => setTimeout(() => e.currentTarget.blur(), 150)}
                />
              </div>
              
              {/* Navigation Buttons - Mobile */}
              <div className="flex sm:hidden justify-center gap-2 mt-6">
                <CarouselPrevious 
                  className="static translate-y-0 h-10 w-10 rounded-full border-2 border-gray-300 bg-white hover:border-[#ba8c5c] hover:bg-white hover:shadow-xl transition-all duration-200 shadow-md focus:outline-none focus:ring-0 active:scale-90 active:bg-gray-100 active:border-[#ba8c5c]" 
                  onTouchEnd={(e) => setTimeout(() => e.currentTarget.blur(), 150)}
                />
                <CarouselNext 
                  className="static translate-y-0 h-10 w-10 rounded-full border-2 border-gray-300 bg-white hover:border-[#ba8c5c] hover:bg-white hover:shadow-xl transition-all duration-200 shadow-md focus:outline-none focus:ring-0 active:scale-90 active:bg-gray-100 active:border-[#ba8c5c]" 
                  onTouchEnd={(e) => setTimeout(() => e.currentTarget.blur(), 150)}
                />
              </div>
            </Carousel>
            
            <div className="text-center mt-6 md:mt-6">
              <Link
                to="/shop/new-arrivals"
                className="inline-flex items-center text-sm font-medium text-primary hover:text-gray-900 transition-colors group"
              > 
              <ShoppingBag className="h-4 w-4" />
                View All Products
                {/* <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" /> */}
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* Best Seller Section */}
      <BestSellerSection />

  
      {/* From these categories */}
      <InfluencerSection />
      <InfluencerImageGrid />
        <TShirtManufacturingProcess />
      <AboutUsSection />
      
      <FeatureSection />

      {/* <RecentReviewsSection /> */}

      <Footer />
      <PWAInstallPrompt />
      <WhatsAppButton phoneNumber="+91 7355818140" />
    </div>
  );
};

export default Index;
