import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { initials } from "@/lib/jobs/format";

interface CompanyMarkProps {
  name: string;
  logoUrl?: string;
  size?: "sm" | "default" | "lg";
}

export function CompanyMark({ name, logoUrl, size = "default" }: CompanyMarkProps) {

  return (
    <Avatar size={size}>
      {logoUrl ? <AvatarImage src={logoUrl} alt="" className="object-contain" /> : null}
      <AvatarFallback>{initials(name)}</AvatarFallback>
    </Avatar>
  );
}
