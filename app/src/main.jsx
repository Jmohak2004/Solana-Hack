import { Buffer } from 'buffer';
import React from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
window.Buffer = Buffer;
const { default: App } = await import('./App.jsx');
createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>);
