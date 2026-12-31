import "server-only";

import { NextResponse } from "next/server";
import * as Sentry from "@sentry/nextjs";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

import { env } from "@/lib/env";
import type { Locale } from "@/lib/i18n/config";

export type RateLimitTier =
  | "ai_chat"
  | "seo_diagnose"
  | "rag_qa"
  | "knowledge_write"
  | "ip_burst";

interface TierConfig {
  requests: number;
  window: `${number} s` | `${number} m`;
  prefix: string;
}

const TIER_CONFIGS: Record<RateLimitTier, TierConfig> = {
  ai_chat: {
    requests: 10,
    window: "60 s",
    prefix: "shoppulse:rl:chat",
  },
  seo_diagnose: {
    requests: 5,
    window: "60 s",
    prefix: "shoppulse:rl:seo",
  },
  rag_qa: {
    requests: 10,
    window: "60 s",
    prefix: "shoppulse:rl:rag",
  },
  knowledge_write: {
    requests: 10,
    window: "60 s",
    prefix: "shoppulse:rl:kb",
  },
  ip_burst: {
    requests: 30,
    window: "60 s",
    prefix: "shoppulse:rl:ip",
  },
};

export interface RateLimitCheckResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
  retryAfterSeconds: number;
  bypassed?: boolean;
}

let cachedRedis: Redis | null = null;
const cachedLimiters = new Map<RateLimitTier, Ratelimit>();

export function isRateLimitConfigured(): boolean {
  return Boolean(env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN);
}

function getRedisClient(): Redis | null {
  if (!isRateLimitConfigured()) {
    return null;
  }

  if (!cachedRedis) {
    cachedRedis = new Redis({
      url: env.UPSTASH_REDIS_REST_URL!,
      token: env.UPSTASH_REDIS_REST_TOKEN!,
    });
  }

  return cachedRedis;
}

function getLimiter(tier: RateLimitTier): Ratelimit | null {
  const redis = getRedisClient();
  if (!redis) {
    return null;
  }

  const existing = cachedLimiters.get(tier);
  if (existing) {
    return existing;
  }

  const config = TIER_CONFIGS[tier];
  const limiter = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(config.requests, config.window),
    prefix: config.prefix,
    analytics: false,
    ephemeralCache: new Map<string, number>(),
  });

  cachedLimiters.set(tier, limiter);
  return limiter;
}

export function getClientIp(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const firstIp = forwardedFor.split(",")[0]?.trim();
    if (firstIp) {
      return firstIp;
    }
  }

  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) {
    return realIp;
  }

  return "127.0.0.1";
}

export async function checkRateLimit(params: {
  tier: RateLimitTier;
  identifier: string;
}): Promise<RateLimitCheckResult> {
  const config = TIER_CONFIGS[params.tier];
  const limiter = getLimiter(params.tier);

  if (!limiter) {
    return {
      allowed: true,
      limit: config.requests,
      remaining: config.requests,
      resetAt: Date.now() + 60_000,
      retryAfterSeconds: 0,
      bypassed: true,
    };
  }

  try {
    const outcome = await limiter.limit(params.identifier);
    const retryAfterSeconds = outcome.success
      ? 0
      : Math.max(1, Math.ceil((outcome.reset - Date.now()) / 1000));

    return {
      allowed: outcome.success,
      limit: outcome.limit,
      remaining: outcome.remaining,
      resetAt: outcome.reset,
      retryAfterSeconds,
    };
  } catch (error: unknown) {
    // Fail-open: never take down core business routes if Redis experiences transient network errors.
    console.error(`[ratelimit] Redis check failed for tier=${params.tier}:`, error);
    Sentry.captureException(error, {
      tags: { subsystem: "ratelimit", tier: params.tier },
    });

    return {
      allowed: true,
      limit: config.requests,
      remaining: config.requests,
      resetAt: Date.now() + 60_000,
      retryAfterSeconds: 0,
      bypassed: true,
    };
  }
}

export function buildRateLimitHeaders(
  result: RateLimitCheckResult,
): Record<string, string> {
  const headers: Record<string, string> = {
    "X-RateLimit-Limit": String(result.limit),
    "X-RateLimit-Remaining": String(result.remaining),
    "X-RateLimit-Reset": String(Math.ceil(result.resetAt / 1000)),
  };

  if (!result.allowed) {
    headers["Retry-After"] = String(result.retryAfterSeconds);
  }

  return headers;
}

export function createRateLimitErrorResponse(
  result: RateLimitCheckResult,
  locale: Locale = "en",
): NextResponse {
  const message =
    locale === "zh"
      ? `请求过于频繁，请在 ${result.retryAfterSeconds} 秒后再试。`
      : `Rate limit exceeded. Please wait ${result.retryAfterSeconds} seconds and try again.`;

  return NextResponse.json(
    {
      error: message,
      code: "RATE_LIMITED",
      retryAfterSeconds: result.retryAfterSeconds,
    },
    {
      status: 429,
      headers: buildRateLimitHeaders(result),
    },
  );
}
