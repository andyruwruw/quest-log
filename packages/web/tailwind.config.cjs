module.exports = {
  presets: [require('./src/styles/tailwind-preset.cjs')],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      width: {
        nav: 'var(--ql-nav-width)',
        cell: 'var(--ql-cell-width)',
      },
      height: {
        cell: 'var(--ql-cell-height)',
      },
      gap: {
        'cells-2': 'calc(var(--ql-cell-width) * 2)',
        'cells-4': 'calc(var(--ql-cell-width) * 4)',
      },
      padding: {
        window: 'var(--ql-window-padding)',
        cell: 'var(--ql-cell-width)',
      },
    },
  },
};
