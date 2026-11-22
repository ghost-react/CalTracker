/**
 * Server-Side Scan Logging & Failure Rate Monitoring (Task 4.5)
 * Structured logging of model latency, tokens, and alert counters without images or PII.
 */

interface ScanLogPayload {
  provider: string;
  model: string;
  promptVersion: string;
  latencyMs: number;
  tokenUsage?: { promptTokens?: number; candidatesTokens?: number; totalTokens?: number };
  confidenceBand: "high" | "medium" | "low";
  itemCount: number;
  isFood: boolean;
  error?: string;
}

// In-memory counter for AI failures and timeouts for alerting
class ScanMetricsCollector {
  private totalScans = 0;
  private failedScans = 0;
  private timeoutScans = 0;

  recordScan(payload: ScanLogPayload) {
    this.totalScans++;
    if (payload.error) {
      this.failedScans++;
      if (payload.error.toLowerCase().includes("timeout")) {
        this.timeoutScans++;
      }
    }

    // Structured server log without user identifiers or image buffers
    console.log(
      JSON.stringify({
        tag: "CALTRACKER_SCAN_TELEMETRY",
        timestamp: new Date().toISOString(),
        provider: payload.provider,
        model: payload.model,
        promptVersion: payload.promptVersion,
        latencyMs: payload.latencyMs,
        tokenUsage: payload.tokenUsage,
        confidenceBand: payload.confidenceBand,
        itemCount: payload.itemCount,
        isFood: payload.isFood,
        hasError: Boolean(payload.error),
      })
    );

    // Alert threshold: if failure rate exceeds 15% across >10 scans
    if (this.totalScans > 10 && this.failedScans / this.totalScans > 0.15) {
      console.warn(
        `[ALERT: HIGH AI SCAN FAILURE RATE] ${this.failedScans}/${this.totalScans} scans failed (${(
          (this.failedScans / this.totalScans) *
          100
        ).toFixed(1)}%). Check vision provider status.`
      );
    }
  }

  getMetrics() {
    return {
      totalScans: this.totalScans,
      failedScans: this.failedScans,
      timeoutScans: this.timeoutScans,
      failureRate: this.totalScans > 0 ? this.failedScans / this.totalScans : 0,
    };
  }
}

export const scanMetrics = new ScanMetricsCollector();
