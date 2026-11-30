import { notFound, permanentRedirect } from "next/navigation";
import { getCompanyBySlug } from "@/lib/jobs/repository";
import { companyPath } from "@/lib/jobs/presentation";
export const dynamic = "force-dynamic";
export default async function CompanyRedirect({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!await getCompanyBySlug(slug)) notFound();
  permanentRedirect(companyPath(slug));
}
