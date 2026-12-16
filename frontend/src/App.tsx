
import './App.css';
import loginIcon from './assets/login.png';

function App() {
  return (
    <div className="App">
      <header className="App-header">
        <div className="header-left">
          <div className="App-logo">
            <span>SportReserve</span>
          </div>
          <nav>
            <a href="/">Home</a>
          </nav>
        </div>
        <button type="button" className="login-button">
          <img src={loginIcon} alt="" className="loginIcon" />
          <span>Entrar</span>
        </button>
      </header>
    </div>
  );
}

export default App;
