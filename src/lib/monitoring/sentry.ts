/**
 * Sentry Error Monitoring & PII Scrubbing Utility
 * (Tasks 4.5: Monitoring and Observability)
 */

interface ErrorContext {
  [key: string]: unknown;
}

/**
 * Scrubs sensitive PII, email addresses, and base64 image data from error objects
 */
export function scrubPiiData(data: Record<string, unknown>): Record<string, unknown> {
  const sanitized: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(data)) {
    if (typeof value === "string") {
      // 1. Scrub base64 image data
      if (value.startsWith("data:image/") || value.length > 500) {
        sanitized[key] = "[STRIPPED_LARGE_DATA_OR_IMAGE]";
        continue;
      }
      // 2. Scrub email addresses
      const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
      sanitized[key] = value.replace(emailRegex, "[SCRUBBED_EMAIL]");
    } else if (value && typeof value === "object" && !Array.isArray(value)) {
      sanitized[key] = scrubPiiData(value as Record<string, unknown>);
    } else {
      sanitized[key] = value;
    }
  }

  return sanitized;
}

/**
 * Capture error safely without leaking sensitive media or personal information
 */
export function captureAppError(error: unknown, context: ErrorContext = {}) {
  const sanitizedContext = scrubPiiData(context);

  if (process.env.SENTRY_DSN) {
    // In production Sentry runtime:
    // Sentry.captureException(error, { extra: sanitizedContext });
  }

  console.error("[Sentry Scrubbed Error]:", error instanceof Error ? error.message : error, sanitizedContext);
}
