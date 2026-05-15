import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";
import { escapeHtml } from "@/lib/utils";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "";
const resolveImage = (src?: string) => {
  const s = String(src || "");
  if (!s) return "/placeholder.svg";
  if (s.startsWith("http")) return s;
  const isLocalBase = (() => {
    try {
      return API_BASE.includes("localhost") || API_BASE.includes("127.0.0.1");
    } catch { return false; }
  })();
  const isHttpsPage = (() => {
    try { return location.protocol === "https:"; }
    catch { return false; }
  })();
  if (s.startsWith("/uploads") || s.startsWith("uploads")) {
    if (API_BASE && !(isLocalBase && isHttpsPage)) {
      const base = API_BASE.endsWith("/") ? API_BASE.slice(0, -1) : API_BASE;
      return s.startsWith("/") ? `${base}${s}` : `${base}/${s}`;
    } else {
      return s.startsWith("/") ? `/api${s}` : `/api/${s}`;
    }
  }
  return s;
};

interface SizeChartRow {
  sizeLabel: string;
  chest?: string;
  waist?: string;
  length?: string;
  brandSize?: string;
}

interface SizeChartFieldLabels {
  chest?: string;
  waist?: string;
  length?: string;
}

interface SizeChartTableModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  rows?: SizeChartRow[];
  guidelines?: string;
  diagramUrl?: string;
  fieldLabels?: SizeChartFieldLabels;
}

export const SizeChartTableModal = ({
  open,
  onOpenChange,
  title,
  rows,
  guidelines,
  diagramUrl,
  fieldLabels
}: SizeChartTableModalProps) => {
  // Allow modal to show if there are guidelines or diagramUrl, even without rows
  if (!rows || rows.length === 0) {
    if (!guidelines && !diagramUrl) return null;
  }

  const chestLabel = fieldLabels?.chest || 'Chest';
  const waistLabel = fieldLabels?.waist || 'Waist';
  const lengthLabel = fieldLabels?.length || 'Length';

  const getColumnValue = (row: SizeChartRow, field: string): string => {
    if (field === 'waist') {
      return row.waist || row.brandSize || '';
    }
    return (row as any)[field] || '';
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{title || "Size Chart"}</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Diagram Image */}
          {diagramUrl && (
            <div className="space-y-2">
              <div className="flex items-center justify-center py-4">
                <img
                  src={resolveImage(diagramUrl)}
                  alt="Size chart diagram"
                  className="max-w-full max-h-[70vh] object-contain rounded-md"
                />
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end pt-4 border-t border-border">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            <X className="h-4 w-4 mr-2" />
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
