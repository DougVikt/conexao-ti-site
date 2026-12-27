"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  useActionState,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { loginAction } from "@/app/(auth)/actions";
import { ACCESS_KEY_LENGTH, formatAccessKey, parseAccessKey } from "@/lib/auth/access-key";
import {
  AUTH_ALERT_CLASS,
  AUTH_ALERT_ICON,
  EMAIL_ALREADY_REGISTERED_MESSAGE,
  type AuthNotice,
  type AuthNoticeKind,
} from "@/lib/auth/notices";
import { PasswordInput, PasswordStrengthMeter } from "./form-controls";

export type AuthMode = "entrar" | "cadastro";

interface AuthTabsProps {
  initialMode: AuthMode;
  initialNotice: AuthNotice | null;
  initialEmail: string;
  next: string | null;
}

const GENERIC_SIGNUP_ERROR = "Não foi possível concluir o cadastro agora. Tente novamente em instantes.";

interface SignupApiResponse {
  ok?: boolean;
  message?: string;
  code?: string;
  fieldErrors?: Record<string, string>;
}

/* -------------------------------------------------------------------------- */
/* Aviso com foco                                                            */
/* -------------------------------------------------------------------------- */

function AuthNoticeBanner({ notice }: { notice: AuthNotice }) {
  const ref = useRef<HTMLDivElement>(null);
  const isUrgent = notice.kind === "error" || notice.kind === "warn";

  useEffect(() => {
    // Foco no aviso quando presente, sem preencher senha nem roubar foco de campo.
    ref.current?.focus({ preventScroll: true });
    ref.current?.scrollIntoView({ block: "nearest" });
  }, [notice.kind, notice.message]);

  return (
    <div
      ref={ref}
      tabIndex={-1}
      className={`${AUTH_ALERT_CLASS[notice.kind]} flex items-start gap-2 outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]`}
      role={isUrgent ? "alert" : "status"}
      aria-live={isUrgent ? "assertive" : "polite"}
    >
      <i className={`bi ${AUTH_ALERT_ICON[notice.kind]} mt-0.5 shrink-0`} aria-hidden="true" />
      <span>{notice.message}</span>
    </div>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1 text-[0.8rem] text-red-300" role="alert">
      {message}
    </p>
  );
}

/* -------------------------------------------------------------------------- */
/* Aba Entrar                                                                 */
/* -------------------------------------------------------------------------- */

interface LoginFormProps {
  email: string;
  onEmailChange: (value: string) => void;
  next: string | null;
}

function LoginForm({ email, onEmailChange, next }: LoginFormProps) {
  const [state, formAction, isPending] = useActionState(loginAction, null);
  const [password, setPassword] = useState("");
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);

  const fieldErrors = state && !state.ok ? state.fieldErrors ?? {} : {};
  const generalError = state && !state.ok && state.code !== "validation_error" ? state.message : null;
  const validationMessage =
    state && !state.ok && state.code === "validation_error" ? state.message : null;

  useEffect(() => {
    if (!state) return;
    if (state.ok) return;
    if (state.fieldErrors?.email) {
      emailRef.current?.focus();
    } else if (state.fieldErrors?.password) {
      passwordRef.current?.focus();
    } else {
      alertRef.current?.focus({ preventScroll: true });
    }
  }, [state]);

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      {next ? <input type="hidden" name="next" value={next} /> : null}

      {generalError ? (
        <div
          ref={alertRef}
          tabIndex={-1}
          className="ct-alert ct-alert-error flex items-start gap-2 outline-none"
          role="alert"
          aria-live="assertive"
        >
          <i className="bi bi-exclamation-octagon mt-0.5 shrink-0" aria-hidden="true" />
          <span>{generalError}</span>
        </div>
      ) : null}

      {validationMessage && !generalError ? (
        <div className="ct-alert ct-alert-error flex items-start gap-2" role="alert">
          <i className="bi bi-exclamation-octagon mt-0.5 shrink-0" aria-hidden="true" />
          <span>{validationMessage}</span>
        </div>
      ) : null}

      <div>
        <label htmlFor="login-email" className="ct-label">
          E-mail
        </label>
        <input
          ref={emailRef}
          id="login-email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => onEmailChange(event.target.value)}
          className="ct-input"
          placeholder="voce@email.com"
          aria-invalid={fieldErrors.email ? "true" : undefined}
          aria-describedby={fieldErrors.email ? "login-email-error" : undefined}
        />
        <FieldError id="login-email-error" message={fieldErrors.email} />
      </div>

      <PasswordInput
        ref={passwordRef}
        id="login-password"
        name="password"
        label="Senha"
        autoComplete="current-password"
        required
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        error={fieldErrors.password}
        hint={
          <Link
            href="/recuperar-senha"
            className="text-[0.78rem] font-semibold text-[var(--brand-primary)] hover:underline"
          >
            Esqueci minha senha
          </Link>
        }
      />

      <button type="submit" className="btn-cta-primary w-full" disabled={isPending} aria-busy={isPending}>
        {isPending ? (
          <>
            <span className="inline-block w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin" aria-hidden="true" />
            Entrando…
          </>
        ) : (
          <>
            <i className="bi bi-box-arrow-in-right" aria-hidden="true" />
            Entrar
          </>
        )}
      </button>
    </form>
  );
}

