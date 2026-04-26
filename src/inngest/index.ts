import { Inngest } from "inngest";
import {
  getJobData,
  saveOxylabsJobs,
  type SaveOxylabsJobInput,
} from "../jobs.js";
import { buildSearchUrls, type JobSource } from "../utils/buildSearchUrls.js";
import {
  chunkArray,
  flattenSearchUrls,
  toPositiveInt,
} from "../utils/inngest/helpers.js";

export const inngest = new Inngest({ id: "projectr-scraping" });

type ScrapeData = {
  jobSources: JobSource[];
  uniqueJobRoles: string[];
};

type ScrapeBatchEventData = {
  cronJobId: string;
  batchIndex: number;
  totalBatches: number;
  urls: string[];
};

type OxylabsBatchQuery = {
  id?: string;
  status?: "pending" | "completed" | "faulted" | string;
  url?: string;
  query?: string;
};

type OxylabsBatchResponse = {
  queries?: OxylabsBatchQuery[];
};

const scrapeJobs = inngest.createFunction(
  { id: "scrape-jobs", triggers: [{ event: "projectr/scrape.jobs" }] },
  async ({ event, step }) => {
    const cronJobId = String(
      (event.data as { cronJobId?: string } | undefined)?.cronJobId ?? event.id,
    );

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

    const allSearchUrls = await step.run("flatten-search-urls", async () =>
      flattenSearchUrls(searchUrls),
    );

    const batchSize = toPositiveInt(process.env.OXYLABS_BATCH_SIZE, 10);

    const batches = await step.run("batch-search-urls", async () => {
      return chunkArray(allSearchUrls, batchSize);
    });

    await step.run("trigger-oxylabs-batches", async () => {
      if (batches.length === 0) {
        return;
      }

      const totalBatches = batches.length;
      const batchIntervalMs = 1000;

      for (let index = 0; index < totalBatches; index += 1) {
        const batch = batches[index];
        if (!batch) {
          continue;
        }
        const payload: ScrapeBatchEventData = {
          cronJobId,
          batchIndex: index + 1,
          totalBatches,
          urls: batch,
        };

        await inngest.send({
          name: "projectr/scrape.oxylabs.batch",
          data: payload,
        });

        // Send at most one batch per second.
        if (index < totalBatches - 1) {
          await new Promise((resolve) => setTimeout(resolve, batchIntervalMs));
        }
      }
    });

    return {
      ok: true,
      data,
      searchUrls,
      batchSize,
      totalBatches: batches.length,
      totalUrls: allSearchUrls.length,
    };
  },
);

const scrapeOxylabsBatch = inngest.createFunction(
  {
    id: "scrape-oxylabs-batch",
    triggers: [{ event: "projectr/scrape.oxylabs.batch" }],
  },
  async ({ event, step }) => {
    const { batchIndex, totalBatches, urls } =
      event.data as ScrapeBatchEventData;
    const { cronJobId } = event.data as ScrapeBatchEventData;

    const username = process.env.OXYLABS_USERNAME;
    const password = process.env.OXYLABS_PASSWORD;
    const source = process.env.OXYLABS_SOURCE ?? "google";

    if (!username || !password) {
      throw new Error(
        "Missing environment variables OXYLABS_USERNAME or OXYLABS_PASSWORD",
      );
    }

    const responseJson = await step.run(
      `submit-batch-${batchIndex}`,
      async () => {
        const response = await fetch(
          "https://data.oxylabs.io/v1/queries/batch",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Basic ${Buffer.from(`${username}:${password}`).toString("base64")}`,
            },
            body: JSON.stringify({
              source,
              url: urls,
              parse: true,
            }),
          },
        );

        if (!response.ok) {
          const body = await response.text();
          throw new Error(
            `Oxylabs batch request failed for batch ${batchIndex}/${totalBatches}: ${response.status} ${body}`,
          );
        }

        return (await response.json()) as OxylabsBatchResponse;
      },
    );

    const jobIds = (responseJson.queries ?? [])
      .map((query) => query.id)
      .filter((id): id is string => Boolean(id));

    await step.run(`save-batch-${batchIndex}-jobs`, async () => {
      const now = Date.now();
      const jobsToSave: SaveOxylabsJobInput[] = (responseJson.queries ?? [])
        .filter((query): query is OxylabsBatchQuery & { id: string } =>
          Boolean(query.id),
        )
        .map((query) => {
          const base: SaveOxylabsJobInput = {
            createdAt: now,
            updatedAt: now,
            cronJobId,
            oxylabsJobId: query.id,
            status:
              query.status === "completed" || query.status === "faulted"
                ? query.status
                : "pending",
          };

          if (query.query) {
            base.submittedQuery = query.query;
          }

          if (query.url) {
            base.submittedUrl = query.url;
          }

          return base;
        });

      await saveOxylabsJobs(jobsToSave);
      return { saved: jobsToSave.length };
    });

    console.log(
      `[Oxylabs] Batch ${batchIndex}/${totalBatches} submitted (${urls.length} urls). Job IDs: ${jobIds.join(", ")}`,
    );

    return {
      ok: true,
      batchIndex,
      totalBatches,
      cronJobId,
      batchSize: urls.length,
      jobIds,
    };
  },
);

export const functions = [scrapeJobs, scrapeOxylabsBatch];
