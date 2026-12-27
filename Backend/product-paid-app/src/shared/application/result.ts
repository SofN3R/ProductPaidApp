export type Result<T, E> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: E };

export const success = <T>(value: T): Result<T, never> => ({ ok: true, value });
export const failure = <E>(error: E): Result<never, E> => ({ ok: false, error });

export async function andThenAsync<T, E, U, F>(
  result: Result<T, E>,
  next: (value: T) => Promise<Result<U, F>>,
): Promise<Result<U, E | F>> {
  if (!result.ok) return { ok: false, error: result.error };
  return next(result.value);
}
