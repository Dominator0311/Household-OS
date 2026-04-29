import type { TaskPriority, EnergyLevel } from '~/types/models';

export type ParseResult = {
  cleanTitle: string;
  date?: string;
  dateLabel?: string;
  priority?: TaskPriority;
  energy?: EnergyLevel;
  tags: string[];
};

/**
 * Parse a natural language task input into structured fields.
 *
 * Designed to be conservative: only matches tokens at word boundaries
 * to avoid false positives like "the Friday meeting" → date=Friday.
 *
 * The returned `cleanTitle` has parsed tokens removed.
 */
export function parseTaskInput(text: string): ParseResult {
  let remaining = text;
  const result: ParseResult = { cleanTitle: '', tags: [] };

  // ── Tags: #word patterns (always extract) ──
  const tagPattern = /#([a-zA-Z0-9-]+)/g;
  let tagMatch: RegExpExecArray | null;
  while ((tagMatch = tagPattern.exec(remaining)) !== null) {
    result.tags.push(`#${tagMatch[1].toLowerCase()}`);
  }
  remaining = remaining.replace(tagPattern, '').trim();

  // ── Priority: p1/p2/urgent/important ──
  // Only match at word boundaries, not inside words
  const priorityPatterns: Array<{ pattern: RegExp; value: TaskPriority }> = [
    { pattern: /\b(?:p1|urgent)\b/i, value: 'urgent' },
    { pattern: /\b(?:p2|important)\b/i, value: 'important' },
    { pattern: /\bp3\b/i, value: 'normal' },
  ];
  for (const { pattern, value } of priorityPatterns) {
    if (pattern.test(remaining)) {
      result.priority = value;
      remaining = remaining.replace(pattern, '').trim();
      break;
    }
  }

  // ── Energy: "high energy", "low energy", "quick" ──
  const energyPatterns: Array<{ pattern: RegExp; value: EnergyLevel }> = [
    { pattern: /\bhigh\s+energy\b/i, value: 'high' },
    { pattern: /\blow\s+energy\b/i, value: 'low' },
    { pattern: /\bquick\b/i, value: 'low' },
    { pattern: /\bdeep\s+work\b/i, value: 'high' },
  ];
  for (const { pattern, value } of energyPatterns) {
    if (pattern.test(remaining)) {
      result.energy = value;
      remaining = remaining.replace(pattern, '').trim();
      break;
    }
  }

  // ── Dates: only at start/end of string or after prepositions ──
  // This prevents "the Friday meeting" from parsing Friday as a date
  const datePatterns: Array<{ pattern: RegExp; label: string; compute: () => string }> = [
    {
      pattern: /(?:^|\b(?:by|on|due|for)\s+)today\b/i,
      label: 'Today',
      compute: () => todayStr(),
    },
    {
      pattern: /(?:^|\b(?:by|on|due|for)\s+)tomorrow\b/i,
      label: 'Tomorrow',
      compute: () => offsetDateStr(1),
    },
    {
      pattern: /(?:^|\b(?:by|on|due|for)\s+)next\s+week\b/i,
      label: 'Next Week',
      compute: () => nextMondayStr(),
    },
    ...dayPatterns(),
  ];

  for (const { pattern, label, compute } of datePatterns) {
    if (pattern.test(remaining)) {
      result.date = compute();
      result.dateLabel = label;
      remaining = remaining.replace(pattern, '').trim();
      break;
    }
  }

  // Clean up extra whitespace
  result.cleanTitle = remaining.replace(/\s{2,}/g, ' ').trim();

  return result;
}

// ── Helpers ──

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

function todayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function offsetDateStr(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function nextMondayStr(): string {
  const d = new Date();
  const day = d.getDay();
  const daysUntilMon = day === 0 ? 1 : 8 - day;
  d.setDate(d.getDate() + daysUntilMon);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function dayPatterns(): Array<{ pattern: RegExp; label: string; compute: () => string }> {
  const days = [
    'sunday', 'monday', 'tuesday', 'wednesday',
    'thursday', 'friday', 'saturday',
  ];
  const shorts = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

  return days.map((name, i) => ({
    pattern: new RegExp(
      `(?:^|\\b(?:by|on|due|for)\\s+)(?:${name}|${shorts[i]})\\b`,
      'i',
    ),
    label: name.charAt(0).toUpperCase() + name.slice(1),
    compute: () => {
      const d = new Date();
      const current = d.getDay();
      const daysAhead = (i - current + 7) % 7 || 7;
      d.setDate(d.getDate() + daysAhead);
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    },
  }));
}
