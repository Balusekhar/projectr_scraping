import { Inngest } from "inngest";
import {
  getJobData,
  saveOxylabsJobs,
  type SaveOxylabsJobInput,
  updateOxylabsJobStatus,
  type OxylabsJobRow,
} from "../jobs.js";
import { buildSearchUrls, type JobSource } from "../utils/buildSearchUrls.js";
import {
  chunkArray,
  flattenSearchUrls,
  toPositiveInt,
} from "../utils/inngest/helpers.js";
import { parseJobUrl } from "../utils/parseJobUrl.js";
import type {
  AshbyJob,
  AshbyJobBoardResponse,
} from "../jobTypes/ashby.js";
import type { GreenhouseJob } from "../jobTypes/greenhouse.js";
import type { LeverPosting } from "../jobTypes/lever.js";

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

type OxylabsCallbackReceivedEventData = {
  id?: string;
  status?: string;
};

type FetchParsedEventData = {
  jobId: string;
  status?: string;
  row: OxylabsJobRow;
};

type NormaliseEventData = {
  jobId: string;
  query: string | null;
  url: string | null;
  organic: unknown[];
  total_results_count: number;
};

type GreenhouseFetchDetailsData = {
  board: "greenhouse";
  company: string;
  jobId: string;
  sourceUrl: string;
};

type LeverFetchDetailsData = {
  board: "lever";
  company: string;
  jobId: string;
  sourceUrl: string;
};

type AshbyFetchDetailsData = {
  board: "ashby";
  company: string;
  jobIds: string[];
  sourceUrls: string[];
};

type FetchExternalJobDetailsData =
  | GreenhouseFetchDetailsData
  | LeverFetchDetailsData
  | AshbyFetchDetailsData;

function toDbStatus(status: string | undefined): "pending" | "completed" | "faulted" {
  if (status === "faulted") {
    return "faulted";
  }
  if (status === "done" || status === "completed") {
    return "completed";
  }
  return "pending";
}

