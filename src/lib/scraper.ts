import "server-only";

import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import * as cheerio from "cheerio";

const MAX_REDIRECT_HOPS = 3;
const FETCH_TIMEOUT_MS = 10_000;
const MAX_HTML_BYTES = 1_500_000;
const MAX_BODY_CHARS = 4_000;
const MAX_JSON_LD_CHARS = 1_500;
const MIN_DIRECT_BODY_CHARS = 180;

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "metadata.google.internal",
  "metadata",
]);

export interface ScrapedProductPage {
  url: string;
  finalUrl: string;
  title: string;
  metaDescription: string;
  ogTitle: string;
  ogDescription: string;
  canonicalUrl: string;
  h1Headings: string[];
  h2Headings: string[];
  imageCount: number;
  imagesMissingAlt: number;
  hasProductSchema: boolean;
  structuredDataSnippet: string;
  bodyText: string;
  scrapeMethod: "cheerio" | "jina";
}

export class ScraperError extends Error {
  public readonly statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.name = "ScraperError";
    this.statusCode = statusCode;
  }
}

function isPrivateIpv4(ip: string): boolean {
  const parts = ip.split(".").map((segment) => Number.parseInt(segment, 10));
  if (parts.length !== 4 || parts.some((num) => Number.isNaN(num))) {
    return true;
  }

  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) {
    return true;
  }
  if (a === 100 && b >= 64 && b <= 127) {
    return true;
  }
  if (a === 169 && b === 254) {
    return true;
  }
  if (a === 172 && b >= 16 && b <= 31) {
    return true;
  }
  if (a === 192 && b === 168) {
    return true;
  }
  if (a >= 224) {
    return true;
  }

  return false;
}

function isPrivateIpv6(ip: string): boolean {
  const normalized = ip.toLowerCase();
  if (normalized === "::" || normalized === "::1") {
    return true;
  }

  if (normalized.startsWith("::ffff:")) {
    const mappedIpv4 = normalized.slice(7);
    if (isIP(mappedIpv4) === 4) {
      return isPrivateIpv4(mappedIpv4);
    }
  }

  if (
    normalized.startsWith("fc") ||
    normalized.startsWith("fd") ||
    normalized.startsWith("fe8") ||
    normalized.startsWith("fe9") ||
    normalized.startsWith("fea") ||
    normalized.startsWith("feb") ||
    normalized.startsWith("ff")
  ) {
    return true;
  }

  return false;
}

function isBlockedIp(address: string): boolean {
  const family = isIP(address);
  if (family === 4) {
    return isPrivateIpv4(address);
  }
  if (family === 6) {
    return isPrivateIpv6(address);
  }
  return true;
}

export async function assertSafePublicUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new ScraperError("Invalid product URL format.", 400);
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new ScraperError("Only HTTP and HTTPS URLs are supported.", 400);
  }

  if (parsed.username || parsed.password) {
    throw new ScraperError("URLs containing credentials are not allowed.", 400);
  }

  const hostname = parsed.hostname.toLowerCase().replace(/\.$/, "");
  if (
    !hostname ||
    BLOCKED_HOSTNAMES.has(hostname) ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal")
  ) {
    throw new ScraperError(
      "Local or private network URLs cannot be scanned.",
      400,
    );
  }

  if (isIP(hostname) !== 0) {
    if (isBlockedIp(hostname)) {
      throw new ScraperError(
        "Private or reserved IP addresses cannot be scanned.",
        400,
      );
    }
    return parsed;
  }

  let resolvedAddresses: Array<{ address: string }>;
  try {
    resolvedAddresses = await lookup(hostname, { all: true });
  } catch {
    throw new ScraperError(
      "Could not resolve the target domain. Check that the URL is publicly reachable.",
      422,
    );
  }

  if (resolvedAddresses.length === 0) {
    throw new ScraperError("Target domain did not resolve to any IP.", 422);
  }

  for (const record of resolvedAddresses) {
    if (isBlockedIp(record.address)) {
      throw new ScraperError(
        "Target URL resolves to a private or restricted IP address.",
        400,
      );
    }
  }

  return parsed;
}

async function readLimitedText(
  response: Response,
  maxBytes: number,
): Promise<string> {
  const reader = response.body?.getReader();
  if (!reader) {
    return (await response.text()).slice(0, maxBytes);
  }

  const decoder = new TextDecoder("utf-8");
  let bytesRead = 0;
  let result = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        break;
      }

      bytesRead += value.byteLength;
      if (bytesRead > maxBytes) {
        const excess = bytesRead - maxBytes;
        const allowedSlice = value.subarray(
          0,
          Math.max(0, value.byteLength - excess),
        );
        result += decoder.decode(allowedSlice, { stream: false });
        await reader.cancel();
        break;
      }

      result += decoder.decode(value, { stream: true });
    }
  } finally {
    reader.releaseLock();
  }

  return result;
}

async function fetchPublicHtml(
  initialUrl: string,
): Promise<{ html: string; finalUrl: string }> {
  let currentUrl = initialUrl;

  for (let hop = 0; hop <= MAX_REDIRECT_HOPS; hop += 1) {
    const safeUrl = await assertSafePublicUrl(currentUrl);
    const response = await fetch(safeUrl.toString(), {
      method: "GET",
      redirect: "manual",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; ShopPulseAI-SEOBot/1.0; +https://shoppulse.ai)",
        Accept:
          "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9,zh-CN;q=0.8",
      },
    });

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (!location) {
        throw new ScraperError("Target URL returned an invalid redirect.", 422);
      }
      currentUrl = new URL(location, safeUrl).toString();
      continue;
    }

    if (!response.ok) {
      throw new ScraperError(
        `Target page responded with HTTP ${response.status}.`,
        422,
      );
    }

    const contentType = response.headers.get("content-type") ?? "";
    if (
      contentType &&
      !contentType.includes("text/html") &&
      !contentType.includes("application/xhtml+xml") &&
      !contentType.includes("text/plain")
    ) {
      throw new ScraperError(
        "Target URL does not appear to be an HTML web page.",
        422,
      );
    }

    const html = await readLimitedText(response, MAX_HTML_BYTES);
    return { html, finalUrl: safeUrl.toString() };
  }

  throw new ScraperError("Too many redirects while fetching target URL.", 422);
}

