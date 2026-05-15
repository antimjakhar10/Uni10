import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { X, ExternalLink, AlertCircle } from "lucide-react";
import { useState } from "react";

interface SizeChartModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  chartUrl?: string;
}

export const SizeChartModal = ({ open, onOpenChange, title, chartUrl }: SizeChartModalProps) => {
  const [imageError, setImageError] = useState(false);
  const [imageLoading, setImageLoading] = useState(true);

  if (!chartUrl) return null;

  const isPdf = chartUrl.toLowerCase().endsWith('.pdf');

  const handleImageLoad = () => {
    setImageLoading(false);
    setImageError(false);
  };

  const handleImageError = () => {
    setImageLoading(false);
    setImageError(true);
  };

  // Reset states when modal opens with new URL
  if (open && !imageLoading && !imageError) {
    setImageLoading(true);
    setImageError(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{title || "Size Chart"}</DialogTitle>
          <DialogDescription>
            {isPdf ? "Size chart (PDF)" : "Size chart (Image)"}
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center justify-center py-6">
          {isPdf ? (
            <div className="flex flex-col items-center gap-4 text-center">
              <p className="text-muted-foreground">PDF size charts are best viewed in full size.</p>
              <Button asChild>
                <a href={chartUrl} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Open PDF
                </a>
              </Button>
            </div>
          ) : imageError ? (
            <div className="flex flex-col items-center gap-4 text-center">
              <AlertCircle className="h-12 w-12 text-red-500" />
              <p className="text-muted-foreground">Failed to load size chart image.</p>
              <Button asChild variant="outline">
                <a href={chartUrl} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Open Image in New Tab
                </a>
              </Button>
            </div>
          ) : imageLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : (
            <img
              src={chartUrl}
              alt={title || "Size Chart"}
              className="max-w-full max-h-[60vh] object-contain rounded-md"
              onLoad={handleImageLoad}
              onError={handleImageError}
            />
          )}
        </div>

        <div className="flex justify-end">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            <X className="h-4 w-4 mr-2" />
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
