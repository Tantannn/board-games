export type RequestState =
  | { readonly status: 'idle' }
  | { readonly status: 'pending' }
  | { readonly status: 'error'; readonly message: string };

export const IDLE: RequestState = { status: 'idle' };
export const PENDING: RequestState = { status: 'pending' };

export const failed = (e: unknown, fallback: string): RequestState => ({
  status: 'error',
  message: e instanceof Error ? e.message : fallback,
});
