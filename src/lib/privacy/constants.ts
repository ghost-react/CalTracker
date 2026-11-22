/**
 * CalTracker Privacy & Data Retention Configuration Constants
 * (Reviewed for user data rights compliance)
 */

/**
 * Default setting for whether original captured photos are kept after analysis.
 * False = keep only the sticker cutout and 400px thumbnail, delete original photo upon save.
 */
export const DEFAULT_KEEP_ORIGINAL_PHOTOS = false;

/**
 * Maximum retention lifetime for orphaned/unsaved photo uploads before garbage collection.
 */
export const UNSAVED_UPLOAD_RETENTION_HOURS = 24;
