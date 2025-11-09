import { useState } from "react";
import { useLocation, useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
  Share2,
  Bookmark,
} from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import type { PlantIdentification } from "@shared/schema";
import monsteraImg from "@assets/generated_images/Monstera_plant_example_photo_52b890ed.png";

export default function PlantResult() {
  const [, setLocation] = useLocation();
  const params = useParams();
  const plantId = params.id;
  const [isSaved, setIsSaved] = useState(false);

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
            <Button variant="ghost" size="icon" data-testid="button-share">
              <Share2 className="h-5 w-5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsSaved(!isSaved)}
              data-testid="button-save"
            >
              <Bookmark className={`h-5 w-5 ${isSaved ? "fill-current" : ""}`} />
            </Button>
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

        <div>
          <h2 className="text-xl font-semibold mb-4">Care Requirements</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <CareMetricCard icon={Droplets} label="Watering" value={care.watering} />
            <CareMetricCard icon={Sun} label="Sunlight" value={care.sunlight} />
            <CareMetricCard icon={Thermometer} label="Temperature" value={care.temperature} />
            <CareMetricCard icon={Wind} label="Humidity" value={care.humidity} />
          </div>
        </div>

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
    </div>
  );
}
