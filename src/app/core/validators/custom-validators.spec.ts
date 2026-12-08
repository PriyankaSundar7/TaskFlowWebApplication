import { describe, it, expect } from 'vitest';
import { FormControl } from '@angular/forms';
import { noConsecutiveSpaces, criticalNeedsDescription } from './custom-validators';

describe('noConsecutiveSpaces', () => {
  it('returns null for valid text', () => {
    const control = new FormControl('hello world');
    expect(noConsecutiveSpaces(control)).toBeNull();
  });

  it('returns error for consecutive spaces', () => {
    const control = new FormControl('hello  world');
    expect(noConsecutiveSpaces(control)).toEqual({ consecutiveSpaces: true });
  });

  it('returns null for empty value', () => {
    const control = new FormControl('');
    expect(noConsecutiveSpaces(control)).toBeNull();
  });
});

describe('criticalNeedsDescription', () => {
  function makeGroup(priority: string, description: string) {
    return {
      get: (name: string) =>
        name === 'priority'
          ? { value: priority }
          : name === 'description'
            ? { value: description }
            : null,
    } as any;
  }

  it('passes when priority is not CRITICAL', () => {
    expect(criticalNeedsDescription(makeGroup('LOW', ''))).toBeNull();
  });

  it('passes when CRITICAL has long description', () => {
    expect(criticalNeedsDescription(makeGroup('CRITICAL', 'a'.repeat(25)))).toBeNull();
  });

  it('fails when CRITICAL has short description', () => {
    expect(criticalNeedsDescription(makeGroup('CRITICAL', 'short'))).toEqual({
      criticalDescription: true,
    });
  });
});
