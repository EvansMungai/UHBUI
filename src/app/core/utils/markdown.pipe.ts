import { Pipe, PipeTransform } from '@angular/core';
import { Marked } from 'marked';

const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, char => `&#${char.charCodeAt(0)};`);

// A private instance, so these rules never affect other users of `marked`.
const markdown = new Marked({
  gfm: true,
  breaks: true,
  renderer: {
    // Show raw HTML as text, and never load remote images from a reply.
    html: ({ text }) => escapeHtml(text),
    image: ({ text }) => escapeHtml(text),
    link({ href, tokens }) {
      const label = this.parser.parseInline(tokens);
      return /^(https?:|mailto:)/i.test(href)
        ? `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${label}</a>`
        : label;
    },
  },
});

/** Bind the result with [innerHTML], which also runs Angular's sanitizer over it. */
@Pipe({ name: 'chatMarkdown' })
export class ChatMarkdownPipe implements PipeTransform {
  transform(source: string): string {
    return markdown.parse(source, { async: false });
  }
}
