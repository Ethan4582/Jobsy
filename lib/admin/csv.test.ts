import { expect, it } from "vitest";
import { csvCell, toCsv } from "./csv";

it("quotes separators and neutralises spreadsheet formulas", () => {
  expect(csvCell('Say "hi", then\nleave')).toBe('"Say ""hi"", then\nleave"');
  expect(csvCell("=HYPERLINK(\"x\")")).toBe("\"'=HYPERLINK(\"\"x\"\")\"");
  expect(csvCell(["Job expired", "Broken URL"])).toBe("Job expired; Broken URL");
  expect(toCsv([{ a: 1 }], [{ header: "A", value: (row) => row.a }])).toBe("A\r\n1\r\n");
});