function deriveJobBoard(input?: string): string | undefined {
  if (!input) {
    return undefined;
  }

  const siteMatch = input.match(/site:([a-z0-9.-]+)/i);
  const domain = siteMatch?.[1]?.toLowerCase();
  if (!domain) {
    return undefined;
  }

  if (domain.includes("greenhouse")) {
    return "Greenhouse";
  }
  if (domain.includes("lever")) {
    return "Lever";
  }
  if (domain.includes("ashby")) {
    return "Ashby";
  }

  // Fallback to the root domain when board is not one of known providers.
  const parts = domain.split(".");
  return parts.length >= 2 ? parts[parts.length - 2] : domain;
}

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
    const callbackUrl = process.env.OXYLABS_CALLBACK_URL;

    if (!username || !password) {
      throw new Error(
        "Missing environment variables OXYLABS_USERNAME or OXYLABS_PASSWORD",
      );
    }

    if (!callbackUrl) {
      throw new Error("Missing environment variable OXYLABS_CALLBACK_URL");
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
              callback_url: callbackUrl,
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
          const jobBoard = deriveJobBoard(query.query) ?? deriveJobBoard(query.url);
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

          if (jobBoard) {
            base.jobBoard = jobBoard;
          }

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

const processOxylabsCallback = inngest.createFunction(
  {
    id: "process-oxylabs-callback",
    triggers: [{ event: "projectr/oxylabs.callback.received" }],
  },
  async ({ event, step }) => {
    const { id: jobId, status } = event.data as OxylabsCallbackReceivedEventData;

    if (!jobId) {
      throw new Error("Missing Oxylabs job id in callback event data");
    }

    const row = await step.run("update-status-and-return-row", async () =>
      updateOxylabsJobStatus({
        oxylabsJobId: jobId,
        status: toDbStatus(status),
      }),
    );

    await step.run("fanout-callback-fetch-parsed-event", async () => {
      await inngest.send({
        name: "projectr/oxylabs.callback.fetch-parsed",
        data: {
          jobId,
          status,
          row,
        },
      });

      console.log("[Oxylabs callback fanout] Dispatched parsed-result fetch", {
        jobId,
        status,
        row,
      });

      return { jobId, status, row };
    });

    return { jobId, status };
  },
);

const fetchParsedOxylabsResult = inngest.createFunction(
  {
    id: "fetch-parsed-oxylabs-result",
    triggers: [{ event: "projectr/oxylabs.callback.fetch-parsed" }],
  },
  async ({ event, step }) => {
    const { jobId, status, row } = event.data as FetchParsedEventData;

    if (!jobId) {
      throw new Error("Missing jobId for parsed result fetch");
    }

    const username = process.env.OXYLABS_USERNAME;
    const password = process.env.OXYLABS_PASSWORD;

    if (!username || !password) {
      throw new Error(
        "Missing environment variables OXYLABS_USERNAME or OXYLABS_PASSWORD",
      );
    }

    const parsedResult = await step.run(`fetch-parsed-result-${jobId}`, async () => {
      const response = await fetch(
        `https://data.oxylabs.io/v1/queries/${jobId}/results?type=parsed`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Basic ${Buffer.from(`${username}:${password}`).toString("base64")}`,
          },
        },
      );

      if (!response.ok) {
        const body = await response.text();
        throw new Error(
          `Failed to fetch parsed Oxylabs result for job ${jobId}: ${response.status} ${body}`,
        );
      }

      return await response.json();
    });

    const firstResult = (
      parsedResult as {
        job?: { query?: string; url?: string };
        results?: Array<{
          content?: { results?: { organic?: unknown[]; total_results_count?: number } };
        }>;
      }
    )?.results?.[0];
    const organic = firstResult?.content?.results?.organic ?? [];
    const totalResultsCount = firstResult?.content?.results?.total_results_count ?? 0;
    const query =
      (parsedResult as { job?: { query?: string } })?.job?.query ?? row.submittedQuery ?? null;
    const url =
      (parsedResult as { job?: { url?: string } })?.job?.url ?? row.submittedUrl ?? null;

    const fetchJobDetailsPayload: NormaliseEventData = {
      jobId,
      query,
      url,
      organic,
      total_results_count: totalResultsCount,
    };

    await step.run(`fanout-fetch-job-details-${jobId}`, async () => {
      await inngest.send({
        name: "projectr/oxylabs.callback.fetch-job-details",
        data: fetchJobDetailsPayload,
      });
      return fetchJobDetailsPayload;
    });

    console.log("[Oxylabs callback parsed] Parsed result", {
      jobId,
      status,
      parsedResult,
      row,
    });

    return {
      jobId,
      status,
      parsedResult,
      row,
    };
  },
);

const fetchJobDetails = inngest.createFunction(
  {
    id: "fetch-job-details",
    triggers: [{ event: "projectr/oxylabs.callback.fetch-job-details" }],
  },
  async ({ event, step }) => {
    const payload = event.data as NormaliseEventData;

    await step.run("log-fetch-job-details-payload", async () => {
      console.log("[Oxylabs callback fetch-job-details] Payload", payload);
      return payload;
    });

    await step.run("dispatch-external-job-details", async () => {
      const organicEntries = Array.isArray(payload.organic)
        ? payload.organic
        : [];

      const greenhouseEvents: GreenhouseFetchDetailsData[] = [];
      const leverEvents: LeverFetchDetailsData[] = [];
      const ashbyByCompany = new Map<
        string,
        { jobIds: Set<string>; sourceUrls: string[] }
      >();

      for (const entry of organicEntries) {
        const url = (entry as { url?: unknown })?.url;
        if (typeof url !== "string") {
          continue;
        }

        const parsed = parseJobUrl(url);
        if (!parsed) {
          console.warn(
            "[fetch-job-details] Unrecognized URL, skipping",
            { url },
          );
          continue;
        }

        if (parsed.board === "greenhouse") {
          greenhouseEvents.push({
            board: "greenhouse",
            company: parsed.company,
            jobId: parsed.jobId,
            sourceUrl: url,
          });
        } else if (parsed.board === "lever") {
          leverEvents.push({
            board: "lever",
            company: parsed.company,
            jobId: parsed.jobId,
            sourceUrl: url,
          });
        } else if (parsed.board === "ashby") {
          const existing = ashbyByCompany.get(parsed.company) ?? {
            jobIds: new Set<string>(),
            sourceUrls: [],
          };
          existing.jobIds.add(parsed.jobId);
          existing.sourceUrls.push(url);
          ashbyByCompany.set(parsed.company, existing);
        }
      }

      const events: { name: string; data: FetchExternalJobDetailsData }[] = [];

      for (const data of greenhouseEvents) {
        events.push({ name: "projectr/jobs.fetch-details", data });
      }
      for (const data of leverEvents) {
        events.push({ name: "projectr/jobs.fetch-details", data });
      }
      for (const [company, { jobIds, sourceUrls }] of ashbyByCompany) {
        events.push({
          name: "projectr/jobs.fetch-details",
          data: {
            board: "ashby",
            company,
            jobIds: Array.from(jobIds),
            sourceUrls,
          },
        });
      }

      if (events.length > 0) {
        await inngest.send(events);
      }

      console.log("[fetch-job-details] Dispatched fetch-details events", {
        jobId: payload.jobId,
        greenhouse: greenhouseEvents.length,
        lever: leverEvents.length,
        ashbyCompanies: ashbyByCompany.size,
        total: events.length,
      });

      return {
        dispatched: events.length,
        greenhouse: greenhouseEvents.length,
        lever: leverEvents.length,
        ashbyCompanies: ashbyByCompany.size,
      };
    });

    return payload;
  },
);

const fetchExternalJobDetails = inngest.createFunction(
  {
    id: "fetch-external-job-details",
    triggers: [{ event: "projectr/jobs.fetch-details" }],
  },
  async ({ event, step }) => {
    const data = event.data as FetchExternalJobDetailsData;

    if (data.board === "greenhouse") {
      const result = await step.run(
        `greenhouse-${data.company}-${data.jobId}`,
        async (): Promise<GreenhouseJob> => {
          const apiUrl = `https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(data.company)}/jobs/${encodeURIComponent(data.jobId)}`;
          const response = await fetch(apiUrl);
          if (!response.ok) {
            const body = await response.text();
            throw new Error(
              `Greenhouse fetch failed for ${data.company}/${data.jobId}: ${response.status} ${body}`,
            );
          }
          return (await response.json()) as GreenhouseJob;
        },
      );

      console.log("[fetch-external-job-details] Greenhouse response", {
        company: data.company,
        jobId: data.jobId,
        sourceUrl: data.sourceUrl,
        result,
      });

      return {
        board: data.board,
        company: data.company,
        jobId: data.jobId,
        result,
      };
    }

    if (data.board === "lever") {
      const result = await step.run(
        `lever-${data.company}-${data.jobId}`,
        async (): Promise<LeverPosting> => {
          const apiUrl = `https://api.lever.co/v0/postings/${encodeURIComponent(data.company)}/${encodeURIComponent(data.jobId)}?mode=json`;
          const response = await fetch(apiUrl);
          if (!response.ok) {
            const body = await response.text();
            throw new Error(
              `Lever fetch failed for ${data.company}/${data.jobId}: ${response.status} ${body}`,
            );
          }
          return (await response.json()) as LeverPosting;
        },
      );

      console.log("[fetch-external-job-details] Lever response", {
        company: data.company,
        jobId: data.jobId,
        sourceUrl: data.sourceUrl,
        result,
      });

      return {
        board: data.board,
        company: data.company,
        jobId: data.jobId,
        result,
      };
    }

    const result = await step.run(
      `ashby-${data.company}`,
      async (): Promise<AshbyJob[]> => {
        const apiUrl = `https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(data.company)}`;
        const response = await fetch(apiUrl);
        if (!response.ok) {
          const body = await response.text();
          throw new Error(
            `Ashby fetch failed for ${data.company}: ${response.status} ${body}`,
          );
        }

        const json = (await response.json()) as AshbyJobBoardResponse;
        const wantedIds = new Set(data.jobIds);
        return (json.jobs ?? []).filter((job) => wantedIds.has(job.id));
      },
    );

    console.log("[fetch-external-job-details] Ashby filtered response", {
      company: data.company,
      jobIds: data.jobIds,
      sourceUrls: data.sourceUrls,
      matched: result.length,
      result,
    });

    return {
      board: data.board,
      company: data.company,
      jobIds: data.jobIds,
      result,
    };
  },
);

export const functions = [
  scrapeJobs,
  scrapeOxylabsBatch,
  processOxylabsCallback,
  fetchParsedOxylabsResult,
  fetchJobDetails,
  fetchExternalJobDetails,
];
