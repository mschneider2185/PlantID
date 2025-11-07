import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Camera, Upload, X } from "lucide-react";

interface CameraUploadProps {
  onImageCapture: (file: File) => void;
}

export default function CameraUpload({ onImageCapture }: CameraUploadProps) {
  const [preview, setPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
      onImageCapture(file);
    }
  };

  const handleRetake = () => {
    setPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (cameraInputRef.current) cameraInputRef.current.value = "";
  };

  if (preview) {
    return (
      <div className="relative rounded-2xl overflow-hidden shadow-lg" data-testid="container-image-preview">
        <img src={preview} alt="Plant preview" className="w-full h-auto max-h-96 object-cover" />
        <Button
          size="icon"
          variant="secondary"
          className="absolute top-4 right-4 backdrop-blur-md bg-background/80"
          onClick={handleRetake}
          data-testid="button-retake"
        >
          <X className="h-5 w-5" />
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 items-center">
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleFileChange}
        data-testid="input-camera"
      />
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
        data-testid="input-file"
      />
      <Button
        size="lg"
        className="gap-2"
        onClick={() => cameraInputRef.current?.click()}
        data-testid="button-camera"
      >
        <Camera className="h-5 w-5" />
        Take Photo
      </Button>
      <Button
        size="lg"
        variant="outline"
        className="gap-2"
        onClick={() => fileInputRef.current?.click()}
        data-testid="button-upload"
      >
        <Upload className="h-5 w-5" />
        Upload Photo
      </Button>
    </div>
  );
}
