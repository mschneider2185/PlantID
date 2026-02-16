import { useEffect } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import LoadingOverlay from "@/components/LoadingOverlay";
import DifficultyBadge from "@/components/DifficultyBadge";
import { ArrowLeft, Calendar, Trash2, RefreshCw } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { PlantIdentification } from "@shared/schema";

export default function History() {
  const [, setLocation] = useLocation();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { toast } = useToast();

  const { data: plants, isLoading, isError, refetch } = useQuery<PlantIdentification[]>({
    queryKey: ["/api/plants"],
    enabled: isAuthenticated,
    staleTime: 1000 * 60 * 2,
    retry: 1,
    refetchOnMount: "always",
  });

  // Invalidate and refetch plants whenever auth state changes to authenticated
  useEffect(() => {
    if (isAuthenticated) {
      queryClient.invalidateQueries({ queryKey: ["/api/plants"] });
    }
  }, [isAuthenticated]);

  const deleteMutation = useMutation({
    mutationFn: async (plantId: string) => {
      await apiRequest("DELETE", `/api/plants/${plantId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/plants"] });
      toast({
        title: "Plant Removed",
        description: "The plant has been removed from your collection.",
      });
    },
    onError: () => {
      toast({
        title: "Failed to Remove",
        description: "Could not remove the plant. Please try again.",
        variant: "destructive",
      });
    },
  });

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      setLocation("/");
    }
  }, [authLoading, isAuthenticated, setLocation]);

  if (authLoading || isLoading) {
    return <LoadingOverlay message="Loading your plants..." />;
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="sticky top-0 z-50 bg-background/95 backdrop-blur-lg border-b">
        <div className="flex items-center justify-between p-4 max-w-4xl mx-auto">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setLocation("/")}
            data-testid="button-back"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-lg font-semibold">My Collection</h1>
          <div className="w-9" />
        </div>
      </div>

      <main className="max-w-4xl mx-auto px-4 py-6">
        {isError ? (
          <div className="text-center py-12" data-testid="container-error-state">
            <p className="text-muted-foreground mb-4">Could not load your collection</p>
            <p className="text-sm text-muted-foreground mb-6">
              Your session may have expired. Try refreshing or signing in again.
            </p>
            <div className="flex flex-col items-center gap-3">
              <Button onClick={() => refetch()} className="gap-2" data-testid="button-retry">
                <RefreshCw className="h-4 w-4" />
                Try Again
              </Button>
              <Button variant="outline" onClick={() => { window.location.href = "/api/login"; }} data-testid="button-relogin">
                Sign In Again
              </Button>
            </div>
          </div>
        ) : !plants || plants.length === 0 ? (
          <div className="text-center py-12" data-testid="container-empty-state">
            <p className="text-muted-foreground mb-4">Your collection is empty</p>
            <p className="text-sm text-muted-foreground mb-6">
              Identify a plant and add it to your collection to start tracking
            </p>
            <Button onClick={() => setLocation("/")} data-testid="button-identify-plant">
              Identify a Plant
            </Button>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {plants.map((plant) => (
              <Card
                key={plant.id}
                className="overflow-hidden"
                data-testid={`card-plant-${plant.id}`}
              >
                <div 
                  className="aspect-video relative cursor-pointer hover-elevate"
                  onClick={() => setLocation(`/result/${plant.id}`)}
                >
                  <img
                    src={plant.imageUrl}
                    alt={plant.commonName}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-4 space-y-3">
                  <div 
                    className="cursor-pointer"
                    onClick={() => setLocation(`/result/${plant.id}`)}
                  >
                    <h3 className="font-serif font-semibold text-lg mb-1">
                      {plant.commonName}
                    </h3>
                    <p className="text-sm text-muted-foreground italic">
                      {plant.scientificName}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <DifficultyBadge level={plant.difficulty as "easy" | "moderate" | "challenging"} />
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Calendar className="h-3.5 w-3.5" />
                        <span>
                          {new Date(plant.identifiedAt).toLocaleDateString()}
                        </span>
                      </div>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-destructive"
                            onClick={(e) => e.stopPropagation()}
                            data-testid={`button-delete-${plant.id}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Remove from Collection?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This will permanently remove <span className="font-semibold">{plant.commonName}</span> from your collection. This action cannot be undone.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => deleteMutation.mutate(plant.id)}
                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            >
                              Remove
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
