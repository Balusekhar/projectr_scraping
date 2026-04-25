import { Inngest } from "inngest";
import { getJobData } from "../jobs.js";

export const inngest = new Inngest({ id: "projectr-scraping" });

const helloWorld = inngest.createFunction(
  { id: "hello-world", triggers: [{ event: "test/hello.world" }] },
  async ({ event, step }) => {
    await step.sleep("wait-a-moment", "1s");
    return { message: `Hello ${event.data.email}!` };
  },
);

const scrapeJobs = inngest.createFunction(
  { id: "scrape-jobs", triggers: [{ event: "projectr/scrape.jobs" }] },
  async ({ step }) => {
    const data = await step.run("fetch-job-data", async () => {
      return await getJobData();
    });

    return { ok: true, data };
  },
);

export const functions = [helloWorld, scrapeJobs];
