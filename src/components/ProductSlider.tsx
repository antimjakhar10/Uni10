// src/components/ProductSlider.tsx
import * as React from "react";
import { useNavigate } from "react-router-dom";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselApi,
} from "@/components/ui/carousel";
import { products } from "@/data/products";

export const ProductSlider = ({ className }: { className?: string }) => {
  const [currentSlide, setCurrentSlide] = React.useState(0);
  const [api, setApi] = React.useState<CarouselApi>();
  const navigate = useNavigate();

  React.useEffect(() => {
    if (!api) return;
    api.on("select", () => setCurrentSlide(api.selectedScrollSnap()));
  }, [api]);

  React.useEffect(() => {
    if (!api) return;
    const interval = setInterval(() => api.scrollNext(), 4000);
    return () => clearInterval(interval);
  }, [api]);

  return (
    <div className={`relative w-full ${className}`}>
      <Carousel setApi={setApi} opts={{ loop: true }}>
        <CarouselContent>
          {products.map((product, index) => (
            <CarouselItem key={product.id}>
              <div className="relative w-full overflow-hidden">

                {/* ── Mobile ─────────────────────────────────────────── */}
                <div className="md:hidden relative w-full h-[100vh]">
                  <video
                    src={product.video}
                    autoPlay muted loop playsInline
                    className="w-full h-full object-cover absolute inset-0"
                  />

                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />

                  <div className="absolute inset-0 flex flex-col items-center justify-end px-6 text-center pb-14">
                    <button
                      className="group relative overflow-hidden px-8 py-3 bg-transparent border border-white/40 text-white text-sm tracking-[0.15em] font-light uppercase hover:border-white transition-all duration-500 animate-fade-in-up animation-delay-400"
                      onClick={() => navigate("/shop")}
                    >
                      <span className="absolute inset-0 bg-white scale-x-0 group-hover:scale-x-100 transition-transform duration-500 origin-left" />
                      <span className="relative z-10 group-hover:text-black transition-colors duration-500">
                        Shop Now
                      </span>
                    </button>
                  </div>
                </div>

                {/* ── Desktop ────────────────────────────────────────── */}
                <div className="hidden md:block w-full h-[90vh]">
                  <video
                    src={product.video}
                    autoPlay muted loop playsInline
                    className="w-full h-full object-cover"
                  />
                </div>

              </div>
            </CarouselItem>
          ))}
        </CarouselContent>

        {/* Dots */}
        <div className="absolute bottom-6 left-0 right-0 flex justify-center gap-2 md:hidden z-20">
          {products.map((_, index) => (
            <button
              key={index}
              onClick={() => api?.scrollTo(index)}
              className={`transition-all duration-500 rounded-full ${
                currentSlide === index ? "w-8 h-1 bg-white" : "w-4 h-1 bg-white/40"
              }`}
              aria-label={`Go to slide ${index + 1}`}
            />
          ))}
        </div>

        <style>{`
          [data-carousel="previous"], [data-carousel="next"] { display: none !important; }
          @keyframes fadeInUp {
            from { opacity: 0; transform: translateY(20px); }
            to { opacity: 1; transform: translateY(0); }
          }
          .animate-fade-in-up { animation: fadeInUp 0.6s ease-out forwards; opacity: 0; }
          .animation-delay-400 { animation-delay: 0.4s; }
        `}</style>
      </Carousel>
    </div>
  );
};