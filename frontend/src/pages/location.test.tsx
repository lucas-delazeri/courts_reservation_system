import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import App from "../App";

describe("Location flows", () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    global.fetch = originalFetch;
    localStorage.clear();
  });

  it("creates an account with the location selected on the map", async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ email: "person@example.com" }),
    });
    global.fetch = fetchMock;

    render(
      <MemoryRouter initialEntries={["/pages/signup"]}>
        <App />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText("Nome"), {
      target: { value: "Person Name" },
    });
    fireEvent.change(screen.getByLabelText("E-mail"), {
      target: { value: "person@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Senha"), {
      target: { value: "strong-password" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Selecionar ponto no mapa" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Criar conta" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "http://localhost:3000/login/sign-up",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({
            name: "Person Name",
            email: "person@example.com",
            password: "strong-password",
            latitude: -23.55,
            longitude: -46.63,
          }),
        }),
      );
    });
    expect(await screen.findByText(/Conta criada/)).toBeInTheDocument();
  });

  it("saves a changed location with the access token", async () => {
    localStorage.setItem("accessToken", "signed-access-token");
    localStorage.setItem(
      "user",
      JSON.stringify({
        email: "person@example.com",
        name: "Person Name",
        latitude: -23.55,
        longitude: -46.63,
      }),
    );
    const updatedUser = {
      email: "person@example.com",
      name: "Person Name",
      latitude: -23.55,
      longitude: -46.63,
    };
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => updatedUser,
    });
    global.fetch = fetchMock;

    render(
      <MemoryRouter initialEntries={["/pages/location"]}>
        <App />
      </MemoryRouter>,
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Selecionar ponto no mapa" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Salvar localização" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "http://localhost:3000/login/location",
        expect.objectContaining({
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer signed-access-token",
          },
          body: JSON.stringify({
            latitude: -23.55,
            longitude: -46.63,
          }),
        }),
      );
    });
    expect(
      await screen.findByText("Localização atualizada no seu perfil."),
    ).toBeInTheDocument();
  });
});
