import { useState } from "react";
import { useLocation, useParams } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import CareMetricCard from "@/components/CareMetricCard";
import CompanionPlantCard from "@/components/CompanionPlantCard";
import DifficultyBadge from "@/components/DifficultyBadge";
import LoadingOverlay from "@/components/LoadingOverlay";
import {
  ArrowLeft,
  Droplets,
  Sun,
  Thermometer,
  Wind,
  Leaf,
  Pencil,
  Trash2,
  Heart,
} from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { PlantIdentification } from "@shared/schema";
import monsteraImg from "@assets/generated_images/Monstera_plant_example_photo_52b890ed.png";

export default function PlantResult() {
  const [, setLocation] = useLocation();
  const params = useParams();
  const plantId = params.id;
  const { toast } = useToast();
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [editCommonName, setEditCommonName] = useState("");
  const [editScientificName, setEditScientificName] = useState("");

  const { data: plantData, isLoading, isError } = useQuery<PlantIdentification>({
    queryKey: ["/api/plants", plantId],
    queryFn: async () => {
      const response = await fetch(`/api/plants/${plantId}`);
      if (!response.ok) {
        throw new Error("Failed to fetch plant");
      }
      return response.json();
    },
    enabled: !!plantId,
  });

  const updateMutation = useMutation({
    mutationFn: async (data: { commonName: string; scientificName: string }) => {
      const response = await apiRequest("PATCH", `/api/plants/${plantId}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/plants", plantId] });
      queryClient.invalidateQueries({ queryKey: ["/api/plants"] });
      setShowEditDialog(false);
      toast({
        title: "Plant Updated",
        description: "The plant details have been updated.",
      });
    },
    onError: () => {
      toast({
        title: "Update Failed",
        description: "Could not update the plant. Please try again.",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("DELETE", `/api/plants/${plantId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/plants"] });
      toast({
        title: "Plant Removed",
        description: "The plant has been removed from your collection.",
      });
      setLocation("/history");
    },
    onError: () => {
      toast({
        title: "Delete Failed",
        description: "Could not remove the plant. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleOpenEdit = () => {
    if (plantData) {
      setEditCommonName(plantData.commonName);
      setEditScientificName(plantData.scientificName);
      setShowEditDialog(true);
    }
  };

  const handleSaveEdit = () => {
    updateMutation.mutate({
      commonName: editCommonName,
      scientificName: editScientificName,
    });
  };

  if (isLoading) {
    return <LoadingOverlay message="Loading plant information..." />;
  }

  if (isError || !plantData) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <p className="text-lg text-muted-foreground">Failed to load plant information</p>
          <Button onClick={() => setLocation("/")}>Go Home</Button>
        </div>
      </div>
    );
  }

  const care = plantData.care as {
    watering: string;
    sunlight: string;
    temperature: string;
    humidity: string;
  };
  const soil = plantData.soil as {
    type: string;
    ph: string;
    components: string[];
  };
  const companions = (plantData.companions as { name: string }[]) || [];
  const avoid = (plantData.avoid as { name: string }[]) || [];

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
          <div className="flex gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={handleOpenEdit}
              data-testid="button-edit"
            >
              <Pencil className="h-5 w-5" />
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-muted-foreground hover:text-destructive"
                  data-testid="button-delete"
                >
                  <Trash2 className="h-5 w-5" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Remove from Collection?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will permanently remove <span className="font-semibold">{plantData.commonName}</span> from your collection. This action cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => deleteMutation.mutate()}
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

      <main className="max-w-4xl mx-auto px-4 py-6 space-y-8">
        <div className="rounded-2xl overflow-hidden shadow-lg" data-testid="container-plant-image">
          <img
            src={plantData.imageUrl}
            alt={plantData.commonName}
            className="w-full h-64 md:h-96 object-cover"
          />
        </div>

        <div className="space-y-4">
          <div>
            <h1 className="text-3xl font-semibold font-serif mb-2" data-testid="text-plant-name">
              {plantData.commonName}
            </h1>
            <p className="text-lg text-muted-foreground italic" data-testid="text-scientific-name">
              {plantData.scientificName}
            </p>
          </div>
          <DifficultyBadge level={plantData.difficulty as "easy" | "moderate" | "challenging"} />
        </div>

        {plantData.description && (
          <div className="space-y-2">
            <p className="text-foreground leading-relaxed" data-testid="text-plant-description">
              {plantData.description}
            </p>
          </div>
        )}

        <div>
          <h2 className="text-xl font-semibold mb-4">Care Requirements</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <CareMetricCard icon={Droplets} label="Watering" value={care.watering} />
            <CareMetricCard icon={Sun} label="Sunlight" value={care.sunlight} />
            <CareMetricCard icon={Thermometer} label="Temperature" value={care.temperature} />
            <CareMetricCard icon={Wind} label="Humidity" value={care.humidity} />
          </div>
        </div>

        {plantData.healthAssessment && (
          <div className="rounded-lg border bg-card p-4" data-testid="card-health-assessment">
            <div className="flex items-center gap-2 mb-3">
              <div className="p-1.5 rounded-md bg-green-500/10">
                <Heart className="h-4 w-4 text-green-600" />
              </div>
              <span className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
                Current Health
              </span>
            </div>
            <p className="text-sm text-foreground leading-relaxed">
              {plantData.healthAssessment}
            </p>
          </div>
        )}

        <Accordion type="single" collapsible className="space-y-4">
          <AccordionItem value="soil" className="border rounded-lg px-4">
            <AccordionTrigger className="hover:no-underline" data-testid="button-accordion-soil">
              <div className="flex items-center gap-2">
                <Leaf className="h-5 w-5 text-primary" />
                <span className="font-semibold">Soil Preferences</span>
              </div>
            </AccordionTrigger>
            <AccordionContent className="pt-4 pb-4 space-y-4">
              <div>
                <p className="text-sm font-medium uppercase tracking-wide text-muted-foreground mb-2">
                  Soil Type
                </p>
                <p>{soil.type}</p>
              </div>
              <div>
                <p className="text-sm font-medium uppercase tracking-wide text-muted-foreground mb-2">
                  pH Level
                </p>
                <div className="space-y-2">
                  <p className="font-medium">{soil.ph}</p>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full"
                      style={{ width: "45%" }}
                    />
                  </div>
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Acidic (4.0)</span>
                    <span>Neutral (7.0)</span>
                    <span>Alkaline (9.0)</span>
                  </div>
                </div>
              </div>
              <div>
                <p className="text-sm font-medium uppercase tracking-wide text-muted-foreground mb-2">
                  Recommended Mix
                </p>
                <div className="flex flex-wrap gap-2">
                  {soil.components?.map((component: string) => (
                    <Badge key={component} variant="secondary">
                      {component}
                    </Badge>
                  ))}
                </div>
              </div>
            </AccordionContent>
          </AccordionItem>
        </Accordion>

        {companions.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold">Companion Plants</h2>
            <p className="text-muted-foreground">Plants that thrive together</p>
            <div className="flex gap-3 overflow-x-auto snap-x snap-mandatory pb-4">
              {companions.map((plant: any) => (
                <CompanionPlantCard
                  key={plant.name}
                  name={plant.name}
                  imageUrl={monsteraImg}
                  relationship="companion"
                />
              ))}
            </div>
          </div>
        )}

        {avoid.length > 0 && (
          <div className="space-y-4 pb-8">
            <h2 className="text-xl font-semibold">Plants to Avoid</h2>
            <p className="text-muted-foreground">May compete for resources</p>
            <div className="flex gap-3 overflow-x-auto snap-x snap-mandatory pb-4">
              {avoid.map((plant: any) => (
                <CompanionPlantCard
                  key={plant.name}
                  name={plant.name}
                  imageUrl={monsteraImg}
                  relationship="avoid"
                />
              ))}
            </div>
          </div>
        )}
      </main>

      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Plant Details</DialogTitle>
            <DialogDescription>
              Update the name if the identification was incorrect.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="commonName">Common Name</Label>
              <Input
                id="commonName"
                value={editCommonName}
                onChange={(e) => setEditCommonName(e.target.value)}
                placeholder="e.g., Monstera"
                data-testid="input-common-name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="scientificName">Scientific Name</Label>
              <Input
                id="scientificName"
                value={editScientificName}
                onChange={(e) => setEditScientificName(e.target.value)}
                placeholder="e.g., Monstera deliciosa"
                data-testid="input-scientific-name"
              />
            </div>
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setShowEditDialog(false)} data-testid="button-cancel-edit">
              Cancel
            </Button>
            <Button
              onClick={handleSaveEdit}
              disabled={!editCommonName.trim() || !editScientificName.trim() || updateMutation.isPending}
              data-testid="button-save-edit"
            >
              {updateMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
