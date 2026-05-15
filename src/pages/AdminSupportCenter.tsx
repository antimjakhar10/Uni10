import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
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
    slug: string;
    image?: string;
  };
};

const AdminSupportCenter = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'pending' | 'accepted' | 'rejected' | 'closed'>('all');
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [replyText, setReplyText] = useState('');
  const [replying, setReplying] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // Fetch support tickets
  const fetchTickets = async () => {
    try {
      setLoading(true);
      const { ok, json } = await api(`/api/support/admin/tickets?status=${statusFilter}&v=${Date.now()}`, { cache: 'no-store' as any });
      if (ok && json?.ok) {
        setTickets(json.data || []);
      }
    } catch (error) {
      console.error('Error fetching support tickets:', error);
      toast.error('Failed to fetch support tickets');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  // Filter tickets based on search and status
  const filteredTickets = useMemo(() => {
    return tickets.filter(ticket => {
      const matchesSearch = searchTerm === '' || 
        ticket.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
        ticket.userId.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        ticket.userId.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        ticket._id.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesStatus = statusFilter === 'all' || ticket.status === statusFilter;
      
      return matchesSearch && matchesStatus;
    });
  }, [tickets, searchTerm, statusFilter]);

  // Handle reply to ticket
  const handleReply = async () => {
    if (!selectedTicket || !replyText.trim()) return;
    
    try {
      setReplying(true);
      const { ok, json } = await api(`/api/support/admin/tickets/${selectedTicket._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ message: replyText }),
      });
      
      if (ok && json?.ok) {
        toast.success('Reply sent successfully');
        setReplyText('');
        fetchTickets(); // Refresh tickets
        setSelectedTicket(null); // Close the modal after successful reply
      } else {
        toast.error('Failed to send reply');
      }
    } catch (error) {
      console.error('Error sending reply:', error);
      toast.error('Failed to send reply');
    } finally {
      setReplying(false);
    }
  };

  // Handle status update
  const handleStatusUpdate = async (newStatus: string) => {
    if (!selectedTicket) return;
    
    try {
      setUpdatingStatus(true);
      const { ok, json } = await api(`/api/support/admin/tickets/${selectedTicket._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: newStatus }),
      });
      
      if (ok && json?.ok) {
        toast.success('Status updated successfully');
        fetchTickets(); // Refresh tickets
        setSelectedTicket({ ...selectedTicket, status: newStatus as any });
      } else {
        toast.error('Failed to update status');
      }
    } catch (error) {
      console.error('Error updating status:', error);
      toast.error('Failed to update status');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'open': return 'bg-blue-100 text-blue-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'accepted': return 'bg-green-100 text-green-800';
      case 'rejected': return 'bg-red-100 text-red-800';
      case 'closed': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-10 w-32" />
        </div>
        <div className="space-y-3">
          {[1, 2, 3].map(i => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Support Center</h1>
          <p className="text-muted-foreground">Manage customer support tickets</p>
        </div>
        <Button onClick={() => navigate('/admin/support/new')}>
          Create New Ticket
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1">
          <Input
            placeholder="Search by subject, customer, email, or ticket ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full"
          />
        </div>
        <Select value={statusFilter} onValueChange={(value: any) => setStatusFilter(value)}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="open">Open</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="accepted">Accepted</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
            <SelectItem value="closed">Closed</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Tickets List */}
      <div className="space-y-3">
        {filteredTickets.length === 0 ? (
          <Card className="p-8 text-center">
            <p className="text-muted-foreground">
              {searchTerm || statusFilter !== 'all' 
                ? 'No tickets found matching your filters' 
                : 'No support tickets available'}
            </p>
          </Card>
        ) : (
          filteredTickets.map((ticket) => (
            <Card key={ticket._id} className="p-4 hover:shadow-md transition-shadow cursor-pointer"
                  onClick={() => setSelectedTicket(ticket)}>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h3 className="font-semibold">{ticket.subject}</h3>
                    <Badge className={getStatusColor(ticket.status)}>
                      {ticket.status}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground mb-2">
                    {ticket.userId.name} ({ticket.userId.email})
                  </p>
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <span>Ticket ID: {ticket._id.slice(0, 8)}</span>
                    <span>{new Date(ticket.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>
                <ChevronRight className="h-5 w-5 text-muted-foreground" />
              </div>
            </Card>
          ))
        )}
      </div>

      {/* Ticket Detail Dialog */}
      <Dialog open={!!selectedTicket} onOpenChange={(open) => !open && setSelectedTicket(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Ticket Details</DialogTitle>
          </DialogHeader>
          
          {selectedTicket && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold">{selectedTicket.subject}</h3>
                  <Badge className={getStatusColor(selectedTicket.status)}>
                    {selectedTicket.status}
                  </Badge>
                </div>
                <Select value={selectedTicket.status} onValueChange={handleStatusUpdate}
                        disabled={updatingStatus}>
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="open">Open</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="accepted">Accepted</SelectItem>
                    <SelectItem value="rejected">Rejected</SelectItem>
                    <SelectItem value="closed">Closed</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="font-medium">Customer:</span> {selectedTicket.userId.name}
                </div>
                <div>
                  <span className="font-medium">Email:</span> {selectedTicket.userId.email}
                </div>
                <div>
                  <span className="font-medium">Ticket ID:</span> {selectedTicket._id}
                </div>
                <div>
                  <span className="font-medium">Created:</span> {new Date(selectedTicket.createdAt).toLocaleString()}
                </div>
              </div>

              <div>
                <h4 className="font-medium mb-2">Message:</h4>
                <p className="text-sm bg-muted p-3 rounded">{selectedTicket.message}</p>
              </div>

              {selectedTicket.orderId && (
                <div>
                  <h4 className="font-medium mb-2">Order Information:</h4>
                  <div className="text-sm bg-muted p-3 rounded space-y-1">
                    <div>Order ID: {selectedTicket.orderId._id}</div>
                    <div>Status: {selectedTicket.orderId.status}</div>
                    <div>Total: ₹{selectedTicket.orderId.total}</div>
                  </div>
                </div>
              )}

              <div>
                <h4 className="font-medium mb-2">Reply:</h4>
                <Textarea
                  placeholder="Type your reply..."
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  rows={4}
                />
                <Button onClick={handleReply} disabled={!replyText.trim() || replying}
                        className="mt-2">
                  {replying ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
                  Send Reply
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminSupportCenter;
