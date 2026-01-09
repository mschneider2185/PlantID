import { useState } from "react";
import { useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import CareMetricCard from "@/components/CareMetricCard";
import DifficultyBadge from "@/components/DifficultyBadge";
import LoadingOverlay from "@/components/LoadingOverlay";
import {
  ArrowLeft,
  Droplets,
  Sun,
  Thermometer,
  Wind,
  Leaf,
  Plus,
  Camera,
  Pencil,
  Check,
  X,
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

interface PlantData {
  commonName: string;
  scientificName: string;
  description?: string | null;
  healthAssessment?: string | null;
  difficulty: string;
  imageUrl: string;
  care: {
    watering: string;
    sunlight: string;
    temperature: string;
    humidity: string;
  };
  soil: {
    type: string;
    ph: string;
    components: string[];
  };
  companions: { name: string }[];
  avoid: { name: string }[];
}

interface PlantPreviewProps {
  plantData: PlantData;
  onRetry: () => void;
}

export default function PlantPreview({ plantData, onRetry }: PlantPreviewProps) {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [showWrongPlantDialog, setShowWrongPlantDialog] = useState(false);
  const [showManualEntry, setShowManualEntry] = useState(false);
  const [manualPlantName, setManualPlantName] = useState("");
  const [currentPlantData, setCurrentPlantData] = useState<PlantData>(plantData);

  const savePlantMutation = useMutation({
    mutationFn: async (data: PlantData) => {
      const response = await apiRequest("POST", "/api/plants", data);
      return response.json();
    },
    onSuccess: (savedPlant) => {
      queryClient.invalidateQueries({ queryKey: ["/api/plants"] });
      toast({
        title: "Added to Collection",
        description: `${currentPlantData.commonName} has been added to your plant collection.`,
      });
      setLocation(`/result/${savedPlant.id}`);
    },
    onError: () => {
      toast({
        title: "Failed to Save",
        description: "Could not add the plant to your collection. Please try again.",
        variant: "destructive",
      });
    },
  });

  const lookupPlantMutation = useMutation({
    mutationFn: async (plantName: string) => {
      const response = await apiRequest("POST", "/api/lookup-plant", { plantName });
      return response.json();
    },
    onSuccess: (data) => {
      setCurrentPlantData({
        ...data,
        imageUrl: currentPlantData.imageUrl,
        healthAssessment: currentPlantData.healthAssessment,
      });
      setShowManualEntry(false);
      setManualPlantName("");
      toast({
        title: "Plant Found",
        description: `Found information for ${data.commonName}. Please review and confirm.`,
      });
    },
    onError: () => {
      toast({
        title: "Lookup Failed",
        description: "Could not find information for that plant. Please try a different name.",
        variant: "destructive",
      });
    },
  });

  const handleConfirmAdd = () => {
    setShowConfirmDialog(false);
    savePlantMutation.mutate(currentPlantData);
  };

  const handleManualLookup = () => {
    if (manualPlantName.trim()) {
      lookupPlantMutation.mutate(manualPlantName.trim());
    }
  };

  const care = currentPlantData.care;
  const soil = currentPlantData.soil;

  return (
    <div className="min-h-screen bg-background">
      {(savePlantMutation.isPending || lookupPlantMutation.isPending) && (
        <LoadingOverlay message={lookupPlantMutation.isPending ? "Looking up plant..." : "Adding to collection..."} />
      )}

      <div className="sticky top-0 z-50 bg-background/95 backdrop-blur-lg border-b">
        <div className="flex items-center justify-between p-4 max-w-4xl mx-auto">
          <Button
            variant="ghost"
            size="icon"
            onClick={onRetry}
            data-testid="button-back"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <span className="text-sm font-medium text-muted-foreground">Review Plant</span>
          <div className="w-9" />
        </div>
      </div>

      <main className="max-w-4xl mx-auto px-4 py-6 space-y-8">
        <div className="rounded-2xl overflow-hidden shadow-lg" data-testid="container-plant-image">
          <img
            src={currentPlantData.imageUrl}
            alt={currentPlantData.commonName}
            className="w-full h-64 md:h-96 object-cover"
          />
        </div>

        <div className="space-y-4">
          <div>
            <h1 className="text-3xl font-semibold font-serif mb-2" data-testid="text-plant-name">
              {currentPlantData.commonName}
            </h1>
            <p className="text-lg text-muted-foreground italic" data-testid="text-scientific-name">
              {currentPlantData.scientificName}
            </p>
          </div>
          <DifficultyBadge level={currentPlantData.difficulty as "easy" | "moderate" | "challenging"} />
        </div>

        {currentPlantData.description && (
          <div className="space-y-2">
            <p className="text-foreground leading-relaxed" data-testid="text-plant-description">
              {currentPlantData.description}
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

        {currentPlantData.healthAssessment && (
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
              {currentPlantData.healthAssessment}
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

        <div className="space-y-4 pb-8">
          <Button
            className="w-full"
            size="lg"
            onClick={() => setShowConfirmDialog(true)}
            data-testid="button-add-to-collection"
          >
            <Plus className="h-5 w-5 mr-2" />
            Add to My Collection
          </Button>

          <div className="text-center">
            <button
              onClick={() => setShowWrongPlantDialog(true)}
              className="text-sm text-muted-foreground hover:text-foreground underline underline-offset-4"
              data-testid="button-wrong-plant"
            >
              Not the right plant?
            </button>
          </div>
        </div>
      </main>

      <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add to Collection?</DialogTitle>
            <DialogDescription className="pt-2 space-y-2">
              <span className="block">You're about to add:</span>
              <span className="block text-lg font-semibold text-foreground">{currentPlantData.commonName}</span>
              <span className="block italic text-sm">{currentPlantData.scientificName}</span>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setShowConfirmDialog(false)} data-testid="button-cancel-add">
              <X className="h-4 w-4 mr-2" />
              Cancel
            </Button>
            <Button onClick={handleConfirmAdd} data-testid="button-confirm-add">
              <Check className="h-4 w-4 mr-2" />
              Yes, Add to Collection
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showWrongPlantDialog} onOpenChange={setShowWrongPlantDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Not the right plant?</DialogTitle>
            <DialogDescription>
              No worries! You have two options:
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-4">
            <Button
              variant="outline"
              className="w-full justify-start"
              onClick={() => {
                setShowWrongPlantDialog(false);
                onRetry();
              }}
              data-testid="button-retry-photo"
            >
              <Camera className="h-5 w-5 mr-3" />
              Try another photo
            </Button>
            <Button
              variant="outline"
              className="w-full justify-start"
              onClick={() => {
                setShowWrongPlantDialog(false);
                setShowManualEntry(true);
              }}
              data-testid="button-enter-manually"
            >
              <Pencil className="h-5 w-5 mr-3" />
              Enter the plant name manually
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showManualEntry} onOpenChange={setShowManualEntry}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Enter Plant Name</DialogTitle>
            <DialogDescription>
              Type the name of your plant and we'll look up its care information.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Input
              placeholder="e.g., Monstera, Peace Lily, Snake Plant"
              value={manualPlantName}
              onChange={(e) => setManualPlantName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleManualLookup();
                }
              }}
              data-testid="input-plant-name"
            />
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setShowManualEntry(false)} data-testid="button-cancel-manual">
              Cancel
            </Button>
            <Button onClick={handleManualLookup} disabled={!manualPlantName.trim()} data-testid="button-lookup-plant">
              Look Up Plant
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
