import { useState } from "react";
import LocationMap from "../components/LocationMap";
import { useAuth, User } from "../context/AuthContext";
import { Coordinates, getCurrentLocation } from "../location";
import styles from "./location.module.css";

function LocationPage() {
  const { user, token, updateUser } = useAuth();
  const savedPosition =
    typeof user?.latitude === "number" && typeof user.longitude === "number"
      ? { latitude: user.latitude, longitude: user.longitude }
      : null;
  const [position, setPosition] = useState<Coordinates | null>(savedPosition);
  const [isLocating, setIsLocating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleUseCurrentLocation() {
    setIsLocating(true);
    setError("");
    setMessage("");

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

  async function handleSaveLocation() {
    if (!position || !token) {
      setError("Selecione uma localização antes de salvar.");
      return;
    }

    setIsSaving(true);
    setError("");
    setMessage("");

    try {
      const apiUrl = process.env.REACT_APP_API_URL || "http://localhost:3000";
      const response = await fetch(`${apiUrl}/login/location`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(position),
      });

      if (!response.ok) {
        const errorData = await response.json();
        const errorMessage = Array.isArray(errorData.message)
          ? errorData.message.join(", ")
          : errorData.message;
        throw new Error(
          errorMessage || "Não foi possível salvar a localização.",
        );
      }

      const updatedUser: User = await response.json();
      updateUser(updatedUser);
      setMessage("Localização atualizada no seu perfil.");
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Não foi possível conectar à API. Verifique se o backend está ativo.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <main className={`page-main ${styles.locationPage}`}>
      <section className={styles.locationCard} aria-labelledby="location-title">
        <h1 id="location-title">Sua localização</h1>
        <p className={styles.description}>
          {savedPosition
            ? "Este é o local salvo no seu perfil. Você pode mantê-lo, escolher outro no mapa ou usar a localização atual do dispositivo."
            : "Você ainda não salvou uma localização. Escolha um ponto no mapa ou use a localização atual do dispositivo."}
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

        <button
          type="button"
          className={styles.saveButton}
          onClick={handleSaveLocation}
          disabled={!position || isSaving}
        >
          {isSaving ? "Salvando..." : "Salvar localização"}
        </button>
      </section>
    </main>
  );
}

export default LocationPage;
