// Simple Service Worker for PWA Installation
self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  // Pass through fetch requests
  event.respondWith(fetch(event.request));
});