/* -------------------------------------------------------------------------- */
/* Aba Criar conta                                                            */
/* -------------------------------------------------------------------------- */

interface SignupValues {
  full_name: string;
  email: string;
  password: string;
  password_confirm: string;
  access_key: string;
  accept_terms: boolean;
}

const EMPTY_SIGNUP: SignupValues = {
  full_name: "",
  email: "",
  password: "",
  password_confirm: "",
  access_key: "",
  accept_terms: false,
};

const ACCEPT_TERMS_MESSAGE = "É necessário aceitar os Termos de Uso e a Política de Privacidade para criar a conta.";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateSignupClient(values: SignupValues): Record<string, string> {
  const errors: Record<string, string> = {};
  const name = values.full_name.trim();
  if (name.length < 2) errors.full_name = "O nome completo deve ter pelo menos 2 caracteres.";
  else if (name.length > 100) errors.full_name = "O nome completo deve ter no máximo 100 caracteres.";

  const email = values.email.trim().toLowerCase();
  if (!email) errors.email = "Informe seu e-mail.";
  else if (email.length > 254 || !EMAIL_PATTERN.test(email)) errors.email = "Informe um e-mail válido.";

  if (values.password.length < 8) errors.password = "A senha deve ter pelo menos 8 caracteres.";
  else if (values.password.length > 72) errors.password = "A senha deve ter no máximo 72 caracteres.";

  if (!values.password_confirm) errors.password_confirm = "Confirme sua senha.";
  else if (values.password !== values.password_confirm) errors.password_confirm = "As senhas não coincidem.";

  if (!values.access_key.trim()) errors.access_key = "Informe o código de acesso.";
  else if (!parseAccessKey(values.access_key)) errors.access_key = "Código inválido ou indisponível.";

  if (!values.accept_terms) errors.accept_terms = ACCEPT_TERMS_MESSAGE;

  return errors;
}

const SIGNUP_FIELD_ORDER: (keyof SignupValues)[] = [
  "full_name",
  "email",
  "password",
  "password_confirm",
  "access_key",
  "accept_terms",
];

interface SignupFormProps {
  onEmailExists: (email: string) => void;
  onGoToLogin: () => void;
}

