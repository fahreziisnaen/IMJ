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
          bg: '#eef3fa',           // Clean daylight studio backdrop
          panel: '#ffffff',        // Frosted white panel surface
          card: '#f8fafc',         // Subtle elevated card
          'card-hover': '#f1f5f9', // Card hover state
          border: '#e2e8f0',       // Crisp hairline border
          'border-light': '#cbd5e1',
          blue: '#2563eb',         // Primary action royal blue
          'blue-bright': '#0284c7',// Clean sky accent
          cyan: '#06b6d4',         // Highlight / selection wireframe
          green: '#10b981',        // Valid state
          red: '#ef4444',          // Invalid / collision state
          amber: '#f59e0b',        // Warning state
          muted: '#64748b',        // Secondary labels
          text: '#0f172a',         // Primary slate-900 ink
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        'glow-blue': '0 4px 14px -2px rgba(37, 99, 235, 0.35)',
        'glow-cyan': '0 4px 14px -2px rgba(6, 182, 212, 0.35)',
        'glow-green': '0 4px 14px -2px rgba(16, 185, 129, 0.35)',
        'glass': '0 10px 30px -5px rgba(15, 23, 42, 0.08), 0 2px 10px -2px rgba(15, 23, 42, 0.04)',
      }
    },
  },
  plugins: [],
}
