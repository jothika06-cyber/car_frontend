import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import ManagerDashboard from './ManagerDashboard.jsx';
import './styles.css';

const page = window.location.pathname === '/manager'
  ? <ManagerDashboard />
  : <App />;

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {page}
  </React.StrictMode>,
);
