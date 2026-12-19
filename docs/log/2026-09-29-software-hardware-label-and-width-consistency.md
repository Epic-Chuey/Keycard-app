# 2026-09-29 — Software/Hardware: bold green section labels, Hardware width matched

Per Huy's spec (Software/Hardware should look like Keycard/Wi-Fi/Employee: title → standard-sized cards → existing workflow).

## What changed (`public/index.html`, CSS only)

- **Section labels** (`.era-ap-view-heading`: Laptop/Phone, AP/Node, Camera, NVR, Laptop/Phone, Printer) inside `.era-landing-view` were small gray uppercase and got lost between card rows. Now 18px, bold (700), `var(--green)`, sentence case, 14px gap below (32px between sections already). Printer's Cubework/Tenant sub-labels (`.era-ap-view-subheading`) get the same treatment at 15px. The page title stays 28px/800, so the hierarchy is title > section label > card text, and labels don't look like buttons (no border/background/hover).
- **Hardware width**: removed the `#era_hw_viewGroup.era-landing-view{max-width:none}` override (added earlier the same day). Hardware's landing now keeps the shared 860px `.era-landing-view` cap, so its cards are the same size as Software/Keycard/Wi-Fi/Employee (277×76 at desktop) instead of ~650px wide. The `.era-hw-route` full-width rule for the forms reached *from* Hardware (Laptop/Phone/Printer cards) is unchanged.

## Not changed

Options, `data-*` attributes, forwarding JS, gating, and the Software full-width route for its forms.

## Verification

Static preview, sign-in bypassed: Hardware and Software views both 860px wide, cards 277×76, headings computed `rgb(56,212,48)` / 700 / 18px.
