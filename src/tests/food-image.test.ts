import { describe, it, expect, beforeEach, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "../app/api/food-image/route";
import { inMemoryFoodImages } from "../lib/jobs/food-image-job";
import { CURRENT_IMAGE_PROMPT_VERSION } from "../lib/ai/image-prompts";

describe("Food Image API & Status Routing (Task A.4 & A.7)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    inMemoryFoodImages.clear();
    delete process.env.IMAGE_GEN_ENABLED;
    delete process.env.IMAGE_GEN_DAILY_LIMIT;
    process.env.USE_MOCK_IMAGE_GEN = "true";
  });

  it("should return ready image immediately on cache hit without consuming quota", async () => {
    const foodKey = "masala_dosa";
    const jobKey = `${foodKey}:${CURRENT_IMAGE_PROMPT_VERSION}`;
    inMemoryFoodImages.set(jobKey, {
      id: "img-1",
      food_key: foodKey,
      food_id: null,
      prompt_version: CURRENT_IMAGE_PROMPT_VERSION,
      model: "gemini-3.1-flash-image",
      image_path: "reference/masala_dosa_v1.webp",
      image_url: "https://cdn.caltracker.app/reference/masala_dosa_v1.webp",
      status: "ready",
      attempts: 1,
      created_at: new Date().toISOString(),
    });

    const req = new NextRequest("http://localhost:3000/api/food-image?food=Masala%20Dosa");
    const res = await GET(req);
    expect(res.status).toBe(200);

    const data = await res.json();
    expect(data.status).toBe("ready");
    expect(data.placeholder).toBe(false);
    expect(data.imageUrl).toBe("https://cdn.caltracker.app/reference/masala_dosa_v1.webp");
  });

  it("should return pending and placeholder:true on first request for uncached food", async () => {
    const req = new NextRequest("http://localhost:3000/api/food-image?food=Palak%20Paneer");
    const res = await GET(req);
    expect(res.status).toBe(200);

    const data = await res.json();
    expect(data.status).toBe("pending");
    expect(data.placeholder).toBe(true);
  });

  it("should return pending when food is already in progress", async () => {
    const foodKey = "idli_sambar";
    const jobKey = `${foodKey}:${CURRENT_IMAGE_PROMPT_VERSION}`;
    inMemoryFoodImages.set(jobKey, {
      id: "img-2",
      food_key: foodKey,
      food_id: null,
      prompt_version: CURRENT_IMAGE_PROMPT_VERSION,
      model: "gemini-3.1-flash-image",
      image_path: null,
      status: "pending",
      attempts: 0,
      created_at: new Date().toISOString(),
    });

    const req = new NextRequest("http://localhost:3000/api/food-image?food=Idli%20Sambar");
    const res = await GET(req);
    const data = await res.json();

    expect(data.status).toBe("pending");
    expect(data.placeholder).toBe(true);
  });

  it("should return blocked and never retry if policy blocked the query", async () => {
    const foodKey = "blocked_query";
    const jobKey = `${foodKey}:${CURRENT_IMAGE_PROMPT_VERSION}`;
    inMemoryFoodImages.set(jobKey, {
      id: "img-3",
      food_key: foodKey,
      food_id: null,
      prompt_version: CURRENT_IMAGE_PROMPT_VERSION,
      model: "gemini-3.1-flash-image",
      image_path: null,
      status: "blocked",
      attempts: 1,
      created_at: new Date().toISOString(),
    });

    const req = new NextRequest("http://localhost:3000/api/food-image?food=blocked%20query");
    const res = await GET(req);
    const data = await res.json();

    expect(data.status).toBe("blocked");
    expect(data.placeholder).toBe(true);
  });

  it("should respect the global kill switch IMAGE_GEN_ENABLED=false", async () => {
    process.env.IMAGE_GEN_ENABLED = "false";

    const req = new NextRequest("http://localhost:3000/api/food-image?food=Dal%20Tadka");
    const res = await GET(req);
    const data = await res.json();

    expect(data.status).toBe("disabled");
    expect(data.placeholder).toBe(true);
  });

  it("should respect per-user daily limit and return placeholder without blocking", async () => {
    process.env.IMAGE_GEN_DAILY_LIMIT = "2";

    // 1st new food
    const req1 = new NextRequest("http://localhost:3000/api/food-image?food=FoodA", {
      headers: { "x-forwarded-for": "192.168.1.100" },
    });
    await GET(req1);

    // 2nd new food
    const req2 = new NextRequest("http://localhost:3000/api/food-image?food=FoodB", {
      headers: { "x-forwarded-for": "192.168.1.100" },
    });
    await GET(req2);

    // 3rd new food (exceeds limit of 2)
    const req3 = new NextRequest("http://localhost:3000/api/food-image?food=FoodC", {
      headers: { "x-forwarded-for": "192.168.1.100" },
    });
    const res3 = await GET(req3);
    const data3 = await res3.json();

    expect(data3.status).toBe("limit_reached");
    expect(data3.placeholder).toBe(true);
  });
});
