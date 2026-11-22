import { z } from "zod";

export const FoodSourceSchema = z.enum(["usda", "off", "ifct", "curated", "user"]);
export type FoodSource = z.infer<typeof FoodSourceSchema>;

export const FoodItemSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().min(1),
  source: FoodSourceSchema,
  owner_id: z.string().uuid().nullable().optional(),
  kcal_100g: z.number().nonnegative(),
  protein_100g: z.number().nonnegative(),
  carbs_100g: z.number().nonnegative(),
  fat_100g: z.number().nonnegative(),
  default_serving_g: z.number().positive().optional().default(100),
  serving_label: z.string().optional().default("100g"),
  similarity: z.number().min(0).max(1).optional(),
});

export type FoodItem = z.infer<typeof FoodItemSchema>;

export const SearchQuerySchema = z.object({
  q: z.string().min(1, "Search query must not be empty").max(100),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export type SearchQuery = z.infer<typeof SearchQuerySchema>;
