export function jobShareLinks(url: string, text: string) {
  return {
    twitter: `https://twitter.com/intent/tweet?${new URLSearchParams({ text, url })}`,
    whatsapp: `https://wa.me/?${new URLSearchParams({ text: `${text}\n${url}` })}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?${new URLSearchParams({ url })}`,
  };
}
