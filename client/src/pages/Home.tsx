import { useState } from "react";
import { useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import CameraUpload from "@/components/CameraUpload";
import LoadingOverlay from "@/components/LoadingOverlay";
import { Button } from "@/components/ui/button";
import { Leaf, Moon, Sun, History } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import heroImage from "@assets/generated_images/Hero_botanical_illustration_background_7408b0dc.png";

export default function Home() {
  const [, setLocation] = useLocation();
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const { toast } = useToast();

  const analyzePlantMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("image", file);

      const response = await fetch("/api/analyze-plant", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error("Failed to analyze plant");
      }

      return response.json();
    },
    onSuccess: (data) => {
      setLocation(`/result/${data.id}`);
    },
    onError: () => {
      toast({
        title: "Analysis Failed",
        description: "Could not analyze the plant image. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleImageCapture = (file: File) => {
    analyzePlantMutation.mutate(file);
  };

  const toggleTheme = () => {
    const newTheme = theme === "light" ? "dark" : "light";
    setTheme(newTheme);
    document.documentElement.classList.toggle("dark");
  };

  return (
    <div className="min-h-screen relative">
      {analyzePlantMutation.isPending && <LoadingOverlay message="Analyzing your plant..." />}
      
      <div className="absolute inset-0 z-0">
        <img
          src={heroImage}
          alt="Botanical background"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-background/60 via-background/80 to-background" />
      </div>

      <div className="relative z-10 min-h-screen flex flex-col">
        <header className="flex items-center justify-between p-4" data-testid="header-main">
          <div className="flex items-center gap-2">
            <Leaf className="h-7 w-7 text-primary" />
            <h1 className="text-xl font-semibold font-serif">PlantID</h1>
          </div>
          <div className="flex gap-2">
            <Button
              size="icon"
              variant="ghost"
              onClick={() => setLocation("/history")}
              data-testid="button-history"
            >
              <History className="h-5 w-5" />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              onClick={toggleTheme}
              data-testid="button-theme-toggle"
            >
              {theme === "light" ? (
                <Moon className="h-5 w-5" />
              ) : (
                <Sun className="h-5 w-5" />
              )}
            </Button>
          </div>
        </header>

        <main className="flex-1 flex flex-col items-center justify-center px-4 pb-20">
          <div className="max-w-md w-full space-y-8">
            <div className="text-center space-y-4">
              <h2 className="text-4xl font-semibold font-serif text-foreground">
                Discover Your Plant
              </h2>
              <p className="text-lg text-muted-foreground">
                Take a photo to instantly identify plants and get expert care advice
              </p>
            </div>

            <div className="pt-4">
              <CameraUpload onImageCapture={handleImageCapture} />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
