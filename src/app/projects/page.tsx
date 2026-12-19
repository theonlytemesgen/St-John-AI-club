import type { Metadata } from "next";
import PublicPage from "../site-page";

export const metadata: Metadata = {
  title: "Projects | St. John AI Club",
  description: "Discover student-built AI, software, engineering and technology projects from the St. John AI Club.",
  openGraph: {
    title: "Projects | St. John AI Club",
    description: "Discover student-built AI, software, engineering and technology projects from the St. John AI Club.",
    url: "https://ai.stjohn.edu.et/projects",
    siteName: "St. John AI Club",
    type: "website",
  },
};

export default function Page({ searchParams }: { searchParams: Promise<{ contact?: string }> }) {
  return <PublicPage pageKey="projects" searchParams={searchParams} />;
}
