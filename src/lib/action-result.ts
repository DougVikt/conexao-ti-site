export type ActionSuccess<T = undefined> = { ok: true; message?: string; data?: T };
export type ActionFailure = {
  ok: false;
  message: string;
  code?: string;
  fieldErrors?: Record<string, string>;
};
export type ActionResult<T = undefined> = ActionSuccess<T> | ActionFailure;

/** Resultado genérico aceito por formulários client (useActionState). */
export type AnyActionResult = ActionResult<unknown>;

export function validationError(fieldErrors: Record<string, string>, message = "Verifique os campos destacados."): ActionResult<never> {
  return { ok: false, message, fieldErrors };
}

export function fail(message: string, code?: string, fieldErrors?: Record<string, string>): ActionResult<never> {
  return { ok: false, message, code, fieldErrors };
}

/**
 * Extrai o primeiro erro por campo a partir de issues do Zod.
 */
export function fieldErrorsFromIssues(issues: { path: PropertyKey[]; message: string }[]): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of issues) {
    const key = issue.path.map(String).join(".") || "form";
    if (!errors[key]) errors[key] = issue.message;
  }
  return errors;
}
