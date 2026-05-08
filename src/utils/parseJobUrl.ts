export type JobBoard = "greenhouse" | "lever" | "ashby";

export type ParsedJobUrl = {
  board: JobBoard;
  company: string;
  jobId: string;
};

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function pathSegments(pathname: string): string[] {
  return pathname.split("/").filter(Boolean);
}

export function parseJobUrl(rawUrl: string): ParsedJobUrl | null {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  const segments = pathSegments(parsed.pathname);

  if (host.endsWith("greenhouse.io")) {
    const jobsIdx = segments.indexOf("jobs");
    if (jobsIdx >= 1) {
      const company = segments[jobsIdx - 1];
      const jobId = segments[jobsIdx + 1];
      if (company && jobId && /^\d+$/.test(jobId)) {
        return { board: "greenhouse", company, jobId };
      }
    }
    return null;
  }

  if (host.endsWith("lever.co")) {
    const company = segments[0];
    const jobId = segments[1];
    if (company && jobId && UUID_REGEX.test(jobId)) {
      return { board: "lever", company, jobId };
    }
    return null;
  }

  if (host.endsWith("ashbyhq.com")) {
    const company = segments[0];
    const jobId = segments[1];
    if (company && jobId && UUID_REGEX.test(jobId)) {
      return { board: "ashby", company, jobId };
    }
    return null;
  }

  return null;
}
