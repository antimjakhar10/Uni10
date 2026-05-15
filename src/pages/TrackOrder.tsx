import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, Package, ArrowLeft, CheckCircle, Truck, Home } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';

interface OrderItem {
  title: string;
  qty: number;
}

interface PublicOrder {
  _id: string;
  status: string;
  trackingId?: string;
  createdAt: string;
  updatedAt: string;
  phone: string;
  city: string;
  state: string;
  items: OrderItem[];
}

const TrackOrder = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const [order, setOrder] = useState<PublicOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (orderId) {
      fetchOrder();
    } else {
      setError('No order ID provided');
      setLoading(false);
    }
  }, [orderId]);

  const fetchOrder = async () => {
    try {
      setLoading(true);
      const { ok, json } = await api(`/api/orders/${orderId}/track`);
      
      if (ok && json.data) {
        setOrder(json.data);
      } else {
        setError(json.message || 'Order not found');
      }
    } catch (error) {
      console.error('Error fetching order:', error);
      setError('Failed to load order details');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'paid':
        return 'bg-blue-100 text-blue-800';
      case 'shipped':
        return 'bg-purple-100 text-purple-800';
      case 'delivered':
        return 'bg-green-100 text-green-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      case 'returned':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'delivered':
        return <CheckCircle className="h-5 w-5" />;
      case 'shipped':
        return <Truck className="h-5 w-5" />;
      default:
        return <Package className="h-5 w-5" />;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="container mx-auto px-4 pt-24 pb-12">
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-gray-600" />
            <span className="ml-2 text-gray-600">Loading order details...</span>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="container mx-auto px-4 pt-24 pb-12">
          <div className="text-center py-12">
            <Package className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Order Not Found</h1>
            <p className="text-gray-600 mb-6">{error || 'We couldn\'t find this order in our system.'}</p>
            
            {/* Debug info */}
            <div className="bg-gray-100 p-4 rounded-md mb-6 text-left">
              <p className="text-sm"><strong>Debug Info:</strong></p>
              <p className="text-sm">Order ID from URL: {orderId || 'None'}</p>
              <p className="text-sm">Current URL: {window.location.href}</p>
            </div>
            
            <div className="space-y-4">
              <Link to="/">
                <Button className="flex items-center gap-2">
                  <Home className="h-4 w-4" />
                  Back to Home
                </Button>
              </Link>
              
              {/* Test with sample order ID */}
              <div className="text-sm text-gray-600">
                <p>Test with sample order ID:</p>
                <Link to="/track-order/507f1f77bcf86cd799439011" className="text-blue-600 hover:underline">
                  /track-order/507f1f77bcf86cd799439011
                </Link>
              </div>
            </div>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      
      <div className="container mx-auto px-4 pt-24 pb-12">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="mb-6">
            <Link to="/" className="inline-flex items-center text-gray-600 hover:text-gray-900 mb-4">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Home
            </Link>
            <h1 className="text-3xl font-bold text-gray-900">Track Your Order</h1>
            <p className="text-gray-600 mt-1">Order ID: {order._id}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Order Status */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  {getStatusIcon(order.status)}
                  Order Status
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Badge className={`text-sm font-medium ${getStatusColor(order.status)}`}>
                  {order.status?.charAt(0).toUpperCase() + order.status?.slice(1)}
                </Badge>
                
                <div className="mt-4 space-y-2 text-sm text-gray-600">
                  <p><strong>Order Date:</strong> {new Date(order.createdAt).toLocaleDateString('en-IN')}</p>
                  <p><strong>Last Updated:</strong> {new Date(order.updatedAt).toLocaleDateString('en-IN')}</p>
                  {order.city && <p><strong>Delivery City:</strong> {order.city}, {order.state}</p>}
                  {order.phone && <p><strong>Phone:</strong> {order.phone}</p>}
                </div>
              </CardContent>
            </Card>

            {/* Tracking Info */}
            <Card>
              <CardHeader>
                <CardTitle>Tracking Information</CardTitle>
              </CardHeader>
              <CardContent>
                {order.trackingId ? (
                  <div>
                    <p className="text-sm text-gray-600 mb-2">Tracking Number:</p>
                    <div className="bg-gray-100 p-3 rounded-md font-mono text-sm">
                      {order.trackingId}
                    </div>
                    <p className="text-xs text-gray-500 mt-2">
                      You can use this tracking number on the carrier's website to track your package.
                    </p>
                  </div>
                ) : (
                  <div className="text-center py-4">
                    <Truck className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                    <p className="text-gray-600">Tracking information will be available once your order ships.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Order Items */}
          <Card className="mt-6">
            <CardHeader>
              <CardTitle>Order Items</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {order.items?.map((item, index) => (
                  <div key={index} className="flex justify-between items-center py-3 border-b last:border-b-0">
                    <div>
                      <h4 className="font-medium text-gray-900">{item.title}</h4>
                      <p className="text-sm text-gray-600">Quantity: {item.qty}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Login Prompt */}
          <Card className="mt-6 bg-blue-50 border-blue-200">
            <CardContent className="pt-6">
              <div className="text-center">
                <h3 className="text-lg font-semibold text-blue-900 mb-2">Want more details?</h3>
                <p className="text-blue-700 mb-4">
                  Log in to your account to view complete order details, invoices, and manage returns.
                </p>
                <Link to="/auth" className="inline-flex">
                  <Button className="bg-blue-600 hover:bg-blue-700">
                    Log In to Your Account
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
      
      <Footer />
    </div>
  );
};

export default TrackOrder;
