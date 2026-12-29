// SPDX-License-Identifier: GPL-2.0-or-later
// Offline copy: saved on the first visit, then network first (so updates arrive), the saved copy when offline.
const NAME = "elektron-gui";
oninstall = e => e.waitUntil(caches.open(NAME).then(c => c.addAll(["./", "index.html", "screen.js"])));
onfetch = e => e.respondWith(fetch(e.request, { cache: "no-cache" }).then(res => {
  const copy = res.clone();
  if (res.ok) caches.open(NAME).then(c => c.put(e.request, copy));
  return res;
}).catch(() => caches.match(e.request, { cacheName: NAME, ignoreSearch: true })));
