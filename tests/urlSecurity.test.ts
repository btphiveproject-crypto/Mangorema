/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, it } from 'vitest';
import {
  sanitizeImageUrl,
  sanitizeSafeHttpUrl,
  sanitizeStoredMediaUrl,
} from '../src/utils/urlSecurity.ts';

describe('urlSecurity XSS & Media Sanitization', () => {
  it('allows safe http/https URLs and rejects javascript/data/control schemes', () => {
    expect(sanitizeSafeHttpUrl('https://mangorema.ga/parks/ivindo')).toBe(
      'https://mangorema.ga/parks/ivindo',
    );
    expect(sanitizeSafeHttpUrl('javascript:alert(1)')).toBeUndefined();
    expect(sanitizeSafeHttpUrl('vbscript:msgbox(1)')).toBeUndefined();
    expect(sanitizeSafeHttpUrl('data:text/html,<script>alert(1)</script>')).toBeUndefined();
    expect(sanitizeSafeHttpUrl('https://evil.com/\u0000path')).toBeUndefined();
  });

  it('guards image URLs against SVG XSS and path traversal while permitting valid raster images', () => {
    expect(
      sanitizeImageUrl('data:image/svg+xml;base64,PHN2Zy8+', {
        allowDataImage: true,
        fallback: '/logo-badge.png',
      }),
    ).toBe('/logo-badge.png');

    expect(
      sanitizeImageUrl('data:image/png;base64,iVBORw0KGgo=', {
        allowDataImage: true,
      }),
    ).toBe('data:image/png;base64,iVBORw0KGgo=');

    expect(sanitizeImageUrl('/assets/parks/mondah.jpg')).toBe('/assets/parks/mondah.jpg');
    expect(sanitizeImageUrl('/assets/../etc/passwd', { fallback: '/fallback.png' })).toBe(
      '/fallback.png',
    );
  });

  it('rejects data/blob URIs for Firestore stored media URLs', () => {
    expect(sanitizeStoredMediaUrl('data:image/png;base64,iVBORw0KGgo=')).toBeUndefined();
    expect(sanitizeStoredMediaUrl('blob:https://mangorema.ga/1234')).toBeUndefined();
    expect(sanitizeStoredMediaUrl('https://firebasestorage.googleapis.com/v0/b/x/o/a.jpg')).toBe(
      'https://firebasestorage.googleapis.com/v0/b/x/o/a.jpg',
    );
  });
});
