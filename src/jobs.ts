import * as dotenv from 'dotenv';
dotenv.config();

export type SaveOxylabsJobInput = {
  createdAt: number;
  cronJobId: string;
  oxylabsJobId: string;
  status: "pending" | "completed" | "faulted";
  submittedQuery?: string;
  submittedUrl?: string;
  updatedAt: number;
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
