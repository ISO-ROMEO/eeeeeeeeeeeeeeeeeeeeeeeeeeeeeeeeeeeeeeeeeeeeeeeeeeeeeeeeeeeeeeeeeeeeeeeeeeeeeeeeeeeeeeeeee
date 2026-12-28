import { beforeEach, describe, expect, it } from 'vitest';
import {
  buildErrorFingerprint,
  classifyErrorSeverity,
  formatErrorReportForCopy,
  resetErrorReporterSessionStateForTest,
  sanitizeErrorText,
  sanitizeStackSnippet,
  shouldIgnoreRuntimeError,
} from '../services/errorReporter';

describe('errorReporter sanitizers and rules', () => {
  beforeEach(() => {
    resetErrorReporterSessionStateForTest();
  });

  it('redacts emails, Bearer tokens, JWTs, API keys, and query secrets', () => {
    const raw =
      'Failed for user test@example.com with Bearer abc.def.ghi and token=supersecret123 AIzaSyFakeKey12345678901234567890 eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.dozjgNryP4J3jVmNHl0w5N_XgL0n3I9PlFUP0THsR8U';
    const clean = sanitizeErrorText(raw);
    expect(clean).not.toContain('test@example.com');
    expect(clean).not.toContain('supersecret123');
    expect(clean).not.toContain('AIzaSyFakeKey');
    expect(clean).not.toContain('eyJhbGciOiJIUzI1NiI');
    expect(clean).toContain('[بريد محجوب]');
    expect(clean).toContain('[رمز محجوب]');
    expect(clean).toContain('[مفتاح محجوب]');
  });

  it('neutralizes external service brand names in sanitized error messages', () => {
    const clean = sanitizeErrorText('Google Drive failed while syncing Firebase Firestore via GitHub');
    expect(clean).not.toMatch(/Google Drive|Firebase|Firestore|GitHub/i);
    expect(clean).toContain('التخزين السحابي');
    expect(clean).toContain('الخدمة السحابية');
  });

  it('sanitizes stack traces by removing origins, emails, and query tokens', () => {
    const stack =
      'Error: boom\n at load (https://example.com/assets/app.js?token=secret999:10:5)\n user=owner@example.com';
    const clean = sanitizeStackSnippet(stack);
    expect(clean).not.toContain('https://example.com');
    expect(clean).not.toContain('secret999');
    expect(clean).not.toContain('owner@example.com');
  });

  it('ignores benign browser noise while keeping real runtime errors', () => {
    expect(shouldIgnoreRuntimeError('ResizeObserver loop limit exceeded')).toBe(true);
    expect(shouldIgnoreRuntimeError('NotAllowedError: play() failed')).toBe(true);
    expect(shouldIgnoreRuntimeError('AbortError: The operation was aborted')).toBe(true);
    expect(shouldIgnoreRuntimeError('TypeError: Cannot read properties of undefined')).toBe(false);
    expect(shouldIgnoreRuntimeError('ChunkLoadError: Loading chunk 42 failed')).toBe(false);
  });

  it('builds stable fingerprints across numeric ids and classifies severities accurately', () => {
    const fp1 = buildErrorFingerprint('audio_engine', 'Failed to decode track 12', '/read/2');
    const fp2 = buildErrorFingerprint('audio_engine', 'Failed to decode track 98', '/read/2');
    expect(fp1).toBe(fp2);
    expect(classifyErrorSeverity('react_boundary', 'crash')).toBe('critical');
    expect(classifyErrorSeverity('window_error', 'ChunkLoadError: missing')).toBe('critical');
    expect(classifyErrorSeverity('video_player', 'decode error')).toBe('medium');
    expect(classifyErrorSeverity('manual', 'test')).toBe('medium');
  });

  it('formats error reports cleanly in Arabic for clipboard copy', () => {
    const formatted = formatErrorReportForCopy({
      id: 'er_1',
      fingerprint: 'err_12345678',
      severity: 'critical',
      source: 'react_boundary',
      status: 'open',
      message: 'تعذّر عرض الصفحة',
      stackSnippet: 'at ReaderPage',
      route: '/read/18',
      platform: 'capacitor-android',
      appVersion: '1.3.24',
      userRole: 'listener',
      createdAt: 1735340000000,
    });
    expect(formatted).toContain('1.3.24');
    expect(formatted).toContain('حرج');
    expect(formatted).toContain('/read/18');
    expect(formatted).toContain('تعذّر عرض الصفحة');
  });
});
