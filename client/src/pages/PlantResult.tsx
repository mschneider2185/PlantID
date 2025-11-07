import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import CareMetricCard from "@/components/CareMetricCard";
import CompanionPlantCard from "@/components/CompanionPlantCard";
import DifficultyBadge from "@/components/DifficultyBadge";
import {
  ArrowLeft,
  Droplets,
  Sun,
  Thermometer,
  Wind,
  Leaf,
  ChevronDown,
  Share2,
  Bookmark,
} from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import monsteraImg from "@assets/generated_images/Monstera_plant_example_photo_52b890ed.png";
import snakeImg from "@assets/generated_images/Snake_plant_example_photo_e8550a5e.png";
import pothosImg from "@assets/generated_images/Pothos_plant_example_photo_ab6c7758.png";

export default function PlantResult() {
  const [, setLocation] = useLocation();
  const [isSaved, setIsSaved] = useState(false);

  const plantData = {
    commonName: "Monstera Deliciosa",
    scientificName: "Monstera deliciosa",
    difficulty: "easy" as const,
    image: monsteraImg,
    care: {
      watering: "Once a week",
      sunlight: "Bright indirect light",
      temperature: "65-80°F (18-27°C)",
      humidity: "60-80%",
    },
    soil: {
      type: "Well-draining potting mix",
      ph: "5.5-7.0",
      components: ["Peat moss", "Perlite", "Orchid bark"],
    },
    companions: [
      { name: "Pothos", image: pothosImg },
      { name: "Snake Plant", image: snakeImg },
    ],
    avoid: [
      { name: "Peace Lily", image: monsteraImg },
    ],
  };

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
            src={plantData.image}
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
          <DifficultyBadge level={plantData.difficulty} />
        </div>

        <div>
          <h2 className="text-xl font-semibold mb-4">Care Requirements</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <CareMetricCard icon={Droplets} label="Watering" value={plantData.care.watering} />
            <CareMetricCard icon={Sun} label="Sunlight" value={plantData.care.sunlight} />
            <CareMetricCard icon={Thermometer} label="Temperature" value={plantData.care.temperature} />
            <CareMetricCard icon={Wind} label="Humidity" value={plantData.care.humidity} />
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
                <p>{plantData.soil.type}</p>
              </div>
              <div>
                <p className="text-sm font-medium uppercase tracking-wide text-muted-foreground mb-2">
                  pH Level
                </p>
                <div className="space-y-2">
                  <p className="font-medium">{plantData.soil.ph}</p>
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
                  {plantData.soil.components.map((component) => (
                    <Badge key={component} variant="secondary">
                      {component}
                    </Badge>
                  ))}
                </div>
              </div>
            </AccordionContent>
          </AccordionItem>
        </Accordion>

        <div className="space-y-4">
          <h2 className="text-xl font-semibold">Companion Plants</h2>
          <p className="text-muted-foreground">Plants that thrive together</p>
          <div className="flex gap-3 overflow-x-auto snap-x snap-mandatory pb-4">
            {plantData.companions.map((plant) => (
              <CompanionPlantCard
                key={plant.name}
                name={plant.name}
                imageUrl={plant.image}
                relationship="companion"
              />
            ))}
          </div>
        </div>

        <div className="space-y-4 pb-8">
          <h2 className="text-xl font-semibold">Plants to Avoid</h2>
          <p className="text-muted-foreground">May compete for resources</p>
          <div className="flex gap-3 overflow-x-auto snap-x snap-mandatory pb-4">
            {plantData.avoid.map((plant) => (
              <CompanionPlantCard
                key={plant.name}
                name={plant.name}
                imageUrl={plant.image}
                relationship="avoid"
              />
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
