import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { initials } from "@/lib/jobs/format";

interface CompanyMarkProps {
  name: string;
  websiteUrl?: string;
  size?: "sm" | "default" | "lg";
}

export function CompanyMark({ name, websiteUrl, size = "default" }: CompanyMarkProps) {
  const domain = websiteUrl ? new URL(websiteUrl).hostname : "";
  const source = domain ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64` : "";

  return (
    <Avatar size={size}>
      {source ? <AvatarImage src={source} alt="" /> : null}
      <AvatarFallback>{initials(name)}</AvatarFallback>
    </Avatar>
  );
}
