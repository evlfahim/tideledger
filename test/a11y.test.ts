import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const html = readFileSync('index.html', 'utf8');
const css = readFileSync('src/ui/style.css', 'utf8');

describe('accessibility & mobile', () => {
  it('has skip link and lang', () => {
    expect(html).toContain('lang="en"');
    expect(html).toContain('class="skip-link"');
  });
  it('has viewport meta with viewport-fit', () => {
    expect(html).toMatch(/name="viewport"[^>]*viewport-fit=cover/);
  });
  it('overlay is a labelled dialog', () => {
    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-labelledby="overlay-title"');
  });
  it('event log and best line are live regions', () => {
    expect(html).toContain('id="event-log" aria-live="polite"');
    expect(html).toContain('id="best-line" aria-live="polite"');
  });
  it('reduced-motion media query present', () => {
    expect(css).toContain('prefers-reduced-motion: reduce');
  });
  it('mobile breakpoints present', () => {
    expect(css).toContain('@media (max-width: 480px)');
    expect(css).toContain('@media (max-width: 720px)');
  });
  it('touch targets >= 48px', () => {
    expect(css).toContain('min-height: 48px');
  });
});
