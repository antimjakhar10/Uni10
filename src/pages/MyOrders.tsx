import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Loader2, Package, ArrowRight, AlertCircle, Star } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { ReviewModal } from '@/components/ReviewModal';

interface OrderItem {
  id: string;
  title: string;
  price: number;
  qty: number;
  image: string;
}

interface Order {
  _id: string;
  name: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  landmark?: string;
  paymentMethod: string;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  shipping: number;
  tax: number;
  total: number;
  status: string;
  createdAt: string;
  updatedAt?: string;
  deliveredAt?: string;
  trackingNumber?: string;
  trackingId?: string;
  returnReason?: string;
  returnStatus?: string;
  refundUpiId?: string;
  refundBankDetails?: {
    accountHolderName: string;
    bankName: string;
    accountNumber: string;
    ifscCode: string;
  };
  returnRequestedAt?: string;
  returnPhoto?: string;
}

const MyOrders = () => {
  const [searchParams] = useSearchParams();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [returnReason, setReturnReason] = useState('');
  const [refundMethod, setRefundMethod] = useState<'upi' | 'bank'>('upi');
  const [upiId, setUpiId] = useState('');
  const [bankDetails, setBankDetails] = useState({
    accountHolderName: '',
    bankName: '',
    accountNumber: '',
    ifscCode: '',
  });
  const [photoUrl, setPhotoUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [returnDialogOpen, setReturnDialogOpen] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<{ id: string; name: string } | null>(null);

  useEffect(() => {
    console.log('🔄 MyOrders - Component mounted, calling fetchOrders');
    fetchOrders();
  }, []);

  useEffect(() => {
    const oid = searchParams.get('orderId') || searchParams.get('order') || undefined;
    if (oid) {
      setSelectedOrderId(oid);
      setReturnDialogOpen(true);
    }
  }, [searchParams]);

  const fetchOrders = async () => {
    console.log('🚀 MyOrders - fetchOrders function called!');
    try {
      setLoading(true);
      console.log('📡 MyOrders - Making API call to /api/orders/mine');
      const { ok, json } = await api('/api/orders/mine');
      console.log('📡 MyOrders - API response:', { ok, dataCount: json?.data?.length });

      if (ok && json?.data) {
        const allOrders = Array.isArray(json.data) ? json.data : [];
        console.log('📋 MyOrders - Total orders received:', allOrders.length);
        console.log('📋 MyOrders - Raw orders:', allOrders.map(o => ({ id: o._id || o.id, status: o.status, total: o.total, source: o.source })));
        
        // Filter out localhost and demo orders
        const filteredOrders = allOrders.filter((order: any) => {
          const orderId = String(order._id || order.id || '');
          const orderSource = order.source || '';
          const isLocalhost = orderId.includes('local_') || 
                             orderId.includes('localhost') || 
                             orderId.startsWith('demo-') ||
                             orderSource.includes('localhost') ||
                             orderSource.includes('local') ||
                             (order.name && order.name.includes('localhost')) ||
                             (order.phone && order.phone.includes('555')) ||
                             (order.email && order.email.includes('test'));
          // Removed: (order.total === 1 && order.items?.length === 1) - this was filtering out real orders
          
          if (isLocalhost) {
            console.log('🚫 MyOrders - Filtering out localhost order:', { orderId, reason: 'localhost detected', details: { source: orderSource, name: order.name, phone: order.phone, email: order.email, total: order.total } });
          }
          return !isLocalhost;
        });
        
        console.log('📋 MyOrders - Filtered orders:', filteredOrders.length, 'from', allOrders.length);
        console.log('📋 MyOrders - Final orders:', filteredOrders.map(o => ({ id: o._id || o.id, status: o.status, total: o.total })));
        setOrders(filteredOrders);
      } else {
        toast.error('Failed to load orders');
      }
    } catch (error) {
      console.error('Fetch orders error:', error);
      toast.error('Failed to load your orders');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestReturn = async () => {
    if (!selectedOrderId || !returnReason.trim()) {
      toast.error('Please provide a reason for return');
      return;
    }

    if (refundMethod === 'upi') {
      if (!upiId.trim()) {
        toast.error('Please enter a UPI ID for refund');
        return;
      }
    } else if (refundMethod === 'bank') {
      if (!bankDetails.accountHolderName.trim()) {
        toast.error('Please enter account holder name');
        return;
      }
      if (!bankDetails.bankName.trim()) {
        toast.error('Please enter bank name');
        return;
      }
      if (!bankDetails.accountNumber.trim()) {
        toast.error('Please enter account number');
        return;
      }
      if (!bankDetails.ifscCode.trim()) {
        toast.error('Please enter IFSC code');
        return;
      }
    }

    try {
      setSubmitting(true);
      const body: any = {
        reason: returnReason.trim(),
        refundMethod,
        photoUrl: photoUrl || undefined,
      };

      if (refundMethod === 'upi') {
        body.refundUpiId = upiId.trim();
      } else {
        body.refundBankDetails = {
          accountHolderName: bankDetails.accountHolderName.trim(),
          bankName: bankDetails.bankName.trim(),
          accountNumber: bankDetails.accountNumber.trim(),
          ifscCode: bankDetails.ifscCode.trim(),
        };
      }

      const { ok, json } = await api(`/api/orders/${selectedOrderId}/request-return`, {
        method: 'POST',
        body: JSON.stringify(body),
      });

      if (ok) {
        toast.success('Return request submitted successfully!');
        setReturnReason('');
        setRefundMethod('upi');
        setUpiId('');
        setBankDetails({
          accountHolderName: '',
          bankName: '',
          accountNumber: '',
          ifscCode: '',
        });
        setPhotoUrl('');
        setReturnDialogOpen(false);
        setSelectedOrderId(null);

        setOrders((prev) =>
          prev.map((order) =>
            order._id === selectedOrderId
              ? {
                  ...order,
                  returnStatus: 'Pending',
                  returnReason: returnReason.trim(),
                  refundUpiId: refundMethod === 'upi' ? upiId.trim() : undefined,
                  refundBankDetails: refundMethod === 'bank' ? bankDetails : undefined,
                  returnRequestedAt: new Date().toISOString(),
                  returnPhoto: photoUrl,
                }
              : order
          )
        );
      } else {
        toast.error(json?.message || 'Failed to submit return request');
      }
    } catch (error) {
      console.error('Return request error:', error);
      toast.error('Failed to submit return request');
    } finally {
      setSubmitting(false);
    }
  };

  const statusColors = {
    pending: 'bg-yellow-100 text-yellow-800',
    paid: 'bg-blue-100 text-blue-800',
    shipped: 'bg-purple-100 text-purple-800',
    delivered: 'bg-green-100 text-green-800',
    returned: 'bg-purple-100 text-purple-800',
    cancelled: 'bg-red-100 text-red-800',
  };

  const returnStatusColors = {
    None: 'bg-gray-100 text-gray-800',
    Pending: 'bg-yellow-100 text-yellow-800',
    Approved: 'bg-green-100 text-green-800',
    Rejected: 'bg-red-100 text-red-800',
  };

  const isReturnWindowActive = (order: Order) => {
    if (order.status !== 'delivered') return false;
    const base = order.deliveredAt || order.updatedAt || order.createdAt;
    const ms7d = 7 * 24 * 60 * 60 * 1000;
    return Date.now() - new Date(base).getTime() <= ms7d;
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = (e.target.files || [])[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      toast.error('Only JPEG, PNG, and WebP images are allowed');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error('File too large (max 2MB)');
      return;
    }
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const response = await fetch('/api/uploads/images', {
        method: 'POST',
        body: formData,
        headers: { Authorization: `Bearer ${localStorage.getItem('token') || ''}` },
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok && data?.ok && data.url) {
        setPhotoUrl(data.url);
        toast.success('Photo uploaded');
      } else {
        toast.error(data?.message || 'Upload failed');
      }
    } catch (err) {
      toast.error('Upload failed');
    } finally {
      setUploading(false);
      e.currentTarget.value = '';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <main className="container mx-auto px-4 pt-24 pb-12">
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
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
        <div className="mb-12">
          <h1 className="text-4xl md:text-5xl font-black tracking-tighter mb-4">
            My <span className="text-primary">Orders</span>
          </h1>
          <p className="text-lg text-muted-foreground">Track and manage all your orders in one place</p>
        </div>

        {orders.length === 0 ? (
          <Card className="bg-white rounded-xl shadow-sm border-0">
            <CardContent className="py-16 text-center">
              <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-50" />
              <p className="text-lg text-muted-foreground mb-4">You haven't placed any orders yet</p>
              <Link to="/shop">
                <Button>Start Shopping</Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <Card key={order._id} className="bg-white rounded-xl shadow-sm border-0 hover:shadow-md transition-shadow">
                <CardContent className="p-0">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 p-6">
                    {/* Order Info */}
                    <div className="lg:col-span-3 space-y-2">
                      <div>
                        <p className="text-xs text-muted-foreground uppercase tracking-wide">Order ID</p>
                        <p className="font-semibold text-sm">{order._id.substring(0, 12).toUpperCase()}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground uppercase tracking-wide">Date</p>
                        <p className="font-semibold text-sm">{new Date(order.createdAt).toLocaleDateString('en-IN')}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground uppercase tracking-wide">Total</p>
                        <p className="font-bold text-lg text-primary">₹{order.total.toLocaleString('en-IN')}</p>
                      </div>
                    </div>

                    {/* Items Summary */}
                    <div className="lg:col-span-4 space-y-2">
                      <p className="text-xs text-muted-foreground uppercase tracking-wide">Items ({order.items.length})</p>
                      <div className="space-y-1">
                        {order.items.slice(0, 2).map((item, index) => (
                          <p key={`${item.id || item.productId}-${index}`} className="text-sm text-muted-foreground truncate">
                            {item.title} (×{item.qty})
                          </p>
                        ))}
                        {order.items.length > 2 && (
                          <p className="text-sm text-muted-foreground">+{order.items.length - 2} more items</p>
                        )}
                      </div>
                    </div>

                    {/* Status */}
                    <div className="lg:col-span-2 space-y-2">
                      <p className="text-xs text-muted-foreground uppercase tracking-wide">Status</p>
                      <div className="flex flex-col gap-2">
                        <Badge
                          className={statusColors[order.status as keyof typeof statusColors] || 'bg-gray-100 text-gray-800'}
                        >
                          {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                        </Badge>
                        {order.trackingId && order.status === 'shipped' && (
                          <div className="text-xs bg-blue-50 border border-blue-200 rounded p-2">
                            <p className="text-blue-900 font-medium">Track ID: {order.trackingId}</p>
                            <a
                              href={`https://www.shiprocket.in/shipment-tracking/`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-blue-600 hover:text-blue-800 underline"
                            >
                              Track your order
                            </a>
                          </div>
                        )}
                        {order.returnStatus && order.returnStatus !== 'None' && (
                          <Badge
                            variant="outline"
                            className={returnStatusColors[order.returnStatus as keyof typeof returnStatusColors] || ''}
                          >
                            Return: {order.returnStatus}
                          </Badge>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="lg:col-span-3 flex flex-col gap-2">
                      <Link to={`/orders/success?orderId=${order._id}`}>
                        <Button variant="outline" size="sm" className="w-full text-xs">
                          View Details
                        </Button>
                      </Link>

                      {order.status === 'delivered' && (
                        <div className="flex flex-col gap-1">
                          {order.items.slice(0, 2).map((item, index) => (
                            <Button
                              key={`${item.id}-${index}`}
                              size="sm"
                              variant="secondary"
                              className="w-full text-xs justify-start"
                              onClick={() => {
                                setSelectedProduct({ id: item.id, name: item.title });
                                setShowReviewModal(true);
                              }}
                            >
                              <Star className="h-3 w-3 mr-1" />
                              Review {item.title.length > 20 ? item.title.substring(0, 20) + '...' : item.title}
                            </Button>
                          ))}
                          {order.items.length > 2 && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="w-full text-xs"
                              onClick={() => {
                                setSelectedProduct({ id: order.items[0].id, name: 'Multiple Items' });
                                setShowReviewModal(true);
                              }}
                            >
                              <Star className="h-3 w-3 mr-1" />
                              Review More Items
                            </Button>
                          )}
                        </div>
                      )}

                      {isReturnWindowActive(order) && (!order.returnStatus || order.returnStatus === 'None' || order.returnStatus === 'Rejected') ? (
                        <Dialog open={returnDialogOpen} onOpenChange={setReturnDialogOpen}>
                          <DialogTrigger asChild>
                            <Button
                              size="sm"
                              variant="secondary"
                              className="w-full text-xs"
                              onClick={() => setSelectedOrderId(order._id)}
                            >
                              Request Return
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
                            <DialogHeader>
                              <DialogTitle>Request Return</DialogTitle>

                               <div className="bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-lg p-4">
        <p className="text-sm font-medium text-amber-900 dark:text-amber-100">
          ⚠️ Notice: When you return a product, ₹99 will be deducted from your refund amount as a processing fee.
        </p>
      </div>
                              <DialogDescription>
                                Reason, refund method (UPI or Bank), and an optional photo are required for processing.
                              </DialogDescription>
                            </DialogHeader>

                            <div className="space-y-4 py-4">
                              <div>
                                <p className="text-sm font-semibold mb-2">Order: {order._id.substring(0, 12).toUpperCase()}</p>
                                <div className="bg-muted rounded-lg p-3 mb-4">
                                  {order.items.map((item, index) => (
                                    <p key={`${item.id || item.productId}-${item.size || ''}-${item.color || ''}-${index}`} className="text-sm text-muted-foreground">
                                      {item.title} (×{item.qty})
                                    </p>
                                  ))}
                                </div>
                              </div>

                              <div className="space-y-2">
                                <Label htmlFor="reason">Reason for Return *</Label>
                                <Textarea
                                  id="reason"
                                  placeholder="Please describe why you want to return this order (e.g., Damaged, Wrong item, Size doesn't fit, etc.)"
                                  value={returnReason}
                                  onChange={(e) => setReturnReason(e.target.value)}
                                  rows={4}
                                  disabled={submitting}
                                  className="text-sm"
                                />
                              </div>

                              <div className="space-y-2">
                                <Label>Refund Method *</Label>
                                <div className="flex gap-4">
                                  <label className="flex items-center gap-2 cursor-pointer">
                                    <input
                                      type="radio"
                                      name="refundMethod"
                                      value="upi"
                                      checked={refundMethod === 'upi'}
                                      onChange={() => setRefundMethod('upi')}
                                      disabled={submitting}
                                    />
                                    <span className="text-sm">UPI</span>
                                  </label>
                                  <label className="flex items-center gap-2 cursor-pointer">
                                    <input
                                      type="radio"
                                      name="refundMethod"
                                      value="bank"
                                      checked={refundMethod === 'bank'}
                                      onChange={() => setRefundMethod('bank')}
                                      disabled={submitting}
                                    />
                                    <span className="text-sm">Bank Transfer</span>
                                  </label>
                                </div>
                              </div>

                              {refundMethod === 'upi' ? (
                                <div className="space-y-2">
                                  <Label htmlFor="upi">UPI ID for Refund *</Label>
                                  <Input
                                    id="upi"
                                    placeholder="example@upi"
                                    value={upiId}
                                    onChange={(e) => setUpiId(e.target.value)}
                                    disabled={submitting}
                                    className="text-sm"
                                  />
                                </div>
                              ) : (
                                <div className="space-y-3 border border-gray-200 rounded-lg p-4 bg-gray-50">
                                  <div className="space-y-2">
                                    <Label htmlFor="accountHolder">Account Holder Name *</Label>
                                    <Input
                                      id="accountHolder"
                                      placeholder="Full name as per bank account"
                                      value={bankDetails.accountHolderName}
                                      onChange={(e) => setBankDetails({ ...bankDetails, accountHolderName: e.target.value })}
                                      disabled={submitting}
                                      className="text-sm"
                                    />
                                  </div>

                                  <div className="space-y-2">
                                    <Label htmlFor="bankName">Bank Name *</Label>
                                    <Input
                                      id="bankName"
                                      placeholder="e.g., State Bank of India"
                                      value={bankDetails.bankName}
                                      onChange={(e) => setBankDetails({ ...bankDetails, bankName: e.target.value })}
                                      disabled={submitting}
                                      className="text-sm"
                                    />
                                  </div>

                                  <div className="space-y-2">
                                    <Label htmlFor="accountNumber">Account Number *</Label>
                                    <Input
                                      id="accountNumber"
                                      placeholder="Your bank account number"
                                      value={bankDetails.accountNumber}
                                      onChange={(e) => setBankDetails({ ...bankDetails, accountNumber: e.target.value })}
                                      disabled={submitting}
                                      className="text-sm"
                                    />
                                  </div>

                                  <div className="space-y-2">
                                    <Label htmlFor="ifscCode">IFSC Code *</Label>
                                    <Input
                                      id="ifscCode"
                                      placeholder="e.g., SBIN0001234"
                                      value={bankDetails.ifscCode}
                                      onChange={(e) => setBankDetails({ ...bankDetails, ifscCode: e.target.value })}
                                      disabled={submitting}
                                      className="text-sm"
                                    />
                                  </div>
                                </div>
                              )}

                              <div className="space-y-2">
                                <Label htmlFor="photo">Optional Photo</Label>
                                <input id="photo" type="file" accept="image/*" onChange={handleImageUpload} disabled={uploading || submitting} />
                                {photoUrl && (
                                  <img src={photoUrl} alt="Return evidence" className="w-20 h-20 object-cover border rounded" />
                                )}
                              </div>

                              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 flex gap-2">
                                <AlertCircle className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                                <p className="text-sm text-blue-800">
                                  Once approved, we'll arrange a free pickup from your address and process a full refund within 5-7 days.
                                </p>
                              </div>
                            </div>

                            <div className="flex gap-2">
                              <Button
                                variant="outline"
                                onClick={() => {
                                  setReturnDialogOpen(false);
                                  setReturnReason('');
                                  setRefundMethod('upi');
                                  setUpiId('');
                                  setBankDetails({
                                    accountHolderName: '',
                                    bankName: '',
                                    accountNumber: '',
                                    ifscCode: '',
                                  });
                                  setSelectedOrderId(null);
                                }}
                                disabled={submitting}
                              >
                                Cancel
                              </Button>
                              <Button
                                onClick={handleRequestReturn}
                                disabled={submitting || !returnReason.trim()}
                                className="flex items-center gap-2"
                              >
                                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                                Submit Request
                              </Button>
                            </div>
                          </DialogContent>
                        </Dialog>
                      ) : !isReturnWindowActive(order) && order.status === 'delivered' && (!order.returnStatus || order.returnStatus === 'None') ? (
                        <div className="text-xs text-muted-foreground text-center">Return period expired.</div>
                      ) : order.returnStatus === 'Pending' ? (
                        <Button size="sm" variant="secondary" disabled className="w-full text-xs">
                          Return Pending
                        </Button>
                      ) : order.returnStatus === 'Approved' ? (
                        <Button size="sm" variant="secondary" disabled className="w-full text-xs bg-green-100 text-green-800">
                          Return Approved
                        </Button>
                      ) : null}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
      <Footer />
      
      {/* Review Modal */}
      {selectedProduct && (
        <ReviewModal
          isOpen={showReviewModal}
          onClose={() => {
            setShowReviewModal(false);
            setSelectedProduct(null);
          }}
          productId={selectedProduct.id}
          productName={selectedProduct.name}
        />
      )}
    </div>
  );
};

export default MyOrders;
