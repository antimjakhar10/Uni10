import React, { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Loader2, Trash2, Edit, Plus } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { VideoUploader } from '@/components/VideoUploader';

interface Product { 
  _id: string; 
  title: string; 
  images: string[];
}

interface InfluencerDataItem {
  _id: string;
  videoUrl: string;
  productId: Product;
  createdAt: string;
  updatedAt: string;
}

export const AdminInfluencerData = () => {
  const [influencerData, setInfluencerData] = useState<InfluencerDataItem[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingItem, setEditingItem] = useState<InfluencerDataItem | null>(null);
  const [newVideoUrl, setNewVideoUrl] = useState('');
  const [newProductId, setNewProductId] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<string | null>(null);

  const uploadVideo = async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res = await api('/api/uploads/admin/video', {
        method: 'POST',
        body: formData,
      });
      if (!res.ok) throw new Error(res.json?.message || 'Video upload failed');
      return res.json.url; // Assuming the backend returns { url: '...' }
    } catch (err: any) {
      toast.error(err.message);
      throw err; // Re-throw to be caught by VideoUploader
    }
  };

  useEffect(() => {
    fetchInfluencerData();
    fetchProducts();
  }, []);

  const fetchInfluencerData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api('/api/admin/influencer-data');
      if (!res.ok) throw new Error(res.json?.message || 'Failed to fetch influencer data');
      setInfluencerData(res.json.data);
      console.log('Frontend Influencer Data:', res.json.data);
    } catch (err: any) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchProducts = async () => {
    try {
      const res = await api('/api/products?limit=1000'); // Fetch all products for selection
      if (!res.ok) throw new Error(res.json?.message || 'Failed to fetch products');
      setProducts(res.json.data);
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleAddEdit = async () => {
    if (!newVideoUrl || !newProductId) {
      toast.error('Video URL and Product are required.');
      return;
    }

    try {
      let res;
      const data = { videoUrl: newVideoUrl, productId: newProductId };

      if (editingItem) {
        res = await api(`/api/admin/influencer-data/${editingItem._id}`, {
          method: 'PUT',
          body: JSON.stringify(data),
        });
      } else {
        res = await api('/api/admin/influencer-data', {
          method: 'POST',
          body: JSON.stringify(data),
        });
      }

      if (!res.ok) throw new Error(res.json?.message || 'Failed to save influencer data');
      toast.success(editingItem ? 'Influencer data updated!' : 'Influencer data added!');
      setIsFormOpen(false);
      setNewVideoUrl('');
      setNewProductId('');
      setEditingItem(null);

      if (editingItem) {
        // Refresh the entire list to get updated data with proper population
        await fetchInfluencerData();
      } else {
        // Add new item to state
        setInfluencerData(prevData => [...prevData, res.json.data]);
      }
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleDelete = async () => {
    if (!itemToDelete) return;

    try {
      const res = await api(`/api/admin/influencer-data/${itemToDelete}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(res.json?.message || 'Failed to delete influencer data');
      toast.success('Influencer data deleted!');
      setIsDeleteConfirmOpen(false);
      setItemToDelete(null);
      setInfluencerData(prevData => prevData.filter(item => item._id !== itemToDelete));
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const openEditModal = (item: InfluencerDataItem) => {
    setEditingItem(item);
    setNewVideoUrl(item.videoUrl);
    setNewProductId(item.productId?._id || '');
    setIsFormOpen(true);
  };

  const openDeleteConfirm = (id: string) => {
    setItemToDelete(id);
    setIsDeleteConfirmOpen(true);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Influencer Data</CardTitle>
        <CardDescription>Manage influencer videos and associated products.</CardDescription>
      </CardHeader>
      <CardContent>
        <button
          type="button"
          onClick={() => {
            setEditingItem(null);
            setNewVideoUrl('');
            setNewProductId('');
            setIsFormOpen(true);
          }}
          className="mb-4 w-full sm:w-auto px-4 py-2 !bg-primary !text-primary-foreground rounded-md border border-primary hover:!bg-primary/90 hover:!border-primary/90 hover:!text-primary-foreground focus:outline-none focus:ring-2 focus:ring-primary active:!bg-primary/80 active:!border-primary/80 active:!text-primary-foreground flex items-center justify-center"
        >
          <Plus className="mr-2 h-4 w-4" /> Add New Influencer Data
        </button>

        {loading && (
          <div className="flex items-center space-x-4">
            <Loader2 className="h-4 w-4 animate-spin mr-2" /> Loading influencer data...
          </div>
        )}

        {error && <p className="text-red-500">Error: {error}</p>}

        <h3 className="text-lg font-semibold mt-6 mb-4">Existing Influencer Data</h3>
        <div className="space-y-4">
          {influencerData.map((item) => (
            <Card key={item._id} className="p-4">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div className="flex flex-col sm:flex-row sm:items-start sm:gap-4">
                  <div className="flex-shrink-0 mb-3 sm:mb-0">
                    <video 
                      src={item.videoUrl} 
                      controls 
                      className="w-full sm:w-32 h-24 sm:h-20 rounded-md object-cover"
                      poster=""
                    >
                      Your browser does not support the video tag.
                    </video>
                  </div>
                  <div className="flex flex-col min-w-0 flex-1">
                    <p className="font-medium text-sm sm:text-base break-words">Product: {item.productId?.title || 'No product assigned'}</p>
                    <p className="text-xs sm:text-sm text-muted-foreground break-all">Video: {item.videoUrl.length > 50 ? `${item.videoUrl.substring(0, 50)}...` : item.videoUrl}</p>
                    <p className="text-xs text-muted-foreground">Created: {new Date(item.createdAt).toLocaleDateString()}</p>
                    <p className="text-xs text-muted-foreground">Updated: {new Date(item.updatedAt).toLocaleDateString()}</p>
                  </div>
                </div>
                <div className="flex gap-2 justify-start lg:justify-end">
                  <Button variant="outline" size="sm" onClick={() => openEditModal(item)} className="flex-shrink-0">
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button variant="destructive" size="sm" onClick={() => openDeleteConfirm(item._id)} className="flex-shrink-0">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>

        {/* Add/Edit Dialog */}
        <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingItem ? 'Edit Influencer Data' : 'Add New Influencer Data'}</DialogTitle>
              <DialogDescription>Enter the video URL and select the associated product.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="videoUrl" className="text-left">Video</Label>
                <VideoUploader videoUrl={newVideoUrl} onVideoUrlChange={setNewVideoUrl} onUpload={uploadVideo} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="productId" className="text-left">Product</Label>
                <Select value={newProductId} onValueChange={setNewProductId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a product" />
                  </SelectTrigger>
                  <SelectContent>
                    {products.map((product) => (
                      <SelectItem key={product._id} value={product._id}>{product.title}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter className="flex-col sm:flex-row gap-2">
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="w-full sm:w-auto px-4 py-2 border border-gray-300 rounded-md !bg-white !text-gray-900 hover:!bg-gray-100 hover:!text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-300 active:!bg-gray-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleAddEdit}
                className="w-full sm:w-auto px-4 py-2 !bg-primary !text-primary-foreground rounded-md hover:!bg-primary/90 hover:!text-primary-foreground focus:outline-none focus:ring-2 focus:ring-primary active:!bg-primary/80 active:!text-primary-foreground"
              >
                {editingItem ? 'Save Changes' : 'Add Data'}
              </button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <Dialog open={isDeleteConfirmOpen} onOpenChange={setIsDeleteConfirmOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Confirm Deletion</DialogTitle>
              <DialogDescription>Are you sure you want to delete this influencer data entry?</DialogDescription>
            </DialogHeader>
            <DialogFooter className="flex-col sm:flex-row gap-2">
              <Button variant="outline" onClick={() => setIsDeleteConfirmOpen(false)} className="w-full sm:w-auto">Cancel</Button>
              <Button variant="destructive" onClick={handleDelete} className="w-full sm:w-auto">Delete</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        
      </CardContent>
    </Card>
  );
};
