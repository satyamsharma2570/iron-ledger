import { formatDate, htmlToText, parseISODate, toISODate, uid } from '../../utils/helpers';

describe('date helpers', () => {
  it('toISODate uses LOCAL time, zero-padded', () => {
    expect(toISODate(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });

  it('parseISODate and toISODate round-trip', () => {
    expect(toISODate(parseISODate('2026-12-09'))).toBe('2026-12-09');
  });

  it('formatDate produces a readable string containing day and year', () => {
    const out = formatDate('2026-03-07');
    expect(out).toContain('2026');
    expect(out).toContain('7');
  });
});

describe('htmlToText', () => {
  it('strips tags and returns text only', () => {
    expect(htmlToText('<p>Keep your <b>back</b> straight</p>')).toBe('Keep your back straight');
  });

  it('never executes markup', () => {
    window.__pwned = false;
    htmlToText('<img src=x onerror="window.__pwned = true">');
    expect(window.__pwned).toBe(false);
  });

  it('handles empty input', () => {
    expect(htmlToText()).toBe('');
    expect(htmlToText('')).toBe('');
  });
});

describe('uid', () => {
  it('generates distinct ids', () => {
    const ids = new Set(Array.from({ length: 200 }, uid));
    expect(ids.size).toBe(200);
  });
});
