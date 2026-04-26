import { Inngest } from "inngest";
import { getJobData } from "../jobs.js";
import { buildSearchUrls, type JobSource } from "./buildSearchUrls.js";

export const inngest = new Inngest({ id: "projectr-scraping" });

type ScrapeData = {
  jobSources: JobSource[];
  uniqueJobRoles: string[];
};

const scrapeJobs = inngest.createFunction(
  { id: "scrape-jobs", triggers: [{ event: "projectr/scrape.jobs" }] },
  async ({ step }) => {
    // ── Step 1 ── Fetch unique job roles + active job boards from the API.
    const data = (await step.run("fetch-job-data", async () => {
      return await getJobData();
    })) as ScrapeData;

    // ── Step 2 ── Build a Google search URL per (canonical role, job board).
    const searchUrls = await step.run("build-search-urls", async () => {
      return buildSearchUrls({
        uniqueJobRoles: data.uniqueJobRoles,
        jobSources: data.jobSources,
        qdr: process.env.SEARCH_QDR ?? "h8",
      });
    });

    return { ok: true, data, searchUrls };
  },
);

export const functions = [scrapeJobs];
