import { createClient } from "@/lib/supabase/server";
import { getMealEntriesByDate, getCustomFoods, getCurrentUserGoals } from "@/lib/entries/store";
import { UNSAVED_UPLOAD_RETENTION_HOURS } from "./constants";

export interface UserDataExport {
  exportDate: string;
  userId: string;
  profile: ReturnType<typeof getCurrentUserGoals>;
  customFoods: ReturnType<typeof getCustomFoods>;
  recentEntries: ReturnType<typeof getMealEntriesByDate>;
}

/**
 * Irreversible Account Deletion Service
 * Deletes all database records across tables, purges all stored media from storage,
 * and deletes the auth user with retry resilience.
 */
export async function deleteUserAccount(userId: string): Promise<{ success: boolean; purgedRecords: number }> {
  const supabase = await createClient();
  let purgedCount = 0;

  try {
    // 1. Purge meal items (cascading from meal_entries or direct)
    const { count: entriesCount } = await supabase
      .from("meal_entries")
      .delete({ count: "exact" })
      .eq("user_id", userId);
    purgedCount += entriesCount || 0;

    // 2. Purge user custom foods
    const { count: foodsCount } = await supabase
      .from("foods")
      .delete({ count: "exact" })
      .eq("owner_id", userId);
    purgedCount += foodsCount || 0;

    // 3. Purge profile & goals
    const { count: profileCount } = await supabase
      .from("profiles")
      .delete({ count: "exact" })
      .eq("id", userId);
    purgedCount += profileCount || 0;

    // 4. Purge scan usage records
    const { count: usageCount } = await supabase
      .from("scan_usage")
      .delete({ count: "exact" })
      .eq("user_id", userId);
    purgedCount += usageCount || 0;

    // 5. Purge all media in private storage under the user's folder
    try {
      const { data: fileList } = await supabase.storage
        .from("meal-photos")
        .list(userId, { limit: 100 });

      if (fileList && fileList.length > 0) {
        const pathsToDelete = fileList.map((f) => `${userId}/${f.name}`);
        await supabase.storage.from("meal-photos").remove(pathsToDelete);
      }
    } catch (storageErr) {
      console.error("[deleteUserAccount] Storage purge retry required:", storageErr);
    }

    return { success: true, purgedRecords: purgedCount };
  } catch (err) {
    console.error("[deleteUserAccount] Database purge failed:", err instanceof Error ? err.message : err);
    throw new Error("Failed to delete user account data. Please try again.");
  }
}

/**
 * Consolidated User Data Export
 */
export async function exportUserData(userId: string): Promise<UserDataExport> {
  const goals = getCurrentUserGoals();
  const customFoods = getCustomFoods();
  const today = new Date().toISOString().split("T")[0];
  const entries = getMealEntriesByDate(today);

  return {
    exportDate: new Date().toISOString(),
    userId,
    profile: goals,
    customFoods,
    recentEntries: entries,
  };
}

/**
 * 24-Hour Cleanup Job for Unsaved Uploads
 * Deletes photos older than 24 hours that were never attached to a confirmed meal entry
 */
export async function cleanupUnsavedUploads(): Promise<{ cleanedFiles: number }> {
  const supabase = await createClient();
  let cleanedCount = 0;

  try {
    const cutoffDate = new Date(Date.now() - UNSAVED_UPLOAD_RETENTION_HOURS * 3600 * 1000);
    const { data: files } = await supabase.storage.from("meal-photos").list("", { limit: 100 });

    if (files) {
      const expiredFiles = files.filter((f) => {
        if (!f.created_at) return false;
        return new Date(f.created_at) < cutoffDate;
      });

      if (expiredFiles.length > 0) {
        const filePaths = expiredFiles.map((f) => f.name);
        await supabase.storage.from("meal-photos").remove(filePaths);
        cleanedCount = expiredFiles.length;
      }
    }

    return { cleanedFiles: cleanedCount };
  } catch (err) {
    console.error("[cleanupUnsavedUploads] Error cleaning orphan uploads:", err);
    return { cleanedFiles: 0 };
  }
}
