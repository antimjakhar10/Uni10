import { useState, useEffect } from 'react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Loader2, AlertCircle, Save } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';

interface OrderRow {
  _id?: string;
  id?: string;
  name?: string;
  phone?: string;
  total?: number;
  status?: string;
  trackingId?: string;
  createdAt?: string;
}

interface OrdersResponse {
  data?: OrderRow[];
  orders?: OrderRow[];
  pagination?: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export default function AdminTracking() {
  const { user, loading: authLoading } = useAdminAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [statusFilter, setStatusFilter] = useState<'all' | string>('all');
  const [totalPages, setTotalPages] = useState(1);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editStatus, setEditStatus] = useState('');
  const [editTrackingId, setEditTrackingId] = useState('');

  const statusColors: Record<string, string> = {
    pending: 'bg-gray-100 text-gray-800',
    paid: 'bg-blue-100 text-blue-800',
    shipped: 'bg-yellow-100 text-yellow-800',
    delivered: 'bg-green-100 text-green-800',
    returned: 'bg-red-100 text-red-800',
    cancelled: 'bg-gray-100 text-gray-800',
  };

  useEffect(() => {
    fetchStats();
    fetchOrders();
  }, [page, statusFilter, limit]);

  const fetchStats = async () => {
    try {
      const data = await api('/api/admin/stats/overview');
      setStats(data);
    } catch (err) {
      console.error('Error fetching stats:', err);
    }
  };

  const fetchOrders = async () => {
    try {
      setLoading(true);
      setError('');
      let url = `/api/orders?page=${page}&limit=${limit}&v=${Date.now()}`;
      if (statusFilter !== 'all') {
        url += `&status=${statusFilter}`;
      }

      const data = await api<OrdersResponse>(url);
      console.log('[ADMIN_TRACKING] Full API response:', JSON.stringify(data, null, 2));
      const ordersList = data.json?.data || []; // Response is nested: data.json.data
      console.log('[ADMIN_TRACKING] Extracted orders:', ordersList.length, ordersList);
      setOrders(ordersList);
      setTotalPages(data.json?.pagination?.totalPages || 1);
    } catch (err) {
      console.error('Error fetching orders:', err);
      setError('Failed to fetch orders');
    } finally {
      setLoading(false);
    }
  };

  const startEdit = (order: OrderRow) => {
    setEditingId(order._id || order.id || null);
    setEditStatus(order.status || '');
    setEditTrackingId(order.trackingId || '');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditStatus('');
    setEditTrackingId('');
  };

  const saveOrder = async (orderId: string) => {
    if (!editStatus) {
      toast.error('Please select a status');
      return;
    }

    if (editStatus === 'shipped' && !editTrackingId.trim()) {
      toast.error('Tracking ID is required for shipped status');
      return;
    }

    try {
      setUpdatingId(orderId);
      const response = await api(`/api/orders/${orderId}/status`, {
        method: 'PUT',
        body: JSON.stringify({
          status: editStatus,
          trackingId: editStatus === 'shipped' ? editTrackingId.trim() : '',
        }),
      });

      if (!response.ok) {
        toast.error(response.json?.message || 'Failed to update order');
        return;
      }

      toast.success('Order updated successfully');
      setEditingId(null);
      setEditStatus('');
      setEditTrackingId('');
      await fetchOrders();
    } catch (err) {
      toast.error('Failed to update order');
      console.error(err);
    } finally {
      setUpdatingId(null);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-gray-600" />
      </div>
    );
  }

