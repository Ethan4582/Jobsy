import { load } from "cheerio";
import TurndownService from "turndown";
import { gfm } from "turndown-plugin-gfm";

/** Preserve the employer's content and structure, excluding embedded application UI. */
export function descriptionMarkdown(value: string, baseUrl: string): string {
  let html = value;
  if (!/<[a-z][\s\S]*>/i.test(html) && /&lt;\/?[a-z]/i.test(html)) {
    html = load(html).text();
  }
  if (!/<[a-z][\s\S]*>/i.test(html)) return html.trim();
  const $ = load(html);
  $("script, style, form, iframe, input, button, select, textarea, noscript").remove();
  $("a[href]").each((_, element) => {
    const link = $(element);
    try {
      const url = new URL(link.attr("href") || "", baseUrl);
      if (["http:", "https:", "mailto:"].includes(url.protocol)) link.attr("href", url.href);
      else link.removeAttr("href");
    } catch { link.removeAttr("href"); }
  });
  const converter = new TurndownService({ headingStyle: "atx", bulletListMarker: "-", codeBlockStyle: "fenced" });
  converter.use(gfm);
  return converter.turndown($("body").html() || "").trim();
}
