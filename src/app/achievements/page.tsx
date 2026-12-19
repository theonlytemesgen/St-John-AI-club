import type { Metadata } from "next";
import PublicPage from "../site-page";

export const metadata: Metadata = {
  title: "Achievements | St. John AI Club",
  description: "Explore verified awards, recognitions, certificates and milestones of the St. John AI Club.",
  openGraph: {
    title: "Achievements | St. John AI Club",
    description: "Explore verified awards, recognitions, certificates and milestones of the St. John AI Club.",
    url: "https://ai.stjohn.edu.et/achievements",
    siteName: "St. John AI Club",
    type: "website",
  },
};

export default function Page({ searchParams }: { searchParams: Promise<{ contact?: string }> }) {
  return <PublicPage pageKey="achievements" searchParams={searchParams} />;
}
