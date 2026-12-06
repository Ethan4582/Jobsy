import { expect, it } from "vitest";
import { publicContactPhoto } from "./contact-photos";
it("accepts only a matching person's public LinkedIn portrait", () => {
  const url = "https://media.licdn.com/dms/image/v2/123/profile-displayphoto-shrink_200_200/0/picture";
  expect(publicContactPhoto(`<img alt="Example Person" data-delayed-url="${url}">`, "Example Person", "https://linkedin.com/in/example")).toBe(url);
  expect(publicContactPhoto(`<img alt="Other Person" src="${url}">`, "Example Person", "https://linkedin.com/in/example")).toBe("");
});
it("rejects generic LinkedIn images and background pictures", () => {
  expect(publicContactPhoto('<meta property="og:image" content="https://static.licdn.com/logo"><img alt="Example Person" src="https://media.licdn.com/dms/image/v2/123/profile-displaybackgroundimage-shrink/banner">', "Example Person", "https://linkedin.com/in/example")).toBe("");
});
