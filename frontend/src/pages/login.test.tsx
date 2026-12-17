import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import App from '../App';

describe('LoginPage', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    localStorage.clear();
  });

  it('submits credentials to the sign-in endpoint', async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        accessToken: 'signed-access-token',
        user: { email: 'person@example.com' },
      }),
    });
    global.fetch = fetchMock;

    render(
      <MemoryRouter initialEntries={['/pages/login']}>
        <App />
      </MemoryRouter>,
    );
    fireEvent.change(screen.getByLabelText('E-mail'), {
      target: { value: 'person@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Senha'), {
      target: { value: 'correct-password' },
    });
    const form = screen.getByLabelText('E-mail').closest('form');
    expect(form).not.toBeNull();
    fireEvent.submit(form!);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        'http://localhost:3000/login/sign-in',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({
            email: 'person@example.com',
            password: 'correct-password',
          }),
        }),
      );
    });
    expect(await screen.findByRole('button', { name: 'Sair' })).toBeInTheDocument();
    expect(localStorage.getItem('accessToken')).toBe('signed-access-token');
  });
});
