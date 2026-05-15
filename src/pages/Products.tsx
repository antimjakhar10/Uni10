import { useState, useEffect, useMemo } from 'react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Link, useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/lib/api';
import { ProductCard } from '@/components/ProductCard';

type ProductRow = {
  _id?: string;
  id?: string;
  title?: string;
  name?: string;
  description?: string;
  price?: number;
  originalPrice?: number;
  category?: string;
  stock?: number;
  image_url?: string;
  images?: string[];
  slug?: string;
  discount?: {
    type: 'flat' | 'percentage';
    value: number;
  };
  updatedAt?: string;
  rating?: number;
  isBestSeller?: boolean;
};

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';
const resolveImage = (src?: string) => {
  const s = String(src || '');
  if (!s) return '/placeholder.svg';
  if (s.startsWith('http')) {
    const separator = s.includes('?') ? '&' : '?';
    return `${s}${separator}_t=${Date.now()}`;
  }
  return s.startsWith('/') ? s : `/uploads/${s}`;
};

function Products() {
  const location = useLocation();
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const [productUpdateKey, setProductUpdateKey] = useState(0);

  const categories = useMemo(() => {
    // Static categories: All and Oversized tshirt
    return ['All', 'Oversized Graphic T-shirt'];
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [productUpdateKey]);

  useEffect(() => {
    // Check if navigation came from footer
    if (location.state?.fromFooter) {
      setSelectedCategory('All');
    }
  }, [location.state]);

  useEffect(() => {
    const handleProductCreated = () => {
      console.log('productCreated event received in Products.tsx - refreshing products');
      setProductUpdateKey(prev => prev + 1);
    };

    window.addEventListener("productCreated", handleProductCreated);

    return () => {
      window.removeEventListener("productCreated", handleProductCreated);
    };
  }, []);

  const fetchProducts = async () => {
    console.log('fetchProducts called in Products.tsx with productUpdateKey:', productUpdateKey);
    try {
      const cacheBuster = Date.now() + Math.random();
      const { ok, json } = await api(`/api/products?_t=${cacheBuster}&_r=${Math.random()}`);
      if (!ok) throw new Error(json?.message || json?.error || 'Failed to load');
      const list = Array.isArray(json?.data) ? (json.data as ProductRow[]) : [];
      
      setProducts(list);
    } catch (e: any) {
      toast.error(e?.message || 'Failed to load products');
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  const addToWishlist = async (productId: string) => {
    if (!user) {
      toast.error('Please sign in to add to wishlist');
      return;
    }
    try {
      const userId = String((user as any).id || (user as any)._id || '');
      const { ok, json } = await api('/api/wishlist', {
        method: 'POST',
        body: JSON.stringify({ userId, productId }),
      });
      if (!ok) throw new Error(json?.message || json?.error || 'Failed to add');
      toast.success('Added to wishlist');
    } catch (e: any) {
      const msg = (e?.message || '').toLowerCase();
      if (msg.includes('already') || msg.includes('duplicate') || msg.includes('exists')) {
        toast.error('Already in wishlist');
      } else {
        toast.error(e?.message || 'Failed to add to wishlist');
      }
    }
  };

  // Helper function to calculate discounted price
  const getDiscountedPrice = (product: ProductRow) => {
    const basePrice = Number(product.price || 0);
    if (product?.discount?.value > 0 && product.discount.type === "percentage") {
      return Math.round(basePrice - (basePrice * product.discount.value) / 100);
    }
    if (product?.discount?.value > 0 && product.discount.type === "flat") {
      return Math.max(0, basePrice - product.discount.value);
    }
    return basePrice;
  };

  const filteredProducts = (() => {
    if (selectedCategory === 'All') {
      return products;
    }
    if (selectedCategory === 'Oversized Graphic T-shirt') {
      return products.filter((p) => {
        const catName = String(p.category || '').toLowerCase();
        // Match products with "oversized graphic tshirt" or similar
        return catName.includes('oversized') && catName.includes('graphic') && (catName.includes('tshirt') || catName.includes('t-shirt'));
      });
    }
    return products.filter((p) => p.category === selectedCategory);
  })();

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main className="container mx-auto px-3 sm:px-4 pt-24 pb-12">
        {/* Header Section */}
        <div className="text-center mb-8 sm:mb-12 mt-8">
          <h1 className="text-2xl sm:text-4xl md:text-5xl font-bold tracking-tight mb-2 sm:mb-4 bg-gradient-to-r from-gray-900 to-gray-600 bg-clip-text text-black">
            All Products
          </h1>
          <p className="text-gray-500 text-sm sm:text-base max-w-2xl mx-auto">
            Discover our curated collection of premium products
          </p>
        </div>

        {/* Category Filters */}
        <div className="flex flex-wrap gap-2 justify-center mb-8 sm:mb-12">
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => setSelectedCategory(category)}
              className={`text-xs sm:text-sm h-8 sm:h-10 px-3 sm:px-5 rounded-full transition-all duration-300 border ${
                selectedCategory === category
                  ? 'bg-white text-black border-black hover:bg-gray-100'
                  : 'bg-white text-gray-700 border-gray-300 hover:border-gray-400 hover:text-gray-900'
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        {/* Products Grid */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="text-center">
              <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
              <p className="mt-4 text-gray-500 text-sm sm:text-base">Loading products...</p>
            </div>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-gray-500 text-base">No products found in this category.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-6">
            {filteredProducts.map((product) => {
              const id = String(product._id || product.id || '');
              const title = product.title || product.name || '';
              const rawImg = product.image_url || (Array.isArray(product.images) ? product.images[0] : '') || '/placeholder.svg';
              const img = resolveImage(rawImg);
              const finalPrice = getDiscountedPrice(product);
              const hasDiscount = product?.discount?.value > 0;
              const originalPriceValue = hasDiscount ? Number(product.price || 0) : undefined;
              
              return (
                <ProductCard
                  key={id}
                  id={id}
                  name={title}
                  price={finalPrice}
                  originalPrice={originalPriceValue}
                  image={img}
                  images={product.images}
                  category={product.category || ''}
                  slug={product.slug}
                  rating={product.rating || 4}
                  isBestSeller={product.isBestSeller || false}
                  stock={product.stock || 0}
                  description={product.description}
                />
              );
            })}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}

export default Products;