import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { Heart } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { useWishlist } from '@/hooks/useWishlist';
import { api } from '@/lib/api';

type ProductRow = {
  _id?: string;
  id?: string;
  title?: string;
  name?: string;
  price?: number;
  originalPrice?: number;
  discount?: { type: 'flat' | 'percentage'; value: number };
  category?: string;
  stock?: number;
  image_url?: string;
  images?: string[];
  slug?: string;
  isBestSeller?: boolean;
};

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';
const resolveImage = (src?: string) => {
  const s = String(src || '');
  if (!s) return '/placeholder.svg';
  if (s.startsWith('http')) return s;
  if (s.startsWith('/uploads') || s.startsWith('uploads')) {
    return s.startsWith('/') ? s : `/uploads/${s}`;
  }
  return s;
};

const calcFinalPrice = (price: number, discount?: { type: 'flat' | 'percentage'; value: number }) => {
  if (!discount || discount.value === 0) return price;
  if (discount.type === 'percentage') return price - (price * discount.value) / 100;
  return price - discount.value;
};

const Wishlist = () => {
  const [wishlistProducts, setWishlistProducts] = useState<ProductRow[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const { wishlistIds, removeFromWishlist } = useWishlist();
  const navigate = useNavigate();
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  useEffect(() => {
    if (wishlistIds.size === 0) { setWishlistProducts([]); setLoading(false); return; }
    fetchWishlistProducts();
  }, [user, refreshTrigger]);

  useEffect(() => {
    if (wishlistIds.size === 0) { setWishlistProducts([]); setLoading(false); return; }
    fetchWishlistProducts();
  }, [wishlistIds.size]);

  useEffect(() => {
    const handleFocus = () => { if (wishlistIds.size > 0) setRefreshTrigger(p => p + 1); };
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [wishlistIds.size]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (wishlistIds.size > 0 && !document.hidden) setRefreshTrigger(p => p + 1);
    }, 30000);
    return () => clearInterval(interval);
  }, [wishlistIds.size]);

  const fetchWishlistProducts = async () => {
    try {
      setLoading(true);
      if (wishlistIds.size === 0) { setWishlistProducts([]); return; }
      const ids = Array.from(wishlistIds);
      const results = await Promise.allSettled(ids.map((id) => api(`/api/products/${id}?_t=${Date.now()}`)));
      const products: ProductRow[] = [];
      for (let i = 0; i < results.length; i++) {
        const result = results[i];
        if (result.status === 'fulfilled') {
          const { ok, json } = result.value;
          if (ok && json?.data) products.push(json.data as ProductRow);
        }
      }
      setWishlistProducts(products);
    } catch (e: any) {
      toast.error(e?.message || 'Failed to load wishlist');
      setWishlistProducts([]);
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = async (productId: string) => {
    setWishlistProducts(prev => prev.filter(p => String(p._id || p.id || '') !== productId));
    await removeFromWishlist(productId);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      <main className="container mx-auto px-3 sm:px-4 pt-40 pb-12 md:pt-44 lg:pt-48 flex-grow">
        <div className="text-center mb-8 sm:mb-12">
          <h1 className="text-2xl sm:text-4xl md:text-6xl font-black tracking-tighter mb-2 sm:mb-4">
            My Wishlist
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">Your saved items</p>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3">
            {Array(4).fill(null).map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="aspect-[4/6] bg-gray-200 rounded-xl mb-2" />
                <div className="h-3 bg-gray-200 rounded mb-1" />
                <div className="h-3 w-2/3 bg-gray-200 rounded" />
              </div>
            ))}
          </div>
        ) : wishlistProducts.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-xs sm:text-sm text-muted-foreground mb-4">Your wishlist is empty</p>
            <button
              onClick={() => navigate('/shop')}
              className="text-xs sm:text-sm bg-primary text-primary-foreground hover:bg-primary/80 px-6 py-3 rounded-lg font-semibold transition-all duration-200 hover:scale-105 active:scale-95 shadow-md hover:shadow-lg"
            >
              Browse Products
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3">
            {wishlistProducts.map((product) => {
              const id = String(product._id || product.id || '');
              const slug = product.slug || '';
              const title = product.title || product.name || '';
              const price = Number(product.price || 0);
              const finalPrice = Math.round(calcFinalPrice(price, product.discount));
              const rawImg = product.image_url || (Array.isArray(product.images) ? product.images[0] : '') || '/placeholder.svg';

              const src = (() => {
                const image = resolveImage(rawImg);
                if (image && image.includes('cloudinary')) {
                  if (image.includes('/w_') || image.includes('/h_') || image.includes('/c_')) return image;
                  return image.replace('/upload/', '/upload/w_800,h_900,c_fill,q_auto,f_auto/');
                }
                return image;
              })();

              const productLink = slug ? `/products/${slug}` : `/products/${id}`;
              const wishlisted = true; // always true on wishlist page

              return (
                <div key={id} className="group w-full bg-white">
                  <Link to={productLink} className="block">

                    {/* Image — same as ProductCard */}
                    <div className="relative w-full aspect-[4/6] overflow-hidden rounded-xl bg-gray-100">
                      <img
                        src={src}
                        alt={title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        loading="lazy"
                      />

                      {/* Remove from Wishlist Button */}
                      <button
                        onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleRemove(id); }}
                        className="absolute top-1 -right-1 z-20 w-9 h-9 flex items-center justify-center rounded-full transition-all duration-200 hover:scale-110 active:scale-95"
                        aria-label="Remove from wishlist"
                      >
                        <Heart
                          className="h-5 w-5 transition-all drop-shadow-md"
                          fill="#ffffff"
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
                          ₹{finalPrice.toLocaleString('en-IN')}
                        </span>
                        {product.discount && product.discount.value > 0 && (
                          <>
                            <span className="text-xs text-gray-400 line-through">
                              ₹{price.toLocaleString('en-IN')}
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
        )}
      </main>
      <Footer />
    </div>
  );
};

export default Wishlist;