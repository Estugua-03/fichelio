import { AbstractControl, ValidationErrors } from '@angular/forms';

export function nameValidator(control: AbstractControl): ValidationErrors | null {
  const name = typeof control.value === 'string' ? control.value.trim() : '';
  return name.length >= 2 && name.length <= 80 ? null : { invalidName: true };
}
