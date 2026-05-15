import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/lib/api';
import {
  ChevronRight, Search, Loader2, LayoutDashboard, Package, Receipt,
  Users2, CreditCard, Truck, Tags, MessageCircle, Megaphone, Star, Percent, Menu
} from 'lucide-react';
import { cn } from '@/lib/utils';

type SupportTicket = {
  _id: string;
  subject: string;
  message: string;
  status: 'open' | 'pending' | 'accepted' | 'rejected' | 'closed';
  createdAt: string;
  purchaseDate?: string;
  userId: {
    _id: string;
    name: string;
    email: string;
    phone?: string;
  };
  orderId?: {
    _id: string;
    status: string;
    paymentMethod: string;
    total: number;
    name: string;
    phone: string;
    address: string;
    city: string;
    state: string;
    pincode: string;
    items: any[];
  };
  productId?: {
    _id: string;
    title: string;
    image?: string;
    price: number;
  };
  replies?: Array<{
    _id?: string;
    authorId: any;
    message: string;
    createdAt: string;
  }>;
};

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'categories', label: 'Categories', icon: Tags },
  { id: 'coupons', label: 'Coupon Management', icon: Percent },
  { id: 'pages', label: 'Pages', icon: LayoutDashboard },
  { id: 'orders', label: 'Orders', icon: Receipt },
  { id: 'returns', label: 'Return Requests', icon: Receipt },
  { id: 'users', label: 'Users', icon: Users2 },
  { id: 'reviews', label: 'User Reviews', icon: Star },
  { id: 'notifications', label: 'Notifications', icon: Megaphone },
  { id: 'home', label: 'Home Ticker & New Arrivals', icon: LayoutDashboard },
  { id: 'support', label: 'Support Center', icon: MessageCircle },
  { id: 'contact', label: 'Contact Settings', icon: MessageCircle },
  { id: 'billing', label: 'Company Billing Details', icon: CreditCard },
  { id: 'payment', label: 'Payment Settings', icon: CreditCard },
  { id: 'razorpaySettings', label: 'Razorpay Settings', icon: CreditCard },
  { id: 'shiprocket', label: 'Shiprocket Settings', icon: Truck },
] as const;

