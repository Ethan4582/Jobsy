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
        <span aria-hidden="true">{name.split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase()}</span>
      </AvatarFallback>
    </Avatar>
  );
}
