import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms of Use | St. John AI Club",
  description: "Terms for using the St. John AI Club website and submitting student work.",
  alternates: { canonical: "https://ai.stjohn.edu.et/terms" },
  openGraph: {
    title: "Terms of Use | St. John AI Club",
    description: "Terms for using the St. John AI Club website and submitting student work.",
    url: "https://ai.stjohn.edu.et/terms",
    siteName: "St. John AI Club",
    type: "website",
  },
};

export default function Terms() {
  return (
    <main className="container" style={{ maxWidth: 850, padding: "64px 20px" }}>
      <div className="eyebrow">AI Club</div>
      <h1>Terms of Use</h1>
      <p className="muted">Last updated: December 19, 2026</p>
      <p>By using this website, you agree to use it responsibly and in a way that respects the club, school community and other visitors.</p>

      <h2>Educational purpose</h2>
      <p>The website shares information about club activities, projects, research, events and learning resources. Content is provided for educational and informational purposes.</p>

      <h2>Submissions</h2>
      <p>When submitting a membership application, project, research paper or contact message, provide accurate information and submit only material you have permission to share. Do not submit unlawful, harmful, misleading, confidential or highly sensitive information. Do not include another person's personal information without their permission and any consent required by school policy.</p>
      <p>Project and research submissions are reviewed by club administrators. Submission does not guarantee acceptance or publication. If work is accepted and published, the information included in the approved public record may be visible to website visitors.</p>

      <h2>Ownership and attribution</h2>
      <p>Creators retain rights to work they own. By submitting work for possible publication, you give the club permission to review it and, if accepted, display the submitted title, abstract or description, author attribution and links on the club website. This permission is limited to operating and presenting the club's educational activities; it does not transfer ownership of your work.</p>
      <p>Third-party names, resources and linked materials remain the property of their respective owners. Give appropriate credit when referencing or reusing material.</p>

      <h2>Responsible use</h2>
      <p>Do not attempt to access restricted administrator areas, interfere with the website, upload malicious files, misuse forms, or disrupt services. Do not use club resources to mislead, harass or harm others.</p>

      <h2>External links</h2>
      <p>Links to third-party websites are provided for convenience. The club does not control and is not responsible for external websites or their policies.</p>

      <h2>Availability and accuracy</h2>
      <p>We aim to keep the website accurate and available, but content may change and uninterrupted service is not guaranteed. Published achievements, research and project descriptions should reflect verified club records. Prototype projects should not be interpreted as production-ready services unless explicitly stated.</p>

      <h2>Contact</h2>
      <p>Questions about these terms can be sent through the <Link href="/contact">Contact page</Link>.</p>

      <p className="actions"><Link className="btn secondary" href="/">Return to website</Link><Link className="btn secondary" href="/privacy">Privacy Policy</Link></p>
    </main>
  );
}
