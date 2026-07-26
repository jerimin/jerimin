# IFIC Bank — Website Recreation

A responsive, front-end recreation of the [IFIC Bank PLC](https://ificbank.com.bd/)
homepage, built with plain HTML, CSS and vanilla JavaScript. It mirrors the
structure and content of the original site while using an original, self-contained
design (no scraped assets), so it runs anywhere with zero build steps.

> **Disclaimer:** This is an unofficial demonstration built for design and
> educational purposes. It is not affiliated with, authorised by, or endorsed by
> IFIC Bank PLC. All bank names and marks belong to their respective owners.

## Features

- **Sticky header** with utility top bar, mega-style dropdown navigation and call-to-action buttons.
- **Auto-playing hero carousel** — 3 slides with prev/next controls, dot indicators, swipe support, hover-to-pause and reduced-motion handling.
- **Quick-access grid** linking to rates, EMI, cards, branches, digital banking and contact.
- **Product cards** for the flagship IFIC products (Aamar Account, Aamar Bhobishawt, MIS, Aamar Protibeshi, Aamar Bank, Aamar Bari).
- **Animated statistics counters** (Years / ATMs / Branches / Uposhakhas / Clients) driven by IntersectionObserver.
- **Working EMI calculator** using the standard reducing-balance formula.
- **Deposit-rate table** for IFIC Aamar Account.
- **News section**, **help/contact CTA** and **newsletter sign-up** with inline validation.
- **Floating "IFIC Aamar Bondhu" chatbot** widget with keyword-based canned replies and quick-reply chips.
- **Back-to-top** button and fully **responsive** layout (desktop → tablet → mobile) with an accessible mobile menu.

## Brand

Colour palette approximating IFIC's identity: deep red `#E2211C`, dark red
`#B3140F`, charcoal `#1F2733` on white. Type: Poppins (headings) + Inter (body).

## Project structure

```
.
├── index.html        # Page markup / all sections
├── css/
│   └── styles.css    # Styles, layout and responsive rules
├── js/
│   └── main.js       # Slider, counters, EMI calc, chatbot, nav, etc.
└── README.md
```

## Deploying to Kubernetes

A complete, scalable, **internal-only** Kubernetes deployment for Virtuozzo
Hybrid Infrastructure (Cilium CNI, Octavia LB, nginx ingress, Cinder + NFS RWX
CSI) lives in [`k8s/`](k8s/README.md). It serves the site from a ConfigMap on
stock unprivileged-nginx pods (no registry needed), with a Deployment, HPA
(3→12), PDB, internal ingress, and optional NetworkPolicy and CSI demos.

```bash
kubectl apply -k k8s/
```

See [`k8s/README.md`](k8s/README.md) for the full guide.

## Running locally

No build step or dependencies. Either open `index.html` directly in a browser,
or serve the folder for clean relative paths:

```bash
# Python 3
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Accessibility

Skip link, semantic landmarks, ARIA labelling on carousel/nav/chatbot, keyboard
focus styles, `prefers-reduced-motion` support and colour-contrast-conscious
palette.
