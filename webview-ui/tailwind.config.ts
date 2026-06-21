/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Material Design tokens mapped to VS Code theme variables
        'panel-bg': 'var(--vscode-editor-background)',
        'panel-card': 'var(--vscode-sideBar-background)',
        'panel-card-hover': 'var(--vscode-list-hoverBackground)',
        'panel-border': 'var(--vscode-panel-border, var(--vscode-widget-border))',
        'sidebar-bg': 'var(--vscode-sideBar-background)',
        'sidebar-active': 'var(--vscode-list-activeSelectionBackground)',
        'sidebar-hover': 'var(--vscode-list-hoverBackground)',
        'accent-cyan': 'var(--vscode-focusBorder)',
        'accent-green': 'var(--vscode-testing-iconPassed, #4caf50)',
        'accent-purple': 'var(--vscode-terminal-ansiMagenta, #ab47bc)',
        'accent-orange': 'var(--vscode-editorWarning-foreground, #ff9800)',
        'accent-red': 'var(--vscode-errorForeground, #f44336)',
        'accent-blue': 'var(--vscode-button-background)',
        'text-primary': 'var(--vscode-foreground)',
        'text-secondary': 'var(--vscode-descriptionForeground)',
        'text-muted': 'var(--vscode-disabledForeground)',
      },
      fontFamily: {
        mono: ['var(--vscode-editor-font-family)', 'Consolas', 'monospace'],
      },
      borderRadius: {
        'md': '6px',
        'lg': '8px',
        'xl': '12px',
      },
      boxShadow: {
        'card': '0 1px 3px rgba(0,0,0,0.12), 0 1px 2px rgba(0,0,0,0.08)',
        'card-hover': '0 4px 6px rgba(0,0,0,0.15), 0 2px 4px rgba(0,0,0,0.10)',
        'elevated': '0 8px 16px rgba(0,0,0,0.20), 0 4px 8px rgba(0,0,0,0.12)',
      },
    },
  },
  plugins: [],
};