function SignupForm({ onEmailExists, onGoToLogin }: SignupFormProps) {
  const [values, setValues] = useState<SignupValues>(EMPTY_SIGNUP);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const successRef = useRef<HTMLDivElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);

  const fieldRefs = useRef<Record<keyof SignupValues, HTMLInputElement | null>>({
    full_name: null,
    email: null,
    password: null,
    password_confirm: null,
    access_key: null,
    accept_terms: null,
  });

  useEffect(() => {
    if (success) successRef.current?.focus({ preventScroll: true });
  }, [success]);

  function update<K extends keyof SignupValues>(key: K, value: SignupValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      if (!current[key]) return current;
      const nextErrors = { ...current };
      delete nextErrors[key];
      return nextErrors;
    });
  }

  function focusFirstError(nextErrors: Record<string, string>) {
    const first = SIGNUP_FIELD_ORDER.find((field) => nextErrors[field]);
    if (first) fieldRefs.current[first]?.focus();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const nextErrors = validateSignupClient(values);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setFormError("Verifique os campos destacados.");
      focusFirstError(nextErrors);
      return;
    }

    setPending(true);
    setFormError(null);
    setErrors({});

    const payload = {
      full_name: values.full_name.trim(),
      email: values.email.trim().toLowerCase(),
      password: values.password,
      password_confirm: values.password_confirm,
      access_key: values.access_key,
      accept_terms: values.accept_terms,
    };

    try {
      const response = await fetch("/api/cadastro", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
      });

      let body: SignupApiResponse | null = null;
      try {
        body = (await response.json()) as SignupApiResponse;
      } catch {
        body = null;
      }

      if (response.ok && body?.ok) {
        setSuccess(body.message ?? "Cadastro recebido. Verifique seu e-mail para confirmar a conta.");
        // Limpa senha, confirmação e código do estado; nunca vão para URL/storage.
        setValues((current) => ({
          ...current,
          email: payload.email,
          password: "",
          password_confirm: "",
          access_key: "",
          accept_terms: false,
        }));
        return;
      }

      if (response.status === 409 && body?.code === "email_already_registered") {
        setValues((current) => ({ ...current, password: "", password_confirm: "", access_key: "" }));
        setErrors({});
        setFormError(null);
        onEmailExists(payload.email);
        return;
      }

      const serverErrors = body?.fieldErrors ?? {};
      setErrors(serverErrors);
      setFormError(body?.message ?? GENERIC_SIGNUP_ERROR);
      if (Object.keys(serverErrors).length > 0) {
        focusFirstError(serverErrors);
      } else {
        alertRef.current?.focus({ preventScroll: true });
      }
    } catch {
      setFormError(GENERIC_SIGNUP_ERROR);
      alertRef.current?.focus({ preventScroll: true });
    } finally {
      setPending(false);
    }
  }

  if (success) {
    return (
      <div className="flex flex-col gap-4">
        <div
          ref={successRef}
          tabIndex={-1}
          className="ct-alert ct-alert-success flex items-start gap-2 outline-none"
          role="status"
          aria-live="polite"
        >
          <i className="bi bi-check-circle mt-0.5 shrink-0" aria-hidden="true" />
          <span>{success}</span>
        </div>
        <button type="button" className="btn-cta-secondary w-full" onClick={onGoToLogin}>
          <i className="bi bi-box-arrow-in-right" aria-hidden="true" />
          Ir para a aba Entrar
        </button>
      </div>
    );
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      {formError ? (
        <div
          ref={alertRef}
          tabIndex={-1}
          className="ct-alert ct-alert-error flex items-start gap-2 outline-none"
          role="alert"
          aria-live="assertive"
        >
          <i className="bi bi-exclamation-octagon mt-0.5 shrink-0" aria-hidden="true" />
          <span>{formError}</span>
        </div>
      ) : null}

      <div>
        <label htmlFor="signup-name" className="ct-label">
          Nome completo
        </label>
        <input
          ref={(element) => {
            fieldRefs.current.full_name = element;
          }}
          id="signup-name"
          name="full_name"
          type="text"
          autoComplete="name"
          required
          minLength={2}
          maxLength={100}
          value={values.full_name}
          onChange={(event) => update("full_name", event.target.value)}
          className="ct-input"
          placeholder="Seu nome completo"
          aria-invalid={errors.full_name ? "true" : undefined}
          aria-describedby={errors.full_name ? "signup-name-error" : undefined}
        />
        <FieldError id="signup-name-error" message={errors.full_name} />
      </div>

      <div>
        <label htmlFor="signup-email" className="ct-label">
          E-mail
        </label>
        <input
          ref={(element) => {
            fieldRefs.current.email = element;
          }}
          id="signup-email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          maxLength={254}
          value={values.email}
          onChange={(event) => update("email", event.target.value)}
          className="ct-input"
          placeholder="voce@email.com"
          aria-invalid={errors.email ? "true" : undefined}
          aria-describedby={errors.email ? "signup-email-error" : undefined}
        />
        <FieldError id="signup-email-error" message={errors.email} />
      </div>

      <div>
        <PasswordInput
          ref={(element) => {
            fieldRefs.current.password = element;
          }}
          id="signup-password"
          name="password"
          label="Senha"
          autoComplete="new-password"
          required
          minLength={8}
          maxLength={72}
          value={values.password}
          onChange={(event) => update("password", event.target.value)}
          error={errors.password}
          help="De 8 a 72 caracteres."
        />
        <PasswordStrengthMeter password={values.password} />
      </div>

      <PasswordInput
        ref={(element) => {
          fieldRefs.current.password_confirm = element;
        }}
        id="signup-password-confirm"
        name="password_confirm"
        label="Confirmar senha"
        autoComplete="new-password"
        required
        maxLength={72}
        value={values.password_confirm}
        onChange={(event) => update("password_confirm", event.target.value)}
        error={errors.password_confirm}
      />

      <div>
        <label htmlFor="signup-access-key" className="ct-label">
          Código de acesso
        </label>
        <input
          ref={(element) => {
            fieldRefs.current.access_key = element;
          }}
          id="signup-access-key"
          name="access_key"
          type="text"
          inputMode="text"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          required
          maxLength={40}
          value={values.access_key}
          onChange={(event) => update("access_key", event.target.value.toUpperCase())}
          onBlur={() => {
            const normalized = parseAccessKey(values.access_key);
            if (normalized) update("access_key", formatAccessKey(normalized));
          }}
          className="ct-input font-mono tracking-wider uppercase"
          placeholder="XXXX-XXXX-XXXX-XXXX-XXXX-XX"
          aria-invalid={errors.access_key ? "true" : undefined}
          aria-describedby={errors.access_key ? "signup-access-key-error" : "signup-access-key-help"}
        />
        <FieldError id="signup-access-key-error" message={errors.access_key} />
        <p id="signup-access-key-help" className="ct-help">
          Código de {ACCESS_KEY_LENGTH} caracteres fornecido pela administração. Você pode colar com espaços ou hífens.
        </p>
      </div>

      <div className="flex flex-col gap-1">
        <div className="flex items-start gap-2.5">
          <input
            ref={(element) => {
              fieldRefs.current.accept_terms = element;
            }}
            id="signup-accept-terms"
            name="accept_terms"
            type="checkbox"
            required
            checked={values.accept_terms}
            onChange={(event) => update("accept_terms", event.target.checked)}
            className="mt-1 h-4 w-4 shrink-0 accent-[var(--brand-primary)]"
            aria-invalid={errors.accept_terms ? "true" : undefined}
            aria-describedby={errors.accept_terms ? "signup-accept-terms-error" : undefined}
          />
          <label
            htmlFor="signup-accept-terms"
            className="text-[0.8rem] leading-relaxed text-[var(--text-muted)]"
          >
            Li e aceito os{" "}
            <Link
              href="/termos"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[var(--brand-primary)] hover:underline"
            >
              Termos de Uso
            </Link>{" "}
            e declaro ciência da{" "}
            <Link
              href="/privacidade"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[var(--brand-primary)] hover:underline"
            >
              Política de Privacidade
            </Link>
            .
          </label>
        </div>
        <FieldError id="signup-accept-terms-error" message={errors.accept_terms} />
      </div>

      <button type="submit" className="btn-cta-primary w-full" disabled={pending} aria-busy={pending}>
        {pending ? (
          <>
            <span className="inline-block w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin" aria-hidden="true" />
            Criando conta…
          </>
        ) : (
          <>
            <i className="bi bi-person-plus" aria-hidden="true" />
            Criar conta
          </>
        )}
      </button>

      <p className="text-[0.78rem] text-[var(--text-subtle)] text-center leading-relaxed">
        O tipo de conta (usuário ou administrador) é definido pelo código de acesso. Nenhuma sessão é criada antes de
        confirmar o e-mail.
      </p>
    </form>
  );
}

