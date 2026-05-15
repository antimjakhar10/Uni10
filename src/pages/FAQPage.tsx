import { useEffect, useState } from 'react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { Loader2, HelpCircle, ChevronDown, MessageCircle } from 'lucide-react';
import { api } from "@/lib/api";

interface FAQ {
  _id: string;
  question: string;
  answer: string;
  category: string;
  order: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export default function FAQPage() {
  const [faqs, setFaqs] = useState<FAQ[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  useEffect(() => {
    const fetchFAQs = async () => {
      try {
        setLoading(true);
        setError(null);
        const { ok, json } = await api('/api/faqs');
        if (ok && Array.isArray(json?.data)) {
          // Sort FAQs by createdAt in ascending order (oldest first)
          const sortedFaqs = json.data.sort((a: FAQ, b: FAQ) => {
            return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
          });
          setFaqs(sortedFaqs);
        } else {
          setError(json?.message || 'Failed to fetch FAQs');
        }
      } catch (err: any) {
        setError(err.message || 'An unexpected error occurred');
      } finally {
        setLoading(false);
      }
    };
    fetchFAQs();
  }, []);

  const toggle = (index: number) =>
    setOpenIndex(openIndex === index ? null : index);

  return (
    <>
      <Navbar />

      <div className="min-h-screen" style={{ backgroundColor: '#f9fafb' }}>

        {/* ── Hero ── */}
        <div
          style={{
            backgroundColor: '#111827',
            color: '#fff',
            paddingTop: 'clamp(80px, 14vw, 120px)',
            paddingBottom: 'clamp(36px, 6vw, 56px)',
            paddingLeft: '16px',
            paddingRight: '16px',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          {/* decorative grid */}
          <div style={{
            position: 'absolute', inset: 0, opacity: 0.04,
            backgroundImage:
              'linear-gradient(rgba(255,255,255,1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,1) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }} />

          {/* accent bar */}
          <div style={{
            position: 'absolute', top: 0, left: '50%', transform: 'translateX(-50%)',
            width: '64px', height: '3px', backgroundColor: '#fff', borderRadius: '0 0 4px 4px',
          }} />

          <div style={{ maxWidth: '720px', margin: '0 auto', textAlign: 'center', position: 'relative', zIndex: 1 }}>
            <div style={{
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              width: '56px', height: '56px', borderRadius: '16px',
              backgroundColor: 'rgba(255,255,255,0.15)',
              border: '1px solid rgba(255,255,255,0.3)',
              marginBottom: '20px',
            }}>
              <HelpCircle style={{ width: '28px', height: '28px', color: '#fff' }} />
            </div>

            <h1 style={{
              fontSize: 'clamp(28px, 6vw, 52px)',
              fontWeight: 900,
              letterSpacing: '-0.03em',
              lineHeight: 1.1,
              margin: '0 0 12px',
            }}>
              Frequently Asked<br />
              <span style={{ color: '#fff' }}>Questions</span>
            </h1>

            <p style={{
              fontSize: 'clamp(13px, 3vw, 15px)',
              color: '#9ca3af',
              maxWidth: '420px',
              margin: '0 auto',
              lineHeight: 1.6,
            }}>
              Find answers about our products, shipping, returns, and more.
            </p>
          </div>
        </div>

        {/* ── Content ── */}
        <div style={{
          maxWidth: '760px',
          
          padding: 'clamp(24px, 5vw, 56px) clamp(12px, 4vw, 24px)',
        }}>

          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '80px 0' }}>
              <Loader2 style={{ width: '40px', height: '40px', color: '#111827', animation: 'spin 1s linear infinite' }} />
              <p style={{ marginTop: '12px', fontSize: '14px', color: '#6b7280' }}>Loading FAQs…</p>
              <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
            </div>

          ) : error ? (
            <div style={{
              background: '#fff', border: '1px solid #fee2e2', borderRadius: '16px',
              padding: '32px 24px', textAlign: 'center',
            }}>
              <div style={{ fontSize: '40px', marginBottom: '12px' }}>⚠️</div>
              <h2 style={{ fontSize: '18px', fontWeight: 700, color: '#111827', marginBottom: '8px' }}>
                Error Loading FAQs
              </h2>
              <p style={{ fontSize: '14px', color: '#6b7280' }}>{error}</p>
            </div>

          ) : faqs.length === 0 ? (
            <div style={{
              background: '#fff', borderRadius: '20px', boxShadow: '0 2px 16px rgba(0,0,0,0.06)',
              padding: 'clamp(32px, 8vw, 64px) 24px', textAlign: 'center',
            }}>
              <HelpCircle style={{ width: '48px', height: '48px', color: '#d1d5db', margin: '0 auto 16px' }} />
              <h2 style={{ fontSize: '22px', fontWeight: 700, color: '#111827', marginBottom: '8px' }}>
                No FAQs Yet
              </h2>
              <p style={{ fontSize: '14px', color: '#6b7280' }}>
                Check back later or contact our support team.
              </p>
            </div>

          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {faqs.map((faq, index) => {
                const isOpen = openIndex === index;
                return (
                  <div
                    key={faq._id}
                    style={{
                      background: '#fff',
                      borderRadius: '14px',
                      border: isOpen ? '1.5px solid #111827' : '1.5px solid #e5e7eb',
                      boxShadow: isOpen
                        ? '0 4px 20px rgba(17,24,39,0.10)'
                        : '0 1px 4px rgba(0,0,0,0.04)',
                      overflow: 'hidden',
                      transition: 'border-color 0.2s, box-shadow 0.2s',
                    }}
                  >
                    {/* Trigger */}
                    <button
                      onClick={() => toggle(index)}
                      style={{
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '12px',
                        padding: 'clamp(14px, 3vw, 18px) clamp(16px, 4vw, 22px)',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        textAlign: 'left',
                      }}
                    >
                      <span style={{
                        fontSize: 'clamp(13px, 3.2vw, 15px)',
                        fontWeight: 600,
                        color: '#111827',
                        lineHeight: 1.4,
                        flex: 1,
                      }}>
                        {faq.question}
                      </span>

                      {/* Icon */}
                      <span style={{
                        flexShrink: 0,
                        width: '28px', height: '28px',
                        borderRadius: '50%',
                        backgroundColor: isOpen ? '#111827' : '#f3f4f6',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        transition: 'background-color 0.2s, transform 0.2s',
                        transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                      }}>
                        <ChevronDown style={{
                          width: '15px', height: '15px',
                          color: isOpen ? '#fff' : '#6b7280',
                          transition: 'color 0.2s',
                        }} />
                      </span>
                    </button>

                    {/* Answer */}
                    <div style={{
                      maxHeight: isOpen ? '600px' : '0',
                      overflow: 'hidden',
                      transition: 'max-height 0.3s ease',
                    }}>
                      <div style={{
                        padding: '0 clamp(16px, 4vw, 22px) clamp(14px, 3vw, 18px)',
                        borderTop: '1px solid #f3f4f6',
                        paddingTop: '14px',
                      }}>
                        {/* accent line */}
                        <div style={{
                          width: '32px', height: '2px',
                          backgroundColor: '#111827',
                          borderRadius: '2px',
                          marginBottom: '10px',
                        }} />
                        <p style={{
                          fontSize: 'clamp(13px, 3vw, 14px)',
                          color: '#4b5563',
                          lineHeight: 1.7,
                          whiteSpace: 'pre-line',
                          margin: 0,
                        }}>
                          {faq.answer}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* ── Bottom CTA ── */}
          {!loading && !error && (
            <div style={{
              marginTop: 'clamp(32px, 6vw, 52px)',
              background: '#111827',
              borderRadius: '18px',
              padding: 'clamp(24px, 5vw, 36px) clamp(20px, 5vw, 36px)',
              display: 'flex',
              flexDirection: 'column' as const,
              alignItems: 'center',
              gap: '14px',
              textAlign: 'center',
            }}>
              <div style={{
                width: '44px', height: '44px', borderRadius: '12px',
                backgroundColor: 'rgba(255,255,255,0.15)',
                border: '1px solid rgba(255,255,255,0.3)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <MessageCircle style={{ width: '22px', height: '22px', color: '#fff' }} />
              </div>

              <div>
                <p style={{ fontSize: '16px', fontWeight: 700, color: '#fff', margin: '0 0 4px' }}>
                  Still have questions?
                </p>
                <p style={{ fontSize: '13px', color: '#9ca3af', margin: 0 }}>
                  Our team is ready to help you out.
                </p>
              </div>

              <a
                href="/contact"
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: '6px',
                  backgroundColor: '#fff',
                  color: '#111827',
                  fontWeight: 600,
                  fontSize: '14px',
                  padding: '10px 24px',
                  borderRadius: '8px',
                  textDecoration: 'none',
                  transition: 'background-color 0.2s',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f3f4f6')}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#fff')}
              >
                Contact Us
              </a>
            </div>
          )}
        </div>
      </div>

      <Footer />
    </>
  );
}