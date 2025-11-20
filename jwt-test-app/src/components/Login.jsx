import React, { useState } from 'react';
import { authService } from '../services/api';
import loginIcon from '../assets/login.svg';
import usernameIcon from '../assets/username.svg';
import passwordIcon from '../assets/password.svg';
import errorIcon from '../assets/error.svg';
import httpIcon from '../assets/http.svg';

const Login = ({ onLoginSuccess }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setStatus(null);

    try {
      const data = await authService.login(username, password);
      localStorage.setItem('jwt_token', data.token);
      onLoginSuccess(data.token);
    } catch (err) {
      if (err.response) {
        setStatus(err.response.status);
      }
      setError('Échec de connexion : identifiants incorrects');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.header}>
          <img src={loginIcon} alt="Login" style={styles.icon} />
          <h2 style={styles.title}>Connexion JWT</h2>
        </div>
        <form onSubmit={handleSubmit} style={styles.form}>
          <div style={styles.inputWrapper}>
            <img src={usernameIcon} alt="Username" style={styles.inputIcon} />
            <input
              type="text"
              placeholder="Nom d'utilisateur"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              style={styles.input}
              required
            />
          </div>
          <div style={styles.inputWrapper}>
            <img src={passwordIcon} alt="Password" style={styles.inputIcon} />
            <input
              type="password"
              placeholder="Mot de passe"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={styles.input}
              required
            />
          </div>
          {error && (
            <div style={styles.errorContainer}>
              <div style={styles.errorMessage}>
                <img src={errorIcon} alt="Error" style={styles.errorIcon} />
                <span style={styles.errorText}>{error}</span>
              </div>
              {status && (
                <div style={styles.statusContainer}>
                  <img src={httpIcon} alt="HTTP Status" style={styles.httpIcon} />
                  <span style={styles.statusText}>Status: {status}</span>
                </div>
              )}
            </div>
          )}
          <button type="submit" disabled={loading} style={styles.button}>
            {loading ? 'Connexion...' : 'Se connecter'}
          </button>
        </form>
      </div>
    </div>
  );
};

const styles = {
  container: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: '100vh',
    backgroundColor: '#f0f2f5'
  },
  card: {
    backgroundColor: 'white',
    padding: '40px',
    borderRadius: '10px',
    boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
    width: '400px'
  },
  header: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    marginBottom: '30px'
  },
  icon: {
    width: '60px',
    height: '60px',
    marginBottom: '15px',
    filter: 'brightness(0)'
  },
  title: {
    textAlign: 'center',
    margin: '0',
    color: '#333'
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '15px'
  },
  inputWrapper: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center'
  },
  inputIcon: {
    position: 'absolute',
    left: '12px',
    width: '20px',
    height: '20px',
    filter: 'brightness(0) opacity(0.5)',
    pointerEvents: 'none'
  },
  input: {
    padding: '12px 12px 12px 40px',
    fontSize: '16px',
    border: '1px solid #ddd',
    borderRadius: '5px',
    outline: 'none',
    width: '100%'
  },
  button: {
    padding: '12px',
    fontSize: '16px',
    backgroundColor: '#007bff',
    color: 'white',
    border: 'none',
    borderRadius: '5px',
    cursor: 'pointer',
    fontWeight: 'bold'
  },
  errorContainer: {
    backgroundColor: '#f8d7da',
    padding: '12px',
    borderRadius: '5px',
    borderLeft: '4px solid #dc3545'
  },
  errorMessage: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px'
  },
  errorIcon: {
    width: '20px',
    height: '20px',
    filter: 'invert(17%) sepia(97%) saturate(7471%) hue-rotate(358deg) brightness(98%) contrast(118%)'
  },
  errorText: {
    color: '#721c24',
    fontSize: '14px',
    fontWeight: '500',
    margin: '0'
  },
  statusContainer: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginTop: '8px',
    paddingTop: '8px',
    borderTop: '1px solid rgba(220, 53, 69, 0.3)'
  },
  httpIcon: {
    width: '16px',
    height: '16px',
    filter: 'brightness(0) opacity(0.6)'
  },
  statusText: {
    fontSize: '12px',
    fontWeight: '600',
    color: '#721c24'
  },
  hint: {
    marginTop: '20px',
    padding: '15px',
    backgroundColor: '#f8f9fa',
    borderRadius: '5px',
    fontSize: '14px'
  }
};

export default Login;
