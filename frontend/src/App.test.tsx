import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import App from './App';

function renderApp(initialEntry = '/') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <App />
    </MemoryRouter>
  );
}

test('renders the court reservation landing page', () => {
  renderApp();

  expect(
    screen.getByRole('heading', {
      name: 'Alugue nossas quadras esportivas com facilidade.',
    })
  ).toBeInTheDocument();
  expect(
    screen.getByRole('heading', { name: 'Arena Mix 05' })
  ).toBeInTheDocument();
  expect(
    screen.getByRole('heading', { name: 'Arena Mix 101' })
  ).toBeInTheDocument();
});

test('shows court details when requested', () => {
  renderApp();

  fireEvent.click(
    screen.getByRole('button', { name: 'Mais detalhes da Arena Mix 05' })
  );

  expect(
    screen.getByText(
      'Quadra de futsal com estrutura para partidas entre amigos e treinamentos.'
    )
  ).toBeInTheDocument();
});

test('moves through a court image gallery', () => {
  renderApp();

  fireEvent.click(
    screen.getByRole('button', { name: 'Próxima imagem da Arena Mix 05' })
  );

  expect(
    screen.getByRole('img', { name: 'Jogadores disputando uma partida de futebol' })
  ).toBeInTheDocument();
});

test('navigates from home to login and back home', () => {
  renderApp();

  fireEvent.click(screen.getByRole('link', { name: 'Entrar' }));
  expect(
    screen.getByRole('heading', { name: 'Entrar na sua conta' })
  ).toBeInTheDocument();

  fireEvent.click(screen.getByRole('link', { name: 'Home' }));
  expect(
    screen.getByRole('heading', {
      name: 'Alugue nossas quadras esportivas com facilidade.',
    })
  ).toBeInTheDocument();
});

test('renders login directly at its route', () => {
  renderApp('/pages/login');

  expect(
    screen.getByRole('heading', { name: 'Entrar na sua conta' })
  ).toBeInTheDocument();
});
