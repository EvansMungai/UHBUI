const REPLY_KEYS = ['reply', 'response', 'content', 'answer', 'message', 'text'];

/** The reply text inside a JSON value: a string, or one under a common key such as `{ content }`. */
export function findReply(data: unknown): string | undefined {
  if (typeof data === 'string') return data;
  if (typeof data !== 'object' || data === null) return undefined;
  for (const key of REPLY_KEYS) {
    const found = findReply((data as Record<string, unknown>)[key]);
    if (found) return found;
  }
  return undefined;
}

export const isEventStream = (body: string) => /^\s*(data|event|id|retry)?:/.test(body);

/**
 * Joins the text carried by `data:` lines. The backend sends each piece as a quoted JSON
 * string (`data: "There are "`); unquoted text and `{ content }`-style objects also work.
 */
export function readEventStream(body: string): string {
  let text = '';
  let event = '';
  let afterPlainLine = false;
  for (const line of body.split(/\r\n|\r|\n/)) {
    if (!line) {
      event = '';
      afterPlainLine = false;
    } else if (line.startsWith('event:')) {
      event = line.slice(6).trim();
    } else if (line.startsWith('data:')) {
      if (event === 'error') throw new Error('The chat stream reported an error');
      const data = line.slice(line[5] === ' ' ? 6 : 5);
      if (data === '[DONE]') continue;
      const decoded = decode(data);
      // Several unquoted `data:` lines in one event are separate lines of text.
      text += decoded ?? (afterPlainLine ? `\n${data}` : data);
      afterPlainLine = decoded === undefined;
    }
  }
  return text;
}

/** The text of a JSON payload, or undefined when the line is plain text. */
function decode(data: string): string | undefined {
  try {
    const value: unknown = JSON.parse(data);
    if (typeof value === 'string') return value;
    // An object without reply text is metadata, not something to show.
    if (typeof value === 'object' && value !== null) return findReply(value) ?? '';
  } catch {
    // Plain text.
  }
  return undefined;
}
