import { LinkedInMark, WhatsAppMark, XMark } from "@/components/brand-icons";
import { jobShareLinks } from "@/lib/job-sharing";
export function JobShare({ url, text }: { url: string; text: string }) {
  const links = jobShareLinks(url, text);
  return <nav className="social-share-links" aria-label="Share this page">
    <a className="share-linkedin" href={links.linkedin} target="_blank" rel="noopener noreferrer" aria-label="Share on LinkedIn" title="Share on LinkedIn"><LinkedInMark /></a>
    <a className="share-whatsapp" href={links.whatsapp} target="_blank" rel="noopener noreferrer" aria-label="Share on WhatsApp" title="Share on WhatsApp"><WhatsAppMark /></a>
    <a className="share-twitter" href={links.twitter} target="_blank" rel="noopener noreferrer" aria-label="Share on Twitter" title="Share on Twitter"><XMark /></a>
  </nav>;
}
