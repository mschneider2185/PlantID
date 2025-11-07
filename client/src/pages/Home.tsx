import { useState } from "react";
import { useLocation } from "wouter";
import CameraUpload from "@/components/CameraUpload";
import LoadingOverlay from "@/components/LoadingOverlay";
import { Button } from "@/components/ui/button";
import { Leaf, Moon, Sun } from "lucide-react";
import heroImage from "@assets/generated_images/Hero_botanical_illustration_background_7408b0dc.png";

export default function Home() {
  const [, setLocation] = useLocation();
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");

  const handleImageCapture = (file: File) => {
    console.log("Image captured:", file.name);
    setIsAnalyzing(true);
    setTimeout(() => {
      setIsAnalyzing(false);
      setLocation("/result");
    }, 2000);
  };

  const toggleTheme = () => {
    const newTheme = theme === "light" ? "dark" : "light";
    setTheme(newTheme);
    document.documentElement.classList.toggle("dark");
  };

  return (
    <div className="min-h-screen relative">
      {isAnalyzing && <LoadingOverlay message="Analyzing your plant..." />}
      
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
