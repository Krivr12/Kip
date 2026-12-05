/**
 * Turn pasted or file text into cards. Pure functions, no database access.
 * Input is untrusted (SECURITY.md section 2): sizes are capped and results are plain strings.
 *
 * Handles Quizlet exports (tab between term and definition, newline between cards),
 * CSV/TSV (quoted fields, multi-line quoted fields), `Term - Definition` lines,
 * bullet/Markdown lists, and JSON arrays.
 */

export const MAX_IMPORT_CHARS = 2_000_000;
export const MAX_IMPORT_CARDS = 10_000;
export const MAX_FIELD_CHARS = 20_000;

export type DelimiterKind = "auto" | "tab" | "comma" | "dash" | "colon" | "custom";
type ResolvedKind = Exclude<DelimiterKind, "auto">;

export interface ParsedCard {
  front: string;
  back: string;
}

export type IssueKind = "missing-back" | "missing-front" | "duplicate" | "too-long" | "empty-lines" | "limit";

export interface ParseIssue {
  kind: IssueKind;
  /** "error" means the line was skipped because it can't become a card. "warning" is informational. */
  severity: "error" | "warning";
  /** 1-based line number in the pasted text, when known. */
  line?: number;
  message: string;
}

export interface ParseResult {
  cards: ParsedCard[];
  issues: ParseIssue[];
  /** The delimiter actually used. */
  delimiter: ResolvedKind | "json";
}

export interface ParseOptions {
  delimiter?: DelimiterKind;
  /** Used when `delimiter` is "custom". */
  customDelimiter?: string;
}

/** Returns the length of the delimiter match at `i`, or 0. */
type Matcher = (text: string, i: number) => number;

const DASH_CHARS = "-–—";
const isHSpace = (c: string) => c === " " || c === "\t";

const matchers: Record<Exclude<ResolvedKind, "custom">, Matcher> = {
  tab: (t, i) => (t[i] === "\t" ? 1 : 0),
  comma: (t, i) => (t[i] === "," ? 1 : 0),
  // A dash only counts as a separator when it has a space on both sides, so "well-known" stays intact.
  dash: (t, i) => (isHSpace(t[i]) && DASH_CHARS.includes(t[i + 1] ?? "~") && isHSpace(t[i + 2] ?? "") ? 3 : 0),
  colon: (t, i) => (t[i] === ":" ? 1 : 0),
};

function customMatcher(delim: string): Matcher {
  return (t, i) => (delim && t.startsWith(delim, i) ? delim.length : 0);
}

const BULLET = /^[ \t]*[-*+][ \t]+/;

function nonEmptyLines(text: string): string[] {
  return text.split(/\r\n|\r|\n/).filter((l) => l.trim() !== "");
}

function looksLikeBulletList(lines: string[]): boolean {
  return lines.length > 0 && lines.filter((l) => BULLET.test(l)).length * 2 >= lines.length;
}

/** Pick the delimiter that most lines contain. Order of preference: tab, dash, colon (lists only), comma. */
export function detectDelimiter(text: string): ResolvedKind {
  const lines = nonEmptyLines(text).slice(0, 100);
  if (lines.length === 0) return "tab";
  const bullets = looksLikeBulletList(lines);
  const body = lines.map((l) => (bullets ? l.replace(BULLET, "") : l));
  const order: Exclude<ResolvedKind, "custom">[] = bullets ? ["tab", "dash", "colon", "comma"] : ["tab", "dash", "comma"];
  const has = (kind: Exclude<ResolvedKind, "custom">) =>
    body.filter((l) => {
      for (let i = 0; i < l.length; i++) if (matchers[kind](l, i)) return true;
      return false;
    }).length;
  const counts = order.map((k) => [k, has(k)] as const);
  const majority = counts.find(([, n]) => n * 2 >= body.length);
  if (majority) return majority[0];
  const best = counts.reduce((a, b) => (b[1] > a[1] ? b : a));
  return best[1] > 0 ? best[0] : "tab";
}