export default function SupportCenter() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!user) navigate('/auth', { replace: true });
    else if (user.role !== 'admin') navigate('/dashboard', { replace: true });
  }, [loading, user, navigate]);

  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [statusFilter, setStatusFilter] = useState<SupportTicket['status']>('open');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [replyMessage, setReplyMessage] = useState('');
  const [newStatus, setNewStatus] = useState<SupportTicket['status']>('pending');
  const [savingReply, setSavingReply] = useState(false);

  useEffect(() => { fetchTickets(); }, [statusFilter]);

  const fetchTickets = async () => {
    try {
      setLoadingTickets(true);
      const { ok, json } = await api(`/api/support/admin/tickets?status=${statusFilter}&v=${Date.now()}`, { cache: 'no-store' as any });
      if (ok && json?.ok) setTickets(json.data || []);
    } catch { toast.error('Failed to load tickets'); }
    finally { setLoadingTickets(false); }
  };

  const handleOpenTicket = async (ticketId: string) => {
    try {
      const { ok, json } = await api(`/api/support/admin/tickets/${ticketId}?v=${Date.now()}`, { cache: 'no-store' as any });
      if (!ok || !json?.ok) { toast.error('Failed to load ticket details'); return; }

      let ticket = json.data as any;

      // Enrich product if missing image/title
      if (ticket?.productId && (!ticket.productId.image || !ticket.productId.title)) {
        const pid = typeof ticket.productId === 'object' ? ticket.productId._id : ticket.productId;
        if (pid) {
          try {
            const { ok: pok, json: pjson } = await api(`/api/products/${pid}`);
            if (pok && pjson?.data) {
              const p = pjson.data;
              ticket = {
                ...ticket,
                productId: {
                  _id: pid,
                  title: ticket.productId?.title || p.title,
                  image: ticket.productId?.image || p.image_url || (Array.isArray(p.images) ? p.images[0] : undefined),
                  price: ticket.productId?.price || p.price,
                },
              };
            }
          } catch { }
        }
      }

      // Enrich order if missing items/address
      if (ticket?.orderId && (!ticket.orderId.items?.length || !ticket.orderId.address)) {
        try {
          const oid = typeof ticket.orderId === 'object' ? (ticket.orderId._id || ticket.orderId.id) : ticket.orderId;
          const { ok: ook, json: ojson } = await api(`/api/admin/orders/${oid}`, { cache: 'no-store' as any });
          if (ook && ojson?.data) {
            const od = ojson.data;
            const shipping = od.shipping || {};
            ticket = {
              ...ticket,
              orderId: {
                _id: od.id || oid,
                status: od.status || ticket.orderId.status,
                paymentMethod: od.paymentMethod || ticket.orderId.paymentMethod,
                total: od.totals?.total || ticket.orderId.total,
                name: shipping.name || ticket.orderId.name,
                phone: shipping.phone || ticket.orderId.phone,
                address: shipping.address1 || ticket.orderId.address,
                city: shipping.city || ticket.orderId.city,
                state: shipping.state || ticket.orderId.state,
                pincode: shipping.pincode || ticket.orderId.pincode,
                items: Array.isArray(od.items) ? od.items : ticket.orderId.items,
              },
            };
          }
        } catch { }
      }

      setSelectedTicket(ticket);
      setNewStatus(ticket.status);
      setReplyMessage('');
      setShowModal(true);
    } catch { toast.error('Failed to load ticket details'); }
  };

  const handleSaveReply = async () => {
    if (!selectedTicket || (!replyMessage.trim() && newStatus === selectedTicket.status)) {
      toast.error('Please add a reply or change the status');
      return;
    }
    try {
      setSavingReply(true);
      const { ok, json } = await api(`/api/support/admin/tickets/${selectedTicket._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: newStatus, message: replyMessage || undefined }),
      });
      if (ok && json?.ok) {
        toast.success('Ticket updated successfully');
        setReplyMessage('');
        setShowModal(false);
        await fetchTickets();
      } else {
        toast.error(json?.message || 'Failed to update ticket');
      }
    } catch { toast.error('Failed to update ticket'); }
    finally { setSavingReply(false); }
  };

  const filteredTickets = useMemo(() => {
    if (!searchQuery.trim()) return tickets;
    const q = searchQuery.toLowerCase();
    return tickets.filter(t =>
      t.subject.toLowerCase().includes(q) ||
      t.userId?.name.toLowerCase().includes(q) ||
      t.userId?.email.toLowerCase().includes(q) ||
      t._id.toLowerCase().includes(q) ||
      (t.orderId?._id || '').toLowerCase().includes(q)
    );
  }, [tickets, searchQuery]);

  const statusBadgeColor = (status: string) => ({
    open: 'bg-blue-100 text-blue-800',
    pending: 'bg-yellow-100 text-yellow-800',
    accepted: 'bg-green-100 text-green-800',
    rejected: 'bg-red-100 text-red-800',
    closed: 'bg-gray-200 text-gray-800',
  }[status] || 'bg-gray-100 text-gray-800');

  if (loading) return <div className="min-h-screen bg-background" />;
  if (!user || user.role !== 'admin') return null;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="container mx-auto px-4 pt-24 pb-12">

        {/* Mobile sidebar toggle */}
        <div className="md:hidden mb-4">
          <Button variant="outline" size="sm" onClick={() => setIsSidebarOpen(!isSidebarOpen)}>
            <Menu className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex flex-col md:flex-row gap-4 md:gap-8">
          {/* Sidebar */}
          <aside className={cn('transition-all duration-300 w-full md:w-64', isSidebarOpen ? 'block' : 'hidden md:block')}>
            <div className="bg-card border border-border rounded-lg p-3 sm:p-4 sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto">
              <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
                <LayoutDashboard className="h-4 w-4 flex-shrink-0" />
                <span className="truncate">Admin Navigation</span>
              </div>
              <div className="mt-4 space-y-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = item.id === 'support';
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        if (item.id === 'returns') navigate('/admin/returns');
                        else if (item.id !== 'support') navigate('/admin');
                        setIsSidebarOpen(false);
                      }}
                      className={cn(
                        'w-full flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                        isActive ? 'bg-primary text-primary-foreground shadow' : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                      )}
                    >
                      <Icon className="h-4 w-4 flex-shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>

          {/* Main content */}
          <section className="flex-1 min-w-0 space-y-4 sm:space-y-6">
            <div className="mb-8">
              <h1 className="text-3xl font-bold mb-2">Support Center</h1>
              <p className="text-muted-foreground">Manage customer support tickets</p>
            </div>

            {/* Filters */}
            <div className="flex flex-col sm:flex-row gap-4 mb-8">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by subject, customer, email, or ticket ID..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={statusFilter} onValueChange={(v: any) => setStatusFilter(v)}>
                <SelectTrigger className="sm:w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {['open','pending','accepted','rejected','closed'].map(s => (
                    <SelectItem key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Ticket list */}
            {loadingTickets ? (
              <div className="space-y-2">
                <Skeleton className="h-24" /><Skeleton className="h-24" /><Skeleton className="h-24" />
              </div>
            ) : filteredTickets.length === 0 ? (
              <Card className="p-6"><p className="text-muted-foreground text-center">No tickets found</p></Card>
            ) : (
              <div className="space-y-3">
                {filteredTickets.map((ticket) => (
                  <Card
                    key={ticket._id}
                    className="p-4 hover:bg-muted/50 transition-colors cursor-pointer"
                    onClick={() => handleOpenTicket(ticket._id)}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2 flex-wrap">
                          <p className="font-semibold">{ticket.subject}</p>
                          <Badge className={statusBadgeColor(ticket.status)}>{ticket.status}</Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mb-2">
                          <strong>From:</strong> {ticket.userId?.name} ({ticket.userId?.email})
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Ticket #{ticket._id?.slice(0, 8)} • {new Date(ticket.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <ChevronRight className="h-5 w-5 text-muted-foreground flex-shrink-0 mt-1" />
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>

      {/* ── Ticket Detail Modal ── */}
      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent className="w-full max-w-2xl max-h-[90vh] overflow-y-auto p-0">
          <DialogHeader className="sticky top-0 bg-background z-10 px-6 py-4 border-b">
            <DialogTitle>{selectedTicket?.subject}</DialogTitle>
            <p className="text-sm text-muted-foreground">Ticket #{selectedTicket?._id?.slice(0, 8)}</p>
          </DialogHeader>

          <div className="px-6 py-4 space-y-6">

            {/* Status + Created */}
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground mb-1">Status</p>
                <Select value={newStatus} onValueChange={(v: any) => setNewStatus(v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {['open','pending','accepted','rejected','closed'].map(s => (
                      <SelectItem key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <p className="text-muted-foreground mb-1">Created</p>
                <p className="font-medium mt-2">
                  {selectedTicket?.createdAt ? new Date(selectedTicket.createdAt).toLocaleDateString() : '-'}
                </p>
              </div>
            </div>

            {/* Customer Info */}
            <div>
              <h3 className="font-semibold mb-2">Customer Information</h3>
              <div className="bg-muted/30 rounded-lg p-3 text-sm space-y-1">
                <p><strong>Name:</strong> {selectedTicket?.userId?.name}</p>
                <p><strong>Email:</strong> {selectedTicket?.userId?.email}</p>
                {selectedTicket?.userId?.phone && <p><strong>Phone:</strong> {selectedTicket.userId.phone}</p>}
              </div>
            </div>

            {/* Original Message */}
            <div>
              <h3 className="font-semibold mb-2">Original Message</h3>
              <div className="bg-muted/30 rounded-lg p-3 text-sm">{selectedTicket?.message}</div>
            </div>

            {/* Linked Order */}
            {selectedTicket?.orderId && (
              <div>
                <h3 className="font-semibold mb-2">Linked Order</h3>
                <Card className="p-4 space-y-3">
                  <div className="text-sm space-y-1">
                    <p><strong>Order ID:</strong> {selectedTicket.orderId._id?.slice(0, 8)}</p>
                    <p><strong>Status:</strong> {selectedTicket.orderId.status}</p>
                    <p><strong>Total:</strong> ₹{selectedTicket.orderId.total}</p>
                    <p><strong>Payment:</strong> {selectedTicket.orderId.paymentMethod}</p>
                  </div>
                  <div className="border-t pt-3 text-sm">
                    <p className="font-semibold mb-1">Shipping Address</p>
                    <p className="text-muted-foreground">
                      {selectedTicket.orderId.name}<br />
                      {selectedTicket.orderId.address}{selectedTicket.orderId.address && ', '}
                      {selectedTicket.orderId.city}, {selectedTicket.orderId.state} {selectedTicket.orderId.pincode}<br />
                      {selectedTicket.orderId.phone}
                    </p>
                  </div>
                  {selectedTicket.orderId.items?.length > 0 && (
                    <div className="border-t pt-3">
                      <p className="font-semibold mb-2 text-sm">Order Items</p>
                      <div className="space-y-1">
                        {selectedTicket.orderId.items.map((item: any, idx: number) => {
                          const pid = (item.productId || item.id || '').toString();
                          const highlight = (selectedTicket.productId?._id || '').toString() === pid;
                          return (
                            <div key={idx} className={cn('text-xs flex justify-between py-1', highlight && 'bg-primary/10 rounded px-2')}>
                              <span>{item.title}</span>
                              <span>x{item.qty} @ ₹{item.price}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                  <Button size="sm" variant="outline" className="w-full" onClick={() => {
                    if (selectedTicket?.orderId?._id) {
                      navigate(`/orders/success?orderId=${selectedTicket.orderId._id}`);
                    }
                  }}>
                    View Full Order
                  </Button>
                </Card>
              </div>
            )}

            {/* Linked Product */}
            {selectedTicket?.productId && (
              <div>
                <h3 className="font-semibold mb-2">Product Information</h3>
                <Card className="p-4 space-y-3">
                  {selectedTicket.productId.image && (
                    <div className="w-full aspect-video bg-muted rounded-lg overflow-hidden">
                      <img
                        src={selectedTicket.productId.image}
                        alt={selectedTicket.productId.title}
                        className="w-full h-full object-contain"
                      />
                    </div>
                  )}
                  <p className="text-sm text-muted-foreground">Product Name</p>
                  <p className="font-semibold">{selectedTicket.productId.title}</p>
                  {selectedTicket.purchaseDate && (
                    <>
                      <p className="text-sm text-muted-foreground">Purchase Date</p>
                      <p className="font-semibold">{new Date(selectedTicket.purchaseDate).toLocaleDateString()}</p>
                    </>
                  )}
                  <p className="text-sm text-muted-foreground">Price</p>
                  <p className="font-semibold">₹{selectedTicket.productId.price}</p>
                </Card>
              </div>
            )}

            {/* Replies */}
            {selectedTicket?.replies && selectedTicket.replies.length > 0 && (
              <div>
                <h3 className="font-semibold mb-2">Conversation</h3>
                <div className="space-y-3">
                  {selectedTicket.replies.map((reply, idx) => (
                    <div key={idx} className="bg-muted/30 rounded-lg p-3 text-sm">
                      <p className="font-medium mb-1">
                        {reply.authorId?.name || 'Unknown'}
                        {reply.authorId?.role === 'admin' && <Badge variant="outline" className="ml-2 text-xs">Admin</Badge>}
                      </p>
                      <p className="text-muted-foreground mb-1">{reply.message}</p>
                      <p className="text-xs text-muted-foreground">
                        {reply.createdAt ? new Date(reply.createdAt).toLocaleString() : ''}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Reply Form */}
            <div>
              <h3 className="font-semibold mb-2">Add Reply</h3>
              <div className="space-y-3">
                <Textarea
                  placeholder="Type your reply here..."
                  value={replyMessage}
                  onChange={(e) => setReplyMessage(e.target.value)}
                  className="min-h-24"
                />
                <div className="flex gap-2 justify-end pb-2">
                  <Button variant="outline" onClick={() => setShowModal(false)}>Close</Button>
                  <Button onClick={handleSaveReply} disabled={savingReply}>
                    {savingReply && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                    Save Changes
                  </Button>
                </div>
              </div>
            </div>

          </div>
        </DialogContent>
      </Dialog>

      <Footer />
    </div>
  );
}