import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { ProductCard } from "@/components/ProductCard";
import { SearchInput } from "@/components/SearchInput";
import { Pagination } from "@/components/Pagination";
import RecentReviewsSection from "@/components/RecentReviewsSection";
import { useEffect, useMemo, useState } from "react";
import { useDebounce } from "@/hooks/useDebounce";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ChevronDown, ChevronUp, Filter, XCircle } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@radix-ui/react-collapsible";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { useLocation } from "react-router-dom";

/* ─────────────────────────── types ─────────────────────────── */
type ProductRow = {
  _id?: string;
  id?: string;
  title?: string;
  name?: string;
  price?: number;
  discount?: { type: "percentage" | "flat"; value: number };
  category?: string;
  gender?: string;
  colors?: string[];
  sizes?: string[];
  trackInventoryBySize?: boolean;
  sizeInventory?: Array<{ code?: string; label?: string; qty?: number }>;
  image_url?: string;
  images?: string[];
  slug?: string;
  createdAt?: string;
  isBestSeller?: boolean;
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

type CategoryWithParent = {
  name?: string;
  slug?: string;
  parent?: string | null;
};

/* ─────────────────────────── helpers ─────────────────────────── */
const API_BASE = import.meta.env.VITE_API_BASE_URL || "";

const resolveImage = (src?: string) => {
  const s = String(src || "");
  if (!s) return "/placeholder.svg";
  if (s.startsWith("http")) return s;
  const isLocalBase = API_BASE.includes("localhost") || API_BASE.includes("127.0.0.1");
  const isHttpsPage = typeof location !== "undefined" && location.protocol === "https:";
  if (s.startsWith("/uploads") || s.startsWith("uploads")) {
    if (API_BASE && !(isLocalBase && isHttpsPage)) {
      const base = API_BASE.endsWith("/") ? API_BASE.slice(0, -1) : API_BASE;
      return s.startsWith("/") ? `${base}${s}` : `${base}/${s}`;
    }
  }
  return s;
};

const normalizeCategory = (value: string) =>
  String(value || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "").replace(/s$/, "");

const mapToCard = (p: ProductRow) => {
  const id = String(p._id || p.id || "");
  const title = p.title || p.name || "";
  const rawImg =
    p.image_url ||
    (Array.isArray(p.images) ? p.images[0] : "") ||
    (p as any).image ||
    "/placeholder.svg";
  const img = resolveImage(rawImg);
  const basePrice = Number(p.price || 0);

  let finalPrice = basePrice;
  if (p?.discount?.value && p.discount.type === "percentage") {
    finalPrice = basePrice - (basePrice * p.discount.value) / 100;
  } else if (p?.discount?.value && p.discount.type === "flat") {
    finalPrice = Math.max(0, basePrice - p.discount.value);
  }

  let rating = "0.0";
  if (p.reviews && p.reviews.length > 0) {
    const total = p.reviews.reduce((s: number, r: any) => s + r.rating, 0);
    rating = (total / p.reviews.length).toFixed(1);
  }

  return {
    id,
    name: title,
    price: finalPrice,
    originalPrice: p?.discount?.value ? basePrice : undefined,
    discountedPrice: p?.discount?.value ? finalPrice : undefined,
    discountPercentage: p?.discount?.type === "percentage" ? p.discount.value : undefined,
    discountAmount: p?.discount?.type === "flat" ? p.discount.value : undefined,
    image: img,
    category: p.category || "",
    slug: p.slug || "",
    images: Array.isArray(p.images) ? p.images : [],
    rating: Number(rating),
    isBestSeller: p.isBestSeller || false,
  };
};

/* ─────────────────────────── constants ─────────────────────────── */
const PRICE_MAX = 10000;

const STATIC_COLORS = [
  { name: "Black",       hex: "#000000" },
  { name: "Off White",   hex: "#FAF9F6" },
  { name: "White",       hex: "#FFFFFF" },
  { name: "Sky Blue",    hex: "#87CEEB" },
  { name: "Navy Blue",   hex: "#000080" },
  { name: "Blue",        hex: "#0000FF" },
  { name: "Grey",        hex: "#808080" },
  { name: "Dark Grey",   hex: "#A9A9A9" },
  { name: "Olive Green", hex: "#808000" },
  { name: "Light Green", hex: "#90EE90" },
  { name: "Orange",      hex: "#FFA500" },
  { name: "Red",         hex: "#FF0000" },
  { name: "Lavender",    hex: "#E6E6FA" },
  { name: "Lemon",       hex: "#FFFACD" },
  { name: "Brown",       hex: "#A52A2A" },
];

/* ════════════════════════════════════════════════════════════════
   COMPONENT
═══════════════════════════════════════════════════════════════ */
interface ShopPageProps {
  sortBy?: "newest" | "all";
  collectionSlug?: string;
}

const Shop = ({ sortBy = "all", collectionSlug }: ShopPageProps = {}) => {
  const location = useLocation();

  /* ── filter state ── */
  const [selectedCategory,          setSelectedCategory]          = useState("All");
  const [selectedGender,            setSelectedGender]            = useState("All");
  const [selectedGenderSubcategory, setSelectedGenderSubcategory] = useState("All");
  const [selectedColors,            setSelectedColors]            = useState<string[]>([]);
  const [selectedSize,              setSelectedSize]              = useState("All");

  /*
    FIX: Single maxPrice value instead of [min, max] tuple.
    This gives ONE slider thumb and is much smoother.
  */
  const [maxPrice,         setMaxPrice]         = useState(PRICE_MAX);
  const [debouncedMaxPrice, setDebouncedMaxPrice] = useState(PRICE_MAX);

  const [priceSort, setPriceSort] = useState("none");

  /* ── data state ── */
  const [products,          setProducts]          = useState<ProductRow[]>([]);
  const [loading,           setLoading]           = useState(true);
  const [searchInput,       setSearchInput]       = useState("");
  const searchQuery = useDebounce(searchInput, 300); // Debounce search by 300ms
  const [currentPage,       setCurrentPage]       = useState(1);
  const [apiCategories,     setApiCategories]     = useState<string[]>([]);
  const [productUpdateKey,  setProductUpdateKey]  = useState(0);

  /* ── UI state ── */
  const [isMobile,           setIsMobile]           = useState(false);
  const [isFilterSheetOpen,  setIsFilterSheetOpen]  = useState(false);
  const [showAllColors,      setShowAllColors]      = useState(false);
  const [isCategoriesOpen,   setIsCategoriesOpen]   = useState(true);
  const [isGenderOpen,       setIsGenderOpen]       = useState(true);
  const [isGenderCatOpen,    setIsGenderCatOpen]    = useState(true);
  const [isColorOpen,        setIsColorOpen]        = useState(true);
  const [isSizeOpen,         setIsSizeOpen]         = useState(true);
  const [isPriceOpen,        setIsPriceOpen]        = useState(true);

  /* ── responsive ── */
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  /* ── read URL params ── */
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const cat = params.get("category");
    setSelectedCategory(cat || "All");
    setCurrentPage(1);

    const q = params.get("q");
    setSearchInput(q ?? "");

    const g = params.get("gender");
    if (g) {
      const cap = g.charAt(0).toUpperCase() + g.slice(1).toLowerCase();
      if (["Male", "Female"].includes(cap)) {
        setSelectedGender(cap);
        setSelectedGenderSubcategory("All");
        setCurrentPage(1);
      }
    } else {
      setSelectedGender("All");
      setSelectedGenderSubcategory("All");
    }
  }, [location.search]);

  /* ── close sheet on navigation ── */
  useEffect(() => {
    setIsFilterSheetOpen(false);
  }, [location.pathname, location.search, location.hash]);

  /* ── fetch categories ── */
  useEffect(() => {
    let ignore = false;
    (async () => {
      try {
        const { ok, json } = await api("/api/categories");
        const list = ok && Array.isArray(json?.data) ? (json.data as CategoryWithParent[]) : [];
        const subcats = list
          .filter((c) => c.parent != null)
          .map((c) => String(c.name || c.slug || "").trim())
          .filter(Boolean);
        if (!ignore) setApiCategories(subcats);
      } catch {
        if (!ignore) setApiCategories([]);
      }
    })();
    return () => { ignore = true; };
  }, []);

  /* ── product update event ── */
  useEffect(() => {
    const h = () => setProductUpdateKey((k) => k + 1);
    window.addEventListener("productCreated", h);
    return () => window.removeEventListener("productCreated", h);
  }, []);

  /* ── fetch products ── */
  useEffect(() => {
    fetchProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery, sortBy, collectionSlug, selectedCategory, selectedGender, selectedColors, selectedSize, debouncedMaxPrice, productUpdateKey]);

  const fetchProducts = async () => {
    try {
      setLoading(true);

      const makeParams = (color?: string) => {
        const p = new URLSearchParams();
        // Use backend search for better performance and category matching
        if (searchQuery)            p.append("q",        searchQuery);
        if (collectionSlug)         p.append("category", collectionSlug);
        if (selectedCategory !== "All") p.append("category", selectedCategory);
        if (selectedGender   !== "All") p.append("gender",   selectedGender.toLowerCase());
        if (color)                  p.append("colors",   color);
        if (selectedSize     !== "All") p.append("sizes",    selectedSize);
        p.append("minPrice", "0");
        p.append("maxPrice", String(debouncedMaxPrice));
        p.append("active", "all");
        p.append("limit",  "200");
        return p.toString();
      };

      if (selectedColors.length > 1) {
        // Parallel requests for each color, then dedupe by id
        const results = await Promise.all(
          selectedColors.map((color) =>
            api(`/api/products?${makeParams(color)}`).then((r) =>
              r.ok && Array.isArray(r.json?.data) ? (r.json.data as ProductRow[]) : []
            )
          )
        );
        const seen = new Set<string>();
        let list: ProductRow[] = [];
        results.flat().forEach((p) => {
          const id = String(p._id || p.id || "");
          if (!seen.has(id)) { seen.add(id); list.push(p); }
        });
        if (sortBy === "newest") list.sort((a, b) => +new Date(b.createdAt || 0) - +new Date(a.createdAt || 0));
        setProducts(list);
      } else {
        const colorParam = selectedColors.length === 1 ? selectedColors[0] : undefined;
        const { ok, json } = await api(`/api/products?${makeParams(colorParam)}`);
        if (!ok) throw new Error(json?.message || "Failed to load");
        let list: ProductRow[] = Array.isArray(json?.data) ? json.data : [];
        if (sortBy === "newest") list.sort((a, b) => +new Date(b.createdAt || 0) - +new Date(a.createdAt || 0));
        setProducts(list);
      }
    } catch (error: any) {
      toast({ title: "Error", description: error.message || "Failed to load products", variant: "destructive" });
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  /* ── reset ── */
  const resetFilters = () => {
    setSelectedCategory("All");
    setSelectedGender("All");
    setSelectedGenderSubcategory("All");
    setSelectedColors([]);
    setSelectedSize("All");
    setMaxPrice(PRICE_MAX);
    setDebouncedMaxPrice(PRICE_MAX);
    setPriceSort("none");
    setCurrentPage(1);
  };

  /* ── derived data ── */
  const availableCategories = useMemo(() => {
    const cats = new Set(["All", ...apiCategories]);
    products.forEach((p) => { if (p.category && apiCategories.includes(p.category)) cats.add(p.category); });
    return Array.from(cats).filter(cat => cat !== "OVERSIZED GRAPHIC T-SHIRT");
  }, [products, apiCategories]);

  const genderSubcategories = useMemo(() => {
    if (selectedGender === "All") return [];
    const gl = selectedGender.toLowerCase();
    const sub = new Set(["All"]);
    products.forEach((p) => {
      if (String(p.gender || "").toLowerCase() === gl && p.category && apiCategories.includes(p.category)) {
        sub.add(p.category);
      }
    });
    return Array.from(sub).filter(cat => cat !== "OVERSIZED GRAPHIC T-SHIRT");
  }, [products, apiCategories, selectedGender]);

  const availableColors = useMemo(() => {
    const colors = new Set(STATIC_COLORS.map((c) => c.name));
    products.forEach((p) => p.colors?.forEach((c) => colors.add(c)));
    return Array.from(colors).sort();
  }, [products]);

  const getProductSizes = (p: ProductRow) => {
    const out = new Set<string>();
    p.sizes?.forEach((s) => { const v = String(s || "").trim(); if (v) out.add(v); });
    p.sizeInventory?.forEach((si) => {
      const qty = typeof si?.qty === "number" ? si.qty : si?.qty == null ? undefined : Number(si.qty);
      if (typeof qty === "number" && qty <= 0) return;
      const label = String(si?.label || "").trim();
      const code  = String(si?.code  || "").trim();
      if (label) out.add(label);
      if (code && code !== label) out.add(code);
    });
    return Array.from(out);
  };

  const productHasSizeInStock = (p: ProductRow, size: string) => {
    const wanted = String(size || "").trim().toLowerCase();
    if (!wanted || wanted === "all") return true;
    if (Array.isArray(p.sizeInventory) && p.sizeInventory.length > 0) {
      return p.sizeInventory.some((si) => {
        const qty = typeof si?.qty === "number" ? si.qty : si?.qty == null ? undefined : Number(si.qty);
        if (typeof qty === "number" && qty <= 0) return false;
        return (
          String(si?.label || "").trim().toLowerCase() === wanted ||
          String(si?.code  || "").trim().toLowerCase() === wanted
        );
      });
    }
    return Array.isArray(p.sizes)
      ? p.sizes.some((s) => String(s || "").trim().toLowerCase() === wanted)
      : false;
  };

  const availableSizes = useMemo(() => {
    const sizes = new Set<string>();
    products.forEach((p) => getProductSizes(p).forEach((s) => sizes.add(s)));
    const order = ["XS", "S", "M", "L", "XL"];
    return ["All", ...order.filter((s) => order.includes(s) || sizes.has(s))];
  }, [products]);

  /* ── client-side filter + sort ── */
  const filteredProducts = useMemo(() => {
    let r = products;

    // Search filtering - case-insensitive and handles variations like tshirt/t-shirt/t shirt
    if (searchQuery.trim()) {
      const normalizedQuery = searchQuery.toLowerCase().replace(/[-\s]/g, '');
      const queryLower = searchQuery.toLowerCase();

      // Split into individual words for partial matching
      const words = searchQuery.toLowerCase().split(/\s+/).filter(w => w.length > 0);

      // Create variations to handle t-shirt/tshirt/t shirt
      const variations = [queryLower];
      if (queryLower.includes('tshirt')) {
        variations.push(queryLower.replace(/tshirt/g, 't-shirt'));
        variations.push(queryLower.replace(/tshirt/g, 't shirt'));
      }
      if (queryLower.includes('t-shirts')) {
        variations.push(queryLower.replace(/t-shirts/g, 'tshirt'));
        variations.push(queryLower.replace(/t-shirts/g, 't shirt'));
      }

      r = r.filter((p) => {
        const title = (p.title || p.name || '').toLowerCase();
        const category = (p.category || '').toLowerCase();

        // Check if any variation matches
        const variationMatch = variations.some(variation =>
          title.includes(variation) ||
          category.includes(variation) ||
          title.includes(normalizedQuery) ||
          category.includes(normalizedQuery)
        );

        // Check if any individual word matches
        const wordMatch = words.some(word =>
          title.includes(word) ||
          category.includes(word)
        );

        return variationMatch || wordMatch;
      });
    }

    if (selectedGenderSubcategory !== "All" && selectedGender !== "All") {
      const ns = normalizeCategory(selectedGenderSubcategory);
      r = r.filter((p) => {
        const productGender = p.gender;
        // Handle both array format (new) and string format (old for backward compatibility)
        let genderMatch = false;
        if (Array.isArray(productGender)) {
          genderMatch = productGender.includes(selectedGender.toLowerCase());
        } else {
          genderMatch = String(productGender || "").toLowerCase() === selectedGender.toLowerCase();
        }

        // Use partial matching for subcategory
        const normalizedProductCategory = normalizeCategory(p.category || "");
        // Exact match first
        if (normalizedProductCategory === ns) return genderMatch;
        // Partial match - check if selected subcategory words appear in product category
        const selectedWords = selectedGenderSubcategory.toLowerCase().split(/\s+/).filter(w => w.length > 0);
        const productCategoryLower = (p.category || "").toLowerCase();
        const categoryMatch = selectedWords.some(word => productCategoryLower.includes(word));

        return genderMatch && categoryMatch;
      });
    } else {
      const nc = normalizeCategory(selectedCategory);
      if (nc !== "all") {
        // Use partial matching for categories - if selected category is "oversized tshirts", match "OVERSIZED GRAPHIC T-SHIRTS"
        const normalizedSelected = selectedCategory.toLowerCase().replace(/[-\s]/g, '');
        r = r.filter((p) => {
          const normalizedProductCategory = normalizeCategory(p.category || "");
          // Exact match first
          if (normalizedProductCategory === nc) return true;
          // Partial match - check if selected category words appear in product category
          const selectedWords = selectedCategory.toLowerCase().split(/\s+/).filter(w => w.length > 0);
          const productCategoryLower = (p.category || "").toLowerCase();
          return selectedWords.some(word => productCategoryLower.includes(word));
        });
      }
      if (selectedGender !== "All") {
        r = r.filter((p) => {
          const productGender = p.gender;
          // Handle both array format (new) and string format (old for backward compatibility)
          if (Array.isArray(productGender)) {
            return productGender.includes(selectedGender.toLowerCase());
          } else {
            return String(productGender || "").toLowerCase() === selectedGender.toLowerCase();
          }
        });
      }
    }

    if (selectedColors.length > 0) {
      r = r.filter((p) =>
        p.colors?.some((c) => selectedColors.some((sc) => c.toLowerCase() === sc.toLowerCase()))
      );
    }

    if (selectedSize !== "All") r = r.filter((p) => productHasSizeInStock(p, selectedSize));

    // Use debouncedMaxPrice to avoid lag during slider drag
    r = r.filter((p) => (p.price || 0) <= debouncedMaxPrice);

    if (priceSort === "low-to-high")  r = [...r].sort((a, b) => (a.price || 0) - (b.price || 0));
    if (priceSort === "high-to-low")  r = [...r].sort((a, b) => (b.price || 0) - (a.price || 0));

    return r;
  }, [products, searchQuery, selectedCategory, selectedGender, selectedGenderSubcategory, selectedColors, selectedSize, debouncedMaxPrice, priceSort]);

  const PRODUCTS_PER_PAGE = isMobile ? 8 : 16;
  const totalPages = Math.ceil(filteredProducts.length / PRODUCTS_PER_PAGE);
  const startIdx   = (currentPage - 1) * PRODUCTS_PER_PAGE;
  const paginatedProducts = filteredProducts.slice(startIdx, startIdx + PRODUCTS_PER_PAGE);

  const pageTitle    = location.state?.fromFooter ? "All Products" : (sortBy === "newest" ? "New Arrivals" : "Shop All");
  const pageSubtitle = location.state?.fromFooter ? "Discover our curated collection" : (sortBy === "newest" ? "Discover our latest additions" : "Browse our complete collection");

  /* ════════════════════════════════════════════════════════════════
     FILTER PANEL — shared by Sheet (mobile) and Sidebar (desktop)
  ═══════════════════════════════════════════════════════════════ */
  const FilterPanel = ({ onClose }: { onClose?: () => void }) => (
    <div className="flex flex-col gap-5">
      <style>{`
        /* All selectors scoped to .kc-fp to avoid leaking into page */
        .kc-fp .fp-trigger {
          display: flex;
          justify-content: space-between;
          align-items: center;
          width: 100%;
          padding: 10px 0;
          font-size: 15px;
          font-weight: 600;
          color: #111827;
          background: none;
          border: none;
          border-bottom: 1px solid #e5e7eb;
          cursor: pointer;
          transition: color 0.15s;
        }
        .kc-fp .fp-trigger:hover { color: #111827; }
        .kc-fp .fp-trigger:focus { outline: none; }

        .kc-fp .fp-opt {
          width: 100%;
          display: flex;
          align-items: center;
          padding: 7px 12px;
          border-radius: 7px;
          font-size: 14px;
          font-weight: 400;
          cursor: pointer;
          background: transparent;
          border: none;
          color: #111827;
          transition: background 0.13s, color 0.13s;
          text-align: left;
        }
        .kc-fp .fp-opt:hover { background: #f3f4f6; }
        .kc-fp .fp-opt:focus { outline: none; }
        .kc-fp .fp-opt:focus-visible { outline: 2px solid #ba8c5c; outline-offset: 1px; }
        .kc-fp .fp-opt.sel {
          background: #111827;
          color: #fff;
          font-weight: 500;
        }
        .kc-fp .fp-opt.sel:hover { background: #374151; }

        .kc-fp .fp-clear {
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 9px 16px;
          border-radius: 8px;
          border: 1.5px solid #e5e7eb;
          background: #fff;
          font-size: 14px;
          font-weight: 500;
          color: #374151;
          cursor: pointer;
          transition: border-color 0.2s, background 0.2s;
        }
        .kc-fp .fp-clear:hover { border-color: #ba8c5c; background: #faf7f2; color: #111; }

        .kc-fp .fp-color-row {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 5px 0;
        }
        .kc-fp .fp-color-row input[type="checkbox"] {
          width: 16px; height: 16px;
          accent-color: #111827;
          cursor: pointer;
          flex-shrink: 0;
        }
        .kc-fp .fp-color-row label {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 13.5px;
          color: #374151;
          cursor: pointer;
          user-select: none;
        }
        .kc-fp .fp-swatch {
          width: 16px; height: 16px;
          border-radius: 50%;
          border: 1px solid rgba(0,0,0,0.2);
          flex-shrink: 0;
        }
        .kc-fp .fp-show-more {
          background: none; border: none;
          padding: 6px 0;
          font-size: 13px;
          color: #ba8c5c;
          cursor: pointer;
          font-weight: 500;
          text-decoration: underline;
          text-underline-offset: 2px;
        }
        .kc-fp .fp-show-more:hover { color: #6b4423; }

        /* Single-thumb price slider */
        .kc-fp .fp-price-label {
          display: flex;
          justify-content: space-between;
          margin-top: 8px;
          font-size: 12px;
          color: #6b7280;
        }
      `}</style>
      

      <div className="kc-fp flex flex-col gap-5">

        {/* Clear */}
        <button className="fp-clear" onClick={() => { resetFilters(); onClose?.(); }}>
          <XCircle className="w-4 h-4" /> Clear Filters
        </button>

        {/* Categories */}
        <Collapsible open={isCategoriesOpen} onOpenChange={setIsCategoriesOpen}>
          <CollapsibleTrigger asChild>
            <button className="fp-trigger">
              Categories
              {isCategoriesOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </CollapsibleTrigger>
          <CollapsibleContent className="pt-2 pb-1 space-y-1">
            {availableCategories.map((cat) => (
              <button
                key={cat}
                className={`fp-opt${selectedCategory === cat ? " sel" : ""}`}
                onClick={() => { setSelectedCategory(cat); setSelectedGenderSubcategory("All"); setCurrentPage(1); onClose?.(); }}
              >{cat}</button>
            ))}
          </CollapsibleContent>
        </Collapsible>

        {/* Gender */}
        <Collapsible open={isGenderOpen} onOpenChange={setIsGenderOpen}>
          <CollapsibleTrigger asChild>
            <button className="fp-trigger">
              Gender
              {isGenderOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </CollapsibleTrigger>
          <CollapsibleContent className="pt-2 pb-1 space-y-1">
            {["All","Male","Female"].map((g) => (
              <button
                key={g}
                className={`fp-opt${selectedGender === g ? " sel" : ""}`}
                onClick={() => { setSelectedGender(g); setSelectedGenderSubcategory("All"); setCurrentPage(1); onClose?.(); }}
              >{g}</button>
            ))}
          </CollapsibleContent>
        </Collapsible>

        {/* Gender Subcategories */}
        {selectedGender !== "All" && genderSubcategories.length > 1 && (
          <Collapsible open={isGenderCatOpen} onOpenChange={setIsGenderCatOpen}>
            <CollapsibleTrigger asChild>
              <button className="fp-trigger">
                {selectedGender} Categories
                {isGenderCatOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
            </CollapsibleTrigger>
            <CollapsibleContent className="pt-2 pb-1 space-y-1">
              {genderSubcategories.map((s) => (
                <button
                  key={s}
                  className={`fp-opt${selectedGenderSubcategory === s ? " sel" : ""}`}
                  onClick={() => { setSelectedGenderSubcategory(s); setSelectedCategory("All"); setCurrentPage(1); onClose?.(); }}
                >{s}</button>
              ))}
            </CollapsibleContent>
          </Collapsible>
        )}

        {/* Color */}
        <Collapsible open={isColorOpen} onOpenChange={setIsColorOpen}>
          <CollapsibleTrigger asChild>
            <button className="fp-trigger">
              Color
              {isColorOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </CollapsibleTrigger>
          <CollapsibleContent className="pt-2 pb-1">
            {(showAllColors ? availableColors : availableColors.slice(0, 10)).map((color) => {
              const hex = STATIC_COLORS.find((c) => c.name === color)?.hex ?? "#808080";
              return (
                <div key={color} className="fp-color-row">
                  <input
                    type="checkbox"
                    id={`ck-${color}`}
                    checked={selectedColors.includes(color)}
                    onChange={() => {
                      setSelectedColors((prev) =>
                        prev.includes(color) ? prev.filter((c) => c !== color) : [...prev, color]
                      );
                      setCurrentPage(1);
                    }}
                  />
                  <label htmlFor={`ck-${color}`}>
                    <span className="fp-swatch" style={{ backgroundColor: hex }} />
                    {color}
                  </label>
                </div>
              );
            })}
            {availableColors.length > 10 && (
              <button className="fp-show-more" onClick={() => setShowAllColors((v) => !v)}>
                {showAllColors ? "Show Less" : `Show ${availableColors.length - 10} More`}
              </button>
            )}
          </CollapsibleContent>
        </Collapsible>

        {/* Size */}
        <Collapsible open={isSizeOpen} onOpenChange={setIsSizeOpen}>
          <CollapsibleTrigger asChild>
            <button className="fp-trigger">
              Size
              {isSizeOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </CollapsibleTrigger>
          <CollapsibleContent className="pt-2 pb-1 space-y-1">
            {availableSizes.map((sz) => (
              <button
                key={sz}
                className={`fp-opt${selectedSize === sz ? " sel" : ""}`}
                onClick={() => { setSelectedSize(sz); setCurrentPage(1); onClose?.(); }}
              >{sz}</button>
            ))}
          </CollapsibleContent>
        </Collapsible>

        {/* Price — SINGLE THUMB max-price slider */}
        <Collapsible open={isPriceOpen} onOpenChange={setIsPriceOpen}>
          <CollapsibleTrigger asChild>
            <button className="fp-trigger">
              Price
              {isPriceOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </CollapsibleTrigger>
          <CollapsibleContent className="pt-4 pb-2">
            <div style={{ width: "100%", paddingRight: "12px" }}>
              <Slider
                min={0}
                max={PRICE_MAX}
                step={1}
                value={[maxPrice]}
              onValueChange={([val]: number[]) => {
                setMaxPrice(val);
              }}
              onValueCommit={([val]: number[]) => {
                setDebouncedMaxPrice(val);
              }}
                className="w-full"
              />
            </div>
            <div className="fp-price-label">
              <span>₹0</span>
              <span>Up to ₹{maxPrice.toLocaleString("en-IN")}</span>
            </div>
          </CollapsibleContent>
        </Collapsible>

        {/* Sort By Price */}
        <Collapsible defaultOpen>
          <CollapsibleTrigger asChild>
            <button className="fp-trigger">
              Sort By Price <ChevronDown className="w-4 h-4" />
            </button>
          </CollapsibleTrigger>
          <CollapsibleContent className="pt-3 pb-2">
            <Select value={priceSort} onValueChange={(v) => { setPriceSort(v); setCurrentPage(1); }}>
              <SelectTrigger className="w-full h-10 border border-gray-200 rounded-lg bg-white text-sm font-medium text-gray-800 focus:ring-2 focus:ring-[#ba8c5c] focus:border-[#ba8c5c]">
                <SelectValue placeholder="Sort by price" />
              </SelectTrigger>
              <SelectContent className="bg-white border border-gray-200 shadow-lg rounded-lg z-[9999]">
                <SelectItem value="none">Default</SelectItem>
                <SelectItem value="low-to-high">Price: Low to High</SelectItem>
                <SelectItem value="high-to-low">Price: High to Low</SelectItem>
              </SelectContent>
            </Select>
          </CollapsibleContent>
        </Collapsible>

      </div>{/* end kc-fp */}
    </div>
  );

  /* ════════════════════════════════════════════════════════════════
     RENDER
  ═══════════════════════════════════════════════════════════════ */
  return (
    /*
      FIX: Removed bg-background from outer div — that Tailwind var was
      resolving to #ffffff in light mode and making the whole page white.
      Using a very light neutral instead that won't clash with any theme.
    */
    <div className="min-h-screen" style={{ backgroundColor: "var(--background, #f9fafb)" }}>
      <Navbar />

      <main className="container mx-auto px-3 sm:px-4 pt-32 pb-12 md:pt-36 lg:pt-40">

        {/* Page heading */}
        <div className="text-center mb-12">
          <h1 className="text-3xl sm:text-5xl md:text-6xl font-black tracking-tighter mb-3">
            {pageTitle}
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground">{pageSubtitle}</p>
        </div>

        {/* ── Top bar (desktop) ── */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 mb-8">
          <div className="flex-1 hidden sm:flex justify-center">
            <SearchInput value={searchInput} onChange={setSearchInput} placeholder="Search products or categories…" className="w-full max-w-sm" />
          </div>

          <div className="hidden sm:flex items-center gap-3">
            <Select value={priceSort} onValueChange={(v) => { setPriceSort(v); setCurrentPage(1); }}>
              <SelectTrigger className="w-[160px] md:w-[200px] h-10 border-2 border-gray-200 hover:border-[#ba8c5c] bg-white rounded-md font-medium">
                <SelectValue placeholder="Sort by price" />
              </SelectTrigger>
              <SelectContent className="bg-white border-2 border-gray-200 shadow-xl rounded-md z-[9999]">
                <SelectItem value="none">Sort</SelectItem>
                <SelectItem value="low-to-high">Price: Low to High</SelectItem>
                <SelectItem value="high-to-low">Price: High to Low</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* ── Mobile bar: Sort left | Filter right ── */}
        <div className="lg:hidden flex justify-between items-center mb-8">
          <Select value={priceSort} onValueChange={(v) => { setPriceSort(v); setCurrentPage(1); }}>
            <SelectTrigger className="w-[120px] h-9 border-2 border-gray-200 hover:border-[#ba8c5c] bg-white rounded-md font-medium text-sm">
              <SelectValue placeholder="Sort" />
            </SelectTrigger>
            <SelectContent className="bg-white border-2 border-gray-200 shadow-xl rounded-md z-[9999]">
              <SelectItem value="none">Sort</SelectItem>
              <SelectItem value="low-to-high">Price: Low to High</SelectItem>
              <SelectItem value="high-to-low">Price: High to Low</SelectItem>
            </SelectContent>
          </Select>

          {/* Mobile filter sheet */}
          <Sheet open={isFilterSheetOpen} onOpenChange={setIsFilterSheetOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" className="flex items-center">
                <Filter className="w-4 h-4 mr-2" /> Filters <ChevronDown className="w-4 h-4 ml-2" />
              </Button>
            </SheetTrigger>

            {/*
              FIX: Hardcoded white bg via inline style.
              SheetContent's default bg-background can go transparent depending on theme.
            */}
            <SheetContent
              side="left"
              className="w-64 sm:w-80 flex flex-col p-0 gap-0 border-r border-gray-200"
              style={{ backgroundColor: "#ffffff", color: "#111827" }}
            >
              {/* Fixed header */}
              <div className="flex-shrink-0 px-5 py-4 border-b border-gray-100" style={{ backgroundColor: "#ffffff" }}>
                <SheetTitle style={{ color: "#111827", fontSize: "16px", fontWeight: 600 }}>
                  Filter Products
                </SheetTitle>
              </div>

              {/* Scrollable content */}
              <div className="flex-1 overflow-y-auto px-5 pb-8 pt-4" style={{ backgroundColor: "#ffffff" }}>
                <FilterPanel onClose={() => setIsFilterSheetOpen(false)} />
              </div>
            </SheetContent>
          </Sheet>
        </div>

        {/* ── Main layout ── */}
        <div className="flex flex-col lg:flex-row gap-6 sm:gap-8">

          {/* Desktop sidebar */}
          <aside className="hidden lg:block shrink-0" style={{ width: "220px", minWidth: "220px" }}>
            <div className="sticky top-24 max-h-[calc(100vh-6rem)] overflow-y-auto" style={{ width: "100%" }}>
              <FilterPanel />
            </div>
          </aside>

          {/* Products grid */}
          <div className="flex-grow">
            {loading ? (
              <div className="text-center py-12 text-muted-foreground">Loading products…</div>
            ) : paginatedProducts.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">No products found</div>
            ) : (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3">
                  {paginatedProducts.map((p) => {
                    const card = mapToCard(p);
                    return <ProductCard key={card.id} {...card} />;
                  })}
                </div>

                {totalPages > 1 && (
                  <div className="flex justify-center mt-12">
                    <Pagination
                      currentPage={currentPage}
                      totalPages={totalPages}
                      onPageChange={(page) => {
                        window.scrollTo({ top: 0, behavior: "smooth" });
                        setCurrentPage(page);
                      }}
                    />
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </main>

      <RecentReviewsSection />
      <Footer />
    </div>
  );
};

export default Shop;