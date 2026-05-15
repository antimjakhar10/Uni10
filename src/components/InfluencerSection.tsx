import React, { useState, useEffect, useRef } from 'react';
import { Loader2, ChevronLeft, ChevronRight, Volume2, VolumeX, ShoppingBag } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

interface Product {
  _id: string;
  title: string;
  images: string[];
}

interface InfluencerDataItem {
  _id: string;
  videoUrl: string;
  productId: Product;
  createdAt: string;
  updatedAt: string;
}

declare const api: (url: string) => Promise<{ ok: boolean; json: any }>;

export default function InfluencerSection() {
  const navigate = useNavigate();
  const [influencerData, setInfluencerData] = useState<InfluencerDataItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [videoKey, setVideoKey] = useState(0);
  const [isMuted, setIsMuted] = useState(true);
  const sectionRef = useRef<HTMLDivElement>(null);
  const mobileVideoRef = useRef<HTMLVideoElement>(null);
  const desktopVideoRef = useRef<HTMLVideoElement>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);

  const isIOS =
    typeof navigator !== 'undefined' && /iP(ad|hone|od)/.test(navigator.userAgent);

  const getPlayableVideoUrl = (url: string) => {
    if (!url) return url;
    const cloudinaryMarker = '/video/upload/';
    const idx = url.indexOf(cloudinaryMarker);
    if (idx === -1) return url;
    const after = url.slice(idx + cloudinaryMarker.length);
    if (after.startsWith('f_mp4') || after.startsWith('q_auto') || after.startsWith('f_auto')) {
      return url;
    }
    return `${url.slice(0, idx + cloudinaryMarker.length)}f_mp4,q_auto/${after}`;
  };

  const goTo = (index: number) => {
    setCurrentIndex(index);
    setVideoKey((k) => k + 1);
  };

  const handlePrevious = (e?: React.MouseEvent | React.SyntheticEvent) => {
    e?.stopPropagation();
    goTo(currentIndex === 0 ? influencerData.length - 1 : currentIndex - 1);
  };

  const handleNext = (e?: React.MouseEvent | React.SyntheticEvent) => {
    e?.stopPropagation();
    goTo(currentIndex === influencerData.length - 1 ? 0 : currentIndex + 1);
  };

  // Touch swipe
  const touchStartX = useRef<number | null>(null);
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1) touchStartX.current = e.targetTouches[0].clientX;
  };
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const dx = touchStartX.current - e.changedTouches[0].clientX;
    if (dx > 50) handleNext();
    else if (dx < -50) handlePrevious();
    touchStartX.current = null;
  };

  const toggleMute = () => {
    const next = !isMuted;
    document.querySelectorAll<HTMLVideoElement>('video[data-main]').forEach((v) => {
      v.muted = next;
    });
    setIsMuted(next);
  };

  // Handle video click to navigate to product page
  const handleVideoClick = () => {
    if (selectedVideo?.productId?._id) {
      navigate(`/products/${selectedVideo.productId._id}`);
    }
  };

  // Fetch
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        let data: InfluencerDataItem[];
        if (typeof api === 'function') {
          const res = await api('/api/influencer-data/public');
          if (!res.ok) throw new Error(res.json?.message || 'Failed');
          data = res.json.data;
        } else {
          const res = await fetch('/api/influencer-data/public');
          const json = await res.json();
          if (!res.ok) throw new Error(json?.message || 'Failed');
          data = json.data;
        }
        setInfluencerData(data);
        setCurrentIndex(0);
        setVideoKey(1);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // Pause main players when scrolled out of view
  useEffect(() => {
    const onScroll = () => {
      if (!sectionRef.current) return;
      const { top, bottom } = sectionRef.current.getBoundingClientRect();
      if (top >= window.innerHeight || bottom <= 0) {
        if (mobileVideoRef.current) mobileVideoRef.current.pause();
        if (desktopVideoRef.current) desktopVideoRef.current.pause();
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Auto-play video when it enters viewport using Intersection Observer
  useEffect(() => {
    const mobileVideo = mobileVideoRef.current;
    const desktopVideo = desktopVideoRef.current;

    if (!mobileVideo && !desktopVideo) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const video = entry.target as HTMLVideoElement;
          if (entry.isIntersecting) {
            // Video is in view - attempt to play
            video.muted = true; // Ensure muted for autoplay
            video.play().catch((err) => {
              console.log('Autoplay blocked, will play on user interaction:', err);
            });
          } else {
            // Video is out of view - pause
            video.pause();
          }
        });
      },
      {
        threshold: 0.5, // Play when 50% of video is visible
        rootMargin: '0px',
      }
    );

    if (mobileVideo) observer.observe(mobileVideo);
    if (desktopVideo) observer.observe(desktopVideo);

    observerRef.current = observer;

    return () => {
      if (mobileVideo) observer.unobserve(mobileVideo);
      if (desktopVideo) observer.unobserve(desktopVideo);
      observer.disconnect();
    };
  }, [videoKey]); // Re-run when video changes

  if (loading) {
    return (
      <section className="py-16 bg-white">
        <div className="container mx-auto px-4 text-center">
          <Loader2 className="h-10 w-10 animate-spin mx-auto text-blue-600" />
          <p className="mt-4 text-gray-600">Loading influencer content...</p>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="py-16">
        <div className="container mx-auto px-4 text-center text-red-500">
          <p>Error: {error}</p>
        </div>
      </section>
    );
  }

  if (!influencerData.length) return null;

  const selectedVideo = influencerData[currentIndex] ?? null;

  // KEY FIX: iterate ALL videos (not filtered), show active state visually,
  // so indexes never shift and React reuses the correct DOM nodes.
  const ThumbnailGrid = ({ cols }: { cols: string }) => (
    <div className={`grid ${cols} gap-3`}>
      {influencerData.map((item, idx) => {
        const isActive = idx === currentIndex;
        const poster = item.productId?.images?.[0];
        return (
          <button
            key={item._id}              // stable key — never changes position
            type="button"
            onClick={() => goTo(idx)}   // idx is always correct, no stale closure
            className={`text-left rounded-xl shadow-md overflow-hidden transition-all duration-300 focus:outline-none w-full
              ${isActive
                ? 'ring-2 ring-blue-500 scale-[1.03] shadow-xl'   // highlight active
                : 'bg-white hover:shadow-xl hover:scale-[1.02]'
              }`}
          >
            <div className="relative aspect-[9/16] bg-gray-900 overflow-hidden">
              <video
                key={item._id}          // stable — won't remount on currentIndex change
                src={getPlayableVideoUrl(item.videoUrl)}
                className="w-full h-full object-cover pointer-events-none"
                preload="metadata"
                muted
                playsInline
                poster={poster}
                onLoadedMetadata={(e) => {
                  if (isIOS) return;
                  if (e.currentTarget.readyState >= 2) e.currentTarget.currentTime = 0.1;
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent pointer-events-none" />
              {isActive && (
                // "Now playing" badge on the active tile
                <div className="absolute top-4 left-1/2 -translate-x-1/2 z-10 bg-blue-600 text-white text-[10px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap">
                  ▶ Playing
                </div>
              )}
              <div className="absolute bottom-0 left-0 right-0 p-2 z-10">
                <p className="font-bold text-white text-xs line-clamp-2">
                  {item.productId?.title || 'Product Review'}
                </p>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );

  return (
    <section className="lg:-py-1 py-4  bg-white">
      <div ref={sectionRef} className="container mx-auto px-4">
        {/* Header */}
        <div className="text-center -mt-4 mb-6">
          <h2 className="text-2xl md:text-5xl font-extrabold tracking-tight mb-4 text-foreground">
            Influencer Spotlight
          </h2>
        </div>

        {/* ── MOBILE ── */}
        <div className="lg:hidden mb-6">
          <div className="relative bg-white rounded-2xl shadow-xl overflow-hidden mb-6" style={{ minHeight: 400 }}>
            {/* Prev */}
            <button
              onClick={(e) => handlePrevious(e)}
              disabled={influencerData.length <= 1}
              className="absolute left-2 top-1/2 -translate-y-1/2 z-30 p-2.5 bg-transparent touch-none"
            >
              <ChevronLeft className="w-8 h-8 text-white drop-shadow-lg" strokeWidth={2.5} />
            </button>
            {/* Next */}
            <button
              onClick={(e) => handleNext(e)}
              disabled={influencerData.length <= 1}
              className="absolute right-2 top-1/2 -translate-y-1/2 z-30 p-2.5 bg-transparent touch-none"
            >
              <ChevronRight className="w-8 h-8 text-white drop-shadow-lg" strokeWidth={2.5} />
            </button>
            {/* Counter */}
            <div className="absolute top-2 left-1/2 -translate-x-1/2 z-10 bg-black/50 text-white text-xs px-2 py-1 rounded-full">
              {currentIndex + 1} / {influencerData.length}
            </div>

            <div
              className="relative aspect-[9/16] w-full bg-gray-900 overflow-hidden cursor-pointer"
              style={{ minHeight: 400 }}
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              onClick={handleVideoClick}
            >
              <video
                key={videoKey}
                ref={mobileVideoRef}
                data-main
                src={getPlayableVideoUrl(selectedVideo?.videoUrl || '')}
                controls
                muted
                autoPlay
                playsInline
                preload="auto"
                className="w-full h-full object-cover"
                onCanPlay={(e) => {
                  e.currentTarget.muted = true;
                  e.currentTarget.play().catch(() => {});
                }}
                onVolumeChange={(e) => setIsMuted(e.currentTarget.muted)}
                onPlay={(e) => setIsMuted(e.currentTarget.muted)}
                onEnded={handleNext}
              />
            </div>
          </div>

          {/* Grid — mobile */}
          {/* {influencerData.length > 1 && (
            <div className="mt-6">
              <h3 className="text-lg font-semibold mb-3 px-1">More Videos</h3>
              <ThumbnailGrid cols="grid-cols-2" />
            </div>
          )} */}
        </div>

        {/* ── DESKTOP ── */}
        <div className="hidden lg:block">
          <div className="max-w-7xl mx-auto">
            <div className="flex gap-6">
              {/* Left — main player */}
              <div className="lg:w-1/2">
                <div className="bg-white rounded-2xl shadow-xl overflow-hidden sticky top-4">
                  <div className="relative aspect-[3/4] w-full max-h-[600px] bg-gray-900 overflow-hidden cursor-pointer" onClick={handleVideoClick}>
                    <video
                      key={videoKey}
                      ref={desktopVideoRef}
                      data-main
                      src={getPlayableVideoUrl(selectedVideo?.videoUrl || '')}
                      controls
                      muted
                      autoPlay
                      playsInline
                      preload="auto"
                      className="w-full h-full object-cover"
                      onCanPlay={(e) => {
                        e.currentTarget.muted = true;
                        e.currentTarget.play().catch(() => {});
                      }}
                      onVolumeChange={(e) => setIsMuted(e.currentTarget.muted)}
                      onPlay={(e) => setIsMuted(e.currentTarget.muted)}
                      onEnded={handleNext}
                    />
                  </div>
                  <div className="p-6 flex items-start justify-between">
                    <h3
                      className="text-xl font-bold text-gray-900 cursor-pointer hover:underline"
                      onClick={() => {
                        if (selectedVideo?.productId?._id)
                          navigate(`/products/${selectedVideo.productId._id}`);
                      }}
                    >
                      {selectedVideo?.productId?.title || 'Featured Product'}
                    </h3>
                    <button
                      onClick={toggleMute}
                      className="p-2 rounded-full bg-gray-100 hover:bg-gray-200 transition-colors ml-4 shrink-0"
                    >
                      {isMuted ? (
                        <VolumeX className="h-5 w-5 text-gray-600" />
                      ) : (
                        <Volume2 className="h-5 w-5 text-gray-600" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Right — grid */}
              <div className="lg:w-1/2">
                <div className="max-h-[600px] overflow-y-auto pr-2">
                  <ThumbnailGrid cols="grid-cols-2" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* View All */}
        <div className="text-center mt-10 md:mt-16">
          <Link
            to="/videos"
            className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:text-gray-900 transition-colors"
          >
            <ShoppingBag className="h-4 w-4" />
            View All Videos
          </Link>
        </div>
      </div>
    </section>
  );
}