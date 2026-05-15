import { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Loader2, Trash2, Mail, Phone, MessageCircle } from 'lucide-react';

type Inquiry = {
  _id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  contact_method: 'Email' | 'Phone' | 'WhatsApp';
  source: string;
  status: 'pending' | 'in_progress' | 'resolved' | 'closed';
  submitted_at: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
};

export const AdminInquiryManager = () => {
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedInquiry, setSelectedInquiry] = useState<Inquiry | null>(null);
  const [updating, setUpdating] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);

  const fetchInquiries = async () => {
    try {
      setLoading(true);
      const { ok, json } = await api('/api/inquiry/admin/all');
      if (ok && json?.ok) {
        setInquiries(json.data || []);
      }
    } catch (error) {
      console.error('Error fetching inquiries:', error);
      toast.error('Failed to fetch inquiries');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInquiries();
  }, []);

  const handleStatusUpdate = async (status: string, notes?: string) => {
    if (!selectedInquiry) return;

    try {
      setUpdating(true);
      const { ok, json } = await api(`/api/inquiry/admin/${selectedInquiry._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, notes }),
      });

      if (ok && json?.ok) {
        toast.success('Inquiry updated successfully');
        fetchInquiries();
        setDialogOpen(false);
      } else {
        toast.error(json?.message || 'Failed to update inquiry');
      }
    } catch (error) {
      console.error('Error updating inquiry:', error);
      toast.error('Failed to update inquiry');
    } finally {
      setUpdating(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this inquiry?')) return;

    try {
      const { ok, json } = await api(`/api/inquiry/admin/${id}`, {
        method: 'DELETE',
      });

      if (ok && json?.ok) {
        toast.success('Inquiry deleted successfully');
        fetchInquiries();
      } else {
        toast.error(json?.message || 'Failed to delete inquiry');
      }
    } catch (error) {
      console.error('Error deleting inquiry:', error);
      toast.error('Failed to delete inquiry');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'in_progress': return 'bg-blue-100 text-blue-800';
      case 'resolved': return 'bg-green-100 text-green-800';
      case 'closed': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold">Inquiries</h2>
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
        <div className="space-y-3">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-24 bg-muted animate-pulse rounded" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Inquiries</h2>
          <p className="text-sm text-muted-foreground">
            Manage customer inquiries from the contact form
          </p>
        </div>
      </div>

      <Card>
        <CardContent className="p-4">
          {inquiries.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              No inquiries yet
            </div>
          ) : (
            <div className="space-y-4">
              {inquiries.map((inquiry) => (
                <Card key={inquiry._id} className="p-4 hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold">{inquiry.subject}</h3>
                        <Badge className={getStatusColor(inquiry.status)}>
                          {inquiry.status.replace('_', ' ')}
                        </Badge>
                      </div>
                      <div className="text-sm text-muted-foreground">
                        <div><strong>From:</strong> {inquiry.name} ({inquiry.email})</div>
                        <div><strong>Phone:</strong> {inquiry.phone}</div>
                        <div><strong>Contact Method:</strong> {inquiry.contact_method}</div>
                        <div><strong>Date:</strong> {new Date(inquiry.submitted_at).toLocaleString()}</div>
                      </div>
                      <div className="text-sm">
                        <strong>Message:</strong>
                        <p className="mt-1 text-muted-foreground">{inquiry.message}</p>
                      </div>
                      {inquiry.notes && (
                        <div className="text-sm mt-2">
                          <strong>Notes:</strong>
                          <p className="text-muted-foreground">{inquiry.notes}</p>
                        </div>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => {
                          setSelectedInquiry(inquiry);
                          setDialogOpen(true);
                        }}
                      >
                        View & Reply
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => handleDelete(inquiry._id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Manage Inquiry</DialogTitle>
          </DialogHeader>
          {selectedInquiry && (
            <div className="space-y-4">
              <div className="space-y-2">
                <div><strong>Subject:</strong> {selectedInquiry.subject}</div>
                <div><strong>Name:</strong> {selectedInquiry.name}</div>
                <div><strong>Email:</strong> {selectedInquiry.email}</div>
                <div><strong>Phone:</strong> {selectedInquiry.phone}</div>
                <div><strong>Contact Method:</strong> {selectedInquiry.contact_method}</div>
                <div><strong>Submitted:</strong> {new Date(selectedInquiry.submitted_at).toLocaleString()}</div>
              </div>
              <div>
                <strong>Message:</strong>
                <p className="mt-1 text-sm bg-muted p-3 rounded">{selectedInquiry.message}</p>
              </div>
              <div>
                <label className="text-sm font-medium mb-2 block">Status</label>
                <Select
                  value={selectedInquiry.status}
                  onValueChange={(value) => handleStatusUpdate(value, selectedInquiry.notes)}
                  disabled={updating}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="resolved">Resolved</SelectItem>
                    <SelectItem value="closed">Closed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium mb-2 block">Notes</label>
                <Textarea
                  placeholder="Add notes about this inquiry..."
                  value={selectedInquiry.notes || ''}
                  onChange={(e) => setSelectedInquiry({ ...selectedInquiry, notes: e.target.value })}
                  rows={3}
                />
                <Button
                  size="sm"
                  className="mt-2"
                  onClick={() => handleStatusUpdate(selectedInquiry.status, selectedInquiry.notes)}
                  disabled={updating}
                >
                  {updating ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : 'Save Notes'}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
