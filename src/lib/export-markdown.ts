export function htmlToMarkdown(title: string, html: string): string {
  let md = html
    .replace(/\r\n?/g, "\n")
    .replace(/<h1[^>]*>([\s\S]*?)<\/h1>/gi, (_, c) => `# ${stripInline(c)}\n\n`)
    .replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, (_, c) => `## ${stripInline(c)}\n\n`)
    .replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi, (_, c) => `### ${stripInline(c)}\n\n`)
    .replace(/<h4[^>]*>([\s\S]*?)<\/h4>/gi, (_, c) => `#### ${stripInline(c)}\n\n`)
    .replace(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/gi, (_, c) => `> ${stripInline(c)}\n\n`)
    .replace(/<ol[^>]*>([\s\S]*?)<\/ol>/gi, (_, inner) => {
      let index = 1;
      const items = inner.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, (_m: string, item: string) => {
        const line = `${index}. ${convertInline(item).trim()}\n`;
        index += 1;
        return line;
      });
      return `${items}\n`;
    })
    .replace(/<ul[^>]*>([\s\S]*?)<\/ul>/gi, (_, inner) => {
      const items = inner.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, (_m: string, item: string) => {
        return `- ${convertInline(item).trim()}\n`;
      });
      return `${items}\n`;
    })
    .replace(/<hr\s*\/?>/gi, "\n---\n\n")
    .replace(/<p[^>]*>([\s\S]*?)<\/p>/gi, (_, c) => `${convertInline(c)}\n\n`)
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "");

  md = decodeEntities(md).replace(/\n{3,}/g, "\n\n").trim();

  const startsWithTitle = md.toLowerCase().startsWith(`# ${title.trim().toLowerCase()}`);
  if (!startsWithTitle && title.trim()) {
    md = `# ${title.trim()}\n\n${md}`;
  }
  return `${md}\n`;
}

function convertInline(fragment: string): string {
  return fragment
    .replace(/<p[^>]*>([\s\S]*?)<\/p>/gi, "$1")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<(strong|b)[^>]*>([\s\S]*?)<\/\1>/gi, "**$2**")
    .replace(/<(em|i)[^>]*>([\s\S]*?)<\/\1>/gi, "*$2*")
    .replace(/<u[^>]*>([\s\S]*?)<\/u>/gi, "<u>$1</u>")
    .replace(/<code[^>]*>([\s\S]*?)<\/code>/gi, "`$1`")
    .replace(/<a[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, "[$2]($1)")
    .replace(/<[^>]+>/g, "");
}

function stripInline(fragment: string): string {
  return decodeEntities(fragment.replace(/<[^>]+>/g, "")).trim();
}

function decodeEntities(text: string): string {
  return text
    .replaceAll("&nbsp;", " ")
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'");
}
