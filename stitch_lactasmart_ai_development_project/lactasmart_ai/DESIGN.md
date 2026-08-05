---
name: LactaSmart-AI
colors:
  surface: '#f3faff'
  surface-dim: '#c7dde9'
  surface-bright: '#f3faff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#e6f6ff'
  surface-container: '#dbf1fe'
  surface-container-high: '#d5ecf8'
  surface-container-highest: '#cfe6f2'
  on-surface: '#071e27'
  on-surface-variant: '#3d4947'
  inverse-surface: '#1e333c'
  inverse-on-surface: '#dff4ff'
  outline: '#6d7a77'
  outline-variant: '#bdc9c6'
  surface-tint: '#006a63'
  primary: '#006a63'
  on-primary: '#ffffff'
  primary-container: '#4db6ac'
  on-primary-container: '#00433f'
  inverse-primary: '#71d7cd'
  secondary: '#ab2c5d'
  on-secondary: '#ffffff'
  secondary-container: '#fd6c9c'
  on-secondary-container: '#6e0034'
  tertiary: '#6d4ea2'
  on-tertiary: '#ffffff'
  tertiary-container: '#b796f1'
  on-tertiary-container: '#49297d'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#8ef4e9'
  primary-fixed-dim: '#71d7cd'
  on-primary-fixed: '#00201d'
  on-primary-fixed-variant: '#00504a'
  secondary-fixed: '#ffd9e1'
  secondary-fixed-dim: '#ffb1c5'
  on-secondary-fixed: '#3f001b'
  on-secondary-fixed-variant: '#8b0e45'
  tertiary-fixed: '#ebdcff'
  tertiary-fixed-dim: '#d4bbff'
  on-tertiary-fixed: '#270058'
  on-tertiary-fixed-variant: '#543589'
  background: '#f3faff'
  on-background: '#071e27'
  surface-variant: '#cfe6f2'
typography:
  display-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 36px
    fontWeight: '700'
    lineHeight: 44px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 28px
    fontWeight: '600'
    lineHeight: 36px
  headline-lg-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
  headline-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  body-lg:
    fontFamily: Work Sans
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 28px
  body-md:
    fontFamily: Work Sans
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-sm:
    fontFamily: Work Sans
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  label-md:
    fontFamily: Work Sans
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.05em
  label-sm:
    fontFamily: Work Sans
    fontSize: 10px
    fontWeight: '500'
    lineHeight: 14px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  base: 4px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  2xl: 48px
  container-padding: 20px
  gutter: 12px
---

## Brand & Style
The design system is centered on a "Nurturing Professionalism" aesthetic. It targets working mothers who require a balance of clinical accuracy and emotional support. The style blends **Modern Minimalism** with **Soft Tactile** elements to ensure the interface feels efficient for a busy schedule while remaining warm and approachable. 

The emotional response should be one of "competent calm"—reducing the cognitive load of tracking and scheduling through a clean, airy layout that avoids clinical coldness. We achieve this through generous whitespace, soft-focus imagery, and high-quality typography that prioritizes legibility during late-night or low-energy moments.

## Colors
The palette is rooted in nature and wellness. **Supportive Teal** serves as the primary anchor, chosen for its associations with health and tranquility. **Soft Rose** is used sparingly for secondary actions and milestones, providing a warm, feminine touch without feeling infantilizing. 

The **Cream background** is a critical differentiator; it softens the blue light of mobile screens compared to pure white, making the app more comfortable for frequent use. Functional colors for success, warning, and error states are desaturated to maintain the "calm" profile while remaining accessible and compliant with medical-adjacent UI standards.

## Typography
We utilize **Plus Jakarta Sans** for headlines to provide a soft, rounded, and welcoming feel that avoids the rigidity of traditional geometric sans-serifs. It conveys optimism and modern care. 

For body copy and data-heavy labels, **Work Sans** is employed for its exceptional legibility and professional grounding. Its slightly wider apertures make it easier to read on small screens during multi-tasking. Hierarchy is established through weight transitions rather than aggressive scale changes to maintain a peaceful visual rhythm.

## Layout & Spacing
The layout follows a **fluid grid** model optimized for handheld devices. We use an 8px base unit to ensure consistent scaling. 

- **Margins:** A standard 20px side margin provides a generous "breathable" frame around content.
- **Vertical Spacing:** Content clusters (like data logs) use 8px spacing, while distinct sections (like Dashboard vs. Navigation) use 32px to create clear mental breaks.
- **Touch Targets:** All interactive elements must maintain a minimum height of 48px to accommodate one-handed operation while holding a baby or pumping.

## Elevation & Depth
This design system avoids heavy, artificial shadows in favor of **Tonal Layers** and **Ambient Depth**. 

- **Surface Levels:** The Cream background is the base. Cards and containers use pure White (#FFFFFF) to appear "lifted."
- **Shadow Profile:** When depth is required (e.g., for floating action buttons or active cards), we use a very soft, multi-layered shadow: `0px 4px 12px rgba(77, 182, 172, 0.08)`. Note the subtle Primary Teal tint in the shadow to keep the depth feeling natural rather than grey and "dirty."
- **Glassmorphism:** Use a light backdrop blur (8px) for sticky top headers to allow content to peak through, maintaining a sense of spatial awareness without clutter.

## Shapes
Roundedness is a core pillar of the design system's approachability. 
- **Standard Elements:** Buttons and Input fields use a 0.5rem (8px) radius.
- **Large Containers:** Content cards and bottom sheets use a 1.5rem (24px) radius for the top corners, creating a "soft pocket" feel.
- **Feedback Elements:** Chips and progress indicators utilize a full pill-shape (999px) to contrast against the more structured card shapes.

## Components
- **Buttons:** Primary buttons use a solid Teal fill with white text. Secondary buttons use a Soft Rose outline with a subtle cream-tinted hover state. 
- **Cards:** White surfaces with a 1px stroke of a darker cream (#F2E9D0) instead of a heavy shadow. This maintains a clean, medical-adjacent precision.
- **Input Fields:** Use a subtle background fill (#F7F2E8) rather than just a border to make the "hit area" feel more substantial and inviting.
- **Chips:** Used for tracking categories (e.g., "Left Side," "Right Side," "Vitamin D"). These should be pill-shaped with a 15% opacity tint of the Primary color.
- **Progress Rings:** Use for supply tracking. A continuous soft line with a secondary Soft Rose "glow" on the progress cap to celebrate completion milestones.
- **Empty States:** Use soft-focus illustrations with a desaturated Teal/Rose palette to keep the user encouraged even when no data is present.