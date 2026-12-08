import { AbstractControl, ValidationErrors, ValidatorFn, AsyncValidatorFn } from '@angular/forms';
import { Observable, catchError, map, of, switchMap, timer } from 'rxjs';

/** Custom sync validator: rejects consecutive whitespace. */
export function noConsecutiveSpaces(control: AbstractControl): ValidationErrors | null {
  const value = control.value;
  if (typeof value === 'string' && /\s{2,}/.test(value)) {
    return { consecutiveSpaces: true };
  }
  return null;
}

/** Cross-field validator: CRITICAL priority requires a description of at least 20 chars. */
export function criticalNeedsDescription(group: AbstractControl): ValidationErrors | null {
  const priority = group.get('priority')?.value;
  const description = group.get('description')?.value;
  if (priority === 'CRITICAL' && (!description || description.trim().length < 20)) {
    return { criticalDescription: true };
  }
  return null;
}

/**
 * Async validator factory: debounces, calls the provided check function,
 * and flags the control if the value already exists.
 */
export function uniqueValueValidator(
  checkExists: (value: string) => Observable<boolean>
): AsyncValidatorFn {
  return (control: AbstractControl): Observable<ValidationErrors | null> => {
    const value = control.value;
    if (!value || typeof value !== 'string' || value.length < 3) {
      return of(null);
    }
    return timer(400).pipe(
      switchMap(() => checkExists(value)),
      map((exists) => (exists ? { valueExists: true } : null)),
      catchError(() => of(null))
    );
  };
}
