import React, { useState, useEffect, useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCart } from "@/contexts/CartContext";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Loader2, Copy, Check } from "lucide-react";
import { api } from "@/lib/api";
import { AddressSelector, Address as AddressType } from "@/components/AddressSelector";

type Props = {
  open: boolean;
  setOpen: (v: boolean) => void;
  onOrderPlaced?: () => void;
};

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

export const CheckoutModal: React.FC<Props> = ({ open, setOpen, onOrderPlaced }) => {
  const {
    items,
    subtotal,
    discountAmount,
    total,
    appliedCoupon,
    applyCoupon,
    removeCoupon,
    clearCart,
    placeOrder, // 👈 yahan se placeOrder bhi le rahe hain (dusre code jaisa)
  } = useCart();

  // Refs to prevent stale closure issues on mobile
  const itemsRef = useRef(items);
  const subtotalRef = useRef(subtotal);
  const discountAmountRef = useRef(discountAmount);
  const totalRef = useRef(total);

  // Keep refs updated whenever cart values change
  useEffect(() => { itemsRef.current = items; }, [items]);
  useEffect(() => { subtotalRef.current = subtotal; }, [subtotal]);
  useEffect(() => { discountAmountRef.current = discountAmount; }, [discountAmount]);
  useEffect(() => { totalRef.current = total; }, [total]);

  const { toast } = useToast();
  const navigate = useNavigate();
  const { user: authUser } = useAuth();

  const [loadingSettings, setLoadingSettings] = useState(false);
  const [paymentSettings, setPaymentSettings] = useState<PaymentSettings | null>(null);
  const [razorpaySettings, setRazorpaySettings] = useState<RazorpaySettings | null>(null);

  const [payment, setPayment] = useState<"COD" | "UPI" | "RAZORPAY">("COD");
  const [copiedUpiId, setCopiedUpiId] = useState(false);
  const [upiTxnId, setUpiTxnId] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Location dropdown states
  const [states, setStates] = useState<string[]>([]);
  const [cities, setCities] = useState<string[]>([]);
  const [pincodes, setPincodes] = useState<string[]>([]);
  const [loadingStates, setLoadingStates] = useState(false);
  const [loadingCities, setLoadingCities] = useState(false);
  const [loadingPincodes, setLoadingPincodes] = useState(false);
  const [postOffices, setPostOffices] = useState<any[]>([]);

  // customer details
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState(""); // ✅ ADD EMAIL FIELD
  const [address, setAddress] = useState("");
  const [streetAddress, setStreetAddress] = useState(""); // ✅ NEW FIELD
  const [postOfficeAddress, setPostOfficeAddress] = useState(""); // ✅ NEW FIELD
  const [landmark, setLandmark] = useState(""); // ⭐ NEW FIELD
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [pincode, setPincode] = useState("");

  // ✅ Coupon states (same style as Cart)
  const [couponCode, setCouponCode] = useState("");
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [selectedAddress, setSelectedAddress] = useState<AddressType | null>(null);

  useEffect(() => {
    if (open) {
      fetchPaymentSettings();
      fetchRazorpaySettings();
      fetchStates();
      // Pre-load Razorpay script when modal opens for faster payment
      if (!(window as any).Razorpay) {
        const script = document.createElement("script");
        script.src = "https://checkout.razorpay.com/v1/checkout.js";
        script.async = true;
        document.body.appendChild(script);
      }
      // Pre-fill email if user is logged in
      if (authUser?.email && !email) {
        setEmail(authUser.email);
      }
    }
  }, [open]);

  // Fetch cities when state changes
  useEffect(() => {
    if (stateName) {
      fetchCitiesByState(stateName);
    } else {
      setCities([]);
    }
  }, [stateName]);

  // Fetch pincodes when city changes
  useEffect(() => {
    if (city) {
      fetchPincodesByCity(city);
    } else {
      setPincodes([]);
    }
  }, [city]);

  // Fetch pincode details when pincode is manually entered
  useEffect(() => {
    if (pincode && pincode.length === 6) {
      fetchPincodeDetails(pincode);
    } else {
      setPostOffices([]);
    }
  }, [pincode]);

  async function fetchPaymentSettings() {
    try {
      setLoadingSettings(true);
      const { ok, json } = await api("/api/settings/payments");
      if (ok && json?.data) {
        const p = json.data as any;
        setPaymentSettings({
          upiQrImage: p.upiQrImage || "",
          upiId: p.upiId || "",
          beneficiaryName: p.beneficiaryName || "",
          instructions: p.instructions || "",
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingSettings(false);
    }
  }

  async function fetchRazorpaySettings() {
    try {
      const { ok, json } = await api("/api/settings/razorpay/public");
      if (ok && json?.data) {
        const d = json.data as any;
        setRazorpaySettings({
          keyId: d.keyId || "",
          currency: d.currency || "INR",
          isActive: d.isActive || false,
        });
      }
    } catch (err) {
      console.error("Razorpay settings error:", err);
    }
  }

  const fetchStates = async () => {
    try {
      setLoadingStates(true);
      const { ok, json } = await api('/api/pincode/states');
      if (ok && Array.isArray(json?.data)) {
        setStates(json.data);
      }
    } catch (error) {
      console.error('Failed to fetch states:', error);
    } finally {
      setLoadingStates(false);
    }
  };

  const fetchCitiesByState = async (state: string) => {
    try {
      setLoadingCities(true);
      const { ok, json } = await api(`/api/pincode/state/${encodeURIComponent(state)}/cities`);
      if (ok && Array.isArray(json?.data)) {
        setCities(json.data);
      }
    } catch (error) {
      console.error('Failed to fetch cities:', error);
    } finally {
      setLoadingCities(false);
    }
  };

  const fetchPincodesByCity = async (city: string) => {
    try {
      setLoadingPincodes(true);
      const { ok, json } = await api(`/api/pincode/city/${encodeURIComponent(city)}`);
      if (ok && Array.isArray(json?.data)) {
        setPincodes(json.data);
      }
    } catch (error) {
      console.error('Failed to fetch pincodes:', error);
    } finally {
      setLoadingPincodes(false);
    }
  };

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
        const shouldAutoFillPostOffice = !postOfficeAddress && data.postOffices?.[0]?.name;

        // Set state and city together
        setStateName(data.state);
        setCity(data.district);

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

        if (shouldAutoFillPostOffice) {
          setPostOfficeAddress(data.postOffices[0].name);
          toast({ title: "Location auto-filled", description: `${data.state}, ${data.district}, ${data.postOffices[0].name}` });
        } else {
          toast({ title: "Location auto-filled", description: `${data.state}, ${data.district}` });
        }
      }
    } catch (error) {
      console.error('Failed to fetch pincode details:', error);
    }
  };

  const handleCopyUpiId = async () => {
    if (paymentSettings?.upiId) {
      await navigator.clipboard.writeText(paymentSettings.upiId);
      setCopiedUpiId(true);
      setTimeout(() => setCopiedUpiId(false), 2000);
      toast({ title: "Copied", description: "UPI ID copied to clipboard" });
    }
  };

  // ✅ Same coupon logic as Cart page
  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) {
      setCouponError("Enter a coupon code");
      return;
    }

    setCouponLoading(true);
    setCouponError(null);

    try {
      const token = localStorage.getItem("token");
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (token) headers["Authorization"] = `Bearer ${token}`;

      const response = await fetch("/api/coupons/validate", {
        method: "POST",
        headers,
        credentials: "include",
        body: JSON.stringify({ code: couponCode }),
      });

      const data = await response.json();

      if (response.ok && data.ok) {
        applyCoupon({ code: data.data.code, discount: data.data.discount });
        setCouponCode("");
        toast({ title: `Coupon applied! ${data.data.discount}% off` });
      } else {
        setCouponError(data.message || "Invalid coupon");
      }
    } catch (error) {
      setCouponError("Failed to validate coupon");
    } finally {
      setCouponLoading(false);
    }
  };

  const handleRemoveCoupon = () => {
    removeCoupon();
    setCouponCode("");
    setCouponError(null);
    toast({ title: "Coupon removed" });
  };

  const handleAddressSelect = (address: AddressType) => {
    setSelectedAddress(address);
    setName(address.name);
    setPhone(address.phone);
    setStreetAddress(address.houseNumber);
    setAddress(address.area);
    setPostOfficeAddress(address.area || "");
    setCity(address.city);
    setStateName(address.state);
    setPincode(address.pincode);
    setLandmark(address.landmark || "");
  };

  async function handleRazorpayPayment() {
    try {
      // Debug logging to diagnose mobile issue
      console.log('[DEBUG Razorpay] items count:', itemsRef.current.length);
      console.log('[DEBUG Razorpay] items:', JSON.stringify(itemsRef.current));
      console.log('[DEBUG Razorpay] total:', totalRef.current);
      console.log('[DEBUG Razorpay] subtotal:', subtotalRef.current);

      console.log('[Razorpay] Starting payment process', { name, phone, email, address, streetAddress, postOfficeAddress, city, stateName, pincode });

      // validations (landmark and postOfficeAddress optional for now)
      if (!name || !phone || !email || !address || !streetAddress || !city || !stateName || !pincode) {
        const missingFields = [];
        if (!name) missingFields.push('Name');
        if (!phone) missingFields.push('Phone');
        if (!email) missingFields.push('Email');
        if (!address) missingFields.push('Address');
        if (!streetAddress) missingFields.push('Street Address');
        if (!city) missingFields.push('City');
        if (!stateName) missingFields.push('State');
        if (!pincode) missingFields.push('Pincode');

        console.error('[Razorpay] Missing fields:', missingFields);

        toast({
          title: "Missing details",
          description: `Please fill in: ${missingFields.join(', ')}`,
          variant: "destructive",
        });
        return;
      }
      if (!/^\d{10}$/.test(phone)) {
        toast({
          title: "Invalid phone number",
          description: "Phone number must be exactly 10 digits.",
          variant: "destructive",
        });
        return;
      }
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        toast({ title: "Please enter a valid email address", variant: "destructive" });
        return;
      }

      // Save address to user profile
      await saveAddressIfNeeded();

      setSubmitting(true);

      console.log('[Razorpay] Waiting for Razorpay script...');

      // Wait for Razorpay script to be ready with timeout
      const waitForRazorpay = async (): Promise<void> => {
        const maxWaitTime = 10000; // 10 seconds
        const startTime = Date.now();

        while (!(window as any).Razorpay) {
          if (Date.now() - startTime > maxWaitTime) {
            throw new Error('Razorpay script loading timeout');
          }
          await new Promise(resolve => setTimeout(resolve, 100));
        }
      };

      try {
        await waitForRazorpay();
        console.log('[Razorpay] Script ready');
      } catch (err) {
        console.error('[Razorpay] Script loading timeout:', err);
        toast({
          title: "Payment Error",
          description: "Payment gateway is taking too long to load. Please check your internet connection and try again.",
          variant: "destructive",
        });
        setSubmitting(false);
        return;
      }

      console.log('[Razorpay] Creating order...');
      const response = await fetch("/api/payment/create-order", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token") || ""}`,
        },
        body: JSON.stringify({ amount: totalRef.current, currency: "INR", items: itemsRef.current, appliedCoupon }),
      });

      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.message || "Failed to create Razorpay order");

      const { orderId, keyId, amount, currency } = data.data;
      console.log('[Razorpay] Order created:', { orderId, keyId, amount, currency });

      const options = {
        key: keyId,
        amount,
        currency,
        name: "UNI10",
        description: `Order for ₹${total}`,
        order_id: orderId,
        prefill: {
          name: name,
          email: email,
          contact: phone,
        },
        notes: {
          address: `${address}, ${streetAddress}, ${city}, ${stateName} - ${pincode}`,
        },
        handler: async (res: any) => {
          setSubmitting(false); // Reset submitting state when payment completes
          try {
            console.log('[Razorpay] Payment successful:', res);
            const verifyRes = await fetch("/api/payment/verify", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${localStorage.getItem("token") || ""}`,
              },
              body: JSON.stringify({
                orderId,
                razorpayPaymentId: res.razorpay_payment_id,
                razorpayOrderId: res.razorpay_order_id,
                razorpaySignature: res.razorpay_signature,
              }),
            });

            const verifyData = await verifyRes.json();
            if (!verifyRes.ok || !verifyData.ok) throw new Error(verifyData.message || "Payment verification failed");

            toast({
              title: "Payment Successful",
              description: "Your order has been placed successfully!",
            });

            clearCart();
            setOpen(false);
            if (onOrderPlaced) onOrderPlaced();
            navigate("/order-success");
          } catch (err: any) {
            console.error('[Razorpay] Verification error:', err);
            toast({
              title: "Payment verification failed",
              description: err.message,
              variant: "destructive",
            });
          }
        },
        modal: {
          ondismiss: () => {
            console.log('[Razorpay] Modal dismissed');
            setSubmitting(false);
          },
          escape: true,
          backdrop_close: false,
        },
        theme: { color: "#EF4444" },
        // Optimized config with UPI block
        config: {
          display: {
            blocks: {
              upi: {
                name: "UPI",
                instruments: [
                  {
                    method: "upi",
                    flows: ["qr", "collect"],
                  },
                ],
              },
            },
            sequence: ["block.upi"],
            preferences: {
              show_default_blocks: true,
            },
          },
        },
      };

      console.log('[Razorpay] Opening checkout modal...');
      const loadingToast = toast({
        title: "Opening Payment Gateway",
        description: "Please wait while we load the payment options...",
      });

      const rzp = new (window as any).Razorpay(options);

      // Add event listener for when modal opens
      rzp.on('payment.failed', () => {
        setSubmitting(false);
      });

      rzp.on('payment.success', () => {
        setSubmitting(false);
      });

      // Dismiss loading toast after a short delay (modal should be open by then)
      setTimeout(() => {
        loadingToast.dismiss();
      }, 2000);

      // Close dialog before opening Razorpay modal to prevent touch event blocking
      setOpen(false);

      rzp.open();
    } catch (err: any) {
      console.error('[Razorpay] Payment error:', err);
      toast({ title: "Payment Error", description: err.message, variant: "destructive" });
      setSubmitting(false);
    }
    // Removed finally block - Razorpay handler is async and will reset state
  }

  async function handleUpiPaymentSubmit() {
    // Debug logging to diagnose mobile issue
    console.log('[DEBUG UPI] items count:', itemsRef.current.length);
    console.log('[DEBUG UPI] items:', JSON.stringify(itemsRef.current));
    console.log('[DEBUG UPI] total:', totalRef.current);
    console.log('[DEBUG UPI] subtotal:', subtotalRef.current);

    if (!upiTxnId.trim()) {
      toast({ title: "Transaction ID Required", description: "Please enter your UPI Txn ID", variant: "destructive" });
      return;
    }
    if (!name || !phone || !email || !address || !streetAddress || !city || !stateName || !pincode) {
      toast({ title: "Missing Details", description: "Please fill all delivery details including street address and email", variant: "destructive" });
      return;
    }
    if (!/^\d{10}$/.test(phone)) {
      toast({ title: "Invalid phone number", description: "Phone number must be exactly 10 digits.", variant: "destructive" });
      return;
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast({ title: "Please enter a valid email address", variant: "destructive" });
      return;
    }
    try {
      // Save address to user profile
      await saveAddressIfNeeded();

      setSubmitting(true);
      const response = await fetch("/api/payment/manual", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token") || ""}`,
        },
        body: JSON.stringify({
          transactionId: upiTxnId.trim(),
          amount: totalRef.current,
          paymentMethod: "UPI",
          items: itemsRef.current,
          appliedCoupon,
          name,
          phone,
          email, // ✅ ADD EMAIL
          address,
          streetAddress, // ✅ ADD STREET ADDRESS
          postOfficeAddress, // ✅ ADD POST OFFICE ADDRESS
          landmark, // ⭐ NEW FIELD SENT
          city,
          state: stateName,
          pincode,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.message);
      toast({ title: "Payment Submitted!", description: "We'll verify and confirm shortly." });
      clearCart();
      setOpen(false);
      onOrderPlaced?.();
      navigate("/dashboard");
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  }

  // Save address to user profile if not already saved
  const saveAddressIfNeeded = async () => {
    // If address is already selected from saved addresses, no need to save
    if (selectedAddress) {
      return;
    }

    try {
      await api('/api/auth/addresses', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
          houseNumber: streetAddress.trim(),
          area: postOfficeAddress.trim() || address.trim(),
          city: city.trim(),
          state: stateName.trim(),
          pincode: pincode.trim(),
          landmark: landmark.trim(),
        }),
      });
    } catch (error) {
      console.warn('Failed to save address:', error);
      // Don't fail the order if address save fails
    }
  };

  // ✅ COD LOGIC from second code – proper order create + placeOrder + localStorage
  const handleCodOrder = async () => {
    // Debug logging to diagnose mobile issue
    console.log('[DEBUG COD] items count:', itemsRef.current.length);
    console.log('[DEBUG COD] items:', JSON.stringify(itemsRef.current));
    console.log('[DEBUG COD] total:', totalRef.current);
    console.log('[DEBUG COD] subtotal:', subtotalRef.current);
    console.log('[DEBUG COD] discountAmount:', discountAmountRef.current);

    if (!name || !phone || !email || !address || !streetAddress) {
      toast({ title: "Please fill name, phone, email, address and street address", variant: "destructive" });
      return;
    }
    if (!/^\d{10}$/.test(phone)) {
      toast({ title: "Phone number must be exactly 10 digits", variant: "destructive" });
      return;
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast({ title: "Please enter a valid email address", variant: "destructive" });
      return;
    }
    if (!city || !stateName || !pincode) {
      toast({ title: "Please add city, state and pincode", variant: "destructive" });
      return;
    }
    if (!/^\d{4,8}$/.test(pincode)) {
      toast({ title: "Enter a valid pincode (4-8 digits)", variant: "destructive" });
      return;
    }

    setSubmitting(true);

    // Save address to user profile
    await saveAddressIfNeeded();

    // Add 60 rupee COD fee
    const codFee = 60;
    const finalTotal = totalRef.current + codFee;

    const payload: any = {
      name,
      phone,
      email, // ✅ ADD EMAIL
      address,
      streetAddress, // ✅ ADD STREET ADDRESS
      postOfficeAddress, // ✅ ADD POST OFFICE ADDRESS
      landmark, // ⭐ landmark included
      city,
      state: stateName,
      pincode,
      paymentMethod: "COD",
      items: itemsRef.current.map((i: any) => ({
        id: i.id,
        productId: i.id,
        title: i.title,
        price: i.price,
        qty: i.qty,
        meta: i.meta,
        image: i.image,
        size: i.meta?.size || undefined,
        color: i.meta?.color || undefined, // ✅ ADD COLOR
      })),
      subtotal: subtotalRef.current,
      discountAmount: discountAmountRef.current,
      total: finalTotal,
      shipping: codFee,
      coupon: appliedCoupon
        ? { code: appliedCoupon.code, discount: appliedCoupon.discount }
        : undefined,
      status: "pending",
      customer: {
        name,
        phone,
        email, // ✅ ADD EMAIL
        address,
        streetAddress, // ✅ ADD STREET ADDRESS
        postOfficeAddress, // ✅ ADD POST OFFICE ADDRESS
        landmark,
        city,
        state: stateName,
        pincode,
      },
    };

    // 👇 coupon ko apply mark karne wala part (dusre code se)
    if (appliedCoupon) {
      try {
        const token = localStorage.getItem("token");
        const headers: Record<string, string> = {
          "Content-Type": "application/json",
        };
        if (token) headers["Authorization"] = `Bearer ${token}`;

        await fetch("/api/coupons/apply", {
          method: "POST",
          headers,
          credentials: "include",
          body: JSON.stringify({ code: appliedCoupon.code }),
        });
      } catch (err) {
        console.warn("Failed to mark coupon as used:", err);
      }
    }

    const res = await placeOrder(payload);
    setSubmitting(false);

    if (res.ok) {
      const newOrderId = String(
        (res.data?._id || res.data?.id) ?? "local_" + Date.now()
      );

      try {
        const raw = localStorage.getItem("uni_orders_v1");
        const arr = raw ? (JSON.parse(raw) as any[]) : [];
        const codFee = 60;
        const order = {
          _id: newOrderId,
          name,
          phone,
          address,
          streetAddress, 
          landmark,
          city,
          state: stateName,
          pincode,
          total: totalRef.current + codFee,
          paymentMethod: "COD",
          status: "pending",
          createdAt: new Date().toISOString(),
          items: itemsRef.current.map((i: any) => ({
            id: i.id,
            title: i.title,
            price: i.price,
            qty: i.qty,
            image: i.image,
            size: i.meta?.size,
            color: i.meta?.color, // ✅ ADD COLOR
          })),
        } as any;
        localStorage.setItem("uni_orders_v1", JSON.stringify([order, ...arr]));
        localStorage.setItem("uni_last_order_id", newOrderId);
      } catch (e) {
        console.error("Failed to persist local order", e);
      }

      toast({
        title: "Order placed",
        description: `Order #${newOrderId}: Order placed successfully. Awaiting delivery confirmation.`,
      });
      try {
        window.dispatchEvent(
          new CustomEvent("cart-updated", { detail: { count: 0 } })
        );
      } catch {}
      clearCart();
      setOpen(false);
      onOrderPlaced?.();
      navigate("/dashboard", { replace: true });
    } else {
      const errorMsg = res.error?.message || String(res.error ?? "Unknown error");
      toast({
        title: "Order failed",
        description: errorMsg,
        variant: "destructive",
      });
    }
  };

  async function handlePlaceOrder() {
    console.log('[Checkout] handlePlaceOrder called', { payment, submitting });
    try {
      if (payment === "RAZORPAY") return await handleRazorpayPayment();
      if (payment === "UPI") return await handleUpiPaymentSubmit();
      // 👇 Ab COD pe bhi proper order create hoga
      return await handleCodOrder();
    } catch (error) {
      console.error('[Checkout] Error in handlePlaceOrder:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Something went wrong",
        variant: "destructive",
      });
    } finally {
      // Only reset submitting for non-Razorpay flows (Razorpay handler is async)
      if (payment !== "RAZORPAY") setSubmitting(false);
    }
  }

  const fieldBase =
    "w-full border border-border rounded px-3 py-2 text-foreground placeholder:text-muted-foreground bg-background focus:outline-none focus:ring-2 focus:ring-ring";

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-h-[90vh] overflow-y-auto max-w-[95vw] sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Checkout</DialogTitle>
          <DialogDescription>Complete your purchase</DialogDescription>
        </DialogHeader>

        {/* Address Selector */}
        <div className="border-b border-border pb-4 mt-4">
          <AddressSelector
            onAddressSelect={handleAddressSelect}
            selectedAddressId={selectedAddress?._id}
          />
        </div>

        {/* User Details */}
        <div className="space-y-3 mt-4">
          <input
            placeholder="Full Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={fieldBase}
          />
          <input
            placeholder="Phone"
            type="tel"
            inputMode="numeric"
            maxLength={10}
            value={phone}
            onChange={(e) => {
              const value = e.target.value.replace(/\D/g, '').slice(0, 10);
              setPhone(value);
            }}
            className={fieldBase}
          />
          <input
            placeholder="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={fieldBase}
          />
          <textarea
            placeholder="Apartment, building, sector"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className={fieldBase}
          />
          {/* ✅ NEW STREET ADDRESS FIELD */}
          <input
            placeholder="House No., Street Address *"
            value={streetAddress}
            onChange={(e) => setStreetAddress(e.target.value)}
            className={fieldBase}
          />
          {/* ✅ NEW POST OFFICE ADDRESS FIELD */}
          <div>
            <input
              placeholder="Area / Colony / Post Office *"
              value={postOfficeAddress}
              onChange={(e) => setPostOfficeAddress(e.target.value)}
              className={fieldBase}
            />
            {postOffices.length > 0 && (
              <div className="mt-2">
                <p className="text-xs text-muted-foreground mb-1">Suggested areas/colonies:</p>
                <div className="flex flex-wrap gap-2">
                  {postOffices.slice(0, 8).map((po, index) => (
                    <button
                      key={index}
                      type="button"
                      onClick={() => setPostOfficeAddress(po.name)}
                      className="px-2 py-1 text-xs bg-gray-100 hover:bg-gray-200 rounded border border-gray-300 transition-colors"
                    >
                      {po.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
          {/* ⭐ NEW LANDMARK FIELD */}
          <input
            placeholder="Landmark (optional)"
            value={landmark}
            onChange={(e) => setLandmark(e.target.value)}
            className={fieldBase}
          />
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">City *</label>
            <Select
              value={city}
              onValueChange={(value) => setCity(value)}
              disabled={!stateName || loadingCities}
            >
              <SelectTrigger className={fieldBase}>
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
            <label className="block text-xs font-medium text-muted-foreground mb-1">State *</label>
            <Select
              value={stateName}
              onValueChange={(value) => setStateName(value)}
              disabled={loadingStates}
            >
              <SelectTrigger className={fieldBase}>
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
            <label className="block text-xs font-medium text-muted-foreground mb-1">Pincode *</label>
            <div className="flex gap-2">
              <input
                placeholder="Enter 6-digit pincode"
                value={pincode}
                onChange={(e) => {
                  const value = e.target.value.replace(/\D/g, '').slice(0, 6);
                  setPincode(value);
                }}
                className={`${fieldBase} flex-1`}
              />
              {city && pincodes.length > 0 && (
                <Select
                  value={pincode}
                  onValueChange={(value) => {
                    setPincode(value);
                    fetchPincodeDetails(value);
                  }}
                  disabled={loadingPincodes}
                >
                  <SelectTrigger className={`${fieldBase} w-32`}>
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
              {city && pincodes.length > 0 ? 'Type manually or select from dropdown' : 'Enter 6-digit pincode manually'}
            </p>
          </div>
        </div>

        {/* Payment Selection */}
        <div className="border-t border-border pt-4 mt-4 space-y-2">
          <label className="font-medium">Payment Method</label>
          <div className="flex flex-col gap-2">
            <label className="flex items-center gap-2">
              <input
                type="radio"
                checked={payment === "COD"}
                onChange={() => setPayment("COD")}
              />
              <span>Cash on Delivery</span>
            </label>
            {razorpaySettings?.isActive && (
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  checked={payment === "RAZORPAY"}
                  onChange={() => setPayment("RAZORPAY")}
                />
                <span>Pay via Razorpay</span>
              </label>
            )}
            {/* Agar kabhi UPI ko bhi allow karna ho to yahan radio add kar sakta hai */}
          </div>
        </div>

        {/* UPI Section */}
        {payment === "UPI" && (
          <div className="border rounded-lg p-3 bg-muted space-y-3 mt-2">
            {loadingSettings ? (
              <div className="flex items-center justify-center py-6">
                <Loader2 className="h-5 w-5 mr-2 animate-spin" /> Loading UPI...
              </div>
            ) : paymentSettings ? (
              <>
                {paymentSettings.upiQrImage && (
                  <img
                    src={paymentSettings.upiQrImage}
                    alt="UPI QR"
                    className="w-40 h-40 object-contain mx-auto"
                  />
                )}
                <p className="text-sm text-center">
                  {paymentSettings.instructions || "Scan this QR to pay"}
                </p>
                <div className="flex justify-center">
                  <Button variant="outline" size="sm" onClick={handleCopyUpiId}>
                    {copiedUpiId ? (
                      <Check className="h-4 w-4 mr-2" />
                    ) : (
                      <Copy className="h-4 w-4 mr-2" />
                    )}
                    {copiedUpiId ? "Copied" : "Copy UPI ID"}
                  </Button>
                </div>
                <input
                  type="text"
                  placeholder="Enter UPI Transaction ID / UTR"
                  value={upiTxnId}
                  onChange={(e) => setUpiTxnId(e.target.value)}
                  className={fieldBase}
                />
              </>
            ) : (
              <p>UPI settings not found</p>
            )}
          </div>
        )}

        {/* Footer */}
        <DialogFooter className="mt-4 flex-col sm:flex-row gap-2">
          <div className="w-full flex flex-col sm:flex-row gap-2">
            {/* ✅ Coupon section added here */}
            <div className="mb-3 text-sm">
              <label className="block text-xs font-medium text-muted-foreground mb-2">
                Have a Coupon?
              </label>
              {!appliedCoupon ? (
                <div className="flex flex-col sm:flex-row gap-2 mb-2">
                  <input
                    type="text"
                    value={couponCode}
                    onChange={(e) => {
                      setCouponCode(e.target.value);
                      setCouponError(null);
                    }}
                    placeholder="Enter code"
                    className="flex-1 rounded px-2 py-1.5 text-sm
                               bg-white dark:bg-slate-900
                               text-slate-900 dark:text-slate-100
                               placeholder:text-slate-400 dark:placeholder:text-slate-500
                               caret-slate-900 dark:caret-slate-100
                               border border-slate-300 dark:border-slate-700
                               focus:outline-none focus:ring-2 focus:ring-slate-500/50 focus:border-slate-500"
                    disabled={couponLoading}
                  />
                  <Button
                    type="button"
                    onClick={handleApplyCoupon}
                    disabled={couponLoading || !couponCode.trim()}
                    size="sm"
                    variant="outline"
                    className="text-xs h-8 sm:h-9"
                  >
                    Apply
                  </Button>
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded p-2 mb-2">
                  <div className="text-xs flex-1">
                    <span className="font-medium text-green-900 dark:text-green-100">
                      {appliedCoupon.code}
                    </span>
                    <span className="text-green-700 dark:text-green-300 ml-2 font-medium">
                      -{appliedCoupon.discount}%
                    </span>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleRemoveCoupon}
                    className="h-6 px-2 text-xs w-full sm:w-auto"
                  >
                    Remove
                  </Button>
                </div>
              )}
              {couponError && (
                <p className="text-xs text-destructive mb-1">{couponError}</p>
              )}
            </div>

            {/* Totals (unchanged) */}
            <div className="border-t border-border pt-3 mb-3 text-sm space-y-1">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>₹{subtotal.toLocaleString("en-IN")}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-green-600">
                  <span>Discount ({appliedCoupon?.discount}%)</span>
                  <span>-₹{discountAmount.toLocaleString("en-IN")}</span>
                </div>
              )}
              {payment === "COD" && (
                <div className="flex justify-between">
                  <span>Shipping</span>
                  <span>₹60</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-lg">
                <span>Total</span>
                <span>₹{(payment === "COD" ? total + 60 : total).toLocaleString("en-IN")}</span>
              </div>
            </div>

            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => setOpen(false)} disabled={submitting} type="button">
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handlePlaceOrder}
                disabled={submitting}
                className="flex-1"
              >
                {submitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Processing...
                  </>
                ) : payment === "RAZORPAY" ? (
                  "Pay via Razorpay"
                ) : payment === "UPI" ? (
                  "Submit Payment"
                ) : (
                  "Place Order"
                )}
              </Button>
            </div>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
