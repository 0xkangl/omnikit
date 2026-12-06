import MarkdownIt from "markdown-it";
import taskLists from "markdown-it-task-lists";
import { Prism, resolveLanguage } from "./highlight";

const SAFE_PROTOCOL = /^(https?|mailto|tel):/i;
const SAFE_DATA_IMAGE = /^data:image\/(gif|png|jpe?g|webp);base64,/i;
const RELATIVE_OR_ANCHOR = /^(#|\/|\.\.?\/)/;
const MERMAID_IMAGE_SOURCE = /\bimg\s*["']?\s*:|<\s*(?:img|image)\b|\burl\s*\(|@import\b/i;

const md = new MarkdownIt({
  html: false, // No raw HTML — XSS protection layer 1
  linkify: true, // Auto-link URLs
  typographer: true, // Smart quotes, dashes
  breaks: true, // GFM newline → <br>
});

// XSS protection layer 2: explicit allowlist (defense-in-depth).
md.validateLink = (url: string): boolean => {
  if (RELATIVE_OR_ANCHOR.test(url)) return true;
  if (SAFE_PROTOCOL.test(url)) return true;
  if (SAFE_DATA_IMAGE.test(url)) return true;
  return false;
};

// GFM checkbox list (read-only render).
md.use(taskLists, { enabled: false });

const renderImage = md.renderer.rules.image!;
md.renderer.rules.image = (tokens, index, options, env, renderer) => {
  const token = tokens[index];
  const src = token.attrGet("src");
  if (env?.allowRemoteImages === true || (typeof src === "string" && SAFE_DATA_IMAGE.test(src))) {
    return renderImage(tokens, index, options, env, renderer);
  }

  return md.utils.escapeHtml(renderer.renderInlineAsText(token.children ?? [], options, env));
};

// Code block highlighting via Prism.
md.renderer.rules.fence = (tokens, idx, _options, env) => {
  const token = tokens[idx];
  const code = token.content;
  const raw = (token.info || "").trim().toLowerCase();
  const escaped = md.utils.escapeHtml(code);

  // Mermaid diagrams — output raw text for client-side rendering.
  // The mermaid runtime scans <pre class="mermaid"> elements and replaces
  // their content with rendered SVGs.
  if (raw === "mermaid" || raw === "mmd") {
    return env?.allowRemoteImages !== true && MERMAID_IMAGE_SOURCE.test(code)
      ? `<pre class="language-text"><code>${escaped}</code></pre>`
      : `<pre class="mermaid">${escaped}</pre>`;
  }

  const lang = resolveLanguage(raw);
  if (!lang) {
    return `<pre class="language-text"><code>${escaped}</code></pre>`;
  }

  const highlighted = Prism.highlight(code, Prism.languages[lang], lang);
  return `<pre class="language-${lang}"><code class="language-${lang}">${highlighted}</code></pre>`;
};

export function renderMarkdown(input: string, allowRemoteImages = false): string {
  return md.render(input, { allowRemoteImages });
}
