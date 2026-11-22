"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { Camera, RefreshCw, AlertCircle, CheckCircle2 } from "lucide-react";
import { GlassPanel } from "@/components/scan/GlassPanel";
import { StickerPhoto } from "@/components/scan/StickerPhoto";
import { InfoColumn } from "@/components/scan/InfoColumn";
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

  const fileInputRef = useRef<HTMLInputElement>(null);

  // 1. File Selection Handler
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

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
  };

  // 2. Retake / Cancel
  const handleRetake = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl(null);
    setScanResult(null);
    setStep("idle");
    setErrorMessage(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // 3. Start Analysis: Cutout + Upload & AI run in parallel!
  const handleAnalyze = async () => {
    if (!selectedFile) return;

    setStep("analyzing");
    setStatusMessage("Detecting food & portion sizes...");

    try {
      // Step A: Client-side compression
      const compressedFile = await compressMealPhoto(selectedFile);

      // Step B: Parallel execution: Cutout generation runs concurrently with the AI backend call
      const cutoutPromise = generateStickerCutout(compressedFile);

      // Backend API Call
      const formData = new FormData();
      formData.append("image", compressedFile);

      const apiPromise = fetch("/api/scan", {
        method: "POST",
        body: formData,
      }).then(async (res) => {
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || "Failed to analyze photo");
        }
        return res.json() as Promise<ScanResponseData>;
      });

      // Update status message dynamically
      setTimeout(() => setStatusMessage("Calculating macros from database..."), 2200);

      const [cutoutResult, apiData] = await Promise.all([cutoutPromise, apiPromise]);

      // Combine sticker cutout with API response
      const mergedData: ScanResponseData = {
        ...apiData,
        stickerUrl: cutoutResult.stickerUrl || apiData.stickerUrl || previewUrl || "",
      };

      setScanResult(mergedData);
      setStep("result");
    } catch (err: unknown) {
      console.error("Scan flow error:", err);
      setErrorMessage(err instanceof Error ? err.message : "Analysis failed");
      setStep("error");
    }
  };

  // 4. Update portions after bottom sheet edit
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

  // 5. Save meal entry to Diary via POST /api/entries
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
    <AppShell mealType="Lunch">
      {/* Hidden file input supporting native mobile camera capture */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
        className="hidden"
        id="camera-file-input"
      />

      {/* STEP 1: Idle Screen - Trigger Camera or Gallery */}
      {step === "idle" && (
        <div className="flex flex-1 flex-col items-center justify-center gap-6 py-8 text-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-accent border-[2px] border-fixed-dark shadow-md">
            <Camera className="h-10 w-10 text-fixed-dark" />
          </div>

          <div className="max-w-xs">
            <h1 className="text-[22px] font-bold text-ink">Scan Your Meal</h1>
            <p className="mt-2 text-[14px] text-muted">
              Snap or upload a photo of your plate to identify foods, estimate portions, and track macros.
            </p>
          </div>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-pill bg-btn-bg text-[16px] font-bold text-btn-fg shadow-md transition-opacity hover:opacity-90 active:scale-98"
          >
            <Camera className="h-5 w-5" /> Take or Upload Photo
          </button>
        </div>
      )}

      {/* STEP 2: Photo Preview Screen */}
      {step === "preview" && previewUrl && (
        <div className="flex flex-1 flex-col gap-5 py-2">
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
              onClick={handleAnalyze}
              className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-pill bg-btn-bg text-[16px] font-bold text-btn-fg shadow-md transition-opacity hover:opacity-90 active:scale-98"
            >
              Analyze Photo
            </button>

            <button
              type="button"
              onClick={handleRetake}
              className="flex min-h-[44px] w-full items-center justify-center rounded-pill border border-track bg-card text-[14px] font-medium text-ink transition-colors hover:border-ink"
            >
              Retake Photo
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: Loading / Analyzing Skeleton Screen */}
      {step === "analyzing" && (
        <div className="flex flex-1 flex-col gap-4 py-2">
          {/* Skeleton Glass Panel */}
          <div className="glass-panel flex animate-pulse items-center gap-4 p-4">
            <div className="h-[140px] w-[140px] rounded-[24px] bg-track/60 -rotate-6" />
            <div className="flex flex-1 flex-col gap-2.5">
              <div className="h-4 w-24 rounded-full bg-track/80" />
              <div className="h-6 w-36 rounded-md bg-track/80" />
              <div className="h-8 w-20 rounded-md bg-track/80" />
              <div className="h-3 w-28 rounded-md bg-track/60" />
            </div>
          </div>

          {/* Status text */}
          <div className="flex items-center justify-center gap-2 py-4 text-center">
            <RefreshCw className="h-4 w-4 animate-spin text-ink" />
            <span className="text-[14px] font-medium text-ink">{statusMessage}</span>
          </div>

          {/* Skeleton Macro Cards */}
          <div className="grid grid-cols-3 gap-[10px]">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-20 rounded-macro bg-card p-3 shadow-xs animate-pulse" />
            ))}
          </div>
        </div>
      )}

      {/* STEP 4: Scan Result Screen (Exact Design Spec) */}
      {step === "result" && scanResult && (
        <div className="flex flex-col gap-4">
          {/* Low Confidence or Non-Food Alert Banner */}
          {(!scanResult.is_food || scanResult.confidenceTier === "low") && (
            <div className="flex items-center justify-between rounded-item bg-amber/15 border border-amber/30 p-3 text-ink">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-amber flex-none" />
                <span className="text-[13px] font-medium">
                  We couldn&apos;t reliably identify this food.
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

          {/* 1. Frosted Glass Panel with Tilted Sticker */}
          <GlassPanel>
            <StickerPhoto
              src={scanResult.stickerUrl || previewUrl || ""}
              alt={`Sticker of ${scanResult.primaryName}`}
              isCutout={true}
            />

            <InfoColumn
              confidence={
                scanResult.items[0]?.confidence ||
                (scanResult.confidenceTier === "high" ? 0.92 : 0.65)
              }
              foodName={scanResult.primaryName}
              totalKcal={scanResult.totalKcal}
              totalGrams={scanResult.totalGrams}
              itemCount={scanResult.items.length}
            />
          </GlassPanel>

          {/* 2. Macro Cards */}
          <MacroCards
            protein={scanResult.macros.protein}
            carbs={scanResult.macros.carbs}
            fat={scanResult.macros.fat}
            goals={scanResult.goals}
          />

          {/* 3. Item List with Edit Buttons */}
          <ItemList
            items={scanResult.items}
            onEditItem={(index) => setEditingItemIndex(index)}
          />

          {/* 4. Action Buttons */}
          <div className="flex flex-col gap-1 pt-1">
            <button
              type="button"
              onClick={handleSaveToLunch}
              className="flex min-h-[54px] w-full items-center justify-center gap-1.5 rounded-pill bg-btn-bg text-[16px] font-bold text-btn-fg shadow-sm transition-opacity hover:opacity-90 active:scale-98"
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
              className="flex min-h-[44px] w-full items-center justify-center text-[14px] font-normal text-ink underline"
            >
              Not right? Enter manually
            </Link>
          </div>

          {/* Disclaimer */}
          <p className="text-center text-[11px] text-muted">
            {scanResult.disclaimer}
          </p>
        </div>
      )}

      {/* STEP 5: Error Screen */}
      {step === "error" && (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 py-8 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-red-100 text-red-600">
            <AlertCircle className="h-7 w-7" />
          </div>
          <h2 className="text-[18px] font-bold text-ink">Analysis Unavailable</h2>
          <p className="max-w-xs text-[14px] text-muted">
            {errorMessage || "We encountered an issue analyzing your photo."}
          </p>

          <div className="mt-4 flex flex-col gap-2 w-full max-w-xs">
            <button
              type="button"
              onClick={handleRetake}
              className="flex min-h-[48px] w-full items-center justify-center rounded-pill bg-btn-bg text-[14px] font-bold text-btn-fg"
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

      {/* Portion Editor Bottom Sheet */}
      <PortionEditorSheet
        isOpen={editingItemIndex !== null}
        item={editingItemIndex !== null && scanResult ? scanResult.items[editingItemIndex] : null}
        onClose={() => setEditingItemIndex(null)}
        onSave={handleSavePortionEdit}
      />
    </AppShell>
  );
}
