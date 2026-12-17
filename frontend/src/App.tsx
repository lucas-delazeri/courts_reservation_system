import { useState } from 'react';
import './App.css';
import { Link, Navigate, Route, Routes } from 'react-router';
import LoginPage from './pages/login';
import { Court } from './types';
import { AuthProvider, useAuth } from './context/AuthContext';

const courts: Court[] = [
  {
    id: 'arena-mix-05',
    name: 'Arena Mix 05',
    sport: 'Futsal',
    hourlyPrice: 61,
    description:
      'Quadra de futsal com estrutura para partidas entre amigos e treinamentos.',
    images: [
      {
        src: 'https://images.unsplash.com/photo-1522778119026-d647f0596c20?auto=format&fit=crop&w=900&q=85',
        alt: 'Campo esportivo preparado para uma partida',
      },
      {
        src: 'https://images.unsplash.com/photo-1517466787929-bc90951d0974?auto=format&fit=crop&w=900&q=85',
        alt: 'Jogadores disputando uma partida de futebol',
      },
    ],
  },
  {
    id: 'arena-mix-101',
    name: 'Arena Mix 101',
    sport: 'Futsal',
    hourlyPrice: 35,
    description:
      'Espaço esportivo confortável, ideal para jogos rápidos e encontros em grupo.',
    images: [
      {
        src: 'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?auto=format&fit=crop&w=900&q=85',
        alt: 'Bola de futebol no gramado',
      },
      {
        src: 'https://images.unsplash.com/photo-1517466787929-bc90951d0974?auto=format&fit=crop&w=900&q=85',
        alt: 'Jogadores disputando uma partida de futebol',
      },
    ],
  },
];

function Pagination() {
  return (
    <div className="pagination" aria-label="Paginação das quadras">
      <button type="button" aria-label="Página anterior" disabled>
        ‹
      </button>
      <span>1 de 1</span>
      <button type="button" aria-label="Próxima página" disabled>
        ›
      </button>
    </div>
  );
}

function HomePage() {
  const [imageIndexes, setImageIndexes] = useState<Record<string, number>>({});
  const [expandedCourt, setExpandedCourt] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const { isAuthenticated, user } = useAuth();

  function moveGallery(court: Court, direction: number) {
    setImageIndexes((current) => {
      const currentIndex = current[court.id] ?? 0;
      const nextIndex =
        (currentIndex + direction + court.images.length) % court.images.length;

      return { ...current, [court.id]: nextIndex };
    });
  }

  function handleRent(court: Court) {
    if (!isAuthenticated) {
      setNotice(`Entre na sua conta para alugar ${court.name}.`);
      return;
    }

    setNotice(`Iniciando reserva da ${court.name} para ${user?.email}...`);
  }

  return (
    <main className="page-main" id="inicio">
      <section className="intro" aria-labelledby="page-title">
        <h1 id="page-title">
          Alugue nossas quadras esportivas com facilidade.
        </h1>
        <p>Escolha uma das nossas quadras</p>
      </section>

      <section className="court-grid" aria-label="Quadras disponíveis">
        {courts.map((court) => {
          const imageIndex = imageIndexes[court.id] ?? 0;
          const currentImage = court.images[imageIndex];
          const isExpanded = expandedCourt === court.id;

          return (
            <article className="court-card" key={court.id}>
              <h2>{court.name}</h2>

              <div className="court-facts">
                <p>
                  <span>
                    <strong>Modalidade:</strong> {court.sport}
                  </span>
                </p>
                <p>
                  <span>
                    <strong>Valor da hora:</strong>{' '}
                    {court.hourlyPrice.toLocaleString('pt-BR', {
                      style: 'currency',
                      currency: 'BRL',
                    })}
                  </span>
                </p>
              </div>

              <button
                className="details-button"
                type="button"
                aria-expanded={isExpanded}
                aria-label={`Mais detalhes da ${court.name}`}
                onClick={() =>
                  setExpandedCourt(isExpanded ? null : court.id)
                }
              >
                <span>{isExpanded ? 'Menos detalhes' : 'Mais detalhes'}</span>
              </button>

              {isExpanded && (
                <p className="court-description">{court.description}</p>
              )}

              <div className="court-gallery">
                <img src={currentImage.src} alt={currentImage.alt} />
                <button
                  className="gallery-arrow gallery-arrow-previous"
                  type="button"
                  aria-label={`Imagem anterior da ${court.name}`}
                  onClick={() => moveGallery(court, -1)}
                >
                  ‹
                </button>
                <button
                  className="gallery-arrow gallery-arrow-next"
                  type="button"
                  aria-label={`Próxima imagem da ${court.name}`}
                  onClick={() => moveGallery(court, 1)}
                >
                  ›
                </button>
              </div>

              <span className="availability-mark" aria-label="Disponível">
                ✓
              </span>

              <button
                className="rent-button"
                type="button"
                onClick={() => handleRent(court)}
              >
                <span>Alugar</span>
              </button>
            </article>
          );
        })}
      </section>

      <Pagination />

      {notice && (
        <p className="notice" role="status">
          {notice}
        </p>
      )}
    </main>
  );
}

function AppContent() {
  const { isAuthenticated, user, logout } = useAuth();

  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="header-brand-group">
          <Link className="brand" to="/" aria-label="SportReserve, início">
            <span>SportReserve</span>
          </Link>
          <nav aria-label="Navegação principal">
            <Link to="/" aria-current="page">
              Home
            </Link>
          </nav>
        </div>

        {isAuthenticated ? (
          <div className="header-user-actions">
            <span>{user?.email}</span>
            <button
              className="login-button"
              type="button"
              onClick={logout}
            >
              Sair
            </button>
          </div>
        ) : (
          <Link className="login-button" to="/pages/login">
            Entrar
          </Link>
        )}
      </header>

      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/pages/login" element={<LoginPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      <footer className="site-footer">
        <p>© 2026 - Reserva de Quadras Esportivas. Todos os direitos reservados.</p>
      </footer>
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;