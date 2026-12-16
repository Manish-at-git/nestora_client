import React, { useEffect, useRef, useState } from "react";
import { Camera, Check, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface CameraCaptureModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCapture: (file: File) => Promise<void> | void;
  isUploading?: boolean;
}

export const isCameraSupported = (): boolean =>
  typeof navigator !== "undefined" && Boolean(navigator.mediaDevices?.getUserMedia);

export const CameraCaptureModal: React.FC<CameraCaptureModalProps> = ({
  isOpen,
  onClose,
  onCapture,
  isUploading = false,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [capturedUrl, setCapturedUrl] = useState<string | null>(null);
  const [capturedFile, setCapturedFile] = useState<File | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(false);

  const stopStream = () => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  const startCamera = async () => {
    if (!isCameraSupported()) {
      setCameraError("Camera access is not supported in this browser.");
      return;
    }
    stopStream();
    setCameraError(null);
    setIsStarting(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
    } catch {
      setCameraError("Unable to access the camera. Please check browser permissions.");
    } finally {
      setIsStarting(false);
    }
  };

  useEffect(() => {
    if (!isOpen) {
      stopStream();
      if (capturedUrl) URL.revokeObjectURL(capturedUrl);
      setCapturedUrl(null);
      setCapturedFile(null);
      setCameraError(null);
      return;
    }
    void startCamera();
    return () => {
      stopStream();
    };
  }, [isOpen]);

  const handleCapture = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) {
      toast.error("Camera is still initializing");
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext("2d");
    if (!context) return;
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          toast.error("Unable to capture photo");
          return;
        }
        const file = new File([blob], `package-${Date.now()}.jpg`, {
          type: "image/jpeg",
        });
        if (capturedUrl) URL.revokeObjectURL(capturedUrl);
        setCapturedUrl(URL.createObjectURL(blob));
        setCapturedFile(file);
        stopStream();
      },
      "image/jpeg",
      0.9,
    );
  };

  const handleRetake = () => {
    if (capturedUrl) URL.revokeObjectURL(capturedUrl);
    setCapturedUrl(null);
    setCapturedFile(null);
    void startCamera();
  };

  const handleUsePhoto = async () => {
    if (!capturedFile) return;
    await onCapture(capturedFile);
    onClose();
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open && !isUploading) onClose();
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Take Package Photo</DialogTitle>
          <DialogDescription>
            Capture a clear photo of the package using your device camera.
          </DialogDescription>
        </DialogHeader>

        <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-950">
          {cameraError ? (
            <div className="flex h-64 items-center justify-center p-6 text-center text-sm text-rose-300">
              {cameraError}
            </div>
          ) : capturedUrl ? (
            <img
              src={capturedUrl}
              alt="Captured package preview"
              className="h-72 w-full object-contain"
            />
          ) : (
            <div className="relative flex h-72 items-center justify-center">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="h-full w-full object-cover"
              />
              {isStarting && (
                <span className="absolute rounded-lg bg-slate-900/80 px-3 py-1.5 text-xs text-white">
                  Starting camera...
                </span>
              )}
            </div>
          )}
        </div>

        <DialogFooter className="gap-2 sm:justify-end">
          <Button type="button" variant="outline" onClick={onClose} disabled={isUploading}>
            Cancel
          </Button>
          {capturedUrl ? (
            <>
              <Button type="button" variant="outline" onClick={handleRetake} disabled={isUploading}>
                <RotateCcw size={15} /> Retake
              </Button>
              <Button type="button" onClick={() => void handleUsePhoto()} disabled={isUploading}>
                <Check size={15} /> {isUploading ? "Uploading..." : "Use Photo"}
              </Button>
            </>
          ) : (
            <Button
              type="button"
              onClick={handleCapture}
              disabled={Boolean(cameraError) || isStarting}
            >
              <Camera size={15} /> Capture Photo
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
