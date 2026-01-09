import { useEffect } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import LoadingOverlay from "@/components/LoadingOverlay";
import DifficultyBadge from "@/components/DifficultyBadge";
import { ArrowLeft, Calendar } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import type { PlantIdentification } from "@shared/schema";

export default function History() {
  const [, setLocation] = useLocation();
  const { isAuthenticated, isLoading: authLoading } = useAuth();

  const { data: plants, isLoading } = useQuery<PlantIdentification[]>({
    queryKey: ["/api/plants"],
    enabled: isAuthenticated,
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
        {!plants || plants.length === 0 ? (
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
                className="overflow-hidden hover-elevate cursor-pointer"
                onClick={() => setLocation(`/result/${plant.id}`)}
                data-testid={`card-plant-${plant.id}`}
              >
                <div className="aspect-video relative">
                  <img
                    src={plant.imageUrl}
                    alt={plant.commonName}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-4 space-y-3">
                  <div>
                    <h3 className="font-serif font-semibold text-lg mb-1">
                      {plant.commonName}
                    </h3>
                    <p className="text-sm text-muted-foreground italic">
                      {plant.scientificName}
                    </p>
                  </div>
                  <div className="flex items-center justify-between">
                    <DifficultyBadge level={plant.difficulty as "easy" | "moderate" | "challenging"} />
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Calendar className="h-3.5 w-3.5" />
                      <span>
                        {new Date(plant.identifiedAt).toLocaleDateString()}
                      </span>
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
