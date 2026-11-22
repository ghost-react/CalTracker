import { z } from "zod";

export const DetectedItemSchema = z.object({
  name: z.string().min(1),
  cuisine_hint: z.string().optional(),
  estimated_grams: z.number().positive(),
  confidence: z.number().min(0).max(1),
  alternatives: z.array(z.string()).default([]),
});

export type DetectedItem = z.infer<typeof DetectedItemSchema>;

export const RecognitionResultSchema = z.object({
  is_food: z.boolean(),
  items: z.array(DetectedItemSchema).default([]),
  notes: z.string().optional(),
});

export type RecognitionResult = z.infer<typeof RecognitionResultSchema>;

export interface MatchedFoodItem {
  id?: string;
  name: string;
  detectedName: string;
  cuisine_hint?: string;
  confidence: number;
  alternatives: string[];
  grams: number;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  default_serving_g?: number;
  serving_label?: string;
  source: string;
  atwaterValid: boolean;
  userEdited?: boolean;
}

export interface ScanResponseData {
  is_food: boolean;
  confidenceTier: "high" | "medium" | "low";
  primaryName: string;
  totalKcal: number;
  totalGrams: number;
  macros: {
    protein: number;
    carbs: number;
    fat: number;
  };
  goals: {
    kcal: number;
    protein: number;
    carbs: number;
    fat: number;
  };
  items: MatchedFoodItem[];
  photoUrl?: string;
  stickerUrl?: string;
  notes?: string;
  disclaimer: string;
  isTypedEntry?: boolean;
  illustrationUrl?: string;
}
