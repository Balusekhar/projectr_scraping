import { getJobData } from "./jobs.js";


async function main() {
  console.log("Fetching scraping data from projectr...");
  try {
    const data = await getJobData();
    console.log("Data received:");
    console.log(JSON.stringify(data, null, 2));
  } catch (error) {
    console.error("Error:", error);
  }
}

main();
