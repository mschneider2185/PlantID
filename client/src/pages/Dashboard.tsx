import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Droplets, 
  Leaf, 
  FlowerIcon, 
  TrendingUp, 
  AlertTriangle,
  ChevronLeft,
  Activity
} from "lucide-react";

interface PlantStat {
  id: string;
  commonName: string;
  scientificName: string;
  imageUrl: string;
  difficulty: string;
  daysSinceWatering: number | null;
  daysSinceFertilizing: number | null;
  lastRepottingDate: string | null;
  activitiesThisMonth: number;
  totalActivities: number;
}

interface DashboardStats {
  plants: PlantStat[];
  summary: {
    totalPlants: number;
    totalActivities: number;
    totalWaterings: number;
    totalFertilizings: number;
    plantsNeedingWater: number;
  };
}

function getWateringStatus(days: number | null): { label: string; variant: "default" | "secondary" | "destructive" | "outline" } {
  if (days === null) return { label: "Never watered", variant: "outline" };
  if (days === 0) return { label: "Today", variant: "default" };
  if (days <= 3) return { label: `${days}d ago`, variant: "default" };
  if (days <= 7) return { label: `${days}d ago`, variant: "secondary" };
  return { label: `${days}d ago`, variant: "destructive" };
}

export default function Dashboard() {
  const { data, isLoading, error } = useQuery<DashboardStats>({
    queryKey: ["/api/dashboard/stats"],
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <header className="sticky top-0 z-50 bg-background/95 backdrop-blur border-b px-4 py-3">
          <div className="max-w-4xl mx-auto flex items-center gap-3">
            <Link href="/">
              <Button variant="ghost" size="icon" data-testid="button-back">
                <ChevronLeft className="h-5 w-5" />
              </Button>
            </Link>
            <h1 className="text-xl font-semibold">Care Dashboard</h1>
          </div>
        </header>
        <main className="max-w-4xl mx-auto p-4 space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[1, 2, 3, 4].map(i => (
              <Skeleton key={i} className="h-24 rounded-lg" />
            ))}
          </div>
          <Skeleton className="h-64 rounded-lg" />
        </main>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6 text-center">
            <AlertTriangle className="h-12 w-12 mx-auto text-destructive mb-4" />
            <p className="text-muted-foreground">Failed to load dashboard</p>
            <Link href="/">
              <Button className="mt-4" data-testid="button-go-home">Go Home</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { plants, summary } = data;

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 bg-background/95 backdrop-blur border-b px-4 py-3">
        <div className="max-w-4xl mx-auto flex items-center gap-3">
          <Link href="/">
            <Button variant="ghost" size="icon" data-testid="button-back">
              <ChevronLeft className="h-5 w-5" />
            </Button>
          </Link>
          <h1 className="text-xl font-semibold">Care Dashboard</h1>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-4 space-y-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Card data-testid="stat-card-plants">
            <CardContent className="pt-4 pb-3 flex flex-col items-center">
              <FlowerIcon className="h-6 w-6 text-primary mb-1" />
              <p className="text-2xl font-bold">{summary.totalPlants}</p>
              <p className="text-xs text-muted-foreground">Plants</p>
            </CardContent>
          </Card>
          
          <Card data-testid="stat-card-activities">
            <CardContent className="pt-4 pb-3 flex flex-col items-center">
              <Activity className="h-6 w-6 text-primary mb-1" />
              <p className="text-2xl font-bold">{summary.totalActivities}</p>
              <p className="text-xs text-muted-foreground">Activities</p>
            </CardContent>
          </Card>
          
          <Card data-testid="stat-card-waterings">
            <CardContent className="pt-4 pb-3 flex flex-col items-center">
              <Droplets className="h-6 w-6 text-blue-500 mb-1" />
              <p className="text-2xl font-bold">{summary.totalWaterings}</p>
              <p className="text-xs text-muted-foreground">Waterings</p>
            </CardContent>
          </Card>
          
          <Card data-testid="stat-card-attention">
            <CardContent className="pt-4 pb-3 flex flex-col items-center">
              <AlertTriangle className="h-6 w-6 text-amber-500 mb-1" />
              <p className="text-2xl font-bold">{summary.plantsNeedingWater}</p>
              <p className="text-xs text-muted-foreground">Need Water</p>
            </CardContent>
          </Card>
        </div>

        {plants.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Leaf className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
              <p className="text-muted-foreground mb-4">No plants in your collection yet</p>
              <Link href="/">
                <Button data-testid="button-add-plant">Add Your First Plant</Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Plant Care Status
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {plants.map((plant) => {
                const waterStatus = getWateringStatus(plant.daysSinceWatering);
                return (
                  <Link key={plant.id} href={`/result/${plant.id}`}>
                    <div 
                      className="flex items-center gap-3 p-3 rounded-lg hover-elevate cursor-pointer border"
                      data-testid={`plant-stat-row-${plant.id}`}
                    >
                      <img 
                        src={plant.imageUrl} 
                        alt={plant.commonName}
                        className="w-12 h-12 rounded-lg object-cover flex-shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{plant.commonName}</p>
                        <p className="text-sm text-muted-foreground truncate">{plant.scientificName}</p>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <Badge variant={waterStatus.variant} className="text-xs">
                          <Droplets className="h-3 w-3 mr-1" />
                          {waterStatus.label}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {plant.activitiesThisMonth} activities this month
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
