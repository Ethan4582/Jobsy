"use client";

import { useCallback, useState } from "react";
import { LinkedInMark } from "@/components/brand-icons";

/** The whole row follows the image's actual load state, including cached portraits. */
export function ContactLink({ src, name, url }: { src?: string; name: string; url: string }) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const imageRef = useCallback((image: HTMLImageElement | null) => {
    if (image?.complete && image.naturalWidth > 0) setLoaded(true);
  }, []);
  const hasPhoto = Boolean(src && loaded && !failed);
  return <a href={url} target="_blank" rel="noreferrer" className="contact-person" data-has-photo={hasPhoto} aria-label={`${name} on LinkedIn`}>
    {src && !failed ? (
      // External portraits use their original URL, with no empty avatar placeholder.
      // eslint-disable-next-line @next/next/no-img-element
      <img ref={imageRef} src={src} alt="" className="contact-portrait" hidden={!hasPhoto} referrerPolicy="no-referrer" onLoad={() => setLoaded(true)} onError={() => setFailed(true)} />
    ) : null}
    <div><strong>{name}</strong>{hasPhoto ? <span className="contact-profile-label">LinkedIn</span> : null}</div>
    {!hasPhoto ? <LinkedInMark className="contact-linkedin-icon" aria-hidden="true" /> : null}
  </a>;
}
