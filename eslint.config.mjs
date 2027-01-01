// Lints the built script (src/game.out.js): all game files share one scope, so names are only
// known once they are joined. Run tools/check.sh, or: npx eslint@9 src/game.out.js
const browser = `window document localStorage sessionStorage navigator performance requestAnimationFrame cancelAnimationFrame
  setTimeout clearTimeout setInterval clearInterval matchMedia innerWidth innerHeight addEventListener removeEventListener
  location console Image Audio AudioContext webkitAudioContext indexedDB Blob URL FileReader fetch alert confirm prompt
  devicePixelRatio screen getComputedStyle OffscreenCanvas HTMLCanvasElement CustomEvent Event KeyboardEvent PointerEvent
  DOMParser ResizeObserver IntersectionObserver MutationObserver crypto structuredClone queueMicrotask caches self history
  atob btoa TextEncoder TextDecoder Worker DOMMatrix Path2D ImageData createImageBitmap OfflineAudioContext MediaRecorder
  AbortController FontFace scrollTo getSelection CSS visualViewport speechSynthesis SpeechSynthesisUtterance Notification
  HTMLElement Node NodeFilter Gamepad`.trim().split(/\s+/);

export default [
  { ignores: ['src/vendor/**', 'index.html'] },
  {
    files: ['src/game.out.js'],
    languageOptions: { ecmaVersion: 2024, sourceType: 'script', globals: Object.fromEntries(browser.map(n => [n, 'readonly'])) },
    rules: {
      'no-undef': 'error',
      'no-unused-vars': ['error', { vars: 'local', args: 'none', caughtErrors: 'none' }],
      'no-dupe-keys': 'error',
    },
  },
];
