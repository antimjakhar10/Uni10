import React, { useState, useEffect } from 'react';
import { Loader2, ShoppingBag } from 'lucide-react';
import { ProductCard } from '@/components/ProductCard';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from '@/components/ui/carousel';
import { api } from '@/lib/api';
import { Link } from 'react-router-dom';

interface Product {
  _id: string;
  id?: string;
  title: string;
  name?: string;
  price: number;
  originalPrice?: number;
  discountedPrice?: number;
  discountPercentage?: number;
  discountAmount?: number;
  images?: string[];
  image_url?: string;
  slug?: string;
  category?: string;
  orderCount?: number;
  lastOrderedAt?: string;
  rating?: number;
  reviewCount?: number;
  isBestSeller?: boolean;
}

export default function BestSellerSection() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchBestSellers = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await api('/api/products?isBestSeller=true&limit=12&active=true');
        if (!res.ok) {
          throw new Error(res.json?.message || 'Failed to fetch best sellers');
        }
        const data = res.json.data || [];
        setProducts(data);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchBestSellers();
  }, []);

  if (loading) {
    return (
      <section className="py-16 bg-white">
        <div className="container mx-auto px-4 text-center">
          <Loader2 className="h-10 w-10 animate-spin mx-auto text-primary" />
          <p className="mt-4 text-muted-foreground">Loading best sellers...</p>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="py-16 bg-white">
        <div className="container mx-auto px-4 text-center text-destructive">
          <p>Error loading best sellers: {error}</p>
        </div>
      </section>
    );
  }

  if (!products.length) {
    return null;
  }

  // Map products to ProductCard format
  const mapToCard = (product: Product) => {
    const id = product._id || product.id || '';
    const title = product.title || product.name || 'Product';
    const price = product.price || 0;
    const originalPrice = product.originalPrice || product.discountedPrice || undefined;
    const image = product.images?.[0] || product.image_url || '/placeholder.svg';
    const slug = product.slug || id;
    
    return {
      id,
      name: title,
      category: product.category || '',
      price,
      originalPrice,
      image,
      slug,
      rating: product.rating || 5.0,
      isBestSeller: product.isBestSeller || true,
    };
  };

  return (
    <section className="py-5 sm:py-4 lg:py-10 bg-white">
      {/* Section Header */}
      <div className="text-center  mb-6 lg:mb-10 space-y-3">
        <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight mb-4 text-foreground">
          Best Seller
        </h2>
      </div>

      {/* Products Carousel */}
      <div className="relative  md:px-8">
        <Carousel opts={{ align: "start", loop: true }} className="w-full">
          <CarouselContent className="-ml-1 md:-ml-2 mr-1 md:mr-2">
            {products.map((product) => {
              const card = mapToCard(product);
              const to = `/products/${card.slug}`;
              return (
                <CarouselItem
                  key={String(product._id || product.id)}
                  className="pl-2 md:pl-2 basis-1/2 md:basis-1/3 lg:basis-1/4"
                >
                  <ProductCard {...card} to={to} />
                </CarouselItem>
              );
            })}
          </CarouselContent>
          
          {/* Navigation Buttons - Desktop */}
          <div className="hidden md:flex gap-2 absolute -top-[72px] right-0">
            <CarouselPrevious className="static translate-y-0 h-10 w-10 rounded-full border-2 border-gray-300 hover:border-orange-600 hover:bg-orange-50 transition-all" />
            <CarouselNext className="static translate-y-0 h-10 w-10 rounded-full border-2 border-gray-300 hover:border-orange-600 hover:bg-orange-50 transition-all" />
          </div>
        </Carousel>
      </div>

      {/* View All Link */}
      <div className="text-center mt-4 md:mt-10">
        <Link
          to="/best-sellers"
          className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:text-gray-900 transition-colors group"
        > 
          <ShoppingBag className="h-4 w-4" />
          View All Best Sellers
        </Link>
      </div>
    </section>
  );
}