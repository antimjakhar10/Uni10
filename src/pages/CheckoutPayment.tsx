import { useState, useEffect } from 'react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeft, Loader2, Copy, Check } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '@/contexts/CartContext';
import { useToast } from '@/hooks/use-toast';

// Cache busting comment - forces browser refresh
import { api } from '@/lib/api';
import { AddressSelector, Address as AddressType } from '@/components/AddressSelector';

type PaymentSettings = {
  upiQrImage: string;
  upiId: string;
  beneficiaryName: string;
  instructions: string;
};

type RazorpaySettings = {
  keyId: string;
  currency: string;
  isActive: boolean;
};

/**
 * Safe response parser that reads the body once and handles JSON parsing errors
 * Prevents "body stream already read" errors by reading as text first
 */
async function safeParseResponse<T = any>(response: Response): Promise<T> {
  const bodyText = await response.text();

  if (!bodyText) {
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} ${response.statusText}`);
    }
    return {} as T;
  }

  try {
    return JSON.parse(bodyText) as T;
  } catch {
    if (!response.ok) {
      throw new Error(bodyText || `HTTP ${response.status} ${response.statusText}`);
    }
    throw new Error('Invalid JSON response from server');
  }
}


const CheckoutPayment = () => {
  const { items, subtotal, discountAmount, total, appliedCoupon, clearCart, placeOrder } = useCart();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [productData, setProductData] = useState<Record<string, any>>({});

  // Helper function to get color-specific image
  const getColorImage = (item: any): string => {
    console.log('CheckoutPayment getColorImage called with:', {
      hasColor: !!item.meta?.color,
      color: item.meta?.color,
      hasColorVariants: !!item.colorVariants,
      hasColorImages: !!item.colorImages,
      originalImage: item.image
    });
    
    if (!item.meta?.color) return item.image;
    
    // Get product data for color images
    const product = productData?.[item.id] || (item.colorVariants && item.colorVariants.length > 0 ? item : null);
    
    if (!product) return item.image;
    
    // Try colorVariants first (new structure)
    const colorVariants = product.colorVariants || item.colorVariants;
    if (colorVariants && Array.isArray(colorVariants)) {
      const variant = colorVariants.find((cv: any) => cv.colorName === item.meta.color);
      console.log('Found variant:', variant);
      if (variant && Array.isArray(variant.images) && variant.images.length > 0) {
        console.log('Using variant image:', variant.images[0]);
        return variant.images[0];
      }
    }
    
    // Fallback to colorImages (old structure)
    const colorImages = product.colorImages || item.colorImages;
    if (colorImages && typeof colorImages === 'object' && colorImages[item.meta.color]?.length > 0) {
      console.log('Using colorImages:', colorImages[item.meta.color][0]);
      return colorImages[item.meta.color][0];
    }
    
    // Default to original image
    console.log('Using default image:', item.image);
    return item.image;
  };

  // Fetch product data for color images
  useEffect(() => {
    const uniqueProductIds = [...new Set(items.map(item => item.id))];
    
    uniqueProductIds.forEach(async (productId) => {
      if (!productData?.[productId]) {
        try {
          const response = await fetch(`/api/products/${productId}`);
          if (response.ok) {
            const data = await response.json();
            if (data.ok && data.data) {
              setProductData(prev => ({
                ...prev,
                [productId]: data.data
              }));
            }
          }
        } catch (error) {
          console.error('Failed to fetch product data:', error);
        }
      }
    });
  }, [items]);

  const [paymentMethod, setPaymentMethod] = useState<'razorpay' | 'upi' | 'cod'>('razorpay');
  const [paymentSettings, setPaymentSettings] = useState<PaymentSettings | null>(null);
  const [razorpaySettings, setRazorpaySettings] = useState<RazorpaySettings | null>(null);
  const [loadingSettings, setLoadingSettings] = useState(false);
  const [upiTransactionId, setUpiTransactionId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [copiedUpiId, setCopiedUpiId] = useState(false);

  // Customer details
  const [customerDetails, setCustomerDetails] = useState({
    name: localStorage.getItem('userName') || '',
    phone: localStorage.getItem('userPhone') || '',
    address: localStorage.getItem('userAddress') || '',
    streetAddress: localStorage.getItem('userStreetAddress') || '',
    postOfficeAddress: localStorage.getItem('userPostOfficeAddress') || '',
    city: localStorage.getItem('userCity') || '',
    state: localStorage.getItem('userState') || '',
    pincode: localStorage.getItem('userPincode') || '',
    landmark: localStorage.getItem('userLandmark') || '',
  });

  const [shippingCharges, setShippingCharges] = useState(0);
  const [fetchingCharges, setFetchingCharges] = useState(false);
  const [selectedAddress, setSelectedAddress] = useState<AddressType | null>(null);
  const COD_FEE = 60;

  // Location dropdown states
  const [states, setStates] = useState<string[]>([]);
  const [cities, setCities] = useState<string[]>([]);
  const [pincodes, setPincodes] = useState<string[]>([]);
  const [loadingStates, setLoadingStates] = useState(false);
  const [loadingCities, setLoadingCities] = useState(false);
  const [loadingPincodes, setLoadingPincodes] = useState(false);
  const [postOffices, setPostOffices] = useState<any[]>([]);

  // Generate formatted address
  const formattedAddress = `${customerDetails.streetAddress} ${customerDetails.address} ${customerDetails.postOfficeAddress}, ${customerDetails.city}, ${customerDetails.state} ${customerDetails.pincode}`.trim();

  const buildUpiUri = (scheme?: string) => {
    const pa = encodeURIComponent(paymentSettings?.upiId || '');
    if (!pa) return '';
    const pn = encodeURIComponent(paymentSettings?.beneficiaryName || '');
    const am = encodeURIComponent((total || 0).toFixed(2));
    const tn = encodeURIComponent('Order payment at UNI10');
    const base = scheme ? scheme : 'upi://pay';
    const sep = base.includes('?') ? '&' : '?';
    return `${base}${sep}pa=${pa}&pn=${pn}&am=${am}&cu=INR&tn=${tn}`;
  };

  const fetchShippingCharges = async (pincode: string) => {
    if (!pincode || pincode.length < 5) {
      setShippingCharges(0);
      return;
    }

    try {
      setFetchingCharges(true);
      const response = await fetch('/api/shipping/charges', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ pincode }),
      });

      const data = await response.json();

      if (data.ok && data.data) {
        const charges = data.data.available ? Number(data.data.charges || 0) : 0;
        setShippingCharges(charges);
      } else {
        setShippingCharges(0);
      }
    } catch (error) {
      console.error('Failed to fetch shipping charges:', error);
      setShippingCharges(0);
    } finally {
      setFetchingCharges(false);
    }
  };

  // Fetch all Indian states
  const fetchStates = async () => {
    try {
      setLoadingStates(true);
      const response = await fetch('/api/pincode/state/India');
      const data = await response.json();
      if (data.success && data.states) {
        setStates(data.states);
      }
    } catch (error) {
      console.error('Failed to fetch states:', error);
    } finally {
      setLoadingStates(false);
    }
  };

  // Fetch cities based on selected state
  const fetchCitiesByState = async (state: string) => {
    if (!state) {
      setCities([]);
      return;
    }
    try {
      setLoadingCities(true);
      const response = await fetch(`/api/pincode/state/${encodeURIComponent(state)}/cities`);
      const data = await response.json();
      if (data.success && data.cities) {
        setCities(data.cities);
      } else {
        setCities([]);
      }
    } catch (error) {
      console.error('Failed to fetch cities:', error);
      setCities([]);
    } finally {
      setLoadingCities(false);
    }
  };

  // Fetch pincodes based on selected city
  const fetchPincodesByCity = async (city: string) => {
    if (!city) {
      setPincodes([]);
      return;
    }
    try {
      setLoadingPincodes(true);
      const response = await fetch(`/api/pincode/city/${encodeURIComponent(city)}`);
      const data = await response.json();
      if (data.success && data.pincodes) {
        setPincodes(data.pincodes);
      } else {
        setPincodes([]);
      }
    } catch (error) {
      console.error('Failed to fetch pincodes:', error);
      setPincodes([]);
    } finally {
      setLoadingPincodes(false);
    }
  };

  // Fetch pincode details and auto-fill address
  const fetchPincodeDetails = async (pincode: string) => {
    if (!pincode || pincode.length !== 6) {
      return;
    }
    try {
      const response = await fetch(`/api/pincode/${pincode}`);
      const data = await response.json();
      if (data.success && data.state && data.district) {
        // Store post offices for address suggestions
        if (data.postOffices && data.postOffices.length > 0) {
          setPostOffices(data.postOffices);
        }

        // Auto-fill state, city, and post office address
        const shouldAutoFillPostOffice = !customerDetails.postOfficeAddress && data.postOffices?.[0]?.name;

        // Set state and city together
        setCustomerDetails(prev => ({
          ...prev,
          state: data.state,
          city: data.district,
          ...(shouldAutoFillPostOffice ? { postOfficeAddress: data.postOffices[0].name } : {}),
        }));

        // Ensure the auto-filled state is in the states array
        setStates(prev => {
          if (!prev.includes(data.state)) {
            return [data.state, ...prev];
          }
          return prev;
        });

        // Fetch cities for the state and ensure the auto-filled city is included
        fetchCitiesByState(data.state).then(() => {
          // After cities are fetched, ensure the auto-filled city is in the list
          setCities(prev => {
            if (!prev.includes(data.district)) {
              return [data.district, ...prev];
            }
            return prev;
          });
        });

        // Show toast notification
        if (shouldAutoFillPostOffice) {
          toast({
            title: 'Location auto-filled',
            description: `State: ${data.state}, City: ${data.district}, Area: ${data.postOffices[0].name}`,
          });
        } else {
          toast({
            title: 'Location updated',
            description: `State: ${data.state}, City: ${data.district}`,
          });
        }
      }
    } catch (error) {
      console.error('Failed to fetch pincode details:', error);
    }
  };

  const openUpiApp = (scheme?: string) => {
    const uri = buildUpiUri(scheme);
    if (!uri) {
      toast({ title: 'UPI not configured', description: 'UPI ID is missing', variant: 'destructive' });
      return;
    }
    const startVisible = document.visibilityState;
    try {
      window.location.href = uri;
    } catch (_) {}
    if (scheme) {
      setTimeout(() => {
        if (document.visibilityState === startVisible) {
          const fallback = buildUpiUri('upi://pay');
          try { window.location.href = fallback; } catch (_) {}
        }
      }, 1200);
    }
  };

  const handleAddressSelect = (address: AddressType) => {
    setSelectedAddress(address);
    setCustomerDetails({
      ...customerDetails,
      name: address.name,
      phone: address.phone,
      streetAddress: address.houseNumber,
      address: address.area,
      postOfficeAddress: address.area || '',
      city: address.city,
      state: address.state,
      pincode: address.pincode,
      landmark: address.landmark || '',
    });
  };

  useEffect(() => {
    fetchPaymentSettings();
    fetchRazorpaySettings();
    fetchStates();
  }, []);

  // Fetch cities when state changes
  useEffect(() => {
    if (customerDetails.state) {
      fetchCitiesByState(customerDetails.state);
    } else {
      setCities([]);
    }
  }, [customerDetails.state]);

  // Fetch pincodes when city changes
  useEffect(() => {
    if (customerDetails.city) {
      fetchPincodesByCity(customerDetails.city);
    } else {
      setPincodes([]);
    }
  }, [customerDetails.city]);

  // Fetch pincode details when pincode is manually entered
  useEffect(() => {
    if (customerDetails.pincode && customerDetails.pincode.length === 6) {
      fetchPincodeDetails(customerDetails.pincode);
    } else {
      setPostOffices([]);
    }
  }, [customerDetails.pincode]);

  // Fetch shipping charges when pincode changes
  useEffect(() => {
    if (customerDetails.pincode) {
      fetchShippingCharges(customerDetails.pincode);
    }
  }, [customerDetails.pincode]);

  // Save customer details to localStorage
  useEffect(() => {
    localStorage.setItem('userName', customerDetails.name);
    localStorage.setItem('userPhone', customerDetails.phone);
    localStorage.setItem('userAddress', customerDetails.address);
    localStorage.setItem('userStreetAddress', customerDetails.streetAddress);
    localStorage.setItem('userPostOfficeAddress', customerDetails.postOfficeAddress);
    localStorage.setItem('userCity', customerDetails.city);
    localStorage.setItem('userState', customerDetails.state);
    localStorage.setItem('userPincode', customerDetails.pincode);
    localStorage.setItem('userLandmark', customerDetails.landmark);
  }, [customerDetails]);

  const fetchPaymentSettings = async () => {
    try {
      setLoadingSettings(true);
      const { ok, json } = await api('/api/settings/payments');
      if (ok && json?.data) {
        const p = json.data as any;
        setPaymentSettings({
          upiQrImage:
            typeof p.upiQrImage === 'string' && p.updatedAt
              ? `${p.upiQrImage}?v=${encodeURIComponent(p.updatedAt)}`
              : p.upiQrImage || '',
          upiId: p.upiId || '',
          beneficiaryName: p.beneficiaryName || '',
          instructions: p.instructions || '',
        });
      }
    } catch (error) {
      console.error('Failed to fetch payment settings:', error);
    } finally {
      setLoadingSettings(false);
    }
  };

  const fetchRazorpaySettings = async () => {
    try {
      const { ok, json } = await api('/api/settings/razorpay/public');
      if (ok && json?.data) {
        const r = json.data as any;
        setRazorpaySettings({
          keyId: r.keyId || '',
          currency: r.currency || 'INR',
          isActive: r.isActive || false,
        });
      }
    } catch (error) {
      console.error('Failed to fetch Razorpay settings:', error);
    }
  };

  const validateCustomerDetails = () => {
    if (!customerDetails.name || !customerDetails.phone || !customerDetails.address || !customerDetails.streetAddress || !customerDetails.postOfficeAddress || !customerDetails.city || !customerDetails.state || !customerDetails.pincode) {
      toast({
        title: 'Missing Details',
        description: 'Please fill in all delivery details before proceeding',
        variant: 'destructive',
      });
      return false;
    }
    if (!/^\d{10}$/.test(customerDetails.phone)) {
      toast({
        title: 'Invalid Phone Number',
        description: 'Phone number must be exactly 10 digits',
        variant: 'destructive',
      });
      return false;
    }
    return true;
  };

  const handleCodOrder = async () => {
    if (!validateCustomerDetails()) return;

    try {
      // Save address to user profile
      await saveAddressIfNeeded();

      setSubmitting(true);

      const totalWithShipping = total + shippingCharges + COD_FEE;

      const payload: any = {
        name: customerDetails.name,
        phone: customerDetails.phone,
        email: localStorage.getItem('userEmail') || '',
        address: customerDetails.address,
        streetAddress: customerDetails.streetAddress,
        postOfficeAddress: customerDetails.postOfficeAddress,
        city: customerDetails.city,
        state: customerDetails.state,
        pincode: customerDetails.pincode,
        landmark: customerDetails.landmark,
        paymentMethod: 'COD',
        items: items.map((i) => ({
          id: i.id,
          productId: i.id,
          title: i.title,
          price: i.price,
          qty: i.qty,
          meta: i.meta,
          image: i.image,
          size: i.meta?.size || undefined,
          color: i.meta?.color || undefined,
        })),
        subtotal,
        discountAmount,
        shipping: shippingCharges + COD_FEE,
        total: totalWithShipping,
        coupon: appliedCoupon
          ? { code: appliedCoupon.code, discount: appliedCoupon.discount }
          : undefined,
        status: 'pending',
        customer: {
          name: customerDetails.name,
          phone: customerDetails.phone,
          address: customerDetails.address,
          streetAddress: customerDetails.streetAddress,
          city: customerDetails.city,
          state: customerDetails.state,
          pincode: customerDetails.pincode,
          landmark: customerDetails.landmark,
        },
      };

      const res = await placeOrder(payload);

      if (res.ok) {
        const newOrderId = String(
          (res.data?._id || res.data?.id) ?? 'local_' + Date.now()
        );

        toast({
          title: 'Order placed',
          description: `Order #${newOrderId}: Cash on Delivery selected. Your order has been placed successfully.`,
        });

        try {
          window.dispatchEvent(
            new CustomEvent('order:placed', { detail: { id: newOrderId } })
          );
        } catch {}

        clearCart();
        navigate('/dashboard', { replace: true });
      } else {
        const errorMsg = res.error?.message || String(res.error ?? 'Unknown error');
        toast({
          title: 'Order failed',
          description: errorMsg,
          variant: 'destructive',
        });
      }
    } catch (error: any) {
      toast({
        title: 'Order failed',
        description: error?.message || 'Could not place COD order',
        variant: 'destructive',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const saveAddressIfNeeded = async () => {
    // If address is already selected from saved addresses, no need to save
    if (selectedAddress) {
      return;
    }

    try {
      await api('/api/auth/addresses', {
        method: 'POST',
        body: JSON.stringify({
          name: customerDetails.name.trim(),
          phone: customerDetails.phone.trim(),
          houseNumber: customerDetails.streetAddress.trim(),
          area: customerDetails.postOfficeAddress.trim() || customerDetails.address.trim(),
          city: customerDetails.city.trim(),
          state: customerDetails.state.trim(),
          pincode: customerDetails.pincode.trim(),
          landmark: customerDetails.landmark.trim(),
        }),
      });
    } catch (error) {
      console.warn('Failed to save address:', error);
      // Don't fail the order if address save fails
    }
  };

  const handleRazorpayPayment = async () => {
    try {
      if (!validateCustomerDetails()) return;

      // Save address to user profile
      await saveAddressIfNeeded();

      setSubmitting(true);

      // Ensure Razorpay SDK is loaded
      if (!(window as any).Razorpay) {
        await new Promise<void>((resolve, reject) => {
          const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
          if (existing) return existing.addEventListener('load', () => resolve());
          const s = document.createElement('script');
          s.src = 'https://checkout.razorpay.com/v1/checkout.js';
          s.async = true;
          s.onload = () => resolve();
          s.onerror = () => reject(new Error('Failed to load Razorpay SDK'));
          document.body.appendChild(s);
        });
      }

      // Create order on backend
      const totalWithShipping = total + shippingCharges;

      const response = await fetch('/api/payment/create-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token') || ''}`,
        },
        credentials: 'include',
        body: JSON.stringify({
          amount: totalWithShipping,
          currency: 'INR',
          items: items.map(i => ({ ...i, color: i.meta?.color })),
          appliedCoupon,
          shipping: shippingCharges,
          streetAddress: customerDetails.streetAddress,
          name: customerDetails.name,
          phone: customerDetails.phone,
          email: localStorage.getItem('userEmail') || '',
          address: customerDetails.address,
          city: customerDetails.city,
          state: customerDetails.state,
          pincode: customerDetails.pincode,
          landmark: customerDetails.landmark,
        }),
      });

      const data = await safeParseResponse<any>(response);

      if (!response.ok || !data.ok) {
        throw new Error(data.message || 'Failed to create order');
      }

      const { orderId, keyId, amount, currency } = data.data || {};

      if (!orderId || typeof orderId !== 'string' || !orderId.trim() || !keyId || typeof keyId !== 'string' || !keyId.trim() || !amount || Number(amount) <= 0) {
        alert('Invalid order details. Please refresh and try again.');
        setSubmitting(false);
        return;
      }

      toast({
        title: 'Payment initiated successfully',
        description: 'Opening secure payment gateway...',
      });

      const options = {
        key: keyId.trim(),
        amount: amount,
        currency: currency || 'INR',
        name: 'UNI10',
        description: `Order for ₹${total}`,
        order_id: orderId.trim(),
        prefill: {
          name: customerDetails.name,
          email: localStorage.getItem('userEmail') || '',
          contact: customerDetails.phone,
        },
        handler: async (response: any) => {
          try {
            const authToken = localStorage.getItem('token') || '';
            const verifyRes = await fetch('/api/payment/verify', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                ...(authToken ? { 'Authorization': `Bearer ${authToken}` } : {}),
              },
              body: JSON.stringify({
                razorpayPaymentId: response.razorpay_payment_id,
                razorpayOrderId: response.razorpay_order_id,
                razorpaySignature: response.razorpay_signature,
                items,
                appliedCoupon,
                shipping: shippingCharges,
                subtotal,
                discountAmount,
                total: total + shippingCharges,
                name: customerDetails.name,
                phone: customerDetails.phone,
                email: localStorage.getItem('userEmail') || '',
                address: customerDetails.address,
                streetAddress: customerDetails.streetAddress,
                postOfficeAddress: customerDetails.postOfficeAddress,
                city: customerDetails.city,
                state: customerDetails.state,
                pincode: customerDetails.pincode,
                landmark: customerDetails.landmark,
              }),
            });

            const vjson = await safeParseResponse<any>(verifyRes);

            if (!verifyRes.ok || !vjson.ok) {
              throw new Error(vjson.message || 'Verification failed');
            }

            try {
              const raw = localStorage.getItem('uni_orders_v1');
              const arr = raw ? (JSON.parse(raw) as any[]) : [];
              const newOrderId = String((vjson.data?._id || vjson.data?.id) ?? 'local_' + Date.now());
              const order = {
                _id: newOrderId,
                name: customerDetails.name,
                phone: customerDetails.phone,
                address: customerDetails.address,
                streetAddress: customerDetails.streetAddress,
                city: customerDetails.city,
                state: customerDetails.state,
                pincode: customerDetails.pincode,
                landmark: customerDetails.landmark,
                total: total + shippingCharges,
                paymentMethod: 'Razorpay',
                status: 'paid',
                createdAt: new Date().toISOString(),
                items: items.map((i) => ({
                  id: i.id,
                  title: i.title,
                  price: i.price,
                  qty: i.qty,
                  image: i.image,
                  size: i.meta?.size,
                  color: i.meta?.color,
                })),
              } as any;
              localStorage.setItem('uni_orders_v1', JSON.stringify([order, ...arr]));
              localStorage.setItem('uni_last_order_id', newOrderId);
            } catch (e) {
              console.error('Failed to persist local order', e);
            }

            toast({
              title: 'Payment successful ✓',
              description: 'Your order has been confirmed',
            });
            clearCart();
            navigate('/dashboard');
          } catch (error: any) {
            toast({
              title: 'Payment Verification Failed',
              description: error?.message || 'Failed to verify payment',
              variant: 'destructive',
            });
            setSubmitting(false);
          }
        },
        modal: {
          ondismiss: () => {
            console.warn('Payment cancelled by user.');
            setSubmitting(false);
          },
        },
        theme: {
          color: '#EF4444',
        },
      };

      const razorpayWindow = (window as any).Razorpay;
      if (!razorpayWindow) {
        throw new Error('Razorpay SDK not loaded');
      }

      const rzp = new razorpayWindow(options);
      rzp.on('payment.failed', (error: any) => {
        toast({
          title: 'Payment Failed',
          description: error?.error?.description || 'Payment could not be processed',
          variant: 'destructive',
        });
        setSubmitting(false);
      });
      rzp.open();
    } catch (error: any) {
      toast({
        title: 'Server not reachable. Try again later.',
        description: error?.message || 'Failed to initiate payment',
        variant: 'destructive',
      });
      setSubmitting(false);
    }
  };

  const handleUpiSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!upiTransactionId.trim()) {
      toast({
        title: 'Transaction ID Required',
        description: 'Please enter your UPI transaction ID',
        variant: 'destructive',
      });
      return;
    }

    if (!validateCustomerDetails()) return;

    try {
      // Save address to user profile
      await saveAddressIfNeeded();

      setSubmitting(true);

      const totalWithShipping = total + shippingCharges;

      const response = await fetch('/api/payment/manual', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token') || ''}`,
        },
        credentials: 'include',
        body: JSON.stringify({
          transactionId: upiTransactionId.trim(),
          amount: totalWithShipping,
          paymentMethod: 'UPI',
          items: items.map(i => ({ id: i.id, title: i.title, price: i.price, qty: i.qty, image: i.image, size: i.meta?.size, color: i.meta?.color, productId: i.id })),
          appliedCoupon,
          name: customerDetails.name,
          phone: customerDetails.phone,
          email: localStorage.getItem('userEmail') || '',
          address: customerDetails.address,
          streetAddress: customerDetails.streetAddress,
          city: customerDetails.city,
          state: customerDetails.state,
          pincode: customerDetails.pincode,
          landmark: customerDetails.landmark,
          shipping: shippingCharges,
          subtotal,
          discountAmount,
        }),
      });

      const data = await safeParseResponse<any>(response);

      if (response.ok && data.ok) {
        toast({
          title: 'Payment Submitted!',
          description: 'Your payment proof has been submitted. We will verify it shortly.',
        });
        setUpiTransactionId('');
        clearCart();
        navigate('/dashboard');
      } else {
        throw new Error(data.message || 'Failed to submit payment');
      }
    } catch (error: any) {
      toast({
        title: 'Submission Error',
        description: error?.message || 'Failed to submit payment proof',
        variant: 'destructive',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const copyUpiId = async () => {
    if (paymentSettings?.upiId) {
      try {
        await navigator.clipboard.writeText(paymentSettings.upiId);
        setCopiedUpiId(true);
        setTimeout(() => setCopiedUpiId(false), 2000);
        toast({
          title: 'Copied!',
          description: 'UPI ID copied to clipboard',
        });
      } catch (error) {
        toast({
          title: 'Copy Failed',
          description: 'Could not copy UPI ID',
          variant: 'destructive',
        });
      }
    }
  };

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <main className="container mx-auto px-4 pt-24 pb-12">
          <div className="text-center py-20">
            <h1 className="text-2xl font-bold mb-4">Your cart is empty</h1>
            <p className="text-muted-foreground mb-8">Please add items to your cart before proceeding to checkout.</p>
            <Link to="/shop">
              <Button size="lg">Continue Shopping</Button>
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="container mx-auto px-4 pt-24 pb-12">
        <Link to="/cart" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-8">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Cart
        </Link>

        <h1 className="text-4xl md:text-5xl font-black tracking-tighter mb-12">
          Complete Your Payment
        </h1>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Delivery & Payment Options */}
          <div className="lg:col-span-2 space-y-6">
            {/* Delivery Details */}
            <Card className="p-4 rounded-xl text-sm shadow-sm border border-gray-200">
              <h2 className="text-lg font-semibold mb-4">Delivery Details</h2>

              {/* Address Selector */}
              <div className="mb-6 pb-6 border-b">
                <AddressSelector
                  onAddressSelect={handleAddressSelect}
                  selectedAddressId={selectedAddress?._id}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="name">Full Name *</Label>
                  <Input
                    id="name"
                    type="text"
                    placeholder="Your full name"
                    value={customerDetails.name}
                    onChange={(e) => setCustomerDetails({ ...customerDetails, name: e.target.value })}
                    className="bg-white border-gray-300 focus-visible:ring-gray-400 focus-visible:ring-offset-0 placeholder:text-gray-600"
                    style={{ backgroundColor: 'white', color: 'black' }}
                  />
                </div>
                <div>
                  <Label htmlFor="phone">Phone Number *</Label>
                  <Input
                    id="phone"
                    type="tel"
                    inputMode="numeric"
                    placeholder="10-digit mobile number"
                    maxLength={10}
                    value={customerDetails.phone}
                    onChange={(e) => {
                      const value = e.target.value.replace(/\D/g, '').slice(0, 10);
                      setCustomerDetails({ ...customerDetails, phone: value });
                    }}
                    className="bg-white border-gray-300 focus-visible:ring-gray-400 focus-visible:ring-offset-0 placeholder:text-gray-600"
                    style={{ backgroundColor: 'white', color: 'black' }}
                  />
                </div>

                 <div className="md:col-span-2">
                  <Label htmlFor="postOfficeAddress">Area / Colony / Post Office *</Label>
                  <Input
                    id="postOfficeAddress"
                    type="text"
                    placeholder="Area, colony, or post office name"
                    value={customerDetails.postOfficeAddress}
                    onChange={(e) => setCustomerDetails({ ...customerDetails, postOfficeAddress: e.target.value })}
                    className="bg-white border-gray-300 focus-visible:ring-gray-400 focus-visible:ring-offset-0 placeholder:text-gray-600"
                    style={{ backgroundColor: 'white', color: 'black' }}
                  />
                  {postOffices.length > 0 && (
                    <div className="mt-2">
                      <p className="text-xs text-muted-foreground mb-1">Suggested areas/colonies:</p>
                      <div className="flex flex-wrap gap-2">
                        {postOffices.slice(0, 8).map((po, index) => (
                          <button
                            key={index}
                            type="button"
                            onClick={() => setCustomerDetails(prev => ({ ...prev, postOfficeAddress: po.name }))}
                            className="px-2 py-1 text-xs bg-gray-100 hover:bg-gray-200 rounded border border-gray-300 transition-colors"
                            style={{ color: 'black' }}
                          >
                            {po.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                <div className="md:col-span-2">
                  <Label htmlFor="address">Address *</Label>
                  <Input
                    id="address"
                    type="text"
                    placeholder="Apartment, building, sector"
                    value={customerDetails.address}
                    onChange={(e) => setCustomerDetails({ ...customerDetails, address: e.target.value })}
                    className="bg-white border-gray-300 focus-visible:ring-gray-400 focus-visible:ring-offset-0 placeholder:text-gray-600"
                    style={{ backgroundColor: 'white', color: 'black' }}
                  />
                </div>
               

                <div className="md:col-span-2">
                  <Label htmlFor="streetAddress">Street Address *</Label>
                  <Input
                    id="streetAddress"
                    type="text"
                    placeholder="House number, street name"
                    value={customerDetails.streetAddress}
                    onChange={(e) => setCustomerDetails({ ...customerDetails, streetAddress: e.target.value })}
                    className="bg-white border-gray-300 focus-visible:ring-gray-400 focus-visible:ring-offset-0 placeholder:text-gray-600"
                    style={{ backgroundColor: 'white', color: 'black' }}
                  />
                </div>
                <div>
                  <Label htmlFor="city">City *</Label>
                  <Select
                    value={customerDetails.city}
                    onValueChange={(value) => setCustomerDetails({ ...customerDetails, city: value, pincode: '' })}
                    disabled={!customerDetails.state || loadingCities}
                  >
                    <SelectTrigger
                      id="city"
                      className="bg-white border-gray-300 focus-visible:ring-gray-400 focus-visible:ring-offset-0"
                      style={{ backgroundColor: 'white', color: 'black' }}
                    >
                      <SelectValue placeholder={loadingCities ? 'Loading cities...' : 'Select city'} />
                    </SelectTrigger>
                    <SelectContent className="max-h-[200px] overflow-y-auto">
                      {cities.map((city) => (
                        <SelectItem key={city} value={city}>
                          {city}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="state">State *</Label>
                  <Select
                    value={customerDetails.state}
                    onValueChange={(value) => setCustomerDetails({ ...customerDetails, state: value, city: '', pincode: '' })}
                    disabled={loadingStates}
                  >
                    <SelectTrigger
                      id="state"
                      className="bg-white border-gray-300 focus-visible:ring-gray-400 focus-visible:ring-offset-0"
                      style={{ backgroundColor: 'white', color: 'black' }}
                    >
                      <SelectValue placeholder={loadingStates ? 'Loading states...' : 'Select state'} />
                    </SelectTrigger>
                    <SelectContent className="max-h-[200px] overflow-y-auto">
                      {states.map((state) => (
                        <SelectItem key={state} value={state}>
                          {state}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="pincode">Pincode *</Label>
                  <div className="flex gap-2">
                    <Input
                      id="pincode"
                      type="text"
                      placeholder="Enter 6-digit pincode"
                      value={customerDetails.pincode}
                      onChange={(e) => {
                        const value = e.target.value.replace(/\D/g, '').slice(0, 6);
                        setCustomerDetails({ ...customerDetails, pincode: value });
                      }}
                      className="bg-white border-gray-300 focus-visible:ring-gray-400 focus-visible:ring-offset-0 placeholder:text-gray-600 flex-1"
                      style={{ backgroundColor: 'white', color: 'black' }}
                    />
                    {customerDetails.city && pincodes.length > 0 && (
                      <Select
                        value={customerDetails.pincode}
                        onValueChange={(value) => {
                          setCustomerDetails({ ...customerDetails, pincode: value });
                          fetchPincodeDetails(value);
                        }}
                        disabled={loadingPincodes}
                      >
                        <SelectTrigger
                          className="bg-white border-gray-300 focus-visible:ring-gray-400 focus-visible:ring-offset-0 w-40"
                          style={{ backgroundColor: 'white', color: 'black' }}
                        >
                          <SelectValue placeholder="Select" />
                        </SelectTrigger>
                        <SelectContent className="max-h-[200px] overflow-y-auto">
                          {pincodes.map((pincode) => (
                            <SelectItem key={pincode} value={pincode}>
                              {pincode}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {customerDetails.city && pincodes.length > 0 ? 'Type manually or select from dropdown' : 'Enter 6-digit pincode manually'}
                  </p>
                </div>
                <div className="md:col-span-2">
                  <Label htmlFor="landmark">Landmark (Optional)</Label>
                  <Input
                    id="landmark"
                    type="text"
                    placeholder="e.g., Near Market, Opposite Park"
                    value={customerDetails.landmark}
                    onChange={(e) => setCustomerDetails({ ...customerDetails, landmark: e.target.value })}
                    className="bg-white border-gray-300 focus-visible:ring-gray-400 focus-visible:ring-offset-0 placeholder:text-gray-600"
                    style={{ backgroundColor: 'white', color: 'black' }}
                  />
                  <p className="text-xs text-muted-foreground mt-1">Help delivery partner locate your address</p>
                </div>
                {/* Formatted Address Preview */}
                {customerDetails.streetAddress && customerDetails.city && customerDetails.state && customerDetails.pincode && customerDetails.postOfficeAddress && (
                  <div className="md:col-span-2 mt-2 p-3 bg-gray-50 rounded-lg border border-gray-200">
                    <p className="text-xs font-semibold text-gray-600 mb-1">Complete Address:</p>
                    <p className="text-sm text-gray-800 font-medium">{formattedAddress}</p>
                  </div>
                )}
              </div>
            </Card>

            {/* COD Option */}
            <Card className="p-4 rounded-xl text-sm shadow-sm border border-gray-200">
              <div className="flex items-center gap-4 mb-6">
                <div
                  className="w-5 h-5 rounded-full border-2 cursor-pointer"
                  onClick={() => setPaymentMethod('cod')}
                  style={{
                    borderColor: paymentMethod === 'cod' ? 'currentColor' : '#d1d5db',
                    backgroundColor: paymentMethod === 'cod' ? 'currentColor' : 'transparent',
                  }}
                />
                <div>
                  <h3 className="font-semibold text-lg">Cash on Delivery</h3>
                  <p className="text-sm text-muted-foreground">
                    Pay in cash when your order is delivered.
                  </p>
                </div>
              </div>

              {paymentMethod === 'cod' && (
                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    Review your delivery details and place your COD order. Payment will be collected at the time of delivery.
                  </p>
                  <Button
                    size="lg"
                    className="w-full"
                    onClick={handleCodOrder}
                    disabled={submitting}
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                        Placing COD Order...
                      </>
                    ) : (
                      'Place COD Order'
                    )}
                  </Button>
                  <p className="text-xs text-muted-foreground text-center">
                    COD availability may vary by pincode.
                  </p>
                </div>
              )}
            </Card>

            {/* Razorpay Option */}
            <Card className={`p-4 rounded-xl text-sm shadow-sm border ${razorpaySettings?.isActive ? 'border-gray-200' : 'border-gray-200 opacity-60'}`}>
              <div className="flex items-center gap-4 mb-6">
                <div
                  className={`w-5 h-5 rounded-full border-2 ${razorpaySettings?.isActive ? 'cursor-pointer' : 'cursor-not-allowed'}`}
                  onClick={() => razorpaySettings?.isActive && setPaymentMethod('razorpay')}
                  style={{
                    borderColor: paymentMethod === 'razorpay' && razorpaySettings?.isActive ? 'currentColor' : '#d1d5db',
                    backgroundColor: paymentMethod === 'razorpay' && razorpaySettings?.isActive ? 'currentColor' : 'transparent',
                  }}
                />
                <div>
                  <h3 className="font-semibold text-lg">Pay with Razorpay</h3>
                  <p className="text-sm text-muted-foreground">Quick and secure payment</p>
                  {!razorpaySettings?.isActive && (
                    <p className="text-xs text-destructive mt-1">Currently unavailable</p>
                  )}
                </div>
              </div>

              {paymentMethod === 'razorpay' && razorpaySettings?.isActive && (
                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    Click the button below to complete your payment securely using Razorpay.
                  </p>
                  <Button
                    size="lg"
                    className="w-full bg-red-600 hover:bg-red-700 text-white"
                    onClick={handleRazorpayPayment}
                    disabled={submitting}
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      'Pay with Razorpay'
                    )}
                  </Button>
                  <p className="text-xs text-muted-foreground text-center">
                    Secure payment via Razorpay
                  </p>
                </div>
              )}
              {!razorpaySettings?.isActive && (
                <p className="text-sm text-muted-foreground">
                  Razorpay payment is currently not available. Please use UPI or other available methods.
                </p>
              )}
            </Card>

            {/* 🔥 UPI QR OPTION REMOVED FROM HERE – baaki sab as-is rakha hai */}
          </div>

          {/* Order Summary */}
          <div>
            <Card className="p-4 rounded-xl text-sm shadow-sm sticky top-24">
              <h2 className="text-xl font-bold mb-6">Payment Summary</h2>

              <div className="space-y-4 mb-6">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="font-semibold">₹{subtotal.toLocaleString('en-IN')}</span>
                </div>

                {appliedCoupon && discountAmount > 0 && (
                  <div className="flex justify-between text-sm text-green-700 dark:text-green-300">
                    <span>Discount ({appliedCoupon.discount}%)</span>
                    <span>-₹{discountAmount.toLocaleString('en-IN')}</span>
                  </div>
                )}

                {paymentMethod === 'cod' ? (
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Shipping</span>
                    <span className="font-semibold">₹{COD_FEE}</span>
                  </div>
                ) : (
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Shipping {fetchingCharges && <Loader2 className="inline h-3 w-3 animate-spin ml-1" />}</span>
                    <span className="font-semibold">₹{shippingCharges.toLocaleString('en-IN')}</span>
                  </div>
                )}

                <div className="border-t border-gray-200 pt-4">
                  <div className="flex justify-between">
                    <span className="font-semibold">Total Amount</span>
                    <span className="text-2xl font-bold text-primary">₹{(paymentMethod === 'cod' ? total + COD_FEE : total + shippingCharges).toLocaleString('en-IN')}</span>
                  </div>
                </div>
              </div>

              <div className="border-t border-gray-200 pt-6 space-y-3">
                <h3 className="font-semibold text-sm">Items ({items.length})</h3>
                <div className="max-h-48 overflow-y-auto space-y-3">
                  {items.map((item) => (
                    <div key={item.id} className="flex gap-3 text-xs text-muted-foreground">
                      {item.image && (
                        <img 
                          src={getColorImage(item)} 
                          alt={item.title} 
                          className="w-12 h-12 object-cover rounded flex-shrink-0"
                        />
                      )}
                      <div className="flex-1">
                        <div className="flex justify-between">
                          <span>{item.title}</span>
                          <span>x{item.qty}</span>
                        </div>
                        <div className="flex flex-col gap-1 ml-2">
                          {item.meta?.size && <span className="text-xs">Size: {item.meta.size}</span>}
                          {item.meta?.color && <span className="text-xs">Color: {item.meta.color}</span>}
                        </div>
                        <div className="flex justify-between">
                          <span>₹{item.price.toLocaleString('en-IN')} each</span>
                          <span className="font-medium">
                            ₹{(item.qty * item.price).toLocaleString('en-IN')}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <Link to="/cart" className="block mt-6">
                <Button variant="outline" className="w-full">
                  Modify Cart
                </Button>
              </Link>
            </Card>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default CheckoutPayment;
