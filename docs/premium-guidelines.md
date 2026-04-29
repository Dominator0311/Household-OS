# Household OS Premium Design Guidelines

## Core Direction

The product should feel like a private command centre for the home.
Not warm faux luxury.
Not a generic fintech dashboard.
Not a shiny AI concept app.

The right tone is:

- quiet power
- calm control
- premium usefulness
- architectural clarity
- restrained modernity

## Visual Thesis

Use restrained glass mixed with ultra-clean digital surfaces.
The product should feel sharp, composed, and slightly futuristic without looking like a trend demo.

Glass is allowed, but it must be disciplined:

- floating assistant surfaces
- search and command layers
- bottom navigation
- high-priority overlays
- selected summary modules

The rest of the product should stay clean, stable, and structured.
That balance is what keeps it premium instead of synthetic.

## Material Recommendation

### Primary Material

Restrained glass

- Use blur softly, never aggressively
- Glass should feel engineered, not decorative
- Surfaces should have clear edges and strong contrast
- Use light diffusion, not dreamy haze

### Supporting Material

Ultra-clean digital

- Flat or near-flat base planes
- Very subtle elevation shifts
- Clean edge definition
- Minimal visual texture

### Material Mix Rule

Use restrained glass for `20-30%` of what the user sees.
Use clean digital surfaces for the other `70-80%`.

If everything is glass, the app will start feeling like AI product wallpaper.

### Do Not Use As The Main Identity

- liquid-glass everywhere
- rainbow iridescence
- warm gold luxury cues
- glowing neon depth
- blurred translucent cards for every list item
- frosted surfaces stacked on frosted surfaces

## Palette Recommendation

### Chosen Light Mode Palette

Warm cream + forest green + terracotta

- `Canvas`: `#F6F2EC` (warm cream)
- `Raised surface`: `#FFFFFF`
- `Glass surface`: `rgba(255,253,249,0.68)`
- `Primary text`: `#1C2420`
- `Secondary text`: `#5E6358`
- `Muted text`: `#7D786F`
- `Primary border`: `rgba(100,90,70,0.10)`
- `Deep graphite`: `#1A3C2E` (forest dark)
- `Cobalt accent`: `#2D7A5F` (forest green)
- `Cobalt accent deep`: `#1E5A42`
- `Cobalt wash`: `#E4F0E8`

### Chosen Dark Mode Palette

Dark mode should feel like forest glass, not gamer mode.

- `Canvas`: `#141C18`
- `Raised surface`: `#1C2620`
- `Glass surface`: `rgba(28,38,32,0.65)`
- `Primary text`: `#F0EDE8`
- `Secondary text`: `#B5B0A7`
- `Muted text`: `#8A857C`
- `Primary border`: `rgba(255,248,240,0.08)`
- `Deep graphite`: `#0F2A1F`
- `Cobalt accent`: `#5BA88C`
- `Cobalt accent deep`: `#7DC4A6`
- `Cobalt wash`: `rgba(91,168,140,0.15)`

### Functional Colors

Use these only for meaning, not brand personality.

- `Success`: `#4E7A66`
- `Success wash`: `#E7F1EC`
- `Warning`: `#C0643A` (terracotta)
- `Warning wash`: `#FAEAE0`
- `Danger`: `#A54D4D`
- `Danger wash`: `#F9E7E7`
- `Info`: `#5BA88C`
- `Info wash`: `#E2F3EC`

### Palette Evolution Note

The palette shifted from cool cobalt (`#3D69A9`) to warm forest green (`#2D7A5F`) with a cream canvas.
The naming convention still uses `cobalt` in code tokens for continuity, but the actual hue is forest green.
All references to "cobalt" in code mean the forest green accent.

### Accent Philosophy

One tech accent only.

The forest green accent should do the brand work.
Everything else should either be neutral or functional.

Use cobalt for:

- active state markers
- focused fields
- selected nav states
- graph highlights
- one key action per screen

Do not use cobalt as decoration on every surface.
Do not combine cobalt with gold.
That will immediately start feeling artificial.

## Typography Recommendation

### Chosen Pairing

Primary UI family:
`SF Pro Display`, `SF Pro Text`, `Inter`, `Manrope`, `-apple-system`, `BlinkMacSystemFont`, `Segoe UI`, `sans-serif`

No primary serif.

### Why

- this direction wants crispness more than editorial softness
- a system-led sans stack feels more Apple-like and more premium-useful
- avoiding a decorative serif helps the product feel cleaner and less staged

### Usage Rules

- Use one sans family across the product
- Let size, spacing, and weight create hierarchy
- Use tabular numerals for metrics, finance, and household reporting
- If you ever introduce a serif, reserve it for marketing, not product UI

### Typographic Tone

- Headings should feel controlled, not theatrical
- Body text should feel frictionless and precise
- Metadata should be compact but never faint
- Numbers should feel authoritative

### Suggested Scale

- Display: `40-48`
- H1: `30-34`
- H2: `24-28`
- H3: `18-20`
- Body: `15-16`
- Secondary body: `13-14`
- Labels / metadata: `11-12`

### Weight Rules

- Use mainly `500`, `600`, `700`
- Keep bold moments rare
- Use weight changes more than color changes
- Avoid ultra-light text in glass surfaces

## Layout Direction

The layout should feel architectural and operational.
Think command centre, not content feed.

### Layout Rules

- Use one anchor module per screen
- Pair it with smaller utility modules that feel docked around it
- Prefer panel groupings over card grids
- Let spacing and alignment carry the premium feel
- Use clear zone separation for overview, action, and assistant layers
- Borrow Zomato's task structure, but remove the visual noise

### Density

Balanced