/** Read a quoted cell starting at `i` (which is a `"`). Returns null if it is not a well-formed quoted cell. */
function readQuoted(text: string, i: number): { value: string; end: number } | null {
  let out = "";
  for (let j = i + 1; j < text.length; j++) {
    if (text[j] === '"') {
      if (text[j + 1] === '"') {
        out += '"';
        j++;
      } else {
        return { value: out, end: j + 1 };
      }
    } else {
      out += text[j];
    }
  }
  return null;
}

const isEol = (text: string, i: number) => i >= text.length || text[i] === "\n" || text[i] === "\r";

function skipEol(text: string, i: number): number {
  if (text[i] === "\r" && text[i + 1] === "\n") return i + 2;
  return i + 1;
}

function countLines(text: string, from: number, to: number): number {
  let n = 0;
  for (let i = from; i < to; i++) {
    if (text[i] === "\n" || (text[i] === "\r" && text[i + 1] !== "\n")) n++;
  }
  return n;
}

interface RawRow {
  front: string;
  back: string | null;
  line: number;
}

/** Split text into rows at the first delimiter of each record, honoring quoted cells. */
function scanRows(text: string, match: Matcher): { rows: RawRow[]; emptyLines: number } {
  const rows: RawRow[] = [];
  let emptyLines = 0;
  let i = 0;
  let line = 1;

  while (i < text.length) {
    let lineEnd = i;
    while (!isEol(text, lineEnd)) lineEnd++;
    if (text.slice(i, lineEnd).trim() === "") {
      emptyLines++;
      i = lineEnd >= text.length ? text.length : skipEol(text, lineEnd);
      line++;
      continue;
    }

    const startLine = line;
    let front: string | null = null;
    let j = i;

    // Front cell: a well-formed quoted cell, otherwise everything up to the first delimiter.
    while (j < text.length && isHSpace(text[j]) && !match(text, j)) j++;
    if (text[j] === '"') {
      const q = readQuoted(text, j);
      if (q && (isEol(text, q.end) || match(text, q.end))) {
        front = q.value;
        j = q.end;
      }
    }
    if (front === null) {
      j = i;
      while (!isEol(text, j) && !match(text, j)) j++;
      front = text.slice(i, j);
    }

    // Back cell: quoted (may span lines) or the rest of the line, verbatim.
    let back: string | null = null;
    const delimLen = isEol(text, j) ? 0 : match(text, j);
    if (delimLen) {
      j += delimLen;
      let k = j;
      while (!isEol(text, k) && isHSpace(text[k])) k++;
      if (text[k] === '"') {
        const q = readQuoted(text, k);
        let after = q?.end ?? 0;
        while (q && !isEol(text, after) && isHSpace(text[after])) after++;
        if (q && isEol(text, after)) {
          back = q.value;
          j = after;
        }
      }
      if (back === null) {
        let end = j;
        while (!isEol(text, end)) end++;
        back = text.slice(j, end);
        j = end;
      }
    }

    rows.push({ front, back, line: startLine });
    const next = isEol(text, j) ? (j >= text.length ? text.length : skipEol(text, j)) : j;
    line += countLines(text, i, next);
    i = next;
  }
  return { rows, emptyLines };
}

const clean = (s: string) => s.replace(/\u0000/g, "").trim();

function stripMarkdown(s: string): string {
  return s.replace(/(\*\*|__)(.+?)\1/g, "$2");
}

