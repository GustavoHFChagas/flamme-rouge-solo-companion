---
name: pwa-mobile-verify
description: >-
  Use this skill to verify the PWA build, offline Service Worker behavior, and
  responsive layout across Linux Chrome desktop and Android mobile viewports.
---

# PWA & Mobile Verification

1. **Build de Produção**
   - Rode `npm --prefix app run build`.
   - Confirme geração de `app/dist/manifest.webmanifest` e Service Worker (`sw.js`).
2. **Checklist Responsivo (Desktop + Android)**
   - Desktop Linux Chrome: `1280x800`
   - Mobile Android: `390x844` (sem scroll horizontal na página, alvos de toque >= 44px, faixa da pista navegável com conforto).
3. **Checklist PWA Offline**
   - Zero erros no console.
   - Persistência de campanhas no IndexedDB após reload.
   - Build com `VITE_BASE_PATH=/<repo-name>/ npm --prefix app run build` gera caminhos relativos válidos para GitHub Pages.
