import { useState, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { 
  Plus, 
  Camera, 
  Ruler, 
  Leaf, 
  TrendingUp, 
  Trash2, 
  X,
  ArrowUpRight,
  ArrowDownRight,
  Minus
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface GrowthEntry {
  id: string;
  plantId: string;
  imageUrl: string | null;
  heightCm: string | null;
  spreadCm: string | null;
  leafCount: string | null;
  notes: string | null;
  recordedAt: string;
}

interface GrowthTrackingSectionProps {
  plantId: string;
}

function getGrowthTrend(entries: GrowthEntry[], field: 'heightCm' | 'spreadCm' | 'leafCount'): 'up' | 'down' | 'stable' | null {
  if (entries.length < 2) return null;
  const sorted = [...entries].sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime());
  const latest = sorted[0][field] ? parseFloat(sorted[0][field]!) : null;
  const previous = sorted[1][field] ? parseFloat(sorted[1][field]!) : null;
  if (latest === null || previous === null) return null;
  if (latest > previous) return 'up';
  if (latest < previous) return 'down';
  return 'stable';
}

function TrendIcon({ trend }: { trend: 'up' | 'down' | 'stable' | null }) {
  if (!trend) return null;
  if (trend === 'up') return <ArrowUpRight className="h-3 w-3 text-green-500" />;
  if (trend === 'down') return <ArrowDownRight className="h-3 w-3 text-red-500" />;
  return <Minus className="h-3 w-3 text-muted-foreground" />;
}

export default function GrowthTrackingSection({ plantId }: GrowthTrackingSectionProps) {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [heightCm, setHeightCm] = useState("");
  const [spreadCm, setSpreadCm] = useState("");
  const [leafCount, setLeafCount] = useState("");
  const [notes, setNotes] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: entries = [], isLoading } = useQuery<GrowthEntry[]>({
    queryKey: ["/api/plants", plantId, "growth-entries"],
    queryFn: async () => {
      const res = await fetch(`/api/plants/${plantId}/growth-entries`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch growth entries");
      return res.json();
    },
  });

  const createMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      const res = await fetch(`/api/plants/${plantId}/growth-entries`, {
        method: "POST",
        body: formData,
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to create growth entry");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/plants", plantId, "growth-entries"] });
      toast({ title: "Growth entry added" });
      resetForm();
      setDialogOpen(false);
    },
    onError: () => {
      toast({ title: "Failed to add entry", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/growth-entries/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/plants", plantId, "growth-entries"] });
      toast({ title: "Entry deleted" });
    },
    onError: () => {
      toast({ title: "Failed to delete entry", variant: "destructive" });
    },
  });

  const resetForm = () => {
    setSelectedImage(null);
    setImagePreview(null);
    setHeightCm("");
    setSpreadCm("");
    setLeafCount("");
    setNotes("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedImage(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!heightCm && !spreadCm && !leafCount && !selectedImage && !notes) {
      toast({ title: "Please add at least one measurement or photo", variant: "destructive" });
      return;
    }
    
    const formData = new FormData();
    if (selectedImage) formData.append("image", selectedImage);
    if (heightCm) formData.append("heightCm", heightCm);
    if (spreadCm) formData.append("spreadCm", spreadCm);
    if (leafCount) formData.append("leafCount", leafCount);
    if (notes) formData.append("notes", notes);
    
    createMutation.mutate(formData);
  };

  const heightTrend = getGrowthTrend(entries, 'heightCm');
  const spreadTrend = getGrowthTrend(entries, 'spreadCm');
  const leafTrend = getGrowthTrend(entries, 'leafCount');

  const latestEntry = entries.length > 0 ? entries[0] : null;

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-9 w-24" />
        </div>
        <Skeleton className="h-32" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-primary" />
          Growth Tracking
        </h3>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm" data-testid="button-add-growth">
              <Plus className="h-4 w-4 mr-1" />
              Log Growth
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Log Plant Growth</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label>Photo (optional)</Label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageSelect}
                  className="hidden"
                  data-testid="input-growth-image"
                />
                {imagePreview ? (
                  <div className="relative mt-2">
                    <img 
                      src={imagePreview} 
                      alt="Preview" 
                      className="w-full h-40 object-cover rounded-lg"
                    />
                    <Button
                      type="button"
                      size="icon"
                      variant="secondary"
                      className="absolute top-2 right-2"
                      onClick={() => {
                        setSelectedImage(null);
                        setImagePreview(null);
                        if (fileInputRef.current) fileInputRef.current.value = "";
                      }}
                      data-testid="button-remove-image"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full mt-2"
                    onClick={() => fileInputRef.current?.click()}
                    data-testid="button-select-image"
                  >
                    <Camera className="h-4 w-4 mr-2" />
                    Add Photo
                  </Button>
                )}
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <Label htmlFor="height">Height (cm)</Label>
                  <Input
                    id="height"
                    type="number"
                    step="0.1"
                    placeholder="e.g. 25"
                    value={heightCm}
                    onChange={(e) => setHeightCm(e.target.value)}
                    data-testid="input-height"
                  />
                </div>
                <div>
                  <Label htmlFor="spread">Spread (cm)</Label>
                  <Input
                    id="spread"
                    type="number"
                    step="0.1"
                    placeholder="e.g. 30"
                    value={spreadCm}
                    onChange={(e) => setSpreadCm(e.target.value)}
                    data-testid="input-spread"
                  />
                </div>
                <div>
                  <Label htmlFor="leaves">Leaves</Label>
                  <Input
                    id="leaves"
                    type="number"
                    placeholder="e.g. 12"
                    value={leafCount}
                    onChange={(e) => setLeafCount(e.target.value)}
                    data-testid="input-leaf-count"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="notes">Notes (optional)</Label>
                <Textarea
                  id="notes"
                  placeholder="Any observations about the plant's growth..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="resize-none"
                  data-testid="input-growth-notes"
                />
              </div>

              <Button 
                type="submit" 
                className="w-full" 
                disabled={createMutation.isPending}
                data-testid="button-submit-growth"
              >
                {createMutation.isPending ? "Saving..." : "Save Entry"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {entries.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center">
            <TrendingUp className="h-10 w-10 mx-auto text-muted-foreground/50 mb-3" />
            <p className="text-muted-foreground">No growth entries yet</p>
            <p className="text-sm text-muted-foreground mt-1">
              Track your plant's growth over time
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {latestEntry && (
            <Card>
              <CardContent className="pt-4">
                <p className="text-sm text-muted-foreground mb-3">Current Measurements</p>
                <div className="grid grid-cols-3 gap-4">
                  <div className="text-center">
                    <div className="flex items-center justify-center gap-1">
                      <Ruler className="h-4 w-4 text-muted-foreground" />
                      <span className="text-lg font-semibold">
                        {latestEntry.heightCm ? `${latestEntry.heightCm}cm` : "—"}
                      </span>
                      <TrendIcon trend={heightTrend} />
                    </div>
                    <p className="text-xs text-muted-foreground">Height</p>
                  </div>
                  <div className="text-center">
                    <div className="flex items-center justify-center gap-1">
                      <span className="text-lg font-semibold">
                        {latestEntry.spreadCm ? `${latestEntry.spreadCm}cm` : "—"}
                      </span>
                      <TrendIcon trend={spreadTrend} />
                    </div>
                    <p className="text-xs text-muted-foreground">Spread</p>
                  </div>
                  <div className="text-center">
                    <div className="flex items-center justify-center gap-1">
                      <Leaf className="h-4 w-4 text-muted-foreground" />
                      <span className="text-lg font-semibold">
                        {latestEntry.leafCount || "—"}
                      </span>
                      <TrendIcon trend={leafTrend} />
                    </div>
                    <p className="text-xs text-muted-foreground">Leaves</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          <div className="space-y-3">
            <h4 className="text-sm font-medium text-muted-foreground">Growth Timeline</h4>
            {entries.map((entry, index) => (
              <Card key={entry.id} data-testid={`growth-entry-${entry.id}`}>
                <CardContent className="pt-4">
                  <div className="flex gap-3">
                    {entry.imageUrl && (
                      <img 
                        src={entry.imageUrl} 
                        alt="Growth photo" 
                        className="w-16 h-16 rounded-lg object-cover flex-shrink-0"
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap gap-2 text-sm">
                          {entry.heightCm && (
                            <span className="text-muted-foreground">
                              <Ruler className="h-3 w-3 inline mr-1" />
                              {entry.heightCm}cm
                            </span>
                          )}
                          {entry.spreadCm && (
                            <span className="text-muted-foreground">
                              Spread: {entry.spreadCm}cm
                            </span>
                          )}
                          {entry.leafCount && (
                            <span className="text-muted-foreground">
                              <Leaf className="h-3 w-3 inline mr-1" />
                              {entry.leafCount} leaves
                            </span>
                          )}
                        </div>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7 flex-shrink-0"
                          onClick={() => deleteMutation.mutate(entry.id)}
                          disabled={deleteMutation.isPending}
                          data-testid={`button-delete-growth-${entry.id}`}
                        >
                          <Trash2 className="h-3 w-3 text-muted-foreground" />
                        </Button>
                      </div>
                      {entry.notes && (
                        <p className="text-sm mt-1">{entry.notes}</p>
                      )}
                      <p className="text-xs text-muted-foreground mt-1">
                        {formatDistanceToNow(new Date(entry.recordedAt), { addSuffix: true })}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
