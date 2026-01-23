// API Configuration for production deployment
const PROD_API_URL = 'https://medijoints.onrender.com';

export const API_URL = import.meta.env.VITE_API_URL || PROD_API_URL;
export const SOCKET_URL = import.meta.env.VITE_API_URL || PROD_API_URL;
