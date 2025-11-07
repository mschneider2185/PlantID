import CameraUpload from "../CameraUpload";

export default function CameraUploadExample() {
  return (
    <CameraUpload
      onImageCapture={(file) => console.log("Image captured:", file.name)}
    />
  );
}
