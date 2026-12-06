import { Building2Icon } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface CompanyMarkProps {
  name: string;
  logoUrl?: string;
  size?: "sm" | "default" | "lg";
}

export function CompanyMark({
  name,
  logoUrl,
  size = "default",
}: CompanyMarkProps) {
  return (
    <Avatar size={size} className="company-mark" role="img" aria-label={name}>
      {logoUrl ? (
        <AvatarImage src={logoUrl} alt="" className="object-contain" />
      ) : null}
      <AvatarFallback>
        <Building2Icon aria-hidden="true" />
      </AvatarFallback>
    </Avatar>
  );
}
