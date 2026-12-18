import { FormEvent, useState } from "react";
import { Link } from "react-router";
import LocationMap from "../components/LocationMap";
import { Coordinates, getCurrentLocation } from "../location";
import styles from "./location.module.css";

function SignupPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [position, setPosition] = useState<Coordinates | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [accountCreated, setAccountCreated] = useState(false);

  async function handleUseCurrentLocation() {
    setIsLocating(true);
    setError("");

    try {
      setPosition(await getCurrentLocation());
    } catch (locationError) {
      setError(
        locationError instanceof Error
          ? locationError.message
          : "Não foi possível obter sua localização.",
      );
    } finally {
      setIsLocating(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!position) {
      setError(
        "Selecione sua localização no mapa ou use sua localização atual.",
      );
      return;
    }

    setMessage("Criando conta...");

    try {
      const apiUrl = process.env.REACT_APP_API_URL || "http://localhost:3000";
      const response = await fetch(`${apiUrl}/login/sign-up`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          password,
          latitude: position.latitude,
          longitude: position.longitude,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        const errorMessage = Array.isArray(errorData.message)
          ? errorData.message.join(", ")
          : errorData.message;
        throw new Error(errorMessage || "Não foi possível criar a conta.");
      }

      setAccountCreated(true);
      setPassword("");
      setMessage("Conta criada. Entre com seu e-mail e senha para continuar.");
    } catch (requestError) {
      setMessage("");
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Não foi possível conectar à API. Verifique se o backend está ativo.",
      );
    }
  }

  return (
    <main className={`page-main ${styles.locationPage}`}>
      <section className={styles.locationCard} aria-labelledby="signup-title">
        <h1 id="signup-title">Criar sua conta</h1>
        <p className={styles.description}>
          Informe seus dados e selecione no mapa a localização que será usada
          como padrão.
        </p>

        {accountCreated ? (
          <>
            <p className={styles.status} role="status">
              {message}
            </p>
            <Link className={styles.saveButton} to="/pages/login">
              Ir para o login
            </Link>
          </>
        ) : (
          <form onSubmit={handleSubmit} className={styles.signupForm}>
            <label htmlFor="signup-name">Nome</label>
            <input
              id="signup-name"
              name="name"
              type="text"
              autoComplete="name"
              maxLength={100}
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
            />

            <label htmlFor="signup-email">E-mail</label>
            <input
              id="signup-email"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />

            <label htmlFor="signup-password">Senha</label>
            <input
              id="signup-password"
              name="password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              maxLength={128}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />

            <p className={styles.description}>
              Clique no mapa para escolher a localização ou solicite a posição
              atual do dispositivo.
            </p>
            <LocationMap position={position} onChange={setPosition} />
            {position && (
              <p className={styles.coordinateReadout}>
                Localização selecionada: {position.latitude.toFixed(5)},{" "}
                {position.longitude.toFixed(5)}
              </p>
            )}

            <div className={styles.locationActions}>
              <button
                type="button"
                onClick={handleUseCurrentLocation}
                disabled={isLocating}
              >
                {isLocating
                  ? "Obtendo localização..."
                  : "Usar minha localização atual"}
              </button>
            </div>

            {error && (
              <p className={styles.error} role="alert">
                {error}
              </p>
            )}
            {message && (
              <p className={styles.status} role="status">
                {message}
              </p>
            )}

            <button type="submit" className={styles.saveButton}>
              Criar conta
            </button>
          </form>
        )}

        {!accountCreated && (
          <p className={styles.coordinateReadout}>
            Já tem conta? <Link to="/pages/login">Entrar</Link>
          </p>
        )}
      </section>
    </main>
  );
}

export default SignupPage;
