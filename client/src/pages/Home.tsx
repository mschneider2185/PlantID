import { useState } from "react";
import { useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import CameraUpload from "@/components/CameraUpload";
import LoadingOverlay from "@/components/LoadingOverlay";
import PlantPreview from "@/components/PlantPreview";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Leaf, Moon, Sun, FolderHeart, LogIn, User, LayoutDashboard } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import heroImage from "@assets/generated_images/Hero_botanical_illustration_background_7408b0dc.png";

interface PlantData {
  commonName: string;
  scientificName: string;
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

export default function Home() {
  const [, setLocation] = useLocation();
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const { toast } = useToast();
  const { user, isLoading: authLoading, isAuthenticated } = useAuth();
  const [previewData, setPreviewData] = useState<PlantData | null>(null);

  const analyzePlantMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("image", file);

      const response = await fetch("/api/analyze-plant", {
        method: "POST",
        body: formData,
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error(`${response.status}: Failed to analyze plant`);
      }

      return response.json();
    },
    onSuccess: (data: PlantData) => {
      setPreviewData(data);
    },
    onError: (error: Error) => {
      if (error.message.includes("401")) {
        toast({
          title: "Session Expired",
          description: "Please sign in again to continue.",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 1000);
        return;
      }
      toast({
        title: "Analysis Failed",
        description: "Could not analyze the plant image. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleImageCapture = (file: File) => {
    if (!isAuthenticated) {
      toast({
        title: "Sign In Required",
        description: "Please sign in to identify plants and save them to your collection.",
        variant: "destructive",
      });
      return;
    }
    analyzePlantMutation.mutate(file);
  };

  const handleRetry = () => {
    setPreviewData(null);
  };

  if (previewData) {
    return <PlantPreview plantData={previewData} onRetry={handleRetry} />;
  }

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
          <div className="flex gap-2 items-center">
            {isAuthenticated && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setLocation("/dashboard")}
                  data-testid="button-dashboard"
                >
                  <LayoutDashboard className="h-4 w-4 mr-2" />
                  Dashboard
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setLocation("/history")}
                  data-testid="button-collection"
                >
                  <FolderHeart className="h-4 w-4 mr-2" />
                  My Collection
                </Button>
              </>
            )}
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
            {!authLoading && (
              isAuthenticated ? (
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => setLocation("/profile")}
                  data-testid="button-profile"
                >
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={user?.profileImageUrl || undefined} />
                    <AvatarFallback>
                      <User className="h-4 w-4" />
                    </AvatarFallback>
                  </Avatar>
                </Button>
              ) : (
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => window.location.href = "/api/login"}
                  data-testid="button-login"
                >
                  <LogIn className="h-4 w-4 mr-2" />
                  Sign In
                </Button>
              )
            )}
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
