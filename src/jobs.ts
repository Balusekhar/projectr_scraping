import * as dotenv from 'dotenv';
dotenv.config();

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