/* -------------------------------------------------------------------------- */
/* Abas Entrar / Criar conta                                                  */
/* -------------------------------------------------------------------------- */

export function AuthTabs({ initialMode, initialNotice, initialEmail, next }: AuthTabsProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [loginNotice, setLoginNotice] = useState<AuthNotice | null>(initialNotice);
  const [email, setEmail] = useState(initialEmail);

  const tabRefs = useRef<Record<AuthMode, HTMLButtonElement | null>>({ entrar: null, cadastro: null });

  const tabOrder = useMemo<AuthMode[]>(() => ["entrar", "cadastro"], []);

  function updateUrl(nextMode: AuthMode) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("modo", nextMode);
    // Avisos de retorno são de uso único: somem da URL ao alternar de aba.
    for (const key of ["motivo", "aviso", "erro", "confirmado", "email"]) params.delete(key);
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  function selectMode(nextMode: AuthMode, options: { clearNotice?: boolean } = {}) {
    if (nextMode === mode && !options.clearNotice) return;
    setMode(nextMode);
    if (options.clearNotice) setLoginNotice(null);
    updateUrl(nextMode);
  }

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, current: AuthMode) {
    const index = tabOrder.indexOf(current);
    let targetIndex: number | null = null;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") targetIndex = (index + 1) % tabOrder.length;
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp") targetIndex = (index - 1 + tabOrder.length) % tabOrder.length;
    else if (event.key === "Home") targetIndex = 0;
    else if (event.key === "End") targetIndex = tabOrder.length - 1;
    if (targetIndex === null) return;
    event.preventDefault();
    const target = tabOrder[targetIndex];
    selectMode(target, { clearNotice: true });
    tabRefs.current[target]?.focus();
  }

  function handleEmailExists(existingEmail: string) {
    setEmail(existingEmail);
    setLoginNotice({ kind: "warn", message: EMAIL_ALREADY_REGISTERED_MESSAGE });
    setMode("entrar");
    updateUrl("entrar");
  }

  const noticeKind: AuthNoticeKind | null = loginNotice?.kind ?? null;

  return (
    <div className="flex flex-col gap-5">
      <div className="ct-tabs" role="tablist" aria-label="Entrar ou criar conta">
        <button
          ref={(element) => {
            tabRefs.current.entrar = element;
          }}
          type="button"
          role="tab"
          id="tab-entrar"
          aria-selected={mode === "entrar"}
          aria-controls="panel-entrar"
          tabIndex={mode === "entrar" ? 0 : -1}
          className="ct-tab"
          onClick={() => selectMode("entrar", { clearNotice: true })}
          onKeyDown={(event) => handleTabKeyDown(event, "entrar")}
        >
          <i className="bi bi-box-arrow-in-right" aria-hidden="true" />
          Entrar
        </button>
        <button
          ref={(element) => {
            tabRefs.current.cadastro = element;
          }}
          type="button"
          role="tab"
          id="tab-cadastro"
          aria-selected={mode === "cadastro"}
          aria-controls="panel-cadastro"
          tabIndex={mode === "cadastro" ? 0 : -1}
          className="ct-tab"
          onClick={() => selectMode("cadastro", { clearNotice: true })}
          onKeyDown={(event) => handleTabKeyDown(event, "cadastro")}
        >
          <i className="bi bi-person-plus" aria-hidden="true" />
          Criar conta
        </button>
      </div>

      <div
        role="tabpanel"
        id="panel-entrar"
        aria-labelledby="tab-entrar"
        className="flex flex-col gap-4"
        hidden={mode !== "entrar"}
        data-notice={noticeKind ?? undefined}
      >
        {loginNotice ? <AuthNoticeBanner notice={loginNotice} /> : null}
        <LoginForm email={email} onEmailChange={setEmail} next={next} />
        <p className="text-[0.8rem] text-[var(--text-subtle)] text-center">
          Ainda não tem conta?{" "}
          <button
            type="button"
            className="font-semibold text-[var(--brand-primary)] hover:underline"
            onClick={() => selectMode("cadastro", { clearNotice: true })}
          >
            Criar conta com código de acesso
          </button>
        </p>
      </div>

      <div
        role="tabpanel"
        id="panel-cadastro"
        aria-labelledby="tab-cadastro"
        className="flex flex-col gap-4"
        hidden={mode !== "cadastro"}
      >
        <SignupForm
          onEmailExists={handleEmailExists}
          onGoToLogin={() => {
            setLoginNotice(null);
            selectMode("entrar");
          }}
        />
      </div>
    </div>
  );
}