  if (!user || user.role !== 'admin') {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
    
      <div className="pt-20 pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          {/* Header */}
          <div className="border-b pb-6">
            <h1 className="text-3xl font-bold text-gray-900">Order Management</h1>
            <p className="text-gray-600 mt-1">Manage order status and add tracking information</p>
          </div>

          {/* Stats Cards */}
          {stats && (
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              <Card>
                <CardContent className="pt-6">
                  <div className="text-center">
                    <p className="text-3xl font-bold text-gray-900">{stats.total}</p>
                    <p className="text-sm text-gray-600 mt-1">Total Orders</p>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <div className="text-center">
                    <p className="text-3xl font-bold text-yellow-600">{stats.pending || 0}</p>
                    <p className="text-sm text-gray-600 mt-1">Pending</p>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <div className="text-center">
                    <p className="text-3xl font-bold text-blue-600">{stats.paid || 0}</p>
                    <p className="text-sm text-gray-600 mt-1">Paid</p>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <div className="text-center">
                    <p className="text-3xl font-bold text-purple-600">{stats.shipped || 0}</p>
                    <p className="text-sm text-gray-600 mt-1">Shipped</p>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <div className="text-center">
                    <p className="text-3xl font-bold text-green-600">{stats.delivered || 0}</p>
                    <p className="text-sm text-gray-600 mt-1">Delivered</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Filters */}
          <Card>
            <CardHeader>
              <CardTitle>Filters</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 block mb-2">
                    Order Status
                  </label>
                  <Select value={statusFilter} onValueChange={(value) => {
                    setStatusFilter(value);
                    setPage(1);
                  }}>
                    <SelectTrigger>
                      <SelectValue placeholder="All statuses" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Statuses</SelectItem>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="paid">Paid</SelectItem>
                      <SelectItem value="shipped">Shipped</SelectItem>
                      <SelectItem value="delivered">Delivered</SelectItem>
                      <SelectItem value="returned">Returned</SelectItem>
                      <SelectItem value="cancelled">Cancelled</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 block mb-2">
                    Items Per Page
                  </label>
                  <Select value={String(limit)} onValueChange={(value) => {
                    setLimit(parseInt(value));
                    setPage(1);
                  }}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="10">10</SelectItem>
                      <SelectItem value="20">20</SelectItem>
                      <SelectItem value="50">50</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Orders Table */}
          <Card>
            <CardHeader>
              <CardTitle>Orders</CardTitle>
              <CardDescription>
                Showing {orders.length} orders (Page {page} of {totalPages})
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin text-gray-600" />
                </div>
              ) : error ? (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Order ID</TableHead>
                        <TableHead>Customer</TableHead>
                        <TableHead>Phone</TableHead>
                        <TableHead>Total</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Tracking ID</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {orders.map((order) => (
                        <TableRow key={order._id || order.id || Math.random()} className="hover:bg-gray-50">
                          <TableCell className="font-mono text-sm">
                            {(order._id || order.id || '').slice(-8).toUpperCase()}
                          </TableCell>
                          <TableCell className="font-medium">{order.name || 'N/A'}</TableCell>
                          <TableCell className="text-sm">{order.phone || 'N/A'}</TableCell>
                          <TableCell className="font-semibold">
                            ₹{typeof order.total === 'number' ? order.total.toFixed(2) : '0.00'}
                          </TableCell>
                          <TableCell>
                            {editingId === (order._id || order.id) ? (
                              <Select value={editStatus} onValueChange={setEditStatus}>
                                <SelectTrigger className="w-32">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="pending">Pending</SelectItem>
                                  <SelectItem value="paid">Paid</SelectItem>
                                  <SelectItem value="shipped">Shipped</SelectItem>
                                  <SelectItem value="delivered">Delivered</SelectItem>
                                  <SelectItem value="returned">Returned</SelectItem>
                                  <SelectItem value="cancelled">Cancelled</SelectItem>
                                </SelectContent>
                              </Select>
                            ) : (
                              <Badge className={statusColors[order.status?.toLowerCase()] || 'bg-gray-100'}>
                                {order.status?.toUpperCase()}
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell>
                            {editingId === (order._id || order.id) && editStatus === 'shipped' ? (
                              <Input
                                placeholder="Enter tracking ID"
                                value={editTrackingId}
                                onChange={(e) => setEditTrackingId(e.target.value)}
                                className="w-32 text-sm"
                              />
                            ) : (
                              <span className="text-sm text-gray-600">
                                {order.trackingId || '-'}
                              </span>
                            )}
                          </TableCell>
                          <TableCell>
                            {editingId === (order._id || order.id) ? (
                              <div className="flex gap-2">
                                <Button
                                  size="sm"
                                  onClick={() => saveOrder(order._id || order.id || '')}
                                  disabled={updatingId === (order._id || order.id)}
                                  className="bg-green-600 hover:bg-green-700"
                                >
                                  {updatingId === (order._id || order.id) ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                  ) : (
                                    <Save className="h-4 w-4" />
                                  )}
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={cancelEdit}
                                  disabled={updatingId === (order._id || order.id)}
                                >
                                  Cancel
                                </Button>
                              </div>
                            ) : (
                              <Button
                                size="sm"
                                onClick={() => startEdit(order)}
                                className="bg-blue-600 hover:bg-blue-700"
                              >
                                Edit
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>

                  {orders.length === 0 && (
                    <div className="text-center py-8">
                      <p className="text-gray-600">No orders found</p>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
   
    </div>
  );
}