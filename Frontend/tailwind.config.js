import tailwindcssAnimate from "tailwindcss-animate"

/** @type {import('tailwindcss').Config} */
export default {
    darkMode: ["class"],
    content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
  	extend: {
  		fontFamily: {
  			sans: ['DM Sans', 'Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
  			mono: ['IBM Plex Mono', 'JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
  		},
  		animation: {
  			'shimmer-slide': 'shimmer-slide var(--speed) ease-in-out infinite alternate',
  			'spin-around': 'spin-around calc(var(--speed) * 2) infinite linear',
  			'accordion-down': 'accordion-down 0.2s ease-out',
  			'accordion-up': 'accordion-up 0.2s ease-out'
  		},
  		keyframes: {
  			'spin-around': {
  				'0%': {
  					transform: 'translateZ(0) rotate(0)'
  				},
  				'15%, 35%': {
  					transform: 'translateZ(0) rotate(90deg)'
  				},
  				'65%, 85%': {
  					transform: 'translateZ(0) rotate(270deg)'
  				},
  				'100%': {
  					transform: 'translateZ(0) rotate(360deg)'
  				}
  			},
  			'shimmer-slide': {
  				to: {
  					transform: 'translate(calc(100cqw - 100%), 0)'
  				}
  			},
  			'accordion-down': {
  				from: {
  					height: '0'
  				},
  				to: {
  					height: 'var(--radix-accordion-content-height)'
  				}
  			},
  			'accordion-up': {
  				from: {
  					height: 'var(--radix-accordion-content-height)'
  				},
  				to: {
  					height: '0'
  				}
  			}
  		},
  		borderRadius: {
  			xl: '10px',
  			lg: '8px',
  			md: '6px',
  			sm: '4px'
  		},
  		boxShadow: {
  			'elev-1': '0px 1px 2px rgba(16,24,40,0.06), 0px 1px 1px rgba(16,24,40,0.04)',
  			'elev-2': '0px 4px 10px rgba(16,24,40,0.08), 0px 2px 4px rgba(16,24,40,0.05)',
  			'elev-3': '0px 12px 24px rgba(16,24,40,0.12), 0px 6px 10px rgba(16,24,40,0.06)',
  			input: '0px 1px 2px rgba(16,24,40,0.05), 0px 0px 0px 1px rgba(16,24,40,0.06)'
  		},
  		colors: {
  			brand: {
  				DEFAULT: '#8B4A1E',
  				50: '#FDF8F2',
  				100: '#F7EDE0',
  				200: '#EDD9C2',
  				300: '#B36635',
  				400: '#753D17',
  				500: '#8B4A1E',
  				600: '#753D17',
  				700: '#5C2A11',
  				800: '#411C0B',
  				900: '#28100A',
  				deep: '#5C2A11'
  			},
  			neutral: {
  				50: 'hsl(var(--color-neutral-50))',
  				100: 'hsl(var(--color-neutral-100))',
  				200: 'hsl(var(--color-neutral-200))',
  				300: 'hsl(var(--color-neutral-300))',
  				400: 'hsl(var(--color-neutral-400))',
  				500: 'hsl(var(--color-neutral-500))',
  				600: 'hsl(var(--color-neutral-600))',
  				700: 'hsl(var(--color-neutral-700))',
  				800: 'hsl(var(--color-neutral-800))',
  				900: 'hsl(var(--color-neutral-900))',
  				950: 'hsl(var(--color-neutral-950))'
  			},
  			surface: {
  				DEFAULT: '#171310',
  				foreground: '#f7f3ee',
  				500: '#54473d',
  				600: '#3d332b',
  				700: '#2e2620',
  				800: '#241e19',
  				850: '#1d1814',
  				900: '#171310',
  				950: '#0f0c0a'
  			},
  			danger: {
  				DEFAULT: '#dc4536',
  				dark: '#1c1210'
  			},
  			info: {
  				DEFAULT: '#211a14'
  			},
  			background: 'hsl(var(--background))',
  			foreground: 'hsl(var(--foreground))',
  			card: {
  				DEFAULT: 'hsl(var(--card))',
  				foreground: 'hsl(var(--card-foreground))'
  			},
  			popover: {
  				DEFAULT: 'hsl(var(--popover))',
  				foreground: 'hsl(var(--popover-foreground))'
  			},
  			primary: {
  				DEFAULT: 'hsl(var(--primary))',
  				foreground: 'hsl(var(--primary-foreground))'
  			},
  			secondary: {
  				DEFAULT: 'hsl(var(--secondary))',
  				foreground: 'hsl(var(--secondary-foreground))'
  			},
  			muted: {
  				DEFAULT: 'hsl(var(--muted))',
  				foreground: 'hsl(var(--muted-foreground))'
  			},
  			accent: {
  				DEFAULT: 'hsl(var(--accent))',
  				foreground: 'hsl(var(--accent-foreground))'
  			},
  			destructive: {
  				DEFAULT: 'hsl(var(--destructive))',
  				foreground: 'hsl(var(--destructive-foreground))'
  			},
  			border: 'hsl(var(--border))',
  			input: 'hsl(var(--input))',
  			ring: 'hsl(var(--ring))',
  			chart: {
  				'1': 'hsl(var(--chart-1))',
  				'2': 'hsl(var(--chart-2))',
  				'3': 'hsl(var(--chart-3))',
  				'4': 'hsl(var(--chart-4))',
  				'5': 'hsl(var(--chart-5))'
  			},
  			sidebar: {
  				DEFAULT: 'hsl(var(--sidebar-background))',
  				foreground: 'hsl(var(--sidebar-foreground))',
  				primary: 'hsl(var(--sidebar-primary))',
  				'primary-foreground': 'hsl(var(--sidebar-primary-foreground))',
  				accent: 'hsl(var(--sidebar-accent))',
  				'accent-foreground': 'hsl(var(--sidebar-accent-foreground))',
  				border: 'hsl(var(--sidebar-border))',
  				ring: 'hsl(var(--sidebar-ring))'
  			}
  		}
  	}
  },
  plugins: [tailwindcssAnimate],
}

