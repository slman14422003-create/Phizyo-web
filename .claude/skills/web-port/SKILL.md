---
name: web-port
description: Web/PWA port of the My Phizyo Android app, hosted on GitHub Pages
---

- Single-file PWA: index.html, sw.js, manifest.webmanifest, icons
- Storage: localStorage key phyzio.web.v1 with patients, cases, programs
- Ported: patients, sessions, payments, balance, pain trend, cases, programs, search, JSON backup and restore
- Not ported yet: PDF viewer and export, OCR, Semo AI, reminders, app lock, locales en/fa/tr, schedule calendar, encrypted backup
- Deploy: push to main, enable Pages with source GitHub Actions
- Source of truth for fields: Patient.java, CaseItem.java, TreatmentProgram.java in the Android project
