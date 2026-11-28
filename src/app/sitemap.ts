import fs from "node:fs";
import path from "node:path";
import type { MetadataRoute } from "next";
import { getAllFranchises } from "@/lib/franchise";

const FALLBACK_LAST_MODIFIED = new Date("2026-11-29T01:30:00+09:00");

function getDataLastModified(): Date {
  try {
    const dataPath = path.join(process.cwd(), "src", "data", "franchises.json");
    const stat = fs.statSync(dataPath);
    return stat.mtime;
  } catch {
    return FALLBACK_LAST_MODIFIED;
  }
}

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = "https://biz.beesvia.com";
  const franchises = getAllFranchises();
  const dataLastMod = getDataLastModified();

  const brandUrls: MetadataRoute.Sitemap = franchises.map((item) => ({
    url: `${baseUrl}/brand/${item.slug}`,
    lastModified: dataLastMod,
    changeFrequency: "monthly",
    priority: 0.85,
  }));

  return [
    {
      url: baseUrl,
      lastModified: dataLastMod,
      changeFrequency: "weekly",
      priority: 1,
    },
    ...brandUrls,
  ];
}
