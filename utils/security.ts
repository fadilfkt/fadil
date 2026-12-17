import { expect, test } from '@playwright/test';
import { ENV } from './env';

/**
 * Security-check helpers.
 *
 * Two kinds of checks exist in this framework:
 *  - BEHAVIOUR checks (XSS, SQLi, session handling, enumeration ...) always assert.
 *  - HARDENING checks (missing headers, cookie flags ...) are "findings". By default they are
 *    attached to the report as annotations (audit mode) so a public demo site does not turn the
 *    pipeline red; set STRICT_SECURITY=true to make any finding fail the test (enforce mode).
 */

export type Severity = 'high' | 'medium' | 'low' | 'info';

export interface Finding {
  id: string;
  severity: Severity;
  title: string;
  detail: string;
}

/** Record findings in the HTML report; fail the test only in strict mode. */
export async function recordFindings(findings: Finding[]): Promise<void> {
  const info = test.info();
  for (const f of findings) {
    info.annotations.push({
      type: `security-finding:${f.severity}`,
      description: `${f.id} - ${f.title}: ${f.detail}`,
    });
  }
  await info.attach('security-findings.json', {
    body: JSON.stringify({ mode: ENV.strictSecurity ? 'strict' : 'audit', findings }, null, 2),
    contentType: 'application/json',
  });
  if (ENV.strictSecurity) {
    expect(findings, `Security findings (strict mode): ${findings.map((f) => f.id).join(', ')}`).toEqual([]);
  }
}

type Headers = Record<string, string>;

export function auditSecurityHeaders(headers: Headers, opts: { https: boolean }): Finding[] {
  const findings: Finding[] = [];
  const missing = (id: string, severity: Severity, header: string, why: string) =>
    findings.push({ id, severity, title: `Missing ${header}`, detail: why });

  if (opts.https && !headers['strict-transport-security']) {
    missing('HDR-HSTS', 'medium', 'Strict-Transport-Security', 'Browsers are not told to enforce HTTPS.');
  }
  if (!headers['content-security-policy']) {
    missing('HDR-CSP', 'medium', 'Content-Security-Policy', 'No policy limits script/style/frame sources (XSS defence in depth).');
  }
  const frameProtected =
    Boolean(headers['x-frame-options']) || /frame-ancestors/i.test(headers['content-security-policy'] ?? '');
  if (!frameProtected) {
    missing('HDR-XFO', 'medium', 'X-Frame-Options / CSP frame-ancestors', 'Page can be framed (clickjacking).');
  }
  if (!/nosniff/i.test(headers['x-content-type-options'] ?? '')) {
    missing('HDR-XCTO', 'low', 'X-Content-Type-Options: nosniff', 'Browsers may MIME-sniff responses.');
  }
  if (!headers['referrer-policy']) {
    missing('HDR-REF', 'low', 'Referrer-Policy', 'Full URLs may leak to third parties via the Referer header.');
  }
  if (!headers['permissions-policy']) {
    missing('HDR-PERM', 'low', 'Permissions-Policy', 'Browser features are not explicitly restricted.');
  }
  return findings;
}

/** Patterns that must never appear in user-facing error output. */
export const LEAKAGE_PATTERNS: RegExp[] = [
  /stack ?trace/i,
  /traceback \(most recent call last\)/i,
  /exception in thread|unhandled exception/i,
  /at\s+[\w.<>$]+\s+\(.*:\d+:\d+\)/, // JavaScript stack frame
  /you have an error in your sql syntax/i,
  /sqlstate\[/i,
  /\bora-\d{5}\b/i,
  /\/var\/www|\/usr\/src\/app|\/home\/\w+\/|[A-Z]:\\(?:Users|inetpub)/,
  /node_modules/i,
];

export function findLeaks(text: string): string[] {
  return LEAKAGE_PATTERNS.filter((p) => p.test(text)).map((p) => p.source);
}
