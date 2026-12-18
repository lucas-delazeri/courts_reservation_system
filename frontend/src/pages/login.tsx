import { FormEvent, useState } from "react";
import styles from "./login.module.css";
import { Link, Navigate, useNavigate } from "react-router";
import { useAuth, type User } from "../context/AuthContext";

function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const navigate = useNavigate();
  const { login, isAuthenticated, isLoading } = useAuth();

  if (!isLoading && isAuthenticated) {
    return <Navigate to="/pages/location" replace />;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("Enviando...");

    try {
      const apiUrl = process.env.REACT_APP_API_URL || "http://localhost:3000";
      const response = await fetch(`${apiUrl}/login/sign-in`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        const errorMessage = Array.isArray(errorData.message)
          ? errorData.message.join(", ")
          : errorData.message;
        throw new Error(errorMessage || "Não foi possível entrar.");
      }

      const result: { accessToken: string; user: User } = await response.json();

      login(result.accessToken, result.user);

      setPassword("");
      navigate("/pages/location", { replace: true });
    } catch (err) {
      setMessage(
        err instanceof Error
          ? err.message
          : "Não foi possível conectar à API. Verifique se o backend está ativo.",
      );
    }
  }

  return (
    <main className={`page-main ${styles.loginPage}`}>
      <section className={styles.loginCard} aria-labelledby="login-title">
        <h1 id="login-title">Entrar na sua conta</h1>
        <p className={styles.subtitle}>
          Acesse para reservar uma quadra esportiva.
        </p>

        <form className={styles.loginForm} onSubmit={handleSubmit}>
          <label htmlFor="email">E-mail</label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="voce@email.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />

          <label htmlFor="password">Senha</label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            placeholder="Digite sua senha"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />

          <button type="submit">Entrar</button>
        </form>

        <p className={styles.accountLink}>
          Ainda não tem conta? <Link to="/pages/signup">Cadastre-se</Link>
        </p>

        {message && (
          <p className={styles.message} role="status">
            {message}
          </p>
        )}
      </section>
    </main>
  );
}

export default LoginPage;
