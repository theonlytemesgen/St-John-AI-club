import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy | St. John AI Club",
  description: "How the St. John AI Club website collects, uses, protects and retains information.",
  alternates: { canonical: "https://ai.stjohn.edu.et/privacy" },
  openGraph: {
    title: "Privacy Policy | St. John AI Club",
    description: "How the St. John AI Club website collects, uses, protects and retains information.",
    url: "https://ai.stjohn.edu.et/privacy",
    siteName: "St. John AI Club",
    type: "website",
  },
};

export default function Privacy() {
  return (
    <main className="container" style={{ maxWidth: 850, padding: "64px 20px" }}>
      <div className="eyebrow">AI Club</div>
      <h1>Privacy Policy</h1>
      <p className="muted">Last updated: December 19, 2026</p>
      <p>This policy explains how the St. John AI Club website handles information submitted through its forms and how it protects student and visitor information.</p>

      <h2>Information we collect</h2>
      <ul>
        <li>Membership applications: name, email, grade, interests, skills and motivation.</li>
        <li>Project submissions: submitter and team details, project title, problem and solution descriptions, reflection, and optional repository or demo links.</li>
        <li>Research submissions: submitter and co-author details, grade, paper title, research area, abstract, methodology, paper link and optional dataset link.</li>
        <li>Contact messages: name, email address, subject and message.</li>
        <li>Administrator accounts and audit records: account details and actions needed to secure and manage the website.</li>
        <li>Technical security information: a one-way hashed network identifier and request counts used to enforce chatbot and form rate limits. The chatbot rate limiter does not store the question text.</li>
      </ul>

      <h2>How information is used</h2>
      <p>Information is used to review membership, project and research submissions; respond to enquiries; manage club activities; publish content that has been approved; prevent abuse; and maintain website security. Submitting work does not automatically make it public. Administrators must review and intentionally publish it.</p>

      <h2>Who can access information</h2>
      <p>Private applications, research and project submissions, contact messages and administrator records are restricted to authorized club administrators. Public pages display only information intentionally published by the club. Publicly published work may include names or author details that are part of the approved publication record.</p>

      <h2>Student information and consent</h2>
      <p>Please provide only information needed for the stated purpose. Do not submit passwords, government identification numbers, financial details, private health information or other highly sensitive information. If you are under 18, ask a parent, guardian or teacher if you are unsure whether information should be submitted. Where school policy or applicable law requires parent or guardian consent, the club should obtain it before processing the relevant information.</p>

      <h2>Storage, service providers and security</h2>
      <p>Website data is stored using Supabase services. The website is hosted on Vercel. These providers process information to operate the website and are subject to their own service and privacy terms. The club uses role-based access controls, database policies and private file storage, but no online service can guarantee absolute security.</p>

      <h2>Retention and deletion requests</h2>
      <p>Information should be retained only for as long as it is needed for the stated club or school purpose and any applicable school recordkeeping requirements. Authorized administrators should review records periodically and securely delete information that is no longer required. To ask about information you submitted or request correction or deletion, use the Contact page. Some records may need to be retained where school policy or applicable requirements call for it.</p>

      <h2>External links</h2>
      <p>Links to external websites are provided for convenience. Those websites operate under their own privacy policies and practices.</p>

      <h2>Questions</h2>
      <p>For privacy questions or requests about information you submitted, contact the club through the <Link href="/contact">Contact page</Link>. This policy should be reviewed and approved by school leadership before the website collects student information.</p>

      <p className="actions"><Link className="btn secondary" href="/">Return to website</Link><Link className="btn secondary" href="/terms">Terms of Use</Link></p>
    </main>
  );
}
