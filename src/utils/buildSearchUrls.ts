import { resolveCanonical, roleGroups } from "./roleGroups.js";

export type JobSource = {
  _id: string;
  _creationTime: number;
  sourceName: string;
  searchString: string;
};

/**
 * Map of canonical role -> { jobBoardKey -> Google search URL }.
 * The inner key is the lowercased `sourceName` (e.g. "greenhouse").
 */
export type SearchUrlMap = Record<string, Record<string, string>>;

/**
 * Build the Google search query string for a canonical role.
 * Format: ("<term1>" OR "<term2>" OR ... OR "<termN>") site:<domain>
 *
 * Only the terms in the canonical's role group are used — the canonical name
 * itself is NOT included in the query.
 */
function buildQuery(canonical: string, domain: string): string {
  const terms = roleGroups[canonical] ?? [];
  const orClause = terms.map((t) => `"${t}"`).join(" OR ");
  return `(${orClause}) site:${domain}`;
}

/**
 * Build the full Google Search URL for a (canonical role, job board) pair.
 *
 * The `tbs=qdr:<qdr>` flag controls the recency filter
 * (e.g. "h8" = past 8 hours, "d" = past day, "w" = past week).
 */
function buildUrl(canonical: string, domain: string, qdr: string): string {
  const query = buildQuery(canonical, domain);
  return `https://www.google.com/search?q=${encodeURIComponent(query)}&tbs=qdr:${qdr}`;
}

export type BuildSearchUrlsInput = {
  uniqueJobRoles: string[];
  jobSources: JobSource[];
  /** Google "tbs=qdr:<value>" recency filter. Defaults to "h8" (past 8 hours). */
  qdr?: string;
};

export type BuildSearchUrlsResult = {
  urlsByRole: SearchUrlMap;
  /** Roles from the input that didn't resolve to any canonical group. */
  unknownRoles: string[];
  /** Roles that were skipped because their canonical group was already built. */
  skippedAsDuplicate: { role: string; resolvedTo: string }[];
};

/**
 * Step 2 of the scrape pipeline.
 *
 * Iterates the `uniqueJobRoles` (in order), resolves each one to its canonical
 * role group, and builds a Google search URL for every job board in
 * `jobSources`. Any role whose canonical was already processed is skipped.
 */
export function buildSearchUrls({
  uniqueJobRoles,
  jobSources,
  qdr = "h8",
}: BuildSearchUrlsInput): BuildSearchUrlsResult {
  const urlsByRole: SearchUrlMap = {};
  const processedCanonicals = new Set<string>();
  const unknownRoles: string[] = [];
  const skippedAsDuplicate: { role: string; resolvedTo: string }[] = [];

  for (const role of uniqueJobRoles) {
    const canonical = resolveCanonical(role);

    if (!canonical) {
      unknownRoles.push(role);
      continue;
    }

    if (processedCanonicals.has(canonical)) {
      skippedAsDuplicate.push({ role, resolvedTo: canonical });
      continue;
    }

    const urlsByBoard: Record<string, string> = {};
    for (const source of jobSources) {
      const boardKey = source.sourceName.toLowerCase();
      urlsByBoard[boardKey] = buildUrl(canonical, source.searchString, qdr);
    }

    urlsByRole[canonical] = urlsByBoard;
    processedCanonicals.add(canonical);
  }

  return { urlsByRole, unknownRoles, skippedAsDuplicate };
}
