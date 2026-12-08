import { Component, Input, forwardRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

@Component({
  selector: 'app-tag-picker',
  imports: [FormsModule],
  template: `
    <div class="tag-picker">
      @for (tag of tags; track tag) {
        <span class="tag">
          {{ tag }}
          <button type="button" (click)="remove(tag)" [disabled]="isDisabled">×</button>
        </span>
      }
      <input
        type="text"
        [(ngModel)]="inputValue"
        [placeholder]="placeholder"
        [disabled]="isDisabled"
        (keydown.enter)="add($event)"
        (blur)="markAsTouched()"
      />
    </div>
  `,
  styles: [`
    .tag-picker {
      display: flex;
      flex-wrap: wrap;
      gap: 0.4rem;
      padding: 0.4rem;
      border: 1px solid #ccc;
      border-radius: 4px;
      min-height: 40px;
      align-items: center;
    }
    .tag {
      background: #e3f2fd;
      color: #1565c0;
      padding: 0.15rem 0.5rem;
      border-radius: 12px;
      font-size: 0.85rem;
      display: inline-flex;
      align-items: center;
      gap: 0.3rem;
    }
    .tag button {
      background: none;
      border: none;
      cursor: pointer;
      font-size: 1rem;
      line-height: 1;
      padding: 0;
    }
    input {
      border: none;
      outline: none;
      flex: 1;
      min-width: 120px;
      font: inherit;
    }
  `],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => TagPicker),
      multi: true,
    },
  ],
})
export class TagPicker implements ControlValueAccessor {
  @Input() placeholder = 'Add a tag…';

  tags: string[] = [];
  inputValue = '';
  isDisabled = false;

  private onChangeFn: (value: string[]) => void = () => {};
  private onTouchedFn: () => void = () => {};

  writeValue(value: string[] | null): void {
    this.tags = value ?? [];
  }

  registerOnChange(fn: (value: string[]) => void): void {
    this.onChangeFn = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouchedFn = fn;
  }

  markAsTouched(): void {
    this.onTouchedFn();
  }

  setDisabledState(isDisabled: boolean): void {
    this.isDisabled = isDisabled;
  }

  add(event: Event): void {
    event.preventDefault();
    const tag = this.inputValue.trim();
    if (tag && !this.tags.includes(tag)) {
      this.tags = [...this.tags, tag];
      this.onChangeFn(this.tags);
    }
    this.inputValue = '';
  }

  remove(tag: string): void {
    this.tags = this.tags.filter((t) => t !== tag);
    this.onChangeFn(this.tags);
  }
}
