import { type BuildSearchUrlsResult } from "../buildSearchUrls.js";

export function toPositiveInt(value: string | undefined, fallback: number): number {
  if (!value) {
    return fallback;
  }

  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function chunkArray<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

export function flattenSearchUrls(searchUrls: BuildSearchUrlsResult): string[] {
  const uniqueUrls = new Set<string>();

  for (const urlsByBoard of Object.values(searchUrls.urlsByRole)) {
    for (const url of Object.values(urlsByBoard)) {
      uniqueUrls.add(url);
    }
  }

  return Array.from(uniqueUrls);
}
