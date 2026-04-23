# TranscreveAI — Design System

## Aesthetic
Dark premium. Inspired by Superwhisper landing page: deep black backgrounds, glassmorphism panels, typographic punch, subtle glow effects. Not gamer-dark — elegant, focused, professional.

## Colors
- Background: `#08080f` (near-black with slight blue tint)
- Surface: `#0f0f1a` (cards, panels)
- Surface-2: `#161625` (elevated elements)
- Border: `rgba(255,255,255,0.07)` subtle glass borders
- Gold accent: `#d4a853` — CTAs, highlights, active states
- Cyan accent: `#22d3ee` — transcription player, waveform, secondary actions
- Text primary: `#f4f4f5`
- Text muted: `#71717a`
- Success: `#22c55e`
- Destructive: `#ef4444`

## Typography
- Display: `Syne` (bold, geometric) — headings, brand name
- Body: `DM Sans` — all UI text
- Mono: `JetBrains Mono` — timestamps, code, JSON export

## Layout
- Max-width: 1280px centered
- Sidebar nav (left, 240px) + main content area
- Glassmorphism cards with `backdrop-blur` + subtle border
- No rounded-xl overkill — use `rounded-lg` consistently

## Effects
- Background noise texture overlay (subtle)
- Gold glow on hover for primary buttons
- Cyan glow on active audio waveform
- Staggered fade-in on page load

## Components
- Upload zone: large drag-n-drop area with animated dashed border
- Progress: gold gradient bar
- Speaker badges: colored dots + "Orador N" label
- Timestamp chips: monospace, cyan tinted
- Summary card: glassmorphism + gradient border
