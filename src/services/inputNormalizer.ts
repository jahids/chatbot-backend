export interface NormalizedInput {
  trimmed: string;
  tooLong: boolean;
  empty: boolean;
}

export function normalizeUserText(raw: string, maxChars: number): NormalizedInput {
  const trimmed = (raw || '').trim();
  const empty = trimmed.length === 0;
  const tooLong = trimmed.length > maxChars;
  return { trimmed, tooLong, empty };
}

export function isAffirmative(text: string): boolean {
  const s = text.trim().toLowerCase();
  return ['yes', 'y', 'yeah', 'yep', 'sure', 'ok', 'okay', 'confirm'].includes(s);
}

export function isNegative(text: string): boolean {
  const s = text.trim().toLowerCase();
  return ['no', 'n', 'nope', 'cancel', 'not now'].includes(s);
}


