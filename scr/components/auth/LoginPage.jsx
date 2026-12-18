import { Lock, LogIn, User } from "lucide-react";
import { useState } from "react";

import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthError, SubmitButton } from "@/components/auth/parts";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { safeReturnTo } from "@/lib/authReturnTo";
import { checkCredentials, startLocalSession } from "@/lib/localAuth";

// Página /login: usuário e senha. ?returnTo= é para onde o visitante volta depois de entrar.
export function LoginPage() {
  const returnTo = safeReturnTo();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function submit(e) {
    e.preventDefault();
    setError("");
    if (!checkCredentials(username, password)) {
      setError("Usuário ou senha incorretos");
      return;
    }
    setBusy(true);
    startLocalSession();
    // Redirecionamento completo: o app reinicia já com a sessão.
    window.location.href = returnTo;
  }

  return (
    <AuthLayout icon={LogIn} title="Bem-vindo" subtitle="Entre com seu usuário e senha">
      <AuthError>{error}</AuthError>
      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="login-username">Usuário</Label>
          <div className="relative">
            <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              id="login-username"
              type="text"
              autoComplete="username"
              autoCapitalize="none"
              autoFocus
              placeholder="usuário"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="h-12 pl-10"
              required
            />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="login-password">Senha</Label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              id="login-password"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-12 pl-10"
              required
            />
          </div>
        </div>
        <SubmitButton busy={busy} busyLabel="Entrando...">
          Entrar
        </SubmitButton>
      </form>
    </AuthLayout>
  );
}