function cleanWhitespace(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

function parseHtmlWithCheerio(
  html: string,
  originalUrl: string,
  finalUrl: string,
): ScrapedProductPage {
  const $ = cheerio.load(html);

  const title = cleanWhitespace($("title").first().text());
  const metaDescription = cleanWhitespace(
    $('meta[name="description"]').attr("content") ?? "",
  );
  const ogTitle = cleanWhitespace(
    $('meta[property="og:title"]').attr("content") ?? "",
  );
  const ogDescription = cleanWhitespace(
    $('meta[property="og:description"]').attr("content") ?? "",
  );
  const canonicalUrl = cleanWhitespace(
    $('link[rel="canonical"]').attr("href") ?? "",
  );

  const h1Headings = $("h1")
    .map((_, el) => cleanWhitespace($(el).text()))
    .get()
    .filter((value) => value.length > 0)
    .slice(0, 3);

  const h2Headings = $("h2")
    .map((_, el) => cleanWhitespace($(el).text()))
    .get()
    .filter((value) => value.length > 0)
    .slice(0, 8);

  const images = $("img");
  const imageCount = images.length;
  let imagesMissingAlt = 0;
  images.each((_, el) => {
    const alt = ($(el).attr("alt") ?? "").trim();
    if (!alt) {
      imagesMissingAlt += 1;
    }
  });

  const jsonLdBlocks: string[] = [];
  $('script[type="application/ld+json"]').each((_, el) => {
    const rawJson = $(el).text().trim();
    if (rawJson) {
      jsonLdBlocks.push(rawJson);
    }
  });
  const combinedJsonLd = jsonLdBlocks.join("\n");
  const hasProductSchema = /"@type"\s*:\s*"Product"/i.test(combinedJsonLd);
  const structuredDataSnippet = combinedJsonLd.slice(0, MAX_JSON_LD_CHARS);

  $(
    "script, style, noscript, svg, iframe, template, nav, footer, header",
  ).remove();
  const mainContainer = $("main").length > 0 ? $("main").first() : $("body");
  const bodyText = cleanWhitespace(mainContainer.text()).slice(
    0,
    MAX_BODY_CHARS,
  );

  return {
    url: originalUrl,
    finalUrl,
    title,
    metaDescription,
    ogTitle,
    ogDescription,
    canonicalUrl,
    h1Headings,
    h2Headings,
    imageCount,
    imagesMissingAlt,
    hasProductSchema,
    structuredDataSnippet,
    bodyText,
    scrapeMethod: "cheerio",
  };
}

async function fetchJinaReaderFallback(targetUrl: string): Promise<string> {
  const jinaUrl = `https://r.jina.ai/${targetUrl}`;
  const response = await fetch(jinaUrl, {
    method: "GET",
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    headers: {
      Accept: "text/plain",
      "X-Return-Format": "markdown",
    },
  });

  if (!response.ok) {
    throw new ScraperError(
      `Fallback reader failed with HTTP ${response.status}.`,
      422,
    );
  }

  return cleanWhitespace(await readLimitedText(response, 100_000)).slice(
    0,
    MAX_BODY_CHARS,
  );
}

export async function scrapeProductPage(
  rawUrl: string,
): Promise<ScrapedProductPage> {
  const safeUrl = await assertSafePublicUrl(rawUrl);
  const normalizedUrl = safeUrl.toString();

  let directPage: ScrapedProductPage | null = null;
  let directError: unknown = null;

  try {
    const { html, finalUrl } = await fetchPublicHtml(normalizedUrl);
    directPage = parseHtmlWithCheerio(html, normalizedUrl, finalUrl);
  } catch (error: unknown) {
    if (error instanceof ScraperError && error.statusCode === 400) {
      throw error;
    }
    directError = error;
  }

  if (directPage && directPage.bodyText.length >= MIN_DIRECT_BODY_CHARS) {
    return directPage;
  }

  try {
    const fallbackText = await fetchJinaReaderFallback(
      directPage?.finalUrl ?? normalizedUrl,
    );
    if (fallbackText.length >= 40) {
      if (directPage) {
        return {
          ...directPage,
          bodyText: fallbackText,
          scrapeMethod: "jina",
        };
      }

      return {
        url: normalizedUrl,
        finalUrl: normalizedUrl,
        title: "",
        metaDescription: "",
        ogTitle: "",
        ogDescription: "",
        canonicalUrl: "",
        h1Headings: [],
        h2Headings: [],
        imageCount: 0,
        imagesMissingAlt: 0,
        hasProductSchema: false,
        structuredDataSnippet: "",
        bodyText: fallbackText,
        scrapeMethod: "jina",
      };
    }
  } catch {
    // Fall through to directPage (if partial) or throw original directError
  }

  if (directPage && (directPage.title || directPage.bodyText.length > 0)) {
    return directPage;
  }

  if (directError instanceof ScraperError) {
    throw directError;
  }

  throw new ScraperError(
    "Unable to fetch or extract readable product content from this URL.",
    422,
  );
}
