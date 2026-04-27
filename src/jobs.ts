import * as dotenv from 'dotenv';
dotenv.config();

export type SaveOxylabsJobInput = {
  createdAt: number;
  cronJobId: string;
  oxylabsJobId: string;
  status: "pending" | "completed" | "faulted";
  jobBoard?: string;
  submittedQuery?: string;
  submittedUrl?: string;
  updatedAt: number;
};

export type OxylabsJobRow = {
  oxylabsJobId: string;
  status?: string;
  jobBoard?: string;
  submittedQuery?: string;
  submittedUrl?: string;
  [key: string]: unknown;
};

export type UpdateOxylabsJobStatusInput = {
  oxylabsJobId: string;
  status: "pending" | "completed" | "faulted";
};

export async function getJobData() {
  const siteUrl = process.env.CONVEX_SITE_URL;
  const apiKey = process.env.PROJECTR_API_SECRET;

  if (!siteUrl || !apiKey) {
    throw new Error("Missing environment variables CONVEX_SITE_URL or PROJECTR_API_SECRET");
  }

  const response = await fetch(`${siteUrl}/api/scraping-data`, {
    method: "GET",
    headers: {
      "x-api-key": apiKey,
    },
  });

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  const data = await response.json();
  return data;
}

export async function saveOxylabsJobs(inputs: SaveOxylabsJobInput[]) {
  const siteUrl = process.env.CONVEX_SITE_URL;
  const apiKey = process.env.PROJECTR_API_SECRET;

  if (!siteUrl || !apiKey) {
    throw new Error("Missing environment variables CONVEX_SITE_URL or PROJECTR_API_SECRET");
  }

  if (inputs.length === 0) {
    return { saved: 0 };
  }

  const response = await fetch(`${siteUrl}/api/oxylabs-jobs`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
    },
    body: JSON.stringify(inputs),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Failed to save Oxylabs jobs: ${response.status} ${body}`);
  }

  return await response.json();
}

export async function updateOxylabsJobStatus(
  input: UpdateOxylabsJobStatusInput,
): Promise<OxylabsJobRow> {
  const siteUrl = process.env.CONVEX_SITE_URL;
  const apiKey = process.env.PROJECTR_API_SECRET;

  if (!siteUrl || !apiKey) {
    throw new Error("Missing environment variables CONVEX_SITE_URL or PROJECTR_API_SECRET");
  }

  const response = await fetch(`${siteUrl}/api/oxylabs-jobs`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
    },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Failed to update Oxylabs job status: ${response.status} ${body}`);
  }

  const data = (await response.json()) as unknown;
  if (!data || typeof data !== "object") {
    throw new Error("Invalid response from Oxylabs jobs PATCH endpoint");
  }

  return data as OxylabsJobRow;
}

