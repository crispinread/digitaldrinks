/**
 * Reads src/styles/tokens.css so the style guide shows exactly what the site
 * uses. Groups come from comments like /* @group Brand colours *\/ and each
 * token's label from the comment after it.
 */
import tokensCss from '../styles/tokens.css?raw';

export interface Token {
  name: string;
  value: string;
  label: string;
  note: string;
}

export interface TokenGroup {
  name: string;
  tokens: Token[];
}

export function readTokens(): TokenGroup[] {
  const groups: TokenGroup[] = [];
  for (const line of tokensCss.split('\n')) {
    const group = line.match(/\/\*\s*@group\s+(.+?)\s*\*\//);
    if (group) {
      groups.push({ name: group[1], tokens: [] });
      continue;
    }
    const token = line.match(/^\s*(--[\w-]+):\s*(.+?);\s*(?:\/\*\s*(.+?)\s*\*\/)?\s*$/);
    if (token && groups.length) {
      const [label, ...rest] = (token[3] ?? token[1]).split(':');
      groups.at(-1)!.tokens.push({ name: token[1], value: token[2], label: label.trim(), note: rest.join(':').trim() });
    }
  }
  return groups;
}

/** WCAG contrast ratio between two hex colours, e.g. 7.2 */
export function contrast(a: string, b: string): number {
  const lum = (hex: string) => {
    const [r, g, b] = (hex.replace('#', '').match(/../g) ?? []).map((c) => {
      const v = parseInt(c, 16) / 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return Math.round(((hi + 0.05) / (lo + 0.05)) * 10) / 10;
}
