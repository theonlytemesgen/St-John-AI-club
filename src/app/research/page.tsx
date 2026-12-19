import type { Metadata } from "next";
import PublicPage from "../site-page";

export const metadata: Metadata = {
  title: "Research & Publications | St. John AI Club",
  description: "Explore student research, publications and open scientific questions from the St. John AI Club.",
  openGraph: {
    title: "Research & Publications | St. John AI Club",
    description: "Explore student research, publications and open scientific questions from the St. John AI Club.",
    url: "https://ai.stjohn.edu.et/research",
    siteName: "St. John AI Club",
    type: "website",
  },
};

export default function Page({ searchParams }: { searchParams: Promise<{ contact?: string }> }) {
  return <PublicPage pageKey="research" searchParams={searchParams} />;
}
