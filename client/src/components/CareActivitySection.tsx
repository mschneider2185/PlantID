import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Droplets,
  Leaf,
  Scissors,
  Bug,
  FlowerIcon,
  Trash2,
  Plus,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { CareActivity, ActivityType } from "@shared/schema";
import { formatDistanceToNow } from "date-fns";

interface CareActivitySectionProps {
  plantId: string;
}

const activityConfig: Record<ActivityType, { label: string; icon: typeof Droplets; color: string }> = {
  watering: { label: "Watered", icon: Droplets, color: "text-blue-500 bg-blue-500/10" },
  fertilizing: { label: "Fertilized", icon: FlowerIcon, color: "text-green-500 bg-green-500/10" },
  repotting: { label: "Repotted", icon: Leaf, color: "text-amber-500 bg-amber-500/10" },
  pruning: { label: "Pruned", icon: Scissors, color: "text-purple-500 bg-purple-500/10" },
  pest_treatment: { label: "Treated Pests", icon: Bug, color: "text-red-500 bg-red-500/10" },
};

export default function CareActivitySection({ plantId }: CareActivitySectionProps) {
  const { toast } = useToast();
  const [showLogDialog, setShowLogDialog] = useState(false);
  const [selectedType, setSelectedType] = useState<ActivityType | null>(null);
  const [notes, setNotes] = useState("");

  const { data: activities = [], isLoading } = useQuery<CareActivity[]>({
    queryKey: ["/api/plants", plantId, "care-activities"],
    queryFn: async () => {
      const response = await fetch(`/api/plants/${plantId}/care-activities`);
      if (!response.ok) throw new Error("Failed to fetch activities");
      return response.json();
    },
  });

  const logMutation = useMutation({
    mutationFn: async (data: { activityType: ActivityType; notes?: string }) => {
      const response = await apiRequest("POST", `/api/plants/${plantId}/care-activities`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/plants", plantId, "care-activities"] });
      setShowLogDialog(false);
      setNotes("");
      setSelectedType(null);
      toast({
        title: "Activity Logged",
        description: "Your care activity has been recorded.",
      });
    },
    onError: () => {
      toast({
        title: "Failed to Log",
        description: "Could not save the activity. Please try again.",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiRequest("DELETE", `/api/care-activities/${id}`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/plants", plantId, "care-activities"] });
      toast({
        title: "Activity Deleted",
        description: "The care activity has been removed.",
      });
    },
  });

  const handleQuickLog = (type: ActivityType) => {
    setSelectedType(type);
    setShowLogDialog(true);
  };

  const handleConfirmLog = () => {
    if (!selectedType) return;
    logMutation.mutate({
      activityType: selectedType,
      notes: notes.trim() || undefined,
    });
  };

  const getLastActivity = (type: ActivityType): CareActivity | undefined => {
    return activities.find((a) => a.activityType === type);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold mb-4">Log Care Activity</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {(Object.keys(activityConfig) as ActivityType[]).map((type) => {
            const config = activityConfig[type];
            const Icon = config.icon;
            const lastActivity = getLastActivity(type);
            return (
              <button
                key={type}
                onClick={() => handleQuickLog(type)}
                className="flex flex-col items-center gap-2 p-4 rounded-lg border bg-card hover-elevate transition-colors"
                data-testid={`button-log-${type}`}
              >
                <div className={`p-2 rounded-full ${config.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <span className="text-sm font-medium">{config.label}</span>
                {lastActivity && (
                  <span className="text-xs text-muted-foreground">
                    {formatDistanceToNow(new Date(lastActivity.performedAt), { addSuffix: true })}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {activities.length > 0 && (
        <div>
          <h2 className="text-xl font-semibold mb-4">Care History</h2>
          <div className="space-y-3">
            {activities.slice(0, 10).map((activity) => {
              const config = activityConfig[activity.activityType as ActivityType];
              const Icon = config?.icon || Leaf;
              return (
                <div
                  key={activity.id}
                  className="flex items-start gap-3 p-3 rounded-lg border bg-card"
                  data-testid={`card-activity-${activity.id}`}
                >
                  <div className={`p-2 rounded-full shrink-0 ${config?.color || "bg-muted"}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium">{config?.label || activity.activityType}</span>
                      <span className="text-xs text-muted-foreground shrink-0">
                        {formatDistanceToNow(new Date(activity.performedAt), { addSuffix: true })}
                      </span>
                    </div>
                    {activity.notes && (
                      <p className="text-sm text-muted-foreground mt-1">{activity.notes}</p>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="shrink-0 text-muted-foreground hover:text-destructive"
                    onClick={() => deleteMutation.mutate(activity.id)}
                    disabled={deleteMutation.isPending}
                    data-testid={`button-delete-activity-${activity.id}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {isLoading && (
        <div className="text-center py-4 text-muted-foreground">Loading activities...</div>
      )}

      <Dialog open={showLogDialog} onOpenChange={setShowLogDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {selectedType && activityConfig[selectedType]?.label}
            </DialogTitle>
            <DialogDescription>
              Add optional notes about this care activity.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            placeholder="e.g., Used filtered water, applied neem oil..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="min-h-[100px]"
            data-testid="input-activity-notes"
          />
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => {
                setShowLogDialog(false);
                setNotes("");
              }}
              data-testid="button-cancel-log"
            >
              Cancel
            </Button>
            <Button
              onClick={handleConfirmLog}
              disabled={logMutation.isPending}
              data-testid="button-confirm-log"
            >
              {logMutation.isPending ? "Saving..." : "Log Activity"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
