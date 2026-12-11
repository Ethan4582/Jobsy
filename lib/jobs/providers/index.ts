import { scanRippling } from "@/lib/jobs/providers/rippling";
import type { CompanySource, Provider, ScanResult } from "@/lib/jobs/types";
import { scanAshby } from "@/lib/jobs/providers/ashby";
import { scanExternal } from "@/lib/jobs/providers/external";
import { scanGreenhouse } from "@/lib/jobs/providers/greenhouse";
import { scanKeka } from "@/lib/jobs/providers/keka";
import { scanLever } from "@/lib/jobs/providers/lever";
import { scanGem } from "@/lib/jobs/providers/gem";

export function detectProvider(url: string): Provider {
  const hostname = new URL(url).hostname.toLowerCase();
  if (hostname === "jobs.ashbyhq.com") return "ashby";
  if (hostname === "ats.rippling.com") return "rippling";
  if (hostname === "jobs.gem.com") return "gem";
  if (hostname.includes("greenhouse.io")) return "greenhouse";
  if (hostname === "jobs.lever.co") return "lever";
  if (hostname.endsWith(".keka.com")) return "keka";
  return "external";
}

export async function scanCompany(company: CompanySource): Promise<ScanResult> {
  const provider = company.provider || detectProvider(company.careersUrl);
  if (provider === "ashby") return scanAshby(company);
  if (provider === "rippling") return scanRippling(company);
  if (provider === "gem") return scanGem(company);
  if (provider === "greenhouse") return scanGreenhouse(company);
  if (provider === "lever") return scanLever(company);
  if (provider === "keka") return scanKeka(company);
  return scanExternal(company);
}