function fromRows(rows: RawRow[], emptyLines: number, markdown: boolean): Omit<ParseResult, "delimiter"> {
  const cards: ParsedCard[] = [];
  const issues: ParseIssue[] = [];
  const seen = new Set<string>();
  let duplicates = 0;

  for (const row of rows) {
    let front = clean(row.front);
    let back = row.back === null ? null : clean(row.back);
    if (markdown) {
      front = stripMarkdown(front);
      if (back !== null) back = stripMarkdown(back);
    }
    const preview = front.length > 30 ? `${front.slice(0, 30)}…` : front;
    if (back === null || back === "") {
      issues.push({
        kind: "missing-back",
        severity: "error",
        line: row.line,
        message: front ? `Line ${row.line}: no answer found after "${preview}". Skipped.` : `Line ${row.line}: no separator found. Skipped.`,
      });
      continue;
    }
    if (front === "") {
      issues.push({ kind: "missing-front", severity: "error", line: row.line, message: `Line ${row.line}: the term is empty. Skipped.` });
      continue;
    }
    if (front.length > MAX_FIELD_CHARS || back.length > MAX_FIELD_CHARS) {
      issues.push({ kind: "too-long", severity: "error", line: row.line, message: `Line ${row.line}: text is longer than ${MAX_FIELD_CHARS.toLocaleString()} characters. Skipped.` });
      continue;
    }
    const key = `${front.toLowerCase()}\u0000${back.toLowerCase()}`;
    if (seen.has(key)) {
      duplicates++;
      continue;
    }
    seen.add(key);
    if (cards.length >= MAX_IMPORT_CARDS) {
      issues.push({ kind: "limit", severity: "error", message: `Only the first ${MAX_IMPORT_CARDS.toLocaleString()} cards can be imported at once. Split the rest into another deck.` });
      break;
    }
    cards.push({ front, back });
  }

  if (duplicates > 0) {
    issues.push({ kind: "duplicate", severity: "warning", message: `${duplicates.toLocaleString()} duplicate ${duplicates === 1 ? "card was" : "cards were"} left out.` });
  }
  if (emptyLines > 0) {
    issues.push({ kind: "empty-lines", severity: "warning", message: `${emptyLines.toLocaleString()} empty ${emptyLines === 1 ? "line was" : "lines were"} ignored.` });
  }
  return { cards, issues };
}

/** Accepts `[{front, back}]`, `[{term, definition}]`, `[["front", "back"]]` or `{ cards: [...] }`. */
function parseJsonCards(text: string): ParseResult | null {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  const list = Array.isArray(data) ? data : (data as { cards?: unknown } | null)?.cards;
  if (!Array.isArray(list)) return null;
  // A full Kip backup is not a card list; the backup importer handles it.
  const rows: RawRow[] = [];
  list.forEach((item, idx) => {
    let front: unknown;
    let back: unknown;
    if (Array.isArray(item)) [front, back] = item;
    else if (item && typeof item === "object") {
      const o = item as Record<string, unknown>;
      front = o.front ?? o.term ?? o.question ?? o.q;
      back = o.back ?? o.definition ?? o.answer ?? o.a;
    }
    rows.push({
      front: typeof front === "string" ? front : "",
      back: typeof back === "string" ? back : null,
      line: idx + 1,
    });
  });
  const result = fromRows(rows, 0, false);
  // Item numbers, not line numbers, for JSON.
  result.issues.forEach((i) => (i.message = i.message.replace(/^Line /, "Item ")));
  return { ...result, delimiter: "json" };
}

export function parseCards(input: string, options: ParseOptions = {}): ParseResult {
  if (input.length > MAX_IMPORT_CHARS) {
    return {
      cards: [],
      delimiter: "tab",
      issues: [{ kind: "limit", severity: "error", message: `That text is too long to import at once (limit ${MAX_IMPORT_CHARS.toLocaleString()} characters).` }],
    };
  }
  const text = input.replace(/^\uFEFF/, "");

  const trimmed = text.trimStart();
  if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
    const json = parseJsonCards(text);
    if (json) return json;
  }

  const lines = nonEmptyLines(text);
  const markdown = looksLikeBulletList(lines);
  const body = markdown ? text.split(/\r\n|\r|\n/).map((l) => l.replace(BULLET, "")).join("\n") : text;

  const requested = options.delimiter ?? "auto";
  const kind: ResolvedKind = requested === "auto" ? detectDelimiter(text) : requested;
  const match = kind === "custom" ? customMatcher(options.customDelimiter ?? "") : matchers[kind];

  const { rows, emptyLines } = scanRows(body, match);
  return { ...fromRows(rows, emptyLines, markdown), delimiter: kind };
}
