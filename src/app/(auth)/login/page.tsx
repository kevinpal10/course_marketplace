import Link from "next/link";
import { login } from "@/app/(auth)/actions";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; message?: string }>;
}) {
  const { error, message } = await searchParams;

  return (
    <main>
      <h1>Iniciar sesión</h1>
      {message && <p>{message}</p>}
      {error && <p role="alert">{error}</p>}
      <form action={login}>
        <label>
          Email
          <input name="email" type="email" required />
        </label>
        <label>
          Contraseña
          <input name="password" type="password" required minLength={6} />
        </label>
        <button type="submit">Entrar</button>
      </form>
      <p>
        ¿No tienes cuenta? <Link href="/signup">Regístrate</Link>
      </p>
    </main>
  );
}
