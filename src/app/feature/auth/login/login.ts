import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../../core/service/auth';
import { Subject } from 'rxjs/internal/Subject';
import { EMPTY } from 'rxjs/internal/observable/empty';
import { catchError } from 'rxjs/internal/operators/catchError';
import { exhaustMap } from 'rxjs/internal/operators/exhaustMap';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class Login {
  private fb = inject(NonNullableFormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  loading = signal(false);
  error = signal<string | null>(null);
  private submit$ = new Subject<void>();

  loginForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  get email() {
    return this.loginForm.controls.email;
  }

  get password() {
    return this.loginForm.controls.password;
  }


  constructor() {
    this.submit$.pipe(
      exhaustMap(() => {
        this.loading.set(true);
        this.error.set(null);

        return this.auth.login(this.loginForm.getRawValue()).pipe(
          catchError(() => {
            this.error.set('Invalid email or password');
            this.loading.set(false);
            return EMPTY;   // swallow the error so the stream stays alive
          })
        );
      }),
     takeUntilDestroyed()   // auto-unsubscribe when the component is destroyed
    ).subscribe(() => {
      const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') || '/dashboard';
      this.router.navigateByUrl(returnUrl);
    });
  }


  submit() {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }
    
    this.loading.set(true);
    this.error.set(null);
/* Old way , It has been enhanced with exhaustMap */
    /* this.auth.login(this.loginForm.getRawValue()).subscribe({
      next: (response) => {
      
       console.log('Login successful');
       console.log('response:', response);
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') || '/dashboard';
        this.router.navigateByUrl(returnUrl);
      },
      error: () => {
        this.error.set('Invalid email or password');
        this.loading.set(false);
      },
    }); */

     this.submit$.next(); 
  }
}