import React, { useState } from 'react';
import { authService } from '../services/api';
import dashboardIcon from '../assets/dashboard.svg';
import apiIcon from '../assets/api.svg';
import profilIcon from '../assets/profil.svg';
import logoutIcon from '../assets/logout.svg';
import tokenIcon from '../assets/token.svg';
import correctIcon from '../assets/correct.svg';
import wrongIcon from '../assets/wrong.svg';
import httpIcon from '../assets/http.svg';
import copyIcon from '../assets/copy.svg';

const Dashboard = ({ onLogout }) => {
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const token = localStorage.getItem('jwt_token');

  const fetchProtectedData = async () => {
    setLoading(true);
    setError('');
    setProfile(null);
    try {
      const response = await fetch('http://localhost:8080/api/hello', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      setStatus(response.status);
      const data = await response.json();
      
      if (response.ok) {
        setMessage(typeof data === 'string' ? data : (data.message || JSON.stringify(data)));
      } else {
        setMessage(data.error || data.message || JSON.stringify(data));
      }
    } catch (err) {
      setError('Erreur lors de la récupération des données');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchUserProfile = async () => {
    setLoading(true);
    setError('');
    setMessage('');
    setStatus(null);
    try {
      const data = await authService.getUserProfile();
      setProfile(data);
    } catch (err) {
      setError('Erreur lors de la récupération du profil');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('jwt_token');
    onLogout();
  };

  const copyToken = () => {
    navigator.clipboard.writeText(token);
    alert('Token copié dans le presse-papier!');
  };

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.header}>
          <img src={dashboardIcon} alt="Dashboard" style={styles.headerIcon} />
          <h2 style={styles.title}>Tableau de bord</h2>
        </div>
        
        <div style={styles.tokenSection}>
          <div style={styles.sectionHeader}>
            <img src={tokenIcon} alt="Token" style={styles.smallIcon} />
            <h3>Token JWT :</h3>
          </div>
          <div style={styles.tokenContainer}>
            <p style={styles.token}>{token.substring(0, 50)}...</p>
            <button onClick={copyToken} style={styles.copyButton} title="Copier le token complet">
              <img src={copyIcon} alt="Copy" style={styles.copyIcon} />
            </button>
          </div>
        </div>

        <div style={styles.actions}>
          <button onClick={fetchProtectedData} style={styles.button}>
            <img src={apiIcon} alt="API" style={styles.buttonIcon} />
            Appeler /api/hello
          </button>
          <button onClick={fetchUserProfile} style={styles.profileButton}>
            <img src={profilIcon} alt="Profile" style={styles.buttonIcon} />
            Voir profil
          </button>
          <button onClick={handleLogout} style={styles.logoutButton}>
            <img src={logoutIcon} alt="Logout" style={styles.buttonIcon} />
            Déconnexion
          </button>
        </div>

        {loading && <p style={styles.loading}>Chargement...</p>}
        {error && <p style={styles.error}>{error}</p>}
        
        {message && (
          <div style={styles.result}>
            <h3 style={styles.resultTitle}>Réponse /api/hello :</h3>
            <div style={styles.messageContainer}>
              <p style={styles.messageText}>{message}</p>
              <img 
                src={(typeof message === 'string' && (message.toLowerCase().includes('bonjour') || message.toLowerCase().includes('hello'))) ? correctIcon : wrongIcon} 
                alt={(typeof message === 'string' && (message.toLowerCase().includes('bonjour') || message.toLowerCase().includes('hello'))) ? 'Success' : 'Error'} 
                style={(typeof message === 'string' && (message.toLowerCase().includes('bonjour') || message.toLowerCase().includes('hello'))) ? styles.correctIcon : styles.wrongIcon} 
              />
            </div>
            {status && (
              <div style={styles.statusContainer}>
                <img src={httpIcon} alt="HTTP Status" style={styles.httpIcon} />
                <span style={styles.statusText}>Status: {status}</span>
              </div>
            )}
          </div>
        )}
        
        {profile && (
          <div style={styles.result}>
            <h3>Profil utilisateur :</h3>
            <p><strong>Username :</strong> {profile.username}</p>
            <p><strong>Rôles :</strong> {JSON.stringify(profile.authorities)}</p>
          </div>
        )}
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
    backgroundColor: '#f0f2f5',
    padding: '20px'
  },
  card: {
    backgroundColor: 'white',
    padding: '40px',
    borderRadius: '10px',
    boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
    maxWidth: '600px',
    width: '100%'
  },
  header: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    marginBottom: '30px'
  },
  headerIcon: {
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
  sectionHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    marginBottom: '10px'
  },
  smallIcon: {
    width: '24px',
    height: '24px',
    filter: 'brightness(0)'
  },
  tokenSection: {
    backgroundColor: '#f8f9fa',
    padding: '15px',
    borderRadius: '5px',
    marginBottom: '20px'
  },
  tokenContainer: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px'
  },
  token: {
    fontSize: '12px',
    wordBreak: 'break-all',
    fontFamily: 'monospace',
    backgroundColor: '#e9ecef',
    padding: '10px',
    borderRadius: '3px',
    flex: '1',
    margin: '0'
  },
  copyButton: {
    padding: '8px',
    backgroundColor: '#6c757d',
    border: 'none',
    borderRadius: '5px',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'background-color 0.2s'
  },
  copyIcon: {
    width: '18px',
    height: '18px',
    filter: 'brightness(0) invert(1)'
  },
  actions: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    marginBottom: '20px'
  },
  button: {
    padding: '12px',
    fontSize: '16px',
    backgroundColor: '#28a745',
    color: 'white',
    border: 'none',
    borderRadius: '5px',
    cursor: 'pointer',
    fontWeight: 'bold',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px'
  },
  profileButton: {
    padding: '12px',
    fontSize: '16px',
    backgroundColor: '#007bff',
    color: 'white',
    border: 'none',
    borderRadius: '5px',
    cursor: 'pointer',
    fontWeight: 'bold',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px'
  },
  logoutButton: {
    padding: '12px',
    fontSize: '16px',
    backgroundColor: '#dc3545',
    color: 'white',
    border: 'none',
    borderRadius: '5px',
    cursor: 'pointer',
    fontWeight: 'bold',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px'
  },
  buttonIcon: {
    width: '20px',
    height: '20px',
    filter: 'brightness(0) invert(1)'
  },
  loading: {
    textAlign: 'center',
    color: '#007bff'
  },
  error: {
    color: 'red',
    textAlign: 'center'
  },
  result: {
    backgroundColor: '#d4edda',
    padding: '20px',
    borderRadius: '8px',
    marginTop: '15px',
    borderLeft: '4px solid #28a745'
  },
  resultTitle: {
    margin: '0 0 15px 0',
    fontSize: '16px',
    color: '#155724',
    fontWeight: '600'
  },
  messageContainer: {
    display: 'flex',
    alignItems: 'center',
    gap: '15px',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
    padding: '12px',
    borderRadius: '5px'
  },
  messageText: {
    margin: '0',
    flex: '1',
    fontSize: '15px',
    color: '#155724',
    fontWeight: '500'
  },
  correctIcon: {
    width: '30px',
    height: '30px',
    filter: 'invert(48%) sepia(79%) saturate(2476%) hue-rotate(86deg) brightness(118%) contrast(119%)',
    flexShrink: '0'
  },
  wrongIcon: {
    width: '30px',
    height: '30px',
    filter: 'invert(17%) sepia(97%) saturate(7471%) hue-rotate(358deg) brightness(98%) contrast(118%)',
    flexShrink: '0'
  },
  statusContainer: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginTop: '12px',
    paddingTop: '12px',
    borderTop: '1px solid rgba(168, 213, 184, 0.5)'
  },
  httpIcon: {
    width: '18px',
    height: '18px',
    filter: 'brightness(0) opacity(0.6)'
  },
  statusText: {
    fontSize: '13px',
    fontWeight: '600',
    color: '#155724'
  }
};

export default Dashboard;
