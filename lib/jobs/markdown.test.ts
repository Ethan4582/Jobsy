import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { descriptionMarkdown } from "./markdown";
import { normalizeProviderJob } from "./normalize";
import { JobDescription } from "../../components/job-description";

describe("full employer descriptions", () => {
  it("preserves all sections, nested lists, emphasis, links and tables, excluding application UI", () => {
    const html = '<h2>About us</h2><p>Company story.</p><h2>Requirements</h2><ol><li><strong>Build</strong> systems<ul><li>Nested detail</li></ul></li><li>Second item</li></ol><p><a href="/benefits">Benefits</a></p><table><thead><tr><th>Pay</th></tr></thead><tbody><tr><td>$100</td></tr></tbody></table><h2>Benefits</h2><p>Final section retained.</p><form><input/><p>Upload resume</p></form><script>alert(1)</script>';
    const markdown = descriptionMarkdown(html, "https://example.com/jobs/1");
    expect(markdown).toContain("## About us");
    expect(markdown).toContain("**Build**");
    expect(markdown).toContain("Nested detail");
    expect(markdown).toContain("https://example.com/benefits");
    expect(markdown).toContain("| Pay |");
    expect(markdown).toContain("Final section retained.");
    expect(markdown).not.toContain("Upload resume");
    expect(markdown).not.toContain("alert(1)");
  });
  it("does not truncate long descriptions in normalization or rendering", () => {
    const source = `<h2>Requirements</h2>${Array.from({ length: 20 }, (_, i) => `<p>Requirement ${i}: ${"Detailed original employer content. ".repeat(15)}</p>`).join("")}<h2>Benefits</h2><p>Final paragraph.</p>`;
    const job = normalizeProviderJob({ name: "Example", slug: "example", careersUrl: "https://example.com", websiteUrl: "", linkedinUrl: "" }, "ashby", { externalId: "1", title: "Engineer", jobUrl: "https://example.com/1", descriptionHtml: source }, "2026-12-06T00:00:00Z");
    expect(job.description.length).toBeGreaterThan(3600);
    const rendered = renderToStaticMarkup(createElement(JobDescription, { text: job.description }));
    expect(rendered).toContain("Requirement 19");
    expect(rendered).toContain("Final paragraph.");
  });
  it("handles encoded provider HTML and blocks unsafe links", () => {
    expect(descriptionMarkdown("&lt;h2&gt;Responsibilities&lt;/h2&gt;&lt;p&gt;Build &amp; test&lt;/p&gt;", "https://example.com")).toContain("## Responsibilities");
    const rendered = renderToStaticMarkup(createElement(JobDescription, { text: '[Bad](javascript:alert%281%29)\n\n<script>alert(1)</script>' }));
    expect(rendered).not.toContain("javascript:");
    expect(rendered).not.toContain("<script>");
  });
});
