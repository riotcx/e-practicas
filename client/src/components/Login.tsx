import { useState, useRef, type FormEvent } from "react";
import { signInWithEmailAndPassword, signInAsPracticeUser, signOut } from "../local/localAuth";
import { Eye, EyeOff } from "lucide-react";
import { auth } from "../firebase";
import { isEmailAllowed, PRACTICE_QUICK_USERS, ROLE_META } from "../auth";
import { BrandMark } from "./BrandMark";

export function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const passwordRef = useRef<HTMLInputElement>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      setErrorMsg("Por favor ingresa tu correo electrónico.");
      return;
    }

    if (!password) {
      setErrorMsg("Por favor ingresa tu contraseña.");
      passwordRef.current?.focus();
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
      const userEmail = cred.user.email?.toLowerCase();

      if (!isEmailAllowed(userEmail)) {
        await signOut(auth);
        setErrorMsg(`El correo "${userEmail || "desconocido"}" no pertenece a los usuarios de práctica.`);
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Error al autenticar.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-dvh w-full items-center justify-center overflow-y-auto bg-base px-4 py-8">
      <div className="surface w-full max-w-[27rem] p-6 sm:p-7">
        <div className="mb-6">
          <BrandMark />
          <h1 className="mt-4 text-lg font-semibold tracking-tight text-ink">
            Acceso a la plataforma
          </h1>
          <p className="mt-1 text-xs text-muted">
            Entorno local · Selecciona un rol para explorar marcaje, horarios y tareas.
          </p>
        </div>

        <div className="mb-6 flex flex-col gap-2">
          <p className="field-label">Acceso rápido por rol (4 niveles)</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {PRACTICE_QUICK_USERS.map((u) => (
              <button
                key={u.uid}
                type="button"
                onClick={() => signInAsPracticeUser(u.email)}
                className="flex flex-col items-start gap-1.5 rounded-lg border border-border bg-base/70 p-2.5 text-left transition-colors hover:border-borderLight hover:bg-panelRaised"
              >
                <span className="text-xs font-semibold text-ink">{u.name}</span>
                <span className={`rounded border px-1.5 py-0.5 text-[10px] font-hud ${ROLE_META[u.role].colorClass}`}>
                  {u.roleLabel}
                </span>
              </button>
            ))}
          </div>
        </div>

        {errorMsg && (
          <div role="alert" className="mb-5 rounded-lg border border-danger/30 bg-danger/10 p-3 text-left animate-in">
            <p className="text-xs font-medium leading-relaxed text-danger">{errorMsg}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 border-t border-border pt-5" noValidate>
          <div>
            <label htmlFor="login-email" className="field-label">
              Correo electrónico
            </label>
            <input
              id="login-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  passwordRef.current?.focus();
                }
              }}
              placeholder="brandon.lider@practica.local"
              required
              autoComplete="email"
              className="input h-10"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="field-label">
              Contraseña (cualquiera en modo local)
            </label>
            <div className="relative">
              <input
                id="login-password"
                ref={passwordRef}
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                required
                autoComplete="current-password"
                className="input h-10 pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Ocultar contraseña" : "Ver contraseña"}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-1.5 text-faint transition-colors hover:text-ink"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button type="submit" disabled={loading} className="btn btn-primary mt-1 h-10 w-full">
            {loading ? "Ingresando…" : "Iniciar sesión"}
          </button>
        </form>
      </div>
    </div>
  );
}
