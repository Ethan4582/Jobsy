import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";

export function JobDescription({ text }: { text: string }) {
  return <div className="job-description full-job-description">
    {text.trim() ? <Markdown skipHtml remarkPlugins={[remarkGfm]} components={{
      h1: ({ children }) => <h3>{children}</h3>,
      h2: ({ children }) => <h3>{children}</h3>,
      a: ({ href, children }) => <a href={href} target="_blank" rel="noreferrer">{children}</a>,
    }}>{text}</Markdown> : <p>The employer has not supplied a description. See the official posting for details.</p>}
  </div>;
}
