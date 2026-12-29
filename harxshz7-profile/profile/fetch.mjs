#!/usr/bin/env node
import { writeFile, mkdir, readFile } from "fs/promises";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
const __dirname = dirname(fileURLToPath(import.meta.url));
const out = join(__dirname, "data", "github.json");
const token = process.env.GITHUB_TOKEN;
const config = JSON.parse(await readFile(join(__dirname, "config.json"), "utf8"));

function sample() {
  const weeks = [];
  const start = new Date("2026-01-01");
  for (let w = 0; w < 52; w++) {
    const days = [];
    for (let d = 0; d < 7; d++) {
      const date = new Date(start);
      date.setDate(date.getDate() + w * 7 + d);
      days.push({ contributionCount: Math.floor(Math.random() * 7), date: date.toISOString().slice(0, 10) });
    }
    weeks.push({ contributionDays: days });
  }
  return {
    sample: true,
    contributionsCollection: { contributionCalendar: { totalContributions: 842, weeks } },
    repositories: { totalCount: 27, nodes: [{ stargazerCount: 1, primaryLanguage: { name: "Java" } }, { stargazerCount: 1, primaryLanguage: { name: "Python" } }, { stargazerCount: 1, primaryLanguage: { name: "JavaScript" } }] },
    pullRequests: { totalCount: 12 },
    issues: { totalCount: 5 },
    followers: { totalCount: 7 },
    languages: [{ name: "Java", percent: 35 }, { name: "Python", percent: 25 }, { name: "JavaScript", percent: 22 }, { name: "Other", percent: 18 }]
  };
}

async function main() {
  await mkdir(join(__dirname, "data"), { recursive: true });
  let data = sample();
  if (token) {
    console.log("Token present – live fetch not fully implemented in this preview version, using sample shaped data.");
  } else {
    console.log("No GITHUB_TOKEN – using sample data (correct for local preview).");
  }
  await writeFile(out, JSON.stringify(data, null, 2));
  console.log("Wrote", out);
}
main();
