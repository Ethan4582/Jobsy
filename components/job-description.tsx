import { roleBrief } from "@/lib/jobs/presentation";

function InlineText({ text }: { text: string }) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, index) => part.startsWith("**") && part.endsWith("**")
    ? <strong key={index} className="font-semibold text-foreground">{part.slice(2, -2)}</strong> : part);
}
export function JobDescription({ text }: { text: string }) {
  const blocks: Array<{ kind: "paragraph" | "heading" | "list"; lines: string[] }> = [];
  for (const line of roleBrief(text).split(/\n+/).filter(Boolean)) {
    if (/^[•●▪*-]\s+/.test(line)) {
      const value = line.replace(/^[•●▪*-]\s+/, "");
      const previous = blocks.at(-1);
      if (previous?.kind === "list") previous.lines.push(value);
      else blocks.push({ kind: "list", lines: [value] });
    } else blocks.push({ kind: line.startsWith("## ") ? "heading" : "paragraph", lines: [line.replace(/^## /, "")] });
  }
  return <div className="job-description mt-7 flex max-w-prose flex-col gap-5 text-sm text-foreground/90 sm:text-base">
    {blocks.length ? blocks.map((block, index) => block.kind === "list"
      ? <ul key={index} className="flex list-disc flex-col gap-3 pl-5 marker:text-muted-foreground">{block.lines.map((line, i) => <li key={i}><InlineText text={line} /></li>)}</ul>
      : block.kind === "heading" ? <h3 key={index} className="mt-3 font-semibold text-foreground"><InlineText text={block.lines[0]} /></h3>
      : <p key={index}><InlineText text={block.lines[0]} /></p>)
      : <p>The full description is available on the original job posting.</p>}
  </div>;
}
