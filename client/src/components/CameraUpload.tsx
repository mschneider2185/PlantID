import { useState, useRef, useCallback, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Camera, Upload, X, SwitchCamera } from "lucide-react";

interface CameraUploadProps {
  onImageCapture: (file: File) => void;
}

export default function CameraUpload({ onImageCapture }: CameraUploadProps) {
  const [preview, setPreview] = useState<string | null>(null);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<"environment" | "user">("environment");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setIsCameraOpen(false);
  }, []);

  const isCameraSupported = typeof navigator !== "undefined" && !!navigator.mediaDevices?.getUserMedia;

  const openStream = useCallback(async (stream: MediaStream) => {
    streamRef.current = stream;
    if (videoRef.current) {
      videoRef.current.srcObject = stream;
      await videoRef.current.play();
    }
    setIsCameraOpen(true);
  }, []);

  const startCamera = useCallback(async (facing: "environment" | "user" = facingMode) => {
    setCameraError(null);

    if (!isCameraSupported) {
      setCameraError("Camera is not supported in this browser. Try uploading a photo instead.");
      return;
    }

    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }

      // Try exact facingMode first for reliable rear/front camera selection
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { exact: facing },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
          audio: false,
        });
        await openStream(stream);
        return;
      } catch {
        // exact constraint failed - fall back to ideal
      }

      // Fallback: use ideal constraint (some devices only have one camera)
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: facing,
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      });
      await openStream(stream);
    } catch (err: any) {
      console.error("Camera access error:", err);
      if (err.name === "NotAllowedError") {
        setCameraError("Camera access was denied. Please allow camera access in your browser settings.");
      } else if (err.name === "NotFoundError") {
        setCameraError("No camera found on this device.");
      } else {
        setCameraError("Could not access camera. Try uploading a photo instead.");
      }
    }
  }, [facingMode, isCameraSupported, openStream]);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const capturePhoto = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(video, 0, 0);
    stopCamera();

    canvas.toBlob((blob) => {
      if (!blob) return;
      const file = new File([blob], `plant-photo-${Date.now()}.jpg`, { type: "image/jpeg" });
      const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
      setPreview(dataUrl);
      onImageCapture(file);
    }, "image/jpeg", 0.9);
  }, [stopCamera, onImageCapture]);

  const switchCamera = useCallback(() => {
    const newFacing = facingMode === "environment" ? "user" : "environment";
    setFacingMode(newFacing);
    startCamera(newFacing);
  }, [facingMode, startCamera]);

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
    setCameraError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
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

  if (isCameraOpen) {
    return (
      <div className="relative rounded-2xl overflow-hidden shadow-lg bg-black" data-testid="container-camera-viewfinder">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="w-full h-auto max-h-96 object-cover"
          data-testid="video-camera-feed"
        />
        <canvas ref={canvasRef} className="hidden" />
        <div className="absolute bottom-4 left-0 right-0 flex items-center justify-center gap-6">
          <Button
            size="icon"
            variant="secondary"
            className="backdrop-blur-md bg-background/80"
            onClick={stopCamera}
            data-testid="button-close-camera"
          >
            <X className="h-5 w-5" />
          </Button>
          <button
            type="button"
            className="rounded-full h-16 w-16 flex items-center justify-center bg-primary"
            onClick={capturePhoto}
            data-testid="button-shutter"
          >
            <span className="rounded-full h-12 w-12 border-2 border-primary-foreground block" />
          </button>
          <Button
            size="icon"
            variant="secondary"
            className="backdrop-blur-md bg-background/80"
            onClick={switchCamera}
            data-testid="button-switch-camera"
          >
            <SwitchCamera className="h-5 w-5" />
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 items-center">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
        data-testid="input-file"
      />
      {cameraError && (
        <p className="text-sm text-destructive text-center px-4" data-testid="text-camera-error">
          {cameraError}
        </p>
      )}
      <Button
        size="lg"
        className="gap-2"
        onClick={() => startCamera()}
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
