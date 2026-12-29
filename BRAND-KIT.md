# Void Vera Brand Kit (Apple-Grade Locked Specification)

Single source of truth for all `voidvera.com` pages, plugin landing pages, and companion starter vault storefronts.

## 1. Identity

```text
Domain:        voidvera.com
Site name:     Void Vera
Tagline:       Obsidian plugins. Engineered to disappear.
Purpose:       Distribute fast, local-first MIT Obsidian plugins and companion starter vaults.
Audience:      Obsidian power users, engineers, researchers, and visual thinkers.
Voice:         direct, calm, precise
Updated badge: Verified on Obsidian v1.16.2
```

## 2. Color Tokens

```text
TOKEN                    HEX        USAGE
--vv-bg                  #FFFFFF    Primary light canvas and hero surface
--vv-surface             #F5F5F7    Apple titanium light section background and secondary tiles
--vv-dark-bg             #000000    Pro showcase dark band background
--vv-dark-surface        #1D1D1F    Dark band elevated bento cards
--vv-text                #1D1D1F    Primary headings and body ink on light surfaces (16.1:1)
--vv-text-sec            #6E6E73    Subheads, captions, and secondary copy on light surfaces (5.0:1)
--vv-dark-text           #F5F5F7    Primary headings on dark surfaces (19.6:1)
--vv-dark-text-sec       #A1A1A6    Secondary copy on dark surfaces (7.9:1)
--vv-border              #D2D2D7    Hairline dividers and input borders on light surfaces
--vv-dark-border         #333336    Hairline dividers inside dark showcase bands
--vv-accent              #0071E3    Primary pill CTA, active nav/tab states, focus rings
--vv-accent-hover        #0077ED    Primary pill CTA hover state
--vv-accent-dark         #2997FF    Links and active highlights on pure black surfaces
--vv-success             #1D8A4E    Live v1.0.0 verified status badges
```

## 3. Typography Tokens

```text
Display stack:  "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif
Body stack:     "DM Sans", -apple-system, BlinkMacSystemFont, sans-serif
Mono stack:     "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace
Display hero:   clamp(40px, 6vw, 68px), weight 700, line-height 1.04, tracking -0.04em
Section H2:     clamp(28px, 3.6vw, 40px), weight 700, line-height 1.10, tracking -0.03em
Card H3:        20px, weight 600, line-height 1.25, tracking -0.015em
Body:           17px (hero subhead) / 15px (cards), weight 400, line-height 1.50
Caption / Mono: 12px to 13px, tabular-nums enabled on all KB sizes, latencies, and prices
```

## 4. Layout, Spacing, and Radius

```text
Max content width:  1120px centered with 24px desktop / 16px mobile horizontal padding
Section padding:    88px vertical on desktop, 56px vertical on mobile
Card radius:        18px (Apple bento tiles)
Button radius:      980px (full Apple pill buttons, min-height 48px)
Input radius:       12px (min-height 48px)
Grid columns:       1 col at 375px, 2 cols at 768px, 3 cols at 1080px+
Elevation:          Flat surface contrast (white on #F5F5F7, #1D1D1F on #000000), subtle hover translateY(-2px)
```
