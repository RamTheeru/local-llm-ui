import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';

export interface FriendlyError extends Error {
  status?: number;
  errorId?: string;
  code?: string;
}

export const errorInterceptor: HttpInterceptorFn = (request, next) =>
  next(request).pipe(
    catchError((error: HttpErrorResponse) => {
      let message = 'Something went wrong while processing your request. Please try again.';
      if (error.status === 0) {
        message = 'Unable to reach the configured service. Please check your connection settings.';
      } else if (error.status === 408 || error.status === 504) {
        message = 'The AI service is taking longer than expected. Please try again.';
      } else if (error.status === 401 || error.status === 403) {
        message = 'The service rejected the request. Please check the connection configuration.';
      } else if (error.status >= 500) {
        message = 'The AI service is unavailable right now. Please try again.';
      }
      const payload = error.error as { message?: string; code?: string; errorId?: string } | null;
      const friendly = new Error(payload?.message || message) as FriendlyError;
      friendly.status = error.status;
      friendly.errorId = payload?.errorId;
      friendly.code = payload?.code;
      return throwError(() => friendly);
    }),
  );
