export interface FeedbackRecord {
  id: string;
  user_id: string | null;
  activity: string;
  rating: number;
  comment: string;
  screenshot_path: string | null;
  created_at: string;
}

// In-memory feedback store for tests and offline development
export const inMemoryFeedback = new Map<string, FeedbackRecord>();
