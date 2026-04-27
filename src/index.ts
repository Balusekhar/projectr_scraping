import express from "express";
import { serve } from "inngest/express";
import { inngest, functions } from "./inngest/index.js";

const app = express();

app.use(express.json());

app.use("/api/inngest", serve({ client: inngest, functions }));

type OxylabsCallbackLink = {
  rel?: string;
  href?: string;
};

type OxylabsCallbackPayload = {
  id?: string;
  status?: string;
  _links?: OxylabsCallbackLink[];
};

app.post("/api/oxylabs/callback", async (req, res) => {
  const payload = req.body as OxylabsCallbackPayload;
  console.log("[Oxylabs callback] Incoming POST payload", payload);
  const links = payload._links ?? [];
  const resultLink = links.find((link) => link.rel === "results" && link.href);

  if (!resultLink?.href) {
    console.warn("[Oxylabs callback] Missing results link", payload);
    return res.status(200).json({ ok: true });
  }

  const username = process.env.OXYLABS_USERNAME;
  const password = process.env.OXYLABS_PASSWORD;

  if (!username || !password) {
    console.error(
      "[Oxylabs callback] Missing environment variables OXYLABS_USERNAME or OXYLABS_PASSWORD",
    );
    return res.status(500).json({ ok: false });
  }

  try {
    const resultsResponse = await fetch(resultLink.href, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Basic ${Buffer.from(`${username}:${password}`).toString("base64")}`,
      },
    });

    if (!resultsResponse.ok) {
      const errorBody = await resultsResponse.text();
      console.error(
        `[Oxylabs callback] Failed to fetch results for job ${payload.id ?? "unknown"}: ${resultsResponse.status} ${errorBody}`,
      );
      return res.status(200).json({ ok: true });
    }

    const results = await resultsResponse.json();
    console.log("[Oxylabs callback] Retrieved results", {
      id: payload.id,
      status: payload.status,
      results,
    });

    await inngest.send({
      name: "projectr/oxylabs.callback.received",
      data: {
        id: payload.id,
        status: payload.status,
        results,
      },
    });
  } catch (error) {
    console.error("[Oxylabs callback] Unexpected error", error);
  }

  return res.status(200).json({ ok: true });
});
app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

const PORT = Number(process.env.PORT ?? 3000);
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
