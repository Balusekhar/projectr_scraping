import express from "express";
import { serve } from "inngest/express";
import { inngest, functions } from "./inngest/index.js";

const app = express();
app.use(express.json());

app.use("/api/inngest", serve({ client: inngest, functions }));

app.get("/api/hello", async (_req, res, next) => {
  await inngest
    .send({
      name: "test/hello.world",
      data: { email: "testUser@example.com" },
    })
    .catch((err) => next(err));
  res.json({ message: "Event sent!" });
});

app.get("/api/scrape", async (_req, res, next) => {
  await inngest
    .send({
      name: "projectr/scrape.jobs",
      data: {},
    })
    .catch((err) => next(err));
  res.json({ message: "Scrape job event sent!" });
});

const PORT = Number(process.env.PORT ?? 3000);
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
