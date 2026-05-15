import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipProvider,
  TooltipTrigger,
  TooltipContent,
} from "@/components/ui/tooltip";
import { useParams, Link, useNavigate } from "react-router-dom";
import {
  ShoppingCart,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Ruler,
  ArrowRight,
  Banknote,
  Truck,
  RefreshCcw,
} from "lucide-react";
import {
  useEffect,
  useMemo,
  useState,
  useCallback,
  useRef,
} from "react";
import { useToast } from "@/hooks/use-toast";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/contexts/AuthContext";
import { api } from "@/lib/api";
import { cn, escapeHtml } from "@/lib/utils";
import { SizeChartModal } from "@/components/SizeChartModal";
import { SizeChartTableModal } from "@/components/SizeChartTableModal";
import { ReviewModal } from "@/components/ReviewModal";
import ReviewsList from "@/components/ReviewsList";
import { SimpleCoupon } from "@/components/SimpleCoupon";
import { ProductImageGallery } from "@/components/ProductImageGallery";
import { RelatedProducts } from "@/components/RelatedProducts";
import { RecentlyViewed } from "@/components/RecentlyViewed";
import { ShareButton } from "@/components/ShareButton";
import { useCouponRefresh } from "@/hooks/useCouponRefresh";
import { useRecentlyViewed } from "@/hooks/useRecentlyViewed";
import { useWishlist } from "@/hooks/useWishlist";
import { Heart } from "lucide-react";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "";
const resolveImage = (src?: string) => {
  const s = String(src || "");
  if (!s) return "/placeholder.svg";
  if (s.startsWith("http")) return s;
  const isLocalBase = (() => {
    try {
      return API_BASE.includes("localhost") || API_BASE.includes("127.0.0.1");
    } catch { return false; }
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

type P = {
  _id?: string;
  id?: string;
  name: string;
  title?: string;
  price: number;
  category: string;
  image: string;
  images?: string[];
  image_url?: string;
  description?: string;
  paragraph1?: string;
  paragraph2?: string;
  longDescription?: string;
  highlights?: string[];
  specs?: Array<{ key: string; value: string }>;
  createdAt?: string;
  updatedAt?: string;
  sizes?: string[];
  trackInventoryBySize?: boolean;
  sizeInventory?: Array<{ code: string; label: string; qty: number }>;
  sizeChartUrl?: string;
  sizeChartTitle?: string;
  sizeChart?: {
    title?: string;
    rows?: Array<{ sizeLabel: string; chest: string; brandSize: string }>;
    guidelines?: string;
    diagramUrl?: string;
    fieldLabels?: Record<string, string>;
  };
  colors?: string[];
  colorImages?: Record<string, string[]>;
  colorVariants?: Array<{
    colorName: string;
    colorCode?: string;
    images: string[];
    primaryImageIndex?: number;
  }>;
  discount?: { type: 'percentage' | 'flat'; value: number };
  sku?: string;
  slug?: string;
  tags?: string[];
  seo?: { title?: string; description?: string; keywords?: string };
  averageRating?: number;
  reviewCount?: number;
  faq?: Array<{ question: string; answer: string }>;
  sizeFit?: { fit?: string; modelWearingSize?: string };
  reviews?: any[];
};

const ProductDetail = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { addToCart } = useCart();
  const { user } = useAuth();
  const { refreshKey } = useCouponRefresh();
  const { add: addRecentlyViewed } = useRecentlyViewed();
  const { isInWishlist, toggleWishlist } = useWishlist();

  const [product, setProduct] = useState<P | null>(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [selectedSize, setSelectedSize] = useState<string>("");
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [descriptionExpanded, setDescriptionExpanded] = useState(false);
  const [showSizeChart, setShowSizeChart] = useState(false);
  const [showSizeChartTable, setShowSizeChartTable] = useState(false);
  const [sizeStockError, setSizeStockError] = useState<string>("");
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewKey, setReviewKey] = useState(0);
  const [isVerifiedBuyer, setIsVerifiedBuyer] = useState(false);
  const [activeTab, setActiveTab] = useState<"description" | "additional" | "faq" | "reviews" | null>("description");
  const [mobileTab, setMobileTab] = useState<"description" | "additional" | "faq" | "reviews" | null>(null);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);
  const [actualReviewCount, setActualReviewCount] = useState(0);

  const descriptionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (product) {
      const reviewCount =
        product.reviewCount !== undefined
          ? product.reviewCount
          : Array.isArray(product.reviews)
          ? product.reviews.length
          : 0;
      setActualReviewCount(reviewCount);
    }
  }, [product]);

  useEffect(() => {
    let ignore = false;
    (async () => {
      try {
        setLoading(true);
        if (!slug) throw new Error("Missing product identifier");
        const cacheBuster = Date.now();
        const { ok, json } = await api(`/api/products/${slug}?_t=${cacheBuster}`);
        if (!ok) throw new Error(json?.message || json?.error || "Failed to load product");
        if (!ignore) {
          const productData = json?.data as P;
          setProduct(productData);
          setSelectedSize("");
          const pid = productData._id || productData.id;
          if (pid) addRecentlyViewed({ id: String(pid), slug: productData.slug });
          setSelectedColors([]);
          setQuantity(1);
        }
      } catch (e: any) {
        if (!ignore) toast({ title: e?.message || "Failed to load product", variant: "destructive" });
      } finally {
        if (!ignore) setLoading(false);
      }
    })();
    return () => { ignore = true; };
  }, [slug, toast, addRecentlyViewed]);

  useEffect(() => {
    try {
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      window.scrollTo(0, 0);
    }
  }, [slug]);

  useEffect(() => {
    if (!product) {
      document.title = "uni10 - Premium Streetwear & Lifestyle";
      return;
    }
    const productTitle = product.title || product.name || "Product";
    const productPrice = Number(product.price || 0);
    const priceStr = productPrice.toLocaleString("en-IN");
    const pageTitle = product.seo?.title || `${productTitle} - ₹${priceStr} | uni10`;
    const description = product.seo?.description || product.description || `Shop ${productTitle} at uni10.`;
    const imageUrl = resolveImage(product.image_url || (product.images?.[0] || ""));

    document.title = pageTitle;

    const setMeta = (selector: string, attr: string, key: string, value: string) => {
      let el = document.querySelector(selector);
      if (!el) { el = document.createElement("meta"); el.setAttribute(attr, key); document.head.appendChild(el); }
      el.setAttribute("content", value);
    };
    const setLink = (rel: string, href: string) => {
      let el = document.querySelector(`link[rel="${rel}"]`);
      if (!el) { el = document.createElement("link"); el.setAttribute("rel", rel); document.head.appendChild(el); }
      el.setAttribute("href", href);
    };

    setMeta('meta[name="description"]', "name", "description", description);
    if (product.seo?.keywords) setMeta('meta[name="keywords"]', "name", "keywords", product.seo.keywords);
    setMeta('meta[property="og:title"]', "property", "og:title", pageTitle);
    setMeta('meta[property="og:description"]', "property", "og:description", description);
    setMeta('meta[property="og:image"]', "property", "og:image", imageUrl);
    setMeta('meta[property="og:type"]', "property", "og:type", "product");
    setMeta('meta[property="og:url"]', "property", "og:url", window.location.href);
    setMeta('meta[name="twitter:image"]', "name", "twitter:image", imageUrl);
    setMeta('meta[name="twitter:title"]', "name", "twitter:title", pageTitle);
    setMeta('meta[name="twitter:description"]', "name", "twitter:description", description);
    setLink("canonical", `${window.location.origin}/products/${slug}`);
  }, [product, slug]);

  useEffect(() => {
    const checkVerifiedBuyer = async () => {
      if (!user || (!product?._id && !product?.id)) { setIsVerifiedBuyer(false); return; }
      try {
        const { ok, json } = await api("/api/orders/mine");
        if (!ok || !Array.isArray(json?.data)) { setIsVerifiedBuyer(false); return; }
        const productId = product._id || product.id;
        const hasPurchased = json.data.some(
          (order: any) =>
            Array.isArray(order.items) &&
            order.items.some((item: any) => String(item.productId || item.id) === String(productId))
        );
        setIsVerifiedBuyer(hasPurchased);
      } catch { setIsVerifiedBuyer(false); }
    };
    if (product) checkVerifiedBuyer();
  }, [user, product]);

  const img = useMemo(() => resolveImage(product?.image_url || (product?.images?.[0] || "")), [product]);
  const title = useMemo(() => product?.title || product?.name || "", [product]);

  const getCurrentStock = useCallback(() => {
    // If size inventory tracking is enabled and a size is selected, use size stock
    if (product?.trackInventoryBySize && Array.isArray(product?.sizeInventory) && selectedSize) {
      const sizeInfo = product.sizeInventory.find((s) => s.code === selectedSize);
      return sizeInfo?.qty ?? 0;
    }

    // If no size inventory or no size selected, return 0 (out of stock)
    return 0;
  }, [product, selectedSize]);

  const stockNum = useMemo(() => getCurrentStock(), [getCurrentStock]);
  const outOfStock = stockNum === 0;
  const isButtonDisabled = !selectedSize || outOfStock;

  const refetchProduct = useCallback(async () => {
    try {
      const productId = product?._id || product?.id;
      if (!productId) return;
      const { ok, json } = await api(`/api/products/${productId}?_t=${Date.now()}`);
      if (ok) {
        const productData = json?.data as P;
        setProduct(productData);
        setActualReviewCount(productData.reviewCount || 0);
      }
    } catch {}
  }, [product?._id, product?.id]);

  useEffect(() => {
    const onOrderPlaced = () => refetchProduct();
    window.addEventListener("order:placed", onOrderPlaced);
    return () => window.removeEventListener("order:placed", onOrderPlaced);
  }, [refetchProduct]);

  useEffect(() => {
    const handleProductCreated = () => refetchProduct();
    window.addEventListener("productCreated", handleProductCreated);
    return () => window.removeEventListener("productCreated", handleProductCreated);
  }, [refetchProduct]);

  const handleAddToCart = () => {
    if (!product) return;
    const usingSizeInventory = product?.trackInventoryBySize && Array.isArray(product?.sizeInventory);

    if (usingSizeInventory && !selectedSize) {
      toast({ title: "Select a size", description: "Please choose a size before adding to cart.", variant: "destructive" });
      return;
    }

    const currentStock = usingSizeInventory && selectedSize
      ? product.sizeInventory?.find((s) => s.code === selectedSize)?.qty ?? 0
      : 0;

    if (currentStock === 0) {
      const errorMsg = usingSizeInventory && selectedSize ? `Size ${selectedSize} is out of stock` : "Out of stock";
      setSizeStockError(errorMsg);
      toast({ title: "Out of stock", variant: "destructive" });
      return;
    }
    if (quantity > currentStock) {
      const errorMsg = `Only ${currentStock} available${usingSizeInventory && selectedSize ? ` for size ${selectedSize}` : ""}`;
      setSizeStockError(errorMsg);
      toast({ title: "Insufficient stock", description: errorMsg, variant: "destructive" });
      return;
    }

    setSizeStockError("");

    const item: any = { id: String(product._id || product.id), title, price: Number(product.price || 0), image: img, meta: {} };
    if (selectedSize) item.meta.size = selectedSize;

    if (!user) {
      try { localStorage.setItem("uni_add_intent", JSON.stringify({ items: [item], qty: quantity })); } catch {}
      navigate("/auth");
      return;
    }

    addToCart(item, quantity);
    toast({ title: "Added to cart!", description: `${title} has been added to your cart.` });
  };

  const handleBuyNow = () => {
    if (!product) return;
    const usingSizeInventory = product?.trackInventoryBySize && Array.isArray(product?.sizeInventory);

    if (usingSizeInventory && !selectedSize) {
      toast({ title: "Select a size", description: "Please choose a size before proceeding to checkout.", variant: "destructive" });
      return;
    }

    const currentStock = usingSizeInventory && selectedSize
      ? product.sizeInventory?.find((s) => s.code === selectedSize)?.qty ?? 0
      : 0;

    if (currentStock === 0) {
      const errorMsg = usingSizeInventory && selectedSize ? `Size ${selectedSize} is out of stock` : "Out of stock";
      setSizeStockError(errorMsg);
      toast({ title: "Out of stock", variant: "destructive" });
      return;
    }

    const item: any = { id: String(product._id || product.id), title, price: Number(product.price || 0), image: img, meta: {} };
    if (selectedSize) item.meta.size = selectedSize;

    if (!user) {
      try { localStorage.setItem("uni_add_intent", JSON.stringify({ items: [item], qty: quantity })); } catch {}
      navigate("/auth");
      return;
    }

    addToCart(item, quantity);
    navigate("/dashboard?checkout=true");
  };

  const colorToCss = (c: string) => {
    const colorMap = {
      'off white': '#f5f5dc',
      'off-white': '#f5f5dc',
      'offwhite': '#f5f5dc',
      'cream': '#fffdd0',
      'beige': '#f5f5dc',
      'ivory': '#fffff0',
      'white': '#ffffff',
      'black': '#000000',
      'red': '#ff0000',
      'blue': '#0000ff',
      'green': '#008000',
      'yellow': '#ffff00',
      'orange': '#ffa500',
      'purple': '#800080',
      'pink': '#ffc0cb',
      'brown': '#a52a2a',
      'gray': '#808080',
      'grey': '#808080',
      'navy': '#000080',
      'maroon': '#800000',
      'teal': '#008080',
      'olive': '#808000',
      'lime': '#00ff00',
      'aqua': '#00ffff',
      'silver': '#c0c0c0',
      'gold': '#ffd700',
    };
    const normalized = c.toLowerCase().trim();
    return colorMap[normalized] || normalized;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <main className="container mx-auto px-3 sm:px-4 pt-32 pb-12 md:pt-36 lg:pt-40">
          <div className="animate-pulse grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 md:gap-12">
            <div className="aspect-square bg-muted rounded-lg" />
            <div className="space-y-4 sm:space-y-5">
              <div className="h-4 w-24 bg-muted rounded" />
              <div className="h-7 sm:h-8 w-3/4 bg-muted rounded" />
              <div className="h-6 w-32 bg-muted rounded" />
              <div className="h-20 sm:h-24 bg-muted rounded" />
              <div className="h-10 w-full bg-muted rounded" />
              <div className="h-8 w-full bg-muted rounded" />
              <div className="h-40 sm:h-48 bg-muted rounded" />
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!product) {
    document.title = "Product Not Found | uni10";
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <main className="container mx-auto px-3 sm:px-4 pt-24 pb-12 flex items-center justify-center">
          <div className="text-center py-12">
            <h1 className="text-3xl sm:text-4xl font-black tracking-tighter mb-3">Product Not Found</h1>
            <p className="text-sm sm:text-base text-muted-foreground mb-8 max-w-md mx-auto">
              The product you're looking for doesn't exist or may have been removed.
            </p>
            <Link to="/shop">
              <Button size="lg"><ArrowLeft className="h-4 w-4 mr-2" />Back to Shop</Button>
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <>
      <style>{`
  a, button, label, [role="button"] {
    -webkit-tap-highlight-color: transparent;
    touch-action: manipulation;
  }
  .ios-scroll {
    -webkit-overflow-scrolling: touch;
  }
  .animate-in {
    -webkit-transform: translateZ(0);
    transform: translateZ(0);
    -webkit-backface-visibility: hidden;
    backface-visibility: hidden;
  }
#add-to-cart-btn,
#add-to-cart-btn * {
  color: #ffffff !important;
  background-color: #000000 !important;
}
#add-to-cart-btn:disabled,
#add-to-cart-btn:disabled * {
  background-color: #9ca3af !important;
}
  button.btn-add-to-cart,
  .btn-add-to-cart[type="button"],
  .btn-add-to-cart {
    background-color: #000 !important;
    background: #000 !important;
    color: #fff !important;
    border-color: #000 !important;
  }
  button.btn-add-to-cart:hover:not(:disabled),
  .btn-add-to-cart:hover:not(:disabled) {
    background-color: #222 !important;
    background: #222 !important;
  }
  button.btn-add-to-cart:disabled,
  .btn-add-to-cart:disabled {
    background-color: #9ca3af !important;
    background: #9ca3af !important;
    color: #fff !important;
    cursor: not-allowed;
    opacity: 0.7;
  }
  input, select, textarea {
    font-size: 16px;
  }
`}</style>

      <div className="min-h-screen flex flex-col">
        <Navbar />

        {/* ── Consistent outer padding wrapper ── */}
        <section className="w-full pt-20 pb-4 sm:pt-20 sm:pb-8 md:pt-20 md:pb-12 border-2 border-gray-200">
          <div className="w-full px-1 sm:px-1 md:px-2">

            {/* <Link
              to="/shop"
              className="inline-flex items-center text-xs sm:text-sm text-muted-foreground hover:text-foreground mb-3 sm:mb-4"
            >
              <ArrowLeft className="h-4 w-4 mr-2 flex-shrink-0" />
              Back to Shop
            </Link> */}

            {/* Product grid */}
            <div className="grid grid-cols-1 md:grid-cols-[1fr_1fr] gap-6 sm:gap-8 md:gap-12 w-full bg-white py-1 sm:py-1 ">
              {/* Image Gallery */}
              <div className="min-w-0 order-1 md:order-1 md:mx-0">
                <ProductImageGallery
                  images={product?.images || []}
                  productTitle={title}
                  selectedColor={selectedColors[0] || ""}
                  colorImages={product?.colorImages}
                  colorVariants={product?.colorVariants}
                  productId={String(product?._id || product?.id)}
                  showWishlistButton={true}
                  showShareButton={true}
                  onWishlistClick={() => toggleWishlist(String(product?._id || product?.id))}
                  onShareClick={() => {
                    if (navigator.share) {
                      navigator.share({ title, text: `Check out: ${title}`, url: window.location.href });
                    } else {
                      navigator.clipboard?.writeText(window.location.href);
                      toast({ title: "Link copied!", description: "Product link copied to clipboard" });
                    }
                  }}
                  isInWishlist={isInWishlist(String(product?._id || product?.id))}
                />
              </div>

              {/* Product Info */}
              <div className="min-w-0 p-6 sm:p-8 md:p-12 border-2 border-gray-200 rounded-lg order-3 md:order-2 px-4 sm:px-6 md:px-8">
                <p className="text-xs text-gray-600 uppercase tracking-wider mb-1 break-words">
                  {product.category}
                </p>
                <div className="mb-2 sm:mb-3">
                  <p className="text-xs sm:text-sm md:text-xl font-black tracking-wider text-gray-900 uppercase ">
                    {title}
                  </p>
                </div>

                {/* Price + Rating */}
                <div className="flex items-baseline gap-2 mb-3 sm:mb-4 justify-between">
                  {Number(product?.price) > 0 && (
                    <>
                      <p className="text-lg sm:text-xl md:text-3xl font-bold text-gray-800">
                        ₹{(() => {
                          const basePrice = Number(product.price);
                          let finalPrice = basePrice;
                          if (product?.discount?.value > 0 && product.discount.type === "percentage") {
                            finalPrice = basePrice - (basePrice * product.discount.value) / 100;
                          } else if (product?.discount?.value > 0 && product.discount.type === "flat") {
                            finalPrice = Math.max(0, basePrice - product.discount.value);
                          }
                          return Math.round(finalPrice).toLocaleString("en-IN");
                        })()}
                      </p>
                      {(product?.averageRating || 4.2) && (
                        <div className="flex flex-col items-start">
                          <div className="flex items-center bg-green-100 px-2 py-1 rounded-md border border-gray-200">
                            <span className="text-sm font-bold text-gray-900 leading-none">{product?.averageRating || 4.2}</span>
                            <span className="text-green-500 ml-1" style={{ fontSize: "11px" }}>★</span>
                          </div>
                          <span className="text-xs text-gray-500 mt-1">
                            {((product?.reviewCount && product.reviewCount >= 4800 ? product.reviewCount : 4800) >= 1000
                              ? `${((product?.reviewCount && product.reviewCount >= 4800 ? product.reviewCount : 4800) / 1000).toFixed(1)}k`
                              : (product?.reviewCount && product.reviewCount >= 4800 ? product.reviewCount : 4800))}{" "}
                            Ratings
                          </span>
                        </div>
                      )}
                    </>
                  )}
                </div>

                {/* Color Options */}
                {(() => {
                  const colorOptions =
                    product?.colorVariants?.length > 0
                      ? product.colorVariants.map((cv) => ({ name: cv.colorName, code: cv.colorCode }))
                      : product?.colors?.length > 0
                      ? product.colors.map((c) => ({ name: c, code: undefined }))
                      : [];

                  return colorOptions.length > 0 ? (
                    <div className="mb-3 sm:mb-4">
                      <label className="block text-xs font-semibold mb-2">Color</label>
                      <div className="flex flex-wrap gap-2">
                        {colorOptions.map((colorOpt) => {
                          const c = colorOpt.name;
                          const isSelected = selectedColors.includes(c);

                          return (
                            <label
                              key={c}
                              className={cn(
                                "flex items-center gap-1.5 px-2 py-1 rounded-full border text-xs transition-colors cursor-pointer",
                                isSelected
                                  ? "bg-primary text-primary-foreground border-primary"
                                  : "bg-transparent border-border hover:border-primary"
                              )}
                            >
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => {
                                  setSelectedColors((prev) =>
                                    prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]
                                  );
                                }}
                                className="sr-only"
                              />
                              <span
                                className="h-3 w-3 rounded-full border border-current"
                                style={{ backgroundColor: colorOpt.code ? colorOpt.code : colorToCss(c) }}
                              />
                              <span>{c}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  ) : null;
                })()}

                {/* Per-size inventory */}
                {product?.trackInventoryBySize && Array.isArray(product?.sizeInventory) && product.sizeInventory.length > 0 && (
                  <div className="mb-2 sm:mb-3">
                    <div className="flex items-center justify-between mb-1 sm:mb-2 gap-2">
                      <label className="block text-xs font-semibold">Size</label>
                      {product.sizeChart ? (
                        <Button type="button" variant="ghost" size="sm" onClick={() => setShowSizeChartTable(true)} className="text-[10px] h-auto p-0.5">
                          <Ruler className="h-3 w-3 mr-1" />Size Chart
                        </Button>
                      ) : product.sizeChartUrl ? (
                        <Button type="button" variant="ghost" size="sm" onClick={() => setShowSizeChart(true)} className="text-[10px] h-auto p-0.5">
                          <Ruler className="h-3 w-3 mr-1" />Size Chart
                        </Button>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap gap-2 pb-2 sm:pb-3">
                      {product.sizeInventory.map((sizeItem) => {
                        const isOutOfStock = sizeItem.qty === 0;
                        const isLowStock = sizeItem.qty > 0 && sizeItem.qty < 5;
                        return (
                          <div key={sizeItem.code} className="relative pb-2 sm:pb-3">
                            <div className="relative">
                              <button
                                type="button"
                                disabled={isOutOfStock}
                                onClick={() => { setSelectedSize(sizeItem.code); setSizeStockError(""); }}
                                className={cn(
                                  "px-2.5 sm:px-3 py-1 sm:py-1.5 rounded border text-xs font-medium transition-colors relative",
                                  isOutOfStock
                                    ? "opacity-50 cursor-not-allowed bg-muted border-border text-muted-foreground"
                                    : selectedSize === sizeItem.code
                                    ? "bg-primary text-primary-foreground border-primary"
                                    : "bg-transparent border-border hover:border-primary"
                                )}
                              >
                                {sizeItem.label}
                              </button>
                              {isOutOfStock && (
                                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                  <div className="w-full h-0.5 bg-gray-400" />
                                </div>
                              )}
                            </div>
                            {!isOutOfStock && isLowStock && (
                              <span className="text-[10px] font-medium whitespace-nowrap mt-1 block text-orange-600">
                                {sizeItem.qty} left
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                    {sizeStockError && <p className="text-xs text-destructive mt-3">{sizeStockError}</p>}
                  </div>
                )}

                {/* Simple sizes */}
                {!product?.trackInventoryBySize && Array.isArray(product?.sizes) && product.sizes.length > 0 && (
                  <div className="mb-2 sm:mb-3">
                    <div className="flex items-center justify-between mb-1 sm:mb-2 gap-2">
                      <label className="block text-xs font-semibold">Size</label>
                      {product.sizeChart ? (
                        <Button type="button" variant="ghost" size="sm" onClick={() => setShowSizeChartTable(true)} className="text-[10px] h-auto p-0.5">
                          <Ruler className="h-3 w-3 mr-1" />Size Chart
                        </Button>
                      ) : product.sizeChartUrl ? (
                        <Button type="button" variant="ghost" size="sm" onClick={() => setShowSizeChart(true)} className="text-[10px] h-auto p-0.5">
                          <Ruler className="h-3 w-3 mr-1" />Size Chart
                        </Button>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {product.sizes.map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => { setSelectedSize(sz); setSizeStockError(""); }}
                          className={cn(
                            "px-2 py-1 rounded border text-xs",
                            selectedSize === sz
                              ? "bg-primary text-primary-foreground border-primary"
                              : "bg-transparent border-border"
                          )}
                        >
                          {sz}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Quantity */}
                <div className="mb-3 sm:mb-4">
                  <label className="block text-xs font-semibold mb-2">Quantity</label>
                  <div className="flex items-center gap-2 sm:gap-3">
                    <Button variant="outline" size="icon" onClick={() => setQuantity((q) => Math.max(1, q - 1))} className="h-8 w-8 sm:h-9 sm:w-9">
                      -
                    </Button>
                    <span className="font-semibold min-w-[30px] text-center text-sm sm:text-base">{quantity}</span>
                    <Button variant="outline" size="icon" onClick={() => setQuantity((q) => Math.min(stockNum, q + 1))} disabled={quantity >= stockNum} className="h-8 w-8 sm:h-9 sm:w-9">
                      +
                    </Button>
                  </div>
                  {selectedSize && (
                    <p className="text-xs text-muted-foreground mt-2">
                      {stockNum > 0 ? `${stockNum} available` : 'Out of stock'}
                    </p>
                  )}

                  <div className="space-y-2 sm:space-y-3 mt-6">
                    <button
                      id="add-to-cart-btn"
                      type="button"
                      disabled={isButtonDisabled}
                      onClick={handleAddToCart}
                      style={{
                        width: '100%',
                        minHeight: '48px',
                        height: '48px',
                        backgroundColor: isButtonDisabled ? '#9ca3af' : '#000000',
                        color: '#ffffff',
                        border: '2px solid #000000',
                        borderRadius: '6px',
                        fontSize: '14px',
                        fontWeight: '600',
                        cursor: isButtonDisabled ? 'not-allowed' : 'pointer',
                        opacity: isButtonDisabled ? 0.7 : 1,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px',
                        WebkitAppearance: 'none',
                        appearance: 'none',
                        outline: 'none',
                        boxSizing: 'border-box',
                      }}
                    >
                      <ShoppingCart style={{ width: '18px', height: '18px', color: '#ffffff', flexShrink: 0 }} />
                      <span style={{ color: '#ffffff' }}>
                        {selectedSize && outOfStock ? "Out of Stock" : "Add to Cart"}
                      </span>
                    </button>

                    <Button
                      size="lg"
                      variant="outline"
                      className="w-full text-xs sm:text-sm h-11 sm:h-12 border-primary text-primary hover:bg-primary/5 font-medium"
                      onClick={handleBuyNow}
                      disabled={isButtonDisabled}
                    >
                      Buy Now
                    </Button>
                  </div>

                  <SimpleCoupon
                    onUseNow={(code) => navigate(`/cart?coupon=${encodeURIComponent(code)}`)}
                    productPrice={Number(product.price ?? 0)}
                  />

                  {/* Trust badges */}
                  <div className="border-t border-b border-border py-3 grid grid-cols-3 gap-2">
                    <div className="flex flex-col items-center justify-center text-center">
                      <Banknote className="w-5 h-5 text-primary mb-1" />
                      <span className="text-[10px] sm:text-xs font-medium">CASH ON DELIVERY</span>
                    </div>
                    <div className="flex flex-col items-center justify-center text-center">
                      <Truck className="w-5 h-5 text-primary mb-1" />
                      <span className="text-[10px] sm:text-xs font-medium">FREE SHIPPING</span>
                    </div>
                    <div className="flex flex-col items-center justify-center text-center">
                      <RefreshCcw className="w-5 h-5 text-primary mb-1" />
                      <span className="text-[10px] sm:text-xs font-medium">EASY RETURNS</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* ── Tabs section — same px as outer wrapper ── */}
            <div className="w-full mt-6 sm:mt-8 border-2 border-gray-200 rounded-lg">

              {/* Mobile Accordion */}
              <div className="md:hidden bg-white rounded-lg shadow">

                {/* Description */}
                <div className="border-b border-gray-200">
                  <button
                    type="button"
                    onClick={() => setMobileTab(mobileTab === "description" ? null : "description")}
                    className="w-full text-left py-3 px-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
                  >
                    <span className="text-sm font-medium text-gray-900">Description</span>
                    <ChevronDown className={`h-4 w-4 text-gray-400 transition-transform ${mobileTab === "description" ? "rotate-180" : ""}`} />
                  </button>
                  {mobileTab === "description" && (
                    <div className="px-4 pb-4 animate-in fade-in duration-300">
                      {product?.longDescription ? (
                        <div className="prose prose-sm max-w-none">
                          <p className="whitespace-pre-wrap break-words text-xs leading-6 text-gray-600">
                            {escapeHtml(product.longDescription)}
                          </p>
                        </div>
                      ) : (
                        <div className="text-center py-8 bg-gray-50 rounded-xl">
                          <p className="text-gray-500 text-xs font-medium">No detailed description available</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Product Details */}
                {((product?.highlights?.length ?? 0) > 0 || (product?.specs?.length ?? 0) > 0) && (
                  <div className="border-b border-gray-200">
                    <button
                      type="button"
                      onClick={() => setMobileTab(mobileTab === "additional" ? null : "additional")}
                      className="w-full text-left py-3 px-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
                    >
                      <span className="text-sm font-medium text-gray-900">Product Details</span>
                      <ChevronDown className={`h-4 w-4 text-gray-400 transition-transform ${mobileTab === "additional" ? "rotate-180" : ""}`} />
                    </button>
                    {mobileTab === "additional" && (
                      <div className="px-4 pb-4 animate-in fade-in duration-300">
                        {product?.highlights && product.highlights.length > 0 && (
                          <div className="mb-6">
                            <h4 className="text-base font-bold mb-3 text-gray-900 flex items-center gap-1.5">
                              <span className="w-1 h-4 bg-primary rounded-full" />Key Features
                            </h4>
                            <ul className="space-y-2">
                              {product.highlights.map((highlight, idx) => (
                                <li key={idx} className="flex items-start gap-2 text-xs text-gray-700 leading-relaxed">
                                  <span className="text-primary font-bold mt-0.5">•</span>
                                  <span>{highlight}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {product?.specs && product.specs.length > 0 && (
                          <div>
                            <h4 className="text-base font-bold mb-3 text-gray-900 flex items-center gap-1.5">
                              <span className="w-1 h-4 bg-primary rounded-full" />Specifications
                            </h4>
                            <div className="space-y-2">
                              {product.specs.map((spec, idx) => (
                                <div key={idx} className="flex items-start justify-between py-2 border-b border-gray-100 last:border-0">
                                  <span className="text-xs font-medium text-gray-900 flex-1">{spec.key}</span>
                                  <span className="text-xs text-gray-600 flex-1 text-right">{spec.value}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* FAQ */}
                {product?.faq && product.faq.length > 0 && (
                  <div className="border-b border-gray-200">
                    <button
                      type="button"
                      onClick={() => setMobileTab(mobileTab === "faq" ? null : "faq")}
                      className="w-full text-left py-3 px-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
                    >
                      <span className="text-sm font-medium text-gray-900">FAQ ({product.faq.length})</span>
                      <ChevronDown className={`h-4 w-4 text-gray-400 transition-transform ${mobileTab === "faq" ? "rotate-180" : ""}`} />
                    </button>
                    {mobileTab === "faq" && (
                      <div className="px-4 pb-4 animate-in fade-in duration-300">
                        <div className="space-y-3">
                          {product.faq.map((faq, idx) => (
                            <div key={idx} className="border border-gray-200 rounded-lg overflow-hidden">
                              <button
                                type="button"
                                onClick={() => setOpenFaqIndex(openFaqIndex === idx ? null : idx)}
                                className="w-full text-left px-4 py-3 bg-gray-50 hover:bg-gray-100 transition-colors flex items-center justify-between"
                              >
                                <span className="text-xs font-medium text-gray-900 pr-2">{faq.question}</span>
                                <ChevronDown className={`h-3 w-3 text-gray-400 transition-transform flex-shrink-0 ${openFaqIndex === idx ? "rotate-180" : ""}`} />
                              </button>
                              {openFaqIndex === idx && (
                                <div className="px-4 py-3 bg-white border-t border-gray-200">
                                  <p className="text-xs text-gray-700 leading-relaxed">{faq.answer}</p>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Reviews */}
                <div>
                  <button
                    type="button"
                    onClick={() => setMobileTab(mobileTab === "reviews" ? null : "reviews")}
                    className="w-full text-left py-3 px-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
                  >
                    <span className="text-sm font-medium text-gray-900">Reviews ({actualReviewCount})</span>
                    <ChevronDown className={`h-4 w-4 text-gray-400 transition-transform ${mobileTab === "reviews" ? "rotate-180" : ""}`} />
                  </button>
                  {mobileTab === "reviews" && (
                    <div className="px-4 pb-4 animate-in fade-in duration-300">
                      <ReviewsList
                        productId={String(product?._id || product?.id)}
                        reviewKey={reviewKey}
                        isVerifiedBuyer={isVerifiedBuyer}
                        onReviewsLoaded={(count) => {
                          if (count > actualReviewCount || (actualReviewCount === 0 && count > 0)) {
                            setActualReviewCount(count);
                          }
                        }}
                        onReviewSubmitted={() => { setReviewKey((prev) => prev + 1); refetchProduct(); }}
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Desktop Tab Layout */}
              <div className="hidden md:flex bg-white rounded-lg shadow">
                <div className="md:w-1/4 lg:w-1/5 p-3 sm:p-4 md:p-6">
                  {(["description", "additional", "faq", "reviews"] as const).map((tab) => {
                    if (tab === "additional" && !((product?.highlights?.length ?? 0) > 0 || (product?.specs?.length ?? 0) > 0)) return null;
                    if (tab === "faq" && !(product?.faq && product.faq.length > 0)) return null;
                    const labels: Record<string, string> = {
                      description: "Description",
                      additional: "Product Details",
                      faq: `FAQ (${product?.faq?.length || 0})`,
                      reviews: `Reviews (${actualReviewCount})`,
                    };
                    return (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setActiveTab(tab)}
                        className={cn(
                          "w-full text-left py-1.5 px-2.5 rounded-md text-xs font-medium transition-colors mb-1.5 flex items-center justify-between",
                          activeTab === tab ? "bg-gray-800 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                        )}
                      >
                        {labels[tab]}
                        <ArrowRight className="h-3 w-3 text-gray-400" />
                      </button>
                    );
                  })}
                </div>

                <div className="md:w-3/4 lg:w-4/5 p-4 sm:p-5 md:p-8">
                  {activeTab === "description" && (
                    <div ref={descriptionRef} className="space-y-4 animate-in fade-in duration-300">
                      <div>
                        <h3 className="text-xl sm:text-2xl font-bold text-gray-900 mb-1">Product Description</h3>
                        <div className="h-1 w-16 bg-gradient-to-r from-primary to-primary/50 rounded-full" />
                      </div>
                      {product?.longDescription ? (
                        <div className="prose prose-sm sm:prose-base max-w-none">
                          <div className="text-gray-700 leading-relaxed bg-gradient-to-br from-gray-50 to-white p-4 sm:p-6 rounded-xl border border-gray-100 shadow-sm">
                            <p className="whitespace-pre-wrap break-words text-xs sm:text-sm leading-6 text-gray-600">
                              {escapeHtml(product.longDescription)}
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="text-center py-12 bg-gray-50 rounded-xl border border-gray-100">
                          <p className="text-gray-500 text-xs font-medium">No detailed description available</p>
                        </div>
                      )}
                    </div>
                  )}

                  {activeTab === "additional" && (
                    <div className="space-y-6 animate-in fade-in duration-300">
                      <div>
                        <h3 className="text-xl sm:text-2xl font-bold text-gray-900 mb-1">Additional Information</h3>
                        <div className="h-1 w-16 bg-gradient-to-r from-primary to-primary/50 rounded-full" />
                      </div>
                      {product?.highlights && product.highlights.length > 0 && (
                        <div>
                          <h4 className="text-base sm:text-lg font-bold mb-4 text-gray-900 flex items-center gap-1.5">
                            <span className="w-1 h-4 bg-primary rounded-full" />Key Features
                          </h4>
                          <ul className="space-y-3">
                            {product.highlights.map((highlight, idx) => (
                              <li key={idx} className="flex items-start gap-3 text-sm text-gray-700 leading-relaxed">
                                <span className="text-primary font-bold mt-1">•</span>
                                <span>{highlight}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {product?.specs && product.specs.length > 0 && (
                        <div>
                          <h4 className="text-base sm:text-lg font-bold mb-4 text-gray-900 flex items-center gap-1.5">
                            <span className="w-0.5 h-5 bg-primary rounded-full" />Technical Specifications
                          </h4>
                          <div className="overflow-hidden rounded-xl border border-gray-200 shadow-sm bg-white">
                            <table className="w-full">
                              <tbody className="divide-y divide-gray-100">
                                {product.specs.map((spec, idx) => (
                                  <tr key={idx} className={cn("hover:bg-primary/5 transition-all duration-200", idx % 2 === 0 ? "bg-gray-50/50" : "bg-white")}>
                                    <td className="px-4 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm font-bold text-gray-900 w-2/5">{spec.key}</td>
                                    <td className="px-4 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm text-gray-600 font-medium">{spec.value}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {activeTab === "faq" && product?.faq && product.faq.length > 0 && (
                    <div className="space-y-4 animate-in fade-in duration-300">
                      <div>
                        <h3 className="text-xl sm:text-2xl font-bold text-gray-900 mb-1">Frequently Asked Questions</h3>
                        <div className="h-1 w-16 bg-gradient-to-r from-primary to-primary/50 rounded-full" />
                      </div>
                      <div className="space-y-3">
                        {product.faq.map((item, index) => {
                          const isOpen = openFaqIndex === index;
                          return (
                            <div key={index} className="bg-gray-50 rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                              <button
                                type="button"
                                onClick={() => setOpenFaqIndex(isOpen ? null : index)}
                                className="w-full text-left p-4 sm:p-5 flex items-center justify-between hover:bg-gray-100 transition-colors"
                              >
                                <h4 className="text-sm sm:text-base font-semibold text-gray-900 pr-4">{item.question}</h4>
                                <ChevronDown className={cn("h-5 w-5 text-gray-500 flex-shrink-0 transition-transform duration-300", isOpen && "rotate-180")} />
                              </button>
                              <div className={cn("transition-all duration-300 ease-in-out overflow-hidden", isOpen ? "max-h-96 opacity-100" : "max-h-0 opacity-0")}>
                                <div className="px-4 sm:px-5 pb-4 sm:pb-5 pt-0">
                                  <div className="border-t border-gray-200 pt-4">
                                    <p className="text-sm sm:text-base text-gray-700 leading-relaxed whitespace-pre-wrap">{item.answer}</p>
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {activeTab === "reviews" && (
                    <div className="space-y-4 animate-in fade-in duration-300">
                      <div>
                        <h3 className="text-xl sm:text-2xl font-bold text-gray-900 mb-1 flex items-center gap-2">
                          Customer Reviews
                          {actualReviewCount > 0 && (
                            <span className="text-base font-semibold text-primary bg-primary/10 px-2.5 py-0.5 rounded-full">
                              {actualReviewCount}
                            </span>
                          )}
                        </h3>
                        <div className="h-1 w-16 bg-gradient-to-r from-primary to-primary/50 rounded-full" />
                      </div>
                      <div className="bg-gray-50 p-4 sm:p-6 rounded-xl border border-gray-100">
                        <ReviewsList
                          key={product?._id || product?.id || ""}
                          productId={String(product?._id || product?.id || "")}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* ── Recently Viewed + Related — same px as outer wrapper ── */}
            <div className="w-full mt-6 sm:mt-8">
              <RecentlyViewed excludeProductId={product?._id || product?.id || ""} />
              <RelatedProducts productId={product?._id || product?.id || ""} />
            </div>

          </div>
        </section>

        <ReviewModal
          open={showReviewModal}
          onOpenChange={setShowReviewModal}
          productId={product?._id || product?.id || ""}
          onSuccess={() => setReviewKey((prev) => prev + 1)}
        />
        <SizeChartModal
          open={showSizeChart}
          onOpenChange={setShowSizeChart}
          title={product?.sizeChartTitle || "Size Chart"}
          chartUrl={product?.sizeChartUrl ? resolveImage(product.sizeChartUrl) : undefined}
        />
        <SizeChartTableModal
          open={showSizeChartTable}
          onOpenChange={setShowSizeChartTable}
          title={product?.sizeChart?.title || `${title} • Size Chart`}
          rows={product?.sizeChart?.rows}
          guidelines={product?.sizeChart?.guidelines}
          diagramUrl={product?.sizeChart?.diagramUrl ? resolveImage(product.sizeChart.diagramUrl) : undefined}
          fieldLabels={product?.sizeChart?.fieldLabels}
        />

        <Footer />
      </div>
    </>
  );
};

export default ProductDetail;