- tighter than luxury editorial
- airier than X
- calmer than Revolut

### Corner Radius

- Large surfaces: `22-26`
- Standard modules: `16-20`
- Inputs and controls: `14-16`
- Pills: `999`

The shape language should feel precise and soft-edged, not bubbly.

## Components

### Cards And Panels

- Avoid generic same-size cards
- Use modules with different heights and priorities
- Large panels should feel almost architectural
- Smaller modules should feel docked, not scattered

### Elevation & Shadows

All cards use the unified `shadows` token system from `src/theme/tokens.ts`.
No hairline borders on cards — shadows alone provide depth and separation.

| Level | Usage | Values |
|-------|-------|--------|
| `sm` | Subtle lift for secondary elements | opacity 0.05, radius 8, offset 2 |
| `md` | Standard cards, list items, tiles | opacity 0.08, radius 16, offset 4 |
| `lg` | FABs, floating bars, overlays | opacity 0.12, radius 24, offset 8 |

Rules:

- Every card in the app uses `shadows.md` for consistency
- FABs and floating elements use `shadows.lg`
- Never mix border-based and shadow-based cards on the same screen
- Shadows should feel soft and diffused, not hard-edged

### Card Interaction Patterns

Cards that navigate to a different screen:

- Use `shadows.md` for depth
- Add press scale animation (scale to 0.97 with overdamped spring)
- Examples: SummaryTile, VendorCard, VendorStrip cards, HouseholdRow vehicle cards

Cards that expand/collapse in place:

- Use `shadows.md` for depth
- No press animation (scale would feel wrong for expand actions)
- Examples: StaffCard, ServiceCard, VehicleCard, ExpenseRow

Cards with swipe actions:

- Use `shadows.md` for depth
- No press animation (conflicts with swipe gesture)
- Examples: TaskRow

Order cards:

- Use `shadows.md` for depth
- No press animation (opens bottom sheet)
- Add 3px left accent bar colored by order status:
  - submitted: warning (terracotta)
  - accepted: info (green)
  - out_for_delivery: cobalt (forest green)
  - delivered: success (muted green)
  - cancelled: danger (red)

### Buttons

- Primary button: graphite fill, white text, optional cobalt focus ring
- Secondary button: clean raised surface with subtle border
- Tertiary button: quiet text button with crisp hover or pressed treatment

### Navigation

- Bottom nav can use restrained glass
- Active state should use cobalt or deep graphite, not glow
- Navigation icons should stay monochrome

### Assistant Surfaces

- This is the best place to use glass most visibly
- Assistant panels can feel slightly more fluid than the rest of the UI
- Keep them precise, not playful
- No chat-app bubble language

## Motion

Interaction should feel buttery and gliding.

### Motion Rules

- Default transitions: `240-300ms`
- Large panel transitions: `320-400ms`
- Use smooth easing with clean settles
- Favor lateral slides and opacity shifts over bounce
- Micro-scale can be used, but only subtly
- Motion should feel premium because it is controlled

### Spring Tuning

All animations use overdamped springs — no bounce or overshoot.

| Pattern | Damping | Stiffness | Mass | Notes |
|---------|---------|-----------|------|-------|
| Press feedback | 15 (in), 12 (out) | 300 / 200 | 1 | Scale to 0.97 |
| Segment slide | 28 | 180 | 0.8 | Clean direct slide, no wobble |
| Cart bar entry | built-in | built-in | — | SlideInDown with damping 22, stiffness 180 |
| Cart bar exit | — | — | — | SlideOutDown, 200ms duration |

### Good Motion Moments

- screen-to-screen continuity
- panel expansion
- bottom nav selection
- assistant sheet emergence
- filter and sort state changes
- graph and metric updates
- segment toggle sliding indicator
- cart bar slide-up on first item added
- press feedback on navigable cards

### Bad Motion Moments

- glass blobs morphing for no reason
- over-animated dashboard widgets
- floating glow pulses
- elastic spring bounce on every action
- overly dramatic blur changes
- bounce/overshoot on UI controls

## Iconography

- Thin-to-medium stroke
- Slightly geometric
- Precise, not playful
- No emoji-like icons
- No multicolor icon sets
- Use fill only for emphasis, not as the default

## What Makes It Feel Like AI Slop

- gold trying to signal premium
- purple, violet, or rainbow highlight colors
- too much blur on too many layers
- shiny fake-luxury gradients
- generic marketplace card grids
- decorative glass with no structural reason
- overexplaining everything with labels and chips
- trying to look futuristic instead of feeling precise

## What Makes It Feel Premium

- clean hierarchy
- cool restraint
- one strong accent color
- surfaces that feel intentional
- layout that looks designed, not generated
- controlled glass usage
- calm motion
- high information clarity

## Product References To Borrow From

### Zomato

Borrow:

- task structure
- sequencing
- operational decisiveness

Avoid:

- visual clutter
- promotional density

### Revolut

Borrow:

- smooth product feel
- polished transitions
- confidence in multifunction UI

Avoid:

- cold fintech severity
- overcompressed control density

### X

Borrow:

- handling complexity in one system
- compact information logic

Avoid:

- repetitive feed sameness
- cramped rhythm

## Final Recommendation

If I were setting the direction for this app now, I would choose:

- material: restrained glass mixed with ultra-clean digital surfaces
- light mode palette: soft white + graphite + cobalt
- dark mode palette: graphite glass + cobalt
- typography: crisp sans-only system stack
- accent philosophy: one cobalt accent only
- layout: architectural command centre
- motion: buttery and controlled

This direction is sharper, more modern, and less performatively luxurious.
It should feel expensive because it is disciplined, not because it is trying to look rich.
