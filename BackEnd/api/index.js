// Main backend server for DebateTube API
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const admin = require('firebase-admin');

console.log('Starting server setup...');
console.log('Environment:', process.env.NODE_ENV || 'development');

let db = null;
try {
  const serviceAccount = require('../serviceAccountKey.json');
  
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
  
  db = admin.firestore();
  console.log('Firebase initialized successfully');
  
} catch (error) {
  console.log('Firebase initialization failed:', error.message);
  console.log('Make sure serviceAccountKey.json exists in BackEnd folder');
  db = null;
}

const app = express();
console.log('Setting up CORS...');

app.use(cors({
  origin: [
    'https://debatehub-20f28.web.app',
    'https://debatehub-20f28.firebaseapp.com', 
    'https://debatetube.vercel.app',
    'https://debatetube-hp59ae1zc-spencer-swickles-projects.vercel.app',
    'http://localhost:5173',
    'http://localhost:3000',
    'http://localhost:5001'
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  optionsSuccessStatus: 200
}));

console.log('CORS configured successfully');

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
console.log('Body parsing configured');

console.log('Adding routes...');

app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
    firebase: db ? 'Connected' : 'Not connected',
    version: '1.0.0'
  });
});
console.log('Health check route added');

app.use((error, req, res, next) => {
  console.error('Server error:', error);
  res.status(500).json({ 
    error: 'Internal server error',
    timestamp: new Date().toISOString()
  });
});

app.use((req, res) => {
  res.status(404).json({ 
    error: 'Route not found',
    path: req.path,
    method: req.method
  });
});

console.log('All routes loaded successfully');

const PORT = process.env.PORT || 5001;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`Frontend URL: ${process.env.FRONTEND_URL || 'http://localhost:5173'}`);
  console.log('All routes loaded successfully!');
  
  console.log('\nAvailable API routes:');
  console.log('   GET  /health');
});