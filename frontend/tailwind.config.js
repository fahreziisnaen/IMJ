/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        imj: {
          bg: '#0a0e1a',           // Main deep navy canvas
          panel: '#0f172a',        // Header and dock backgrounds
          card: '#131d33',         // Panel cards
          'card-hover': '#1b2949', // Card hover state
          border: '#1e293b',       // Subtle borders
          'border-light': '#2e3e5c',
          blue: '#2563eb',         // Primary action blue
          'blue-bright': '#38bdf8',// Cyan / bright blue accent
          cyan: '#06b6d4',         // Highlight / selection wireframe
          green: '#10b981',        // Valid state
          red: '#ef4444',          // Invalid / collision state
          amber: '#f59e0b',        // Warning state
          muted: '#94a3b8',        // Secondary labels
          text: '#f8fafc',         // Primary text
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        'glow-blue': '0 0 15px -3px rgba(37, 99, 235, 0.4)',
        'glow-cyan': '0 0 15px -3px rgba(6, 182, 212, 0.4)',
        'glow-green': '0 0 15px -3px rgba(16, 185, 129, 0.4)',
      }
    },
  },
  plugins: [],
}

