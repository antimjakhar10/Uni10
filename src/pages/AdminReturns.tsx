import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { 
  PackageOpen, CheckCircle, Clock, User, Mail, ExternalLink, RefreshCw, AlertCircle
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface ReturnOrderItem { 
  title?: string; 
  qty?: number; 
  price?: number; 
  image?: string 
}

interface ReturnOrder {
  _id: string;
  userId?: { _id: string; name?: string; email?: string } | string;
  items: ReturnOrderItem[];
  total: number;
  status: string;
  createdAt: string;
  updatedAt?: string;
  deliveredAt?: string;
  returnStatus?: 'Pending' | 'Approved' | 'Rejected' | 'None';
  returnReason?: string;
  refundUpiId?: string;
  refundMethod?: 'upi' | 'bank';
  refundBankDetails?: {
    accountHolderName: string;
    bankName: string;
    accountNumber: string;
    ifscCode: string;
  };
  returnRequestedAt?: string;
}

const getStatusColor = (status: string) => {
  switch (status) {
    case 'Approved': return 'bg-green-500/10 text-green-600 border-green-200';
    case 'Rejected': return 'bg-red-500/10 text-red-600 border-red-200';
    default: return 'bg-amber-500/10 text-amber-600 border-amber-200';
  }
};

const getStatusIcon = (status: string) => {
  switch (status) {
    case 'Approved': return <CheckCircle className="h-3 w-3" />;
    case 'Rejected': return <AlertCircle className="h-3 w-3" />;
    default: return <Clock className="h-3 w-3" />;
  }
};

export default function AdminReturns() {
  const { user, loading } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [rows, setRows] = useState<ReturnOrder[]>([]);
  const [fetching, setFetching] = useState(true);
  const [emailOpen, setEmailOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<ReturnOrder | null>(null);
  const [emailTo, setEmailTo] = useState('');
  const [emailSubject, setEmailSubject] = useState('Your return request update');
  const [emailHtml, setEmailHtml] = useState('');
  const [emailSending, setEmailSending] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);

  useEffect(() => {
    if (!loading) {
      if (!user) navigate('/auth', { replace: true });
      else if (user.role !== 'admin') navigate('/dashboard', { replace: true });
    }
  }, [user, loading, navigate]);

  useEffect(() => { void fetchReturns(); }, []);

  const fetchReturns = async () => {
    try {
      setFetching(true);
      const res = await api('/api/orders/returns?v=' + Date.now(), { cache: 'no-store' as any });
      if (res.ok && res.json?.ok) {
        const data = Array.isArray(res.json.data) ? res.json.data : [];
        setRows(data);
      }
    } catch (error) {
      console.error('[AdminReturns] Failed to fetch returns:', error);
    } finally {
      setFetching(false);
    }
  };

  const updateStatus = async (orderId: string, value: 'Pending' | 'Approved' | 'Rejected') => {
    setProcessingId(orderId);
    try {
      const { ok } = await api(`/api/orders/${orderId}/admin-update`, {
        method: 'PUT',
        body: JSON.stringify({ returnStatus: value }),
      });
      if (ok) {
        setRows(prev => prev.map(r => 
          r._id === orderId ? { ...r, returnStatus: value, status: value === 'Approved' ? 'returned' : r.status } : r
        ));
        toast({ title: 'Status updated', description: `Return request marked as ${value}` });
      }
    } catch (error) {
      console.error('Failed to update status:', error);
      toast({ title: 'Error', description: 'Failed to update status', variant: 'destructive' });
    } finally {
      setProcessingId(null);
    }
  };

  const openEmail = (order: ReturnOrder) => {
    setSelectedOrder(order);
    const userEmail = (order.userId && typeof order.userId === 'object') ? order.userId.email || '' : '';
    setEmailTo(userEmail);
    setEmailHtml(`<p>Hello ${(order.userId as any)?.name || ''},</p><p>Your return request has been approved. We will process your refund shortly.</p>`);
    setEmailOpen(true);
  };

  const sendEmail = async () => {
    if (!emailTo) {
      toast({ title: 'Error', description: 'Recipient email is required', variant: 'destructive' });
      return;
    }
    setEmailSending(true);
    try {
      const { ok, json } = await api('/api/orders/send-mail', { 
        method: 'POST', 
        body: JSON.stringify({ to: emailTo, subject: emailSubject, html: emailHtml }) 
      });
      if (ok) {
        toast({ title: 'Email sent successfully' });
        setEmailOpen(false);
        setSelectedOrder(null);
      } else {
        toast({ title: json?.message || 'Failed to send email', variant: 'destructive' });
      }
    } catch (error) {
      console.error('Failed to send email:', error);
      toast({ title: 'Failed to send email', variant: 'destructive' });
    } finally {
      setEmailSending(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user || user.role !== 'admin') return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Return Requests</CardTitle>
        <CardDescription>Review and process product returns</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Returns</p>
                <p className="text-2xl font-bold">{rows.length}</p>
              </div>
              <PackageOpen className="h-8 w-8 text-muted-foreground" />
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Pending</p>
                <p className="text-2xl font-bold text-amber-600">
                  {rows.filter(r => r.returnStatus === 'Pending').length}
                </p>
              </div>
              <Clock className="h-8 w-8 text-amber-600" />
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Approved</p>
                <p className="text-2xl font-bold text-green-600">
                  {rows.filter(r => r.returnStatus === 'Approved').length}
                </p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>
          </Card>
        </div>

        {/* Returns List */}
        {fetching ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : rows.length === 0 ? (
          <Card className="p-8 text-center text-muted-foreground">
            No return requests found
          </Card>
        ) : (
          <div className="space-y-4">
            {rows.map(row => {
              const first = (row.items || [])[0] || {};
              const u = typeof row.userId === 'object' ? row.userId : undefined;
              return (
                <Card key={row._id} className="p-4 space-y-3">
                  {/* Row Header */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs bg-muted px-2 py-1 rounded">
                        #{row._id.slice(0, 8).toUpperCase()}
                      </span>
                      <div className={cn(
                        "px-2 py-0.5 rounded-full text-xs flex items-center gap-1 border",
                        getStatusColor(row.returnStatus || 'Pending')
                      )}>
                        {getStatusIcon(row.returnStatus || 'Pending')}
                        <span>{row.returnStatus || 'Pending'}</span>
                      </div>
                    </div>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={() => navigate(`/admin/orders/${row._id}/invoice`)}
                      className="h-8 w-8 p-0"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </Button>
                  </div>

                  {/* Customer Info */}
                  <div className="flex items-start gap-3 p-3 bg-muted/30 rounded-lg">
                    <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <User className="h-4 w-4 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm">{u?.name || 'Guest User'}</p>
                      <p className="text-xs text-muted-foreground truncate">{u?.email || 'No email provided'}</p>
                    </div>
                  </div>

                  {/* Product Info */}
                  <div className="flex gap-3">
                    <img 
                      src={first.image || '/placeholder.svg'} 
                      alt={first.title || 'Product'} 
                      className="w-16 h-16 object-cover rounded-lg border bg-muted flex-shrink-0"
                      onError={(e) => (e.currentTarget.src = '/placeholder.svg')}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm line-clamp-2">{first.title || 'Unknown Product'}</p>
                      <p className="text-xs text-muted-foreground mt-1">Quantity: {first.qty || 0}</p>
                      <p className="text-xs text-muted-foreground">
                        Order Total: ₹{row.total?.toLocaleString('en-IN')}
                      </p>
                    </div>
                  </div>

                  {/* Return Reason */}
                  {row.returnReason && (
                    <div className="p-2 bg-muted/20 rounded-lg">
                      <p className="text-xs font-medium text-muted-foreground mb-1">Return Reason</p>
                      <p className="text-sm">{row.returnReason}</p>
                    </div>
                  )}

                  {/* Refund Details */}
                  {row.refundMethod && (
                    <div className="p-2 bg-muted/20 rounded-lg space-y-1">
                      <p className="text-xs font-medium text-muted-foreground">Refund Method</p>
                      {row.refundMethod === 'upi' && row.refundUpiId && (
                        <p className="text-sm">UPI: <span className="font-medium">{row.refundUpiId}</span></p>
                      )}
                      {row.refundMethod === 'bank' && row.refundBankDetails && (
                        <div className="text-sm space-y-0.5">
                          <p>Account Holder: <span className="font-medium">{row.refundBankDetails.accountHolderName}</span></p>
                          <p>Bank: <span className="font-medium">{row.refundBankDetails.bankName}</span></p>
                          <p>Account No: <span className="font-medium">{row.refundBankDetails.accountNumber}</span></p>
                          <p>IFSC: <span className="font-medium">{row.refundBankDetails.ifscCode}</span></p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex gap-2 pt-2">
                    <Select 
                      value={row.returnStatus || 'Pending'} 
                      onValueChange={(v: any) => updateStatus(row._id, v)}
                      disabled={processingId === row._id}
                    >
                      <SelectTrigger className="flex-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Pending">Pending</SelectItem>
                        <SelectItem value="Approved">Approved</SelectItem>
                        <SelectItem value="Rejected">Rejected</SelectItem>
                      </SelectContent>
                    </Select>
                    <button
                      type="button"
                      onClick={() => openEmail(row)}
                      disabled={row.returnStatus !== 'Approved'}
                      className="flex-1 inline-flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium bg-primary text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Mail className="h-4 w-4" />
                      Process Refund
                    </button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        {/* Email Dialog */}
        <Dialog open={emailOpen} onOpenChange={(open) => {
          setEmailOpen(open);
          if (!open) setSelectedOrder(null);
        }}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Mail className="h-5 w-5" />
                Send Refund Email
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="email-to" className="flex items-center gap-1">
                  To <span className="text-red-500">*</span>
                </Label>
                <Input 
                  id="email-to"
                  value={emailTo} 
                  onChange={(e) => setEmailTo(e.target.value)} 
                  placeholder="customer@example.com"
                  type="email"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email-subject">Subject</Label>
                <Input 
                  id="email-subject"
                  value={emailSubject} 
                  onChange={(e) => setEmailSubject(e.target.value)} 
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email-html">Message</Label>
                <textarea
                  id="email-html"
                  className="w-full h-32 border rounded-md p-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-ring"
                  placeholder="Type your message here..."
                  value={emailHtml}
                  onChange={(e) => setEmailHtml(e.target.value)}
                />
              </div>
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setEmailOpen(false)}>
                Cancel
              </Button>
              <Button onClick={sendEmail} disabled={emailSending || !emailTo}>
                {emailSending ? (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Mail className="h-4 w-4 mr-2" />
                    Send Email
                  </>
                )}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

      </CardContent>
    </Card>
  );
}