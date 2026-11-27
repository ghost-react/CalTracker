"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import {
  Camera,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Upload,
  Video,
  X,
} from "lucide-react";
import { GlassPanel } from "@/components/scan/GlassPanel";
import { StickerPhoto } from "@/components/scan/StickerPhoto";
import { InfoColumn } from "@/components/scan/InfoColumn";
import { FoodImageTile } from "@/components/food/FoodImageTile";
import { MacroCards } from "@/components/scan/MacroCards";
import { ItemList } from "@/components/scan/ItemList";
import { PortionEditorSheet } from "@/components/scan/PortionEditorSheet";
import { ScanResponseData, MatchedFoodItem } from "@/lib/ai/types";
import { compressMealPhoto } from "@/lib/image/compress";
import { generateStickerCutout } from "@/lib/image/cutout";

type ScanStep = "idle" | "preview" | "analyzing" | "result" | "error";

export default function ScanPage() {
  const [step, setStep] = useState<ScanStep>("idle");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>("Detecting food...");
  const [scanResult, setScanResult] = useState<ScanResponseData | null>(null);
  const [editingItemIndex, setEditingItemIndex] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [dailyTotals, setDailyTotals] = useState({ kcal: 0 });
  const [goals, setGoals] = useState({ kcal: 2000 });
  const abortControllerRef = useRef<AbortController | null>(null);

  // Abort in-flight scan requests on unmount (back navigation)
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
    };
  }, []);

  // Load today's existing totals and goals for "After this meal" projection
  useEffect(() => {
    const today = new Date().toISOString().split("T")[0];
    Promise.all([
      fetch(`/api/entries?date=${today}`).then((r) => (r.ok ? r.json() : null)),
      fetch("/api/profile").then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([entriesData, profileData]) => {
        if (entriesData?.totals) setDailyTotals(entriesData.totals);
        if (profileData?.goals) setGoals(profileData.goals);
      })
      .catch(console.error);

    // Support typed entry result view when navigated with ?typed=true
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("typed") === "true") {
        const foodName = params.get("food") || "Masala Dosa";
        setScanResult({
          is_food: true,
          confidenceTier: "high",
          primaryName: foodName,
          totalKcal: 387,
          totalGrams: 220,
          macros: {
            protein: 8,
            carbs: 58,
            fat: 14,
          },
          goals: {
            kcal: 2000,
            protein: 140,
            carbs: 200,
            fat: 65,
          },
          items: [
            {
              id: "typed-item-1",
              name: foodName,
              detectedName: foodName,
              confidence: 1.0,
              alternatives: [],
              grams: 220,
              kcal: 387,
              protein: 8,
              carbs: 58,
              fat: 14,
              source: "curated",
              atwaterValid: true,
            },
          ],
          disclaimer: "Nutrition values are estimates and not medical advice.",
          isTypedEntry: true,
        });
        setStep("result");
      }
    }
  }, []);

  // Desktop drag-and-drop state
  const [isDragging, setIsDragging] = useState(false);

  // Desktop webcam capture state
  const [isWebcamActive, setIsWebcamActive] = useState(false);
  const [webcamError, setWebcamError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // 1. Process and set chosen image file
  const processChosenFile = useCallback((file: File) => {
    if (file.size > 10 * 1024 * 1024) {
      setErrorMessage("Photo exceeds 10 MB limit. Please select a smaller photo.");
      setStep("error");
      return;
    }

    setSelectedFile(file);
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
    setStep("preview");
    setErrorMessage(null);
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processChosenFile(file);
  };

  // 2. Desktop Drag and Drop Handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith("image/")) {
      processChosenFile(file);
    }
  };

  // 3. Desktop Clipboard Paste Handler (Ctrl+V)
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) {
            processChosenFile(file);
            break;
          }
        }
      }
    };

    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, [processChosenFile]);

  // 4. Desktop Webcam Controls
  const startWebcam = async () => {
    setWebcamError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1280 } },
        audio: false,
      });
      streamRef.current = stream;
      setIsWebcamActive(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error("Camera access failed:", err);
      setWebcamError("Camera access denied or unavailable. Please upload a photo instead.");
    }
  };

  const stopWebcam = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsWebcamActive(false);
  };

  const captureWebcamFrame = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob((blob) => {
      if (!blob) return;
      const file = new File([blob], `meal-webcam-${Date.now()}.jpg`, { type: "image/jpeg" });
      stopWebcam();
      processChosenFile(file);
    }, "image/jpeg", 0.9);
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  // 5. Retake / Cancel
  const handleRetake = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    stopWebcam();
    setSelectedFile(null);
    setPreviewUrl(null);
    setScanResult(null);
    setStep("idle");
    setErrorMessage(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // 6. Start Analysis: Cutout + Upload & AI run concurrently
  const handleAnalyze = async () => {
    if (!selectedFile) return;

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setStep("analyzing");
    setStatusMessage("Detecting food & portion sizes...");

    try {
      const compressedFile = await compressMealPhoto(selectedFile);
      const cutoutPromise = generateStickerCutout(compressedFile);

      const formData = new FormData();
      formData.append("image", compressedFile);

      const apiPromise = fetch("/api/scan", {
        method: "POST",
        body: formData,
        signal: controller.signal,
      }).then(async (res) => {
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || "Failed to analyze photo");
        }
        return res.json() as Promise<ScanResponseData>;
      });

      setTimeout(() => setStatusMessage("Calculating macros from database..."), 2200);

      const [cutoutResult, apiData] = await Promise.all([cutoutPromise, apiPromise]);

      const mergedData: ScanResponseData = {
        ...apiData,
        stickerUrl: cutoutResult.stickerUrl || apiData.stickerUrl || previewUrl || "",
      };

      setScanResult(mergedData);
      setStep("result");
    } catch (err: unknown) {
      if (err instanceof Error && err.name === "AbortError") {
        console.log("Meal photo analysis aborted by user navigation.");
        return;
      }
      console.error("Scan flow error:", err);
      setErrorMessage(err instanceof Error ? err.message : "Analysis failed");
      setStep("error");
    } finally {
      abortControllerRef.current = null;
    }
  };

  // 7. Update portions after portion editor sheet/modal edit
  const handleSavePortionEdit = (updatedItem: MatchedFoodItem) => {
    if (!scanResult || editingItemIndex === null) return;

    const newItems = [...scanResult.items];
    newItems[editingItemIndex] = updatedItem;

    const newTotalGrams = newItems.reduce((acc, i) => acc + i.grams, 0);
    const newTotalKcal = newItems.reduce((acc, i) => acc + i.kcal, 0);
    const newProtein = Math.round(newItems.reduce((acc, i) => acc + i.protein, 0) * 10) / 10;
    const newCarbs = Math.round(newItems.reduce((acc, i) => acc + i.carbs, 0) * 10) / 10;
    const newFat = Math.round(newItems.reduce((acc, i) => acc + i.fat, 0) * 10) / 10;

    setScanResult({
      ...scanResult,
      items: newItems,
      totalGrams: newTotalGrams,
      totalKcal: newTotalKcal,
      macros: {
        protein: newProtein,
        carbs: newCarbs,
        fat: newFat,
      },
    });
  };

  // 8. Save meal entry to Diary via POST /api/entries
  const handleSaveToLunch = async () => {
    if (!scanResult) return;

    try {
      const res = await fetch("/api/entries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mealType: "lunch",
          source: "ai",
          stickerPath: scanResult.stickerUrl,
          items: scanResult.items.map((item) => ({
            foodId: item.id,
            name: item.name,
            grams: item.grams,
            kcal: item.kcal,
            protein: item.protein,
            carbs: item.carbs,
            fat: item.fat,
            aiConfidence: item.confidence,
            userEdited: item.userEdited || false,
          })),
        }),
      });

      if (res.ok) {
        setSaveSuccess(true);
        setTimeout(() => {
          window.location.href = "/";
        }, 800);
      }
    } catch (err) {
      console.error("Failed to save entry to diary", err);
    }
  };

  return (
    <AppShell
      mealType="Lunch"
      title={step === "result" ? "Scan result" : "Scan"}
    >
      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
        className="hidden"
        id="camera-file-input"
      />

      {/* STEP 1: Idle Screen - Responsive Upload Zone (Phone / Tablet / Desktop) */}
      {step === "idle" && (
        <div className="flex flex-1 flex-col items-center justify-center py-4 sm:py-8">
          {/* Webcam Live Stream View (if active) */}
          {isWebcamActive ? (
            <div className="flex w-full max-w-[500px] flex-col items-center gap-4 rounded-[28px] border border-glass-border bg-card p-4 shadow-xl">
              <div className="relative aspect-video w-full overflow-hidden rounded-[20px] bg-black">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex w-full gap-3">
                <button
                  type="button"
                  onClick={stopWebcam}
                  className="flex h-12 flex-1 items-center justify-center gap-1.5 rounded-full border border-track bg-bg text-sm font-semibold text-ink"
                >
                  <X className="h-4 w-4" /> Cancel
                </button>
                <button
                  type="button"
                  onClick={captureWebcamFrame}
                  className="flex h-12 flex-1 items-center justify-center gap-1.5 rounded-full bg-accent text-sm font-bold text-fixed-dark shadow-sm hover:opacity-90"
                >
                  <Camera className="h-4 w-4" /> Snap Photo
                </button>
              </div>
            </div>
          ) : (
            /* Responsive Dropzone / Action Card */
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`flex w-full max-w-[580px] flex-col items-center justify-center rounded-[28px] border-2 border-dashed p-6 text-center transition-all sm:p-10 ${
                isDragging
                  ? "border-accent bg-accent/10 scale-[1.01]"
                  : "border-track bg-card/60 shadow-xs hover:border-ink/30"
              }`}
            >
              <div className="flex h-16 w-16 items-center justify-center rounded-full border-[2px] border-fixed-dark bg-accent shadow-md sm:h-20 sm:w-20">
                <Camera className="h-8 w-8 text-fixed-dark sm:h-10 sm:w-10" />
              </div>

              <div className="mt-4 max-w-sm">
                <h1 className="text-[20px] font-bold text-ink sm:text-[24px]">
                  Scan Your Meal
                </h1>
                <p className="mt-1.5 text-xs text-muted sm:text-sm">
                  Snap or drag-and-drop a photo of your plate to identify foods, portions, and macros.
                </p>
                <p className="mt-1 hidden text-[11px] text-muted/80 sm:block">
                  Tip: You can also paste an image directly with Ctrl+V
                </p>
              </div>

              {webcamError && (
                <div className="mt-3 flex items-center gap-1.5 text-xs text-red-500">
                  <AlertCircle className="h-4 w-4" />
                  <span>{webcamError}</span>
                </div>
              )}

              {/* Action Buttons */}
              <div className="mt-6 flex w-full max-w-xs flex-col gap-2.5 sm:max-w-sm">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full bg-btn-bg text-sm font-bold text-btn-fg shadow-md transition-opacity hover:opacity-90 active:scale-98 sm:text-base"
                >
                  <Upload className="h-4 w-4" /> Choose or Upload Photo
                </button>

                {/* Webcam option for desktop browsers */}
                <button
                  type="button"
                  onClick={startWebcam}
                  className="hidden min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-track bg-card text-xs font-semibold text-ink transition-colors hover:border-ink sm:flex"
                >
                  <Video className="h-4 w-4 text-muted" /> Use Laptop Camera
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* STEP 2: Photo Preview Screen */}
      {step === "preview" && previewUrl && (
        <div className="mx-auto flex w-full max-w-[500px] flex-1 flex-col gap-5 py-2">
          <div className="relative aspect-square w-full overflow-hidden rounded-[24px] border border-track bg-card shadow-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt="Meal preview"
              className="h-full w-full object-cover"
            />
          </div>

          <div className="flex flex-col gap-3">
            <button
              type="button"
              disabled={step === "analyzing"}
              onClick={handleAnalyze}
              className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-btn-bg text-[15px] font-bold text-btn-fg shadow-md transition-opacity hover:opacity-90 active:scale-98 disabled:opacity-50 disabled:pointer-events-none"
            >
              Analyze Photo
            </button>

            <button
              type="button"
              onClick={handleRetake}
              className="flex min-h-[44px] w-full items-center justify-center rounded-full border border-track bg-card text-[14px] font-medium text-ink transition-colors hover:border-ink"
            >
              Retake / Choose Another
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: Loading / Analyzing Skeleton Screen */}
      {step === "analyzing" && (
        <div className="mx-auto flex w-full max-w-[700px] flex-1 flex-col gap-4 py-4">
          <div className="glass-panel flex animate-pulse items-center gap-4 p-4 sm:p-6">
            <div className="h-[140px] w-[140px] -rotate-6 rounded-[24px] bg-track/60 sm:h-[180px] sm:w-[180px]" />
            <div className="flex flex-1 flex-col gap-2.5">
              <div className="h-4 w-24 rounded-full bg-track/80" />
              <div className="h-6 w-36 rounded-md bg-track/80" />
              <div className="h-8 w-20 rounded-md bg-track/80" />
              <div className="h-3 w-28 rounded-md bg-track/60" />
            </div>
          </div>

          <div className="flex items-center justify-center gap-2 py-4 text-center">
            <RefreshCw className="h-4 w-4 animate-spin text-ink" />
            <span className="text-[14px] font-medium text-ink">{statusMessage}</span>
          </div>

          <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-20 animate-pulse rounded-macro bg-card p-3 shadow-xs" />
            ))}
          </div>
        </div>
      )}

      {/* STEP 4: Responsive Result Screen (2-Column Desktop Grid) */}
      {step === "result" && scanResult && (
        <div className="flex flex-col gap-6">
          {/* Low Confidence / Non-Food Banner */}
          {(!scanResult.is_food || scanResult.confidenceTier === "low") && (
            <div className="flex items-center justify-between rounded-item border border-amber/30 bg-amber/15 p-3.5 text-ink">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5 flex-none text-amber" />
                <span className="text-[13px] font-medium">
                  We couldn&apos;t reliably identify all foods on this plate.
                </span>
              </div>
              <Link
                href="/manual-entry"
                className="rounded-full bg-btn-bg px-3 py-1 text-[12px] font-bold text-btn-fg"
              >
                Enter manually
              </Link>
            </div>
          )}

          {/* Responsive Layout: Single column on phone/tablet; 2-Column Grid (5fr / 7fr, 24px gap) on Desktop */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-6 lg:items-start">
            {/* Left Column (5/12, 16px gap, sticky while right column scrolls) */}
            <div className="flex flex-col gap-4 lg:col-span-5 lg:sticky lg:top-8 lg:self-start">
              {/* Frosted Glass Panel: Cutout Sticker (190px, rotated -6deg) strictly on the LEFT, Info on the RIGHT */}
              <GlassPanel>
                {scanResult.isTypedEntry ? (
                  <FoodImageTile
                    foodName={scanResult.primaryName}
                    initialImageUrl={scanResult.stickerUrl || scanResult.illustrationUrl}
                    showActions={true}
                    onUseOwnPhoto={() => fileInputRef.current?.click()}
                    onRemoveImage={() =>
                      setScanResult((prev) =>
                        prev ? { ...prev, stickerUrl: "", illustrationUrl: "" } : null
                      )
                    }
                  />
                ) : (
                  <StickerPhoto
                    src={scanResult.stickerUrl || previewUrl || ""}
                    alt={`Cutout sticker of ${scanResult.primaryName}`}
                    isCutout={true}
                  />
                )}

                <InfoColumn
                  confidence={
                    scanResult.items[0]?.confidence ||
                    (scanResult.confidenceTier === "high" ? 0.92 : 0.65)
                  }
                  foodName={scanResult.primaryName}
                  totalKcal={scanResult.totalKcal}
                  totalGrams={scanResult.totalGrams}
                  itemCount={scanResult.items.length}
                  isTypedEntry={scanResult.isTypedEntry}
                />
              </GlassPanel>

              {/* "After this meal" card below the panel: card background, 24px radius, 16px padding, 8px gap */}
              <div className="rounded-[24px] bg-card p-4 shadow-xs border border-track/60 flex flex-col gap-2">
                <span className="text-[13px] font-normal text-muted">After this meal</span>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-[20px] font-bold text-ink">
                    {(dailyTotals.kcal + scanResult.totalKcal).toLocaleString()}
                  </span>
                  <span className="text-[14px] font-medium text-muted">
                    / {goals.kcal.toLocaleString()} kcal
                  </span>
                </div>
                {/* 6px progress bar (track background, ink fill) */}
                <div className="h-[6px] w-full rounded-full bg-track overflow-hidden">
                  <div
                    className="h-full rounded-full bg-ink transition-all duration-300"
                    style={{
                      width: `${Math.min(
                        Math.round(((dailyTotals.kcal + scanResult.totalKcal) / (goals.kcal || 2000)) * 100),
                        100
                      )}%`,
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Right Column (7/12, 16px gap) */}
            <div className="flex flex-col gap-4 lg:col-span-7">
              {/* Three Macro Cards in a row (12px gap) */}
              <MacroCards
                protein={scanResult.macros.protein}
                carbs={scanResult.macros.carbs}
                fat={scanResult.macros.fat}
                goals={scanResult.goals}
              />

              {/* Item List Card: 24px radius, padding 6px 20px, 14px py */}
              <ItemList
                items={scanResult.items}
                onEditItem={(index) => setEditingItemIndex(index)}
              />

              {/* Actions row: primary "Save to {meal}" button (min-h 54px, min-w 260px, 16px bold) and underlined text link */}
              <div className="flex flex-col sm:flex-row items-center gap-5 pt-1">
                <button
                  type="button"
                  onClick={handleSaveToLunch}
                  className="flex min-h-[54px] min-w-[260px] items-center justify-center gap-2 rounded-full bg-btn-bg px-6 text-[16px] font-bold text-btn-fg shadow-sm transition-opacity hover:opacity-90 active:scale-98"
                >
                  {saveSuccess ? (
                    <>
                      <CheckCircle2 className="h-5 w-5 text-accent" /> Saved to Lunch!
                    </>
                  ) : (
                    "Save to Lunch"
                  )}
                </button>

                <Link
                  href="/manual-entry"
                  className="flex min-h-[44px] items-center text-[14px] font-normal text-ink underline hover:opacity-80 transition-opacity"
                >
                  Not right? Enter manually
                </Link>
              </div>

              {/* Disclaimer */}
              <p className="text-center text-[11px] text-muted sm:text-left pt-1">
                {scanResult.disclaimer}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* STEP 5: Error Screen */}
      {step === "error" && (
        <div className="mx-auto flex max-w-sm flex-1 flex-col items-center justify-center gap-4 py-8 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-red-100 text-red-600">
            <AlertCircle className="h-7 w-7" />
          </div>
          <h2 className="text-[18px] font-bold text-ink">Analysis Unavailable</h2>
          <p className="text-[14px] text-muted">
            {errorMessage || "We encountered an issue analyzing your photo."}
          </p>

          <div className="mt-4 flex w-full flex-col gap-2">
            <button
              type="button"
              onClick={handleRetake}
              className="flex min-h-[48px] w-full items-center justify-center rounded-full bg-btn-bg text-[14px] font-bold text-btn-fg"
            >
              Try Again
            </button>
            <Link
              href="/manual-entry"
              className="flex min-h-[44px] w-full items-center justify-center text-[14px] text-ink underline"
            >
              Enter food manually
            </Link>
          </div>
        </div>
      )}

      {/* Portion Editor Modal (Bottom Sheet on Phone; Centered Dialog on Desktop) */}
      <PortionEditorSheet
        isOpen={editingItemIndex !== null}
        item={editingItemIndex !== null && scanResult ? scanResult.items[editingItemIndex] : null}
        onClose={() => setEditingItemIndex(null)}
        onSave={handleSavePortionEdit}
      />
    </AppShell>
  );
}
