import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';

import { routes } from './app.routes';
import { provideHttpClient , withInterceptors } from '@angular/common/http';
import { authInterceptor } from '../app/core/interceptors/auth.interceptor';
import { errorInterceptor } from '../app/core/interceptors/error.interceptor';
import { loadingInterceptor } from '../app/core/interceptors/loading.interceptor';
import { AuthService } from './core/service/auth';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(withInterceptors([loadingInterceptor, authInterceptor, errorInterceptor]))
  ]
};
