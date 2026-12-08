import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { Toaster } from 'react-hot-toast';
import App from './App.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import './index.css';

const gid = import.meta.env.VITE_GOOGLE_CLIENT_ID;
const tree = (
  <BrowserRouter>
    <AuthProvider>
      <App />
      <Toaster position="top-right" toastOptions={{ style: { background: '#181c28', color: '#e2e8f0', border: '1px solid rgba(255,255,255,.1)' } }} />
    </AuthProvider>
  </BrowserRouter>
);

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>{gid ? <GoogleOAuthProvider clientId={gid}>{tree}</GoogleOAuthProvider> : tree}</React.StrictMode>
);
