export type ProblemDetails = {
  title?: string;
  detail?: string;
  status?: number;
  errors?: Record<string, string[]>;
};

export class ApiError extends Error {
  readonly status: number;
  readonly fieldErrors: Record<string, string[]>;

  constructor(status: number, problem?: ProblemDetails) {
    const fallback =
      status === 0 ? 'Cannot reach the server.'
        : status === 404 ? 'The requested resource was not found.'
          : status === 429 ? 'Too many requests. Please wait a moment.'
            : status >= 500 ? 'The server had a problem. Please try again.'
              : 'Something went wrong.';

    super(problem?.detail ?? problem?.title ?? fallback);
    this.status = status;
    this.fieldErrors = problem?.errors ?? {};
  }
}