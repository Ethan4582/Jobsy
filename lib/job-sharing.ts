/**
 * Share intents for a page. LinkedIn's composer is opened with the text and
 * URL prefilled (it then unfurls the URL's Open Graph card); the older
 * share-offsite endpoint often fails to load for logged-in users. LinkedIn and
 * WhatsApp get the link on its own line so the message reads as a sentence
 * followed by the preview card, rather than one long run of text.
 */
export function jobShareLinks(url: string, text: string) {
  return {
    twitter: `https://x.com/intent/post?${new URLSearchParams({ text, url })}`,
    whatsapp: `https://wa.me/?${new URLSearchParams({ text: `${text}\n${url}` })}`,
    linkedin: `https://www.linkedin.com/feed/?${new URLSearchParams({ shareActive: "true", text: `${text}\n\n${url}` })}`,
  };
}
