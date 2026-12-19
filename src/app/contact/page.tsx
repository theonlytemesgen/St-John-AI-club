import type { Metadata } from "next";
import PublicPage from "../site-page";

export const metadata: Metadata = {
  title: "Contact | St. John AI Club",
  description: "Contact the St. John AI Club with questions, feedback, partnership inquiries or membership questions.",
  openGraph: {
    title: "Contact | St. John AI Club",
    description: "Contact the St. John AI Club with questions, feedback, partnership inquiries or membership questions.",
    url: "https://ai.stjohn.edu.et/contact",
    siteName: "St. John AI Club",
    type: "website",
  },
};

export default function Page({ searchParams }: { searchParams: Promise<{ contact?: string }> }) {
  return <PublicPage pageKey="contact" searchParams={searchParams} />;
}
