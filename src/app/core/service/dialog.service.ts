import { Injectable, ViewContainerRef, createComponent, EnvironmentInjector, inject } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { ConfirmDialog } from '../../shared/components/confirm-dialog/confirm-dialog';

@Injectable({ providedIn: 'root' })
export class DialogService {
  private host: ViewContainerRef | null = null;
  private injector = inject(EnvironmentInjector);

  /** Called once by the layout to provide a mount point for dynamic dialogs. */
  registerHost(vcr: ViewContainerRef) {
    this.host = vcr;
  }

  /** Dynamically creates ConfirmDialog via ViewContainerRef.createComponent. */
  confirm(message: string): Observable<boolean> {
    return new Observable((subscriber) => {
      if (!this.host) {
        subscriber.next(false);
        subscriber.complete();
        return;
      }

      const ref = this.host.createComponent(ConfirmDialog, {
        environmentInjector: this.injector,
      });
      ref.setInput('message', message);

      const done = new Subject<boolean>();
      ref.instance.confirmed.subscribe(() => done.next(true));
      ref.instance.cancelled.subscribe(() => done.next(false));

      done.subscribe((result) => {
        ref.destroy();
        subscriber.next(result);
        subscriber.complete();
      });
    });
  }
}
