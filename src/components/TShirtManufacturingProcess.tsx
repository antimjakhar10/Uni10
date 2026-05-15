import React from "react";
import { Package, Settings, Scissors, Truck, CheckCircle, Factory } from "lucide-react";
import { useNavigate } from "react-router-dom";
import videoBackground from "../assets/tshitM.mp4";

const TShirtManufacturingProcess = () => {
  const navigate = useNavigate();
  const [expandedCards, setExpandedCards] = React.useState<Set<number>>(new Set());
  const [activeDot, setActiveDot] = React.useState(0);
  const scrollContainerRef = React.useRef<HTMLDivElement>(null);

  const toggleCard = (index: number) => {
    setExpandedCards(prev => {
      const newSet = new Set(prev);
      if (newSet.has(index)) newSet.delete(index);
      else newSet.add(index);
      return newSet;
    });
  };

  const handleScroll = () => {
    if (!scrollContainerRef.current) return;
    const container = scrollContainerRef.current;
    const cardWidth = 159; // card width (145px) + gap (14px)
    const scrollPosition = container.scrollLeft;
    const activeIndex = Math.round(scrollPosition / cardWidth);
    setActiveDot(Math.min(activeIndex, processSteps.length - 1));
  };

  const scrollToCard = (index: number) => {
    if (!scrollContainerRef.current) return;
    const cardWidth = 159; // card width (145px) + gap (14px)
    scrollContainerRef.current.scrollTo({
      left: index * cardWidth,
      behavior: 'smooth'
    });
    setActiveDot(index);
  };

  React.useEffect(() => {
    const container = scrollContainerRef.current;
    if (container) {
      container.addEventListener('scroll', handleScroll);
      return () => container.removeEventListener('scroll', handleScroll);
    }
  }, []);

  const processSteps = [
    {
      icon: <Package className="w-5 h-5 sm:w-6 sm:h-6" />,
      title: "Material Sourcing",
      description: "Premium quality cotton and sustainable fabrics sourced from certified suppliers worldwide.",
      delay: "animation-delay-100"
    },
    {
      icon: <Scissors className="w-5 h-5 sm:w-6 sm:h-6" />,
      title: "Pattern Cutting",
      description: "Precision cutting using advanced technology for consistent sizing and perfect fit.",
      delay: "animation-delay-200"
    },
    {
      icon: <Settings className="w-5 h-5 sm:w-6 sm:h-6" />,
      title: "Stitching & Assembly",
      description: "Expert craftsmanship with attention to every detail for durable construction.",
      delay: "animation-delay-300"
    },
    {
      icon: <CheckCircle className="w-5 h-5 sm:w-6 sm:h-6" />,
      title: "Quality Control",
      description: "Rigorous inspection at every stage to ensure premium quality standards.",
      delay: "animation-delay-400"
    },
    {
      icon: <Factory className="w-5 h-5 sm:w-6 sm:h-6" />,
      title: "Finishing & Treatment",
      description: "Advanced finishing processes for comfort, color fastness, and longevity.",
      delay: "animation-delay-500"
    },
    {
      icon: <Truck className="w-5 h-5 sm:w-6 sm:h-6" />,
      title: "Packaging & Delivery",
      description: "Eco-friendly packaging and efficient delivery to your doorstep.",
      delay: "animation-delay-600"
    }
  ];

  return (
    <>
      <section className="px-0 sm:px-4 py-0 sm:py-4 lg:py-0 bg-background mb-12">
        <div className="max-w-7xl mx-auto px-0 sm:px-4 lg:px-8">

          {/* Section Header */}
          <div className="text-center mb-5 lg:mb-10 px-4 sm:px-0">
            <h2 className="text-xl sm:text-xl md:text-4xl lg:text-5xl font-black tracking-tight mb-3 sm:mb-4 text-foreground">
              Our Manufacturing Process
            </h2>
          </div>

          {/* ── MOBILE: horizontal scroll strip showing 2 cards ── */}
          <div className="sm:hidden">
            <div
              ref={scrollContainerRef}
              style={{
                display: 'flex',
                overflowX: 'auto',
                gap: '14px',
                padding: '4px 18px 18px',
                marginLeft:"6px",
                scrollSnapType: 'x mandatory',
                WebkitOverflowScrolling: 'touch',
                scrollbarWidth: 'none',
              }}
            >
              <style>{`.mfg-strip::-webkit-scrollbar { display: none; }`}</style>
              {processSteps.map((step, index) => (
                <div
                  key={index}
                  className="mfg-strip"
                  style={{
                    flexShrink: 0,
                    width: '145px',
                    scrollSnapAlign: 'start',
                    background: '#fff',
                    border: '1.5px solid #e5e7eb',
                    borderRadius: '14px',
                    padding: '14px',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '3px',
                    position: 'relative',
                    marginLeft: index === 0 ? '5px' : '0',
                  }}
                >
                  {/* Step number badge */}
                  <div style={{
                    position: 'absolute',
                    top: '12px',
                    right: '12px',
                    width: '22px',
                    height: '22px',
                    borderRadius: '50%',
                    backgroundColor: '#f3f4f6',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '11px',
                    fontWeight: 700,
                    color: '#111827',
                  }}>
                    {index + 1}
                  </div>

                  {/* Icon */}
                  <div style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '10px',
                    backgroundColor: '#111827',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#fff',
                    flexShrink: 0,
                  }}>
                    {step.icon}
                  </div>

                  {/* Title */}
                  <p style={{
                    fontSize: '13px',
                    fontWeight: 700,
                    color: '#111827',
                    margin: 0,
                    lineHeight: 1.3,
                    paddingRight: '24px',
                  }}>
                    {step.title}
                  </p>

                  {/* Description — always fully shown on mobile cards */}
                  <p style={{
                    fontSize: '12px',
                    color: '#6b7280',
                    margin: 0,
                    lineHeight: 1.6,
                  }}>
                    {step.description}
                  </p>

                  {/* Gold bottom accent */}
                  {/* <div style={{
                    marginTop: 'auto',
                    paddingTop: '10px',
                    borderTop: '1px solid #f3f4f6',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}>
                    <div style={{ width: '24px', height: '2px', backgroundColor: '#ba8c5c', borderRadius: '2px' }} />
                    <span style={{ fontSize: '10px', color: '#ba8c5c', fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                      Step {index + 1} of {processSteps.length}
                    </span>
                  </div> */}
                </div>
              ))}
            </div>

            {/* Scroll hint dots */}
            <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', marginTop: '12px', paddingBottom: '8px' }}>
              {processSteps.slice(0, 5).map((_, i) => (
                <button
                  key={i}
                  onClick={() => scrollToCard(i)}
                  style={{
                    width: '10px',
                    height: '10px',
                    borderRadius: '50%',
                    backgroundColor: i === activeDot ? '#111827' : '#d1d5db',
                    border: i === activeDot ? '2px solid #111827' : '2px solid #d1d5db',
                    cursor: 'pointer',
                    padding: 0,
                    transition: 'all 0.2s',
                  }}
                />
              ))}
            </div>
          </div>

          {/* ── DESKTOP: original grid ── */}
          <div className="hidden sm:grid sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {processSteps.map((step, index) => (
              <div
                key={index}
                className={`group relative bg-card rounded-xl p-6 lg:p-8 shadow-lg hover:shadow-xl transition-all duration-500 border border-border hover:border-primary/50 animate-fade-in-up ${step.delay}`}
              >
                <div className="w-12 h-12 bg-primary rounded-lg flex items-center justify-center text-primary-foreground mb-4 group-hover:scale-110 transition-transform duration-300 shadow-md">
                  {step.icon}
                </div>
                <div className="space-y-3">
                  <h3 className="text-base lg:text-lg font-bold text-foreground group-hover:text-primary transition-colors duration-300">
                    {step.title}
                  </h3>
                  <div className="text-sm text-muted-foreground leading-relaxed">
                    {expandedCards.has(index) ? (
                      <>
                        <p>{step.description}</p>
                        <button onClick={() => toggleCard(index)} className="text-primary hover:text-primary/80 text-sm font-medium mt-2 underline">
                          Read Less
                        </button>
                      </>
                    ) : (
                      <>
                        <p>{step.description.split(' ').slice(0, 5).join(' ')}...</p>
                        <button onClick={() => toggleCard(index)} className="text-primary hover:text-primary/80 text-sm font-medium mt-2 underline">
                          Read More
                        </button>
                      </>
                    )}
                  </div>
                </div>
                <div className="absolute top-4 right-4 w-8 h-8 bg-primary/10 text-primary rounded-full flex items-center justify-center text-sm font-bold">
                  {index + 1}
                </div>
              </div>
            ))}
          </div>

          {/* ── Bottom CTA ── */}
        <div className="relative mt-14 lg:rounded-3xl overflow-hidden min-h-[370px]">
  <video autoPlay loop muted playsInline className="absolute inset-0 w-full h-full object-cover">
    <source src={videoBackground} type="video/mp4" />
  </video>
  <div className="absolute inset-0" style={{ background: 'linear-gradient(135deg, rgba(0,0,0,0.58) 0%, rgba(0,0,0,0.38) 50%, rgba(0,0,0,0.58) 100%)' }} />

  <div className="relative z-10 p-10 lg:p-14 flex flex-col items-center justify-center text-center h-full min-h-[370px]">
    <span
      className="inline-block text-xs font-medium tracking-widest uppercase mb-4 px-3 py-1 rounded-full"
      style={{ color: '#fff', background: 'hsla(210,20%,25%,0.18)', border: '0.5px solid hsla(210,8%,74%,0.35)' }}
    >
      Crafted with care
    </span>

    <h3 className="text-xl sm:text-3xl lg:text-4xl font-bold text-white mb-3 leading-tight">
      Quality you can trust
    </h3>

    <p className="text-sm sm:text-base leading-relaxed mb-6 max-w-md" style={{ color: 'rgba(255,255,255,0.68)' }}>
      Every piece goes through our comprehensive manufacturing process — premium quality, comfort, and style guaranteed.
    </p>

    <button
      onClick={() => navigate("/products")}
      className="flex items-center justify-center gap-2 px-6 py-3 bg-white text-gray-900 font-semibold rounded-xl text-sm sm:text-base"
    >
      Explore collection
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
      </svg>
    </button>
  </div>
</div>

        </div>
      </section>

      <style>{`
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(20px); }
          to   { opacity: 1; transform: translateY(0);    }
        }
        .animate-fade-in-up { animation: fadeInUp 0.6s ease-out forwards; opacity: 0; }
        .animation-delay-100 { animation-delay: 0.1s; }
        .animation-delay-200 { animation-delay: 0.2s; }
        .animation-delay-300 { animation-delay: 0.3s; }
        .animation-delay-400 { animation-delay: 0.4s; }
        .animation-delay-500 { animation-delay: 0.5s; }
        .animation-delay-600 { animation-delay: 0.6s; }
        @media (max-width: 640px) {
          .animate-fade-in-up { animation-duration: 0.4s; }
        }
      `}</style>
    </>
  );
};

export default TShirtManufacturingProcess;