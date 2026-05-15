import { useEffect, useState } from 'react';
import { Star, Loader2, Quote, ChevronDown, ChevronUp, User, Calendar, X, ZoomIn } from 'lucide-react';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";

// Add this type for the API utility
declare const api: (url: string) => Promise<{ok: boolean, json: any}>;

interface Review {
  _id: string;
  text: string;
  rating: number;
  productId: {
    _id: string;
    title: string;
    slug: string;
    images?: string[];
  };
  userId: {
    _id: string;
    name?: string;
    email?: string;
    profileImage?: string;
  };
  username?: string;
  email?: string;
  createdAt: string;
  images?: string[];
}

interface ReviewCardProps {
  review: Review;
  color: 'footer-dark' | 'footer-light';
  isExpanded: boolean;
  onToggleExpand: () => void;
}

const ReviewCard = ({ review, color, isExpanded, onToggleExpand }: ReviewCardProps) => {
  const needsTruncation = review.text.length > 150;
  const formattedDate = new Date(review.createdAt).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  return (
    <>
      <div className="group relative bg-white rounded-2xl p-4 sm:p-6 h-full flex flex-col shadow-lg hover:shadow-2xl transition-all duration-500 hover:-translate-y-2 border border-gray-100 overflow-hidden">
        
        {/* Gradient Background Effect */}
        <div className="absolute inset-0 bg-gradient-to-br from-gray-50 via-white to-gray-50 opacity-0 group-hover:opacity-100 transition-opacity duration-700 rounded-2xl" />
        
        {/* Top Accent Line */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-gray-900 via-gray-600 to-gray-900 transform scale-x-0 group-hover:scale-x-100 transition-transform duration-700 origin-left rounded-t-2xl" />

        {/* Review Images - Full Width Cover */}
      {review.images && review.images.length > 0 && (
        <div className="relative z-10 -mx-4 sm:-mx-6 mb-4">
          <div className="relative h-32 sm:h-40 overflow-hidden rounded-t-2xl bg-gray-50">
            {review.images.length === 1 ? (
              <img
                src={review.images[0]}
                alt="Review image"
                className="w-full h-full object-contain cursor-pointer hover:scale-105 transition-transform duration-500"
                onClick={() => setSelectedImage(review.images[0])}
                loading="lazy"
              />
            ) : (
              <div className="flex gap-2 h-full overflow-x-auto">
                {review.images.map((image, index) => (
                  <div 
                    key={index} 
                    className="relative flex-shrink-0 w-full cursor-pointer"
                    onClick={() => setSelectedImage(image)}
                  >
                    <img
                      src={image}
                      alt={`Review image ${index + 1}`}
                      className="w-full h-full object-contain hover:scale-105 transition-transform duration-500"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-black/30 opacity-0 hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                      <ZoomIn className="h-8 w-8 text-white" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

        {/* Quote Icon Top */}
        <div className="absolute top-4 left-4 z-10">
          <Quote className="h-6 w-6 text-gray-200 group-hover:text-gray-300 transition-colors duration-300 transform rotate-180" />
        </div>

        {/* Review Text */}
        <div className="relative z-10 flex-1 flex flex-col mb-4 pt-8 overflow-y-auto max-h-[200px]">
          <div className={`text-gray-700 text-[15px] leading-relaxed font-normal break-words whitespace-normal ${
            !isExpanded && needsTruncation 
              ? 'line-clamp-4 sm:line-clamp-5' 
              : ''
          }`}>
            <span className="text-gray-400 text-xl leading-none mr-1">"</span>
            {review.text}
            <span className="text-gray-400 text-xl leading-none ml-1">"</span>
          </div>
          
          {needsTruncation && (
            <button
              onClick={onToggleExpand}
              className="sm:hidden mt-4 flex items-center gap-2 text-gray-600 hover:text-black text-sm font-semibold transition-all duration-200 self-start group/btn"
            >
              {isExpanded ? (
                <>
                  <span>Read less</span>
                  <ChevronUp className="h-4 w-4 group-hover/btn:-translate-y-0.5 transition-transform" />
                </>
              ) : (
                <>
                  <span>Read more</span>
                  <ChevronDown className="h-4 w-4 group-hover/btn:translate-y-0.5 transition-transform" />
                </>
              )}
            </button>
          )}
        </div>

        {/* User Info Section */}
        <div className="relative z-10 space-y-3 pt-5 border-t border-gray-100 mt-auto">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              {/* Avatar */}
              <div className="w-10 h-10 bg-gradient-to-br from-gray-800 to-gray-600 rounded-full flex items-center justify-center shadow-md flex-shrink-0">
                <User className="h-5 w-5 text-white" />
              </div>
              
              <div className="flex-1 min-w-0">
                <p className="text-gray-900 font-bold text-base tracking-wide truncate">
                  {review.username || review.userId?.name || 'Anonymous'}
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <Calendar className="h-3 w-3 text-gray-400 flex-shrink-0" />
                  <p className="text-xs text-gray-500 truncate">{formattedDate}</p>
                </div>
              </div>
            </div>
            
            {/* Rating Badge */}
            <div className="bg-gray-900 text-white px-2.5 py-1 rounded-lg text-xs font-bold flex-shrink-0 ml-2">
              {review.rating.toFixed(1)}
            </div>
          </div>
          
          {/* Rating Stars */}
          <div className="flex items-center gap-1">
            {[...Array(5)].map((_, i) => (
              <Star
                key={i}
                className={`h-4 w-4 transition-all duration-300 ${
                  i < Math.floor(review.rating)
                    ? 'fill-gray-900 text-gray-900' 
                    : i < review.rating
                    ? 'fill-gray-900 text-gray-900 opacity-50'
                    : 'fill-gray-200 text-gray-200'
                } group-hover:scale-110`}
                style={{ transitionDelay: `${i * 50}ms` }}
              />
            ))}
          </div>
        </div>

        {/* Bottom Quote Icon */}
        <Quote className="absolute bottom-6 left-6 h-6 w-6 text-gray-200 group-hover:text-gray-300 transition-colors duration-300 opacity-50" />
        
        {/* Corner Accent */}
        <div className="absolute bottom-0 right-0 w-20 h-20 bg-gradient-to-tl from-gray-100 to-transparent rounded-tl-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
      </div>

      {/* Image Preview Modal */}
      {selectedImage && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => setSelectedImage(null)}
        >
          <div className="relative max-w-[90vw] max-h-[90vh]">
            <button
              onClick={() => setSelectedImage(null)}
              className="absolute -top-12 right-0 text-white hover:text-gray-300 transition-colors"
            >
              <X className="h-8 w-8" />
            </button>
            <img
              src={selectedImage}
              alt="Preview"
              className="max-w-full max-h-[90vh] object-contain rounded-2xl shadow-2xl"
              loading="lazy"
            />
            <button
              onClick={() => setSelectedImage(null)}
              className="absolute bottom-4 left-1/2 transform -translate-x-1/2 bg-white text-gray-900 px-6 py-2 rounded-full font-medium hover:bg-gray-100 transition-colors shadow-lg"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default function RecentReviewsSection() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedReviews, setExpandedReviews] = useState<Set<string>>(new Set());

  useEffect(() => {
    const fetchRecentReviews = async () => {
      try {
        setLoading(true);
        console.log('🔄 Fetching recent reviews from:', '/api/reviews/recent?limit=6');
        
        if (typeof api === 'function') {
          console.log('Using api() function...');
          const { ok, json } = await api('/api/reviews/recent?limit=6');
          console.log('📊 API Response:', { ok, json });
          
          if (ok) {
            console.log('✅ Reviews received:', json.data?.length || 0);
            setReviews(json.data || []);
          } else {
            console.log('❌ API Error:', json?.message);
            setError(json?.message || 'Failed to fetch recent reviews.');
          }
        } else {
          console.log('Using fetch()...');
          const response = await fetch('/api/reviews/recent?limit=6');
          
          const contentType = response.headers.get('content-type');
          console.log('📋 Response Status:', response.status);
          console.log('📋 Content-Type:', contentType);
          
          if (!contentType || !contentType.includes('application/json')) {
            const text = await response.text();
            console.error('❌ Server returned non-JSON response');
            console.log('Response preview:', text.substring(0, 200));
            throw new Error('API endpoint not found or not returning JSON.');
          }
          
          const json = await response.json();
          console.log('📊 Parsed JSON:', json);
          
          if (response.ok) {
            console.log('✅ Reviews received:', json.data?.length || 0);
            setReviews(json.data || []);
          } else {
            console.log('❌ API Error:', json?.message);
            setError(json?.message || 'Failed to fetch recent reviews.');
          }
        }
      } catch (err: any) {
        console.error('💥 Fetch Exception:', err);
        setError(err.message || 'Failed to load reviews.');
      } finally {
        setLoading(false);
      }
    };

    fetchRecentReviews();
  }, []);

  if (loading) {
    return (
      <section className="py-20 bg-white relative overflow-hidden">
        <div className="absolute inset-0 opacity-30" style={{
          backgroundImage: 'radial-gradient(circle at 1px 1px, rgb(0 0 0 / 0.05) 1px, transparent 0)',
          backgroundSize: '40px 40px'
        }} />
        
        <div className="container mx-auto text-center relative z-10">
          <div className="inline-flex flex-col items-center gap-4">
            <div className="relative">
              <Loader2 className="h-12 w-12 animate-spin text-gray-900" />
              <div className="absolute inset-0 h-12 w-12 rounded-full border-2 border-gray-200 border-t-transparent animate-spin" />
            </div>
            <p className="text-sm font-medium text-gray-600 animate-pulse">Loading customer reviews...</p>
          </div>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4 max-w-2xl">
          <div className="bg-white border border-gray-200 rounded-2xl p-8 shadow-xl">
            <div className="flex items-start gap-4 mb-5">
              <div className="flex-shrink-0 w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center">
                <span className="text-gray-900 text-2xl">⚠️</span>
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-bold text-gray-900 mb-2">
                  API Not Connected
                </h3>
                <p className="text-gray-600 text-sm mb-3 leading-relaxed">{error}</p>
                <p className="text-sm text-gray-500 leading-relaxed">
                  This component is ready to use! Just copy it to your project and ensure your backend API is set up.
                </p>
              </div>
            </div>
            
            <details className="bg-gray-50 rounded-xl p-5 border border-gray-200">
              <summary className="cursor-pointer font-bold text-gray-900 text-sm mb-3 hover:text-gray-700 transition-colors">
                📋 Backend Setup Instructions
              </summary>
              <div className="space-y-4 mt-4">
                <div>
                  <p className="text-xs font-bold text-gray-900 mb-2">1. Create API Endpoint:</p>
                  <code className="block bg-white p-3 rounded-lg text-xs font-mono border border-gray-300">
                    GET /api/reviews/recent?limit=6
                  </code>
                </div>
                
                <div>
                  <p className="text-xs font-bold text-gray-900 mb-2">2. Return JSON Response:</p>
                  <pre className="bg-white p-3 rounded-lg text-xs overflow-x-auto border border-gray-300">
{`{
  "data": [
    {
      "_id": "123",
      "text": "Great product!",
      "rating": 5,
      "username": "John Doe",
      "userId": {
        "_id": "456",
        "name": "John Doe",
        "email": "john@example.com"
      },
      "createdAt": "2024-01-15",
      "images": ["https://example.com/image.jpg"]
    }
  ]
}`}
                  </pre>
                </div>
                
                <p className="text-xs text-gray-500 pt-3 border-t border-gray-300">
                  💡 Once your API is configured, this component will automatically fetch and display reviews dynamically.
                </p>
              </div>
            </details>
          </div>
        </div>
      </section>
    );
  }

  if (reviews.length === 0) {
    return (
      <section className="py-20 bg-white">
        <div className="container mx-auto text-center">
          <div className="max-w-md mx-auto bg-white rounded-2xl shadow-xl p-10 border border-gray-200">
            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-5">
              <Star className="h-10 w-10 text-gray-400" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-3">No Reviews Yet</h3>
            <p className="text-gray-600 text-sm leading-relaxed">Be the first to share your experience!</p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-20 bg-white relative overflow-hidden">
      {/* Animated Background Pattern */}
      <div className="absolute inset-0 opacity-20" style={{
        backgroundImage: 'radial-gradient(circle at 1px 1px, rgb(0 0 0 / 0.05) 1px, transparent 0)',
        backgroundSize: '40px 40px'
      }} />
      
      {/* Floating Particles */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-gray-200 rounded-full blur-3xl opacity-20 animate-pulse" />
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-gray-300 rounded-full blur-3xl opacity-20 animate-pulse delay-1000" />
      </div>
      
      <div className="container mx-auto px-4 relative z-10">
        {/* Section Header */}
        <div className="text-center mb-16 space-y-4">
          <div className="inline-flex items-center gap-2 px-5 py-2.5 bg-gray-900 text-white rounded-full mb-3 shadow-lg transform hover:scale-105 transition-transform duration-300">
            <Star className="h-4 w-4 fill-white text-white" />
            <span className="text-sm font-semibold tracking-wide">CUSTOMER REVIEWS</span>
          </div>
          
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold text-gray-900 tracking-tight">
            What our customers say
          </h2>
          
          <p className="text-gray-600 max-w-2xl mx-auto text-lg">
            Real experiences from real customers
          </p>
        </div>

        {/* Reviews Slider */}
        <div className="relative max-w-7xl mx-auto mb-16">
          <Carousel opts={{ 
            align: "start", 
            loop: true,
            dragFree: false,
            containScroll: false,
            skipSnaps: false
          }} className="w-full touch-pan-y">
            <CarouselContent className="-ml-4 md:-ml-6">
              {reviews.map((review, index) => {
                const isExpanded = expandedReviews.has(review._id);
                const toggleExpand = () => {
                  setExpandedReviews(prev => {
                    const newSet = new Set(prev);
                    if (newSet.has(review._id)) {
                      newSet.delete(review._id);
                    } else {
                      newSet.add(review._id);
                    }
                    return newSet;
                  });
                };
                return (
                  <CarouselItem 
                    key={review._id} 
                    className="pl-4 md:pl-6 basis-full sm:basis-1/2 lg:basis-1/3"
                    style={{ 
                      animation: `fadeInUp 0.6s cubic-bezier(0.4, 0, 0.2, 1) ${index * 0.1}s both` 
                    }}
                  >
                    <ReviewCard 
                      review={review} 
                      color="footer-dark" 
                      isExpanded={isExpanded}
                      onToggleExpand={toggleExpand}
                    />
                  </CarouselItem>
                );
              })}
            </CarouselContent>
            
            {/* Navigation Buttons - Desktop */}
            <div className="hidden sm:flex gap-3 absolute -top-20 right-0">
              <CarouselPrevious 
                className="static translate-y-0 h-11 w-11 rounded-full border-2 border-gray-300 bg-white text-gray-900 hover:bg-gray-900 hover:text-white hover:border-gray-900 transition-all duration-300 shadow-md hover:shadow-lg hover:scale-105 active:scale-95" 
              />
              <CarouselNext 
                className="static translate-y-0 h-11 w-11 rounded-full border-2 border-gray-300 bg-white text-gray-900 hover:bg-gray-900 hover:text-white hover:border-gray-900 transition-all duration-300 shadow-md hover:shadow-lg hover:scale-105 active:scale-95" 
              />
            </div>
            
            {/* Navigation Buttons - Mobile */}
            <div className="flex sm:hidden justify-center gap-3 mt-8">
              <CarouselPrevious 
                className="static translate-y-0 h-11 w-11 rounded-full border-2 border-gray-300 bg-white text-gray-900 hover:bg-gray-900 hover:text-white hover:border-gray-900 transition-all duration-300 shadow-md" 
              />
              <CarouselNext 
                className="static translate-y-0 h-11 w-11 rounded-full border-2 border-gray-300 bg-white text-gray-900 hover:bg-gray-900 hover:text-white hover:border-gray-900 transition-all duration-300 shadow-md" 
              />
            </div>
          </Carousel>
        </div>

        {/* Bottom Stats */}
        <div className="text-center">
          <div className="inline-flex flex-col sm:flex-row items-center gap-6 sm:gap-8 p-6 bg-white rounded-2xl shadow-lg border border-gray-100">
            <div className="flex items-center gap-3">
              <div className="flex gap-1">
                {[...Array(5)].map((_, i) => (
                  <Star 
                    key={i} 
                    className="h-5 w-5 fill-gray-900 text-gray-900" 
                  />
                ))}
              </div>
              <span className="font-bold text-gray-900 text-2xl">4.9/5</span>
            </div>
            <div className="hidden sm:block h-8 w-px bg-gray-200" />
            <div className="flex items-center gap-2">
              <span className="text-gray-700 font-medium">
                Based on {reviews.length}+ verified reviews
              </span>
            </div>
          </div>
        </div>
      </div>
      
      {/* Styles */}
      <style>{`
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(40px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        @keyframes pulse {
          0%, 100% {
            opacity: 0.2;
          }
          50% {
            opacity: 0.3;
          }
        }
        
        .animate-pulse {
          animation: pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }
        
        .delay-1000 {
          animation-delay: 1s;
        }
        
        /* Line clamp utilities */
        .line-clamp-4 {
          display: -webkit-box;
          -webkit-line-clamp: 4;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
        
        .line-clamp-5 {
          display: -webkit-box;
          -webkit-line-clamp: 5;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
        
        /* Custom scrollbar for images */
        .scrollbar-thin::-webkit-scrollbar {
          height: 4px;
        }
        
        .scrollbar-thin::-webkit-scrollbar-track {
          background: #f1f1f1;
          border-radius: 10px;
        }
        
        .scrollbar-thin::-webkit-scrollbar-thumb {
          background: #d1d5db;
          border-radius: 10px;
        }
        
        .scrollbar-thin::-webkit-scrollbar-thumb:hover {
          background: #9ca3af;
        }
        
        /* Prevent text overflow */
        .truncate {
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        
        /* Word break for long text */
        .break-words {
          word-break: break-word;
          overflow-wrap: break-word;
        }
        
        .whitespace-normal {
          white-space: normal;
        }
        
        /* Modal animation */
        @keyframes fadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }
        
        .animate-in {
          animation: fadeIn 0.2s ease-out;
        }
      `}</style>
    </section>
  );
}