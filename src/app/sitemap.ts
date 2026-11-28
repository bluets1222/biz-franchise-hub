import type { MetadataRoute } from "next";
import { getAllFranchises } from "@/lib/franchise";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = "https://biz.beesvia.com";
  const franchises = getAllFranchises();
  const lastModified = new Date();

  const brandUrls: MetadataRoute.Sitemap = franchises.map((item) => ({
    url: `${baseUrl}/brand/${item.slug}`,
    lastModified,
    changeFrequency: "monthly",
    priority: 0.85,
  }));

  return [
    {
      url: baseUrl,
      lastModified,
      changeFrequency: "weekly",
      priority: 1,
    },
    ...brandUrls,
  ];
}
