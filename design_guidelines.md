# Plant Identification App - Design Guidelines

## Design Approach

**Reference-Based Approach**: Drawing inspiration from modern photo-based discovery apps like Pinterest's card layouts, combined with the clean simplicity of contemporary plant care apps. The design emphasizes visual discovery while maintaining functional clarity for information-heavy care instructions.

**Key Design Principles**:
- Photo-first experience with generous image displays
- Organic, approachable aesthetics that reflect the natural subject matter
- Clear information hierarchy for dense care data
- Touch-friendly mobile interface with large tap targets

## Typography

**Font Families**:
- Primary: Inter (Google Fonts) - for UI elements, buttons, labels
- Secondary: Lora (Google Fonts) - for plant names and headings to add warmth

**Hierarchy**:
- Plant Names: 2xl to 3xl, Lora font family, medium weight
- Section Headers: xl, Inter, semibold
- Care Labels: sm uppercase, Inter, medium weight, tracking-wide
- Body Text: base, Inter, regular weight
- Secondary Info: sm, Inter, regular weight

## Layout System

**Spacing Primitives**: Use Tailwind units of 3, 4, 6, 8, and 12 for consistent rhythm
- Component padding: p-4 to p-6
- Section gaps: gap-6 to gap-8
- Container margins: mx-4 (mobile), mx-8 (desktop)
- Vertical spacing between sections: space-y-8

**Container Structure**:
- Max-width constraint: max-w-4xl for primary content
- Full-width for camera/photo capture area
- Card-based layouts with rounded-2xl for softer, organic feel

## Component Library

### Core UI Elements

**Camera Interface**:
- Full viewport camera preview area
- Floating action button (FAB) centered at bottom with mb-8
- Secondary upload button positioned with gap-4 from primary
- Camera controls overlay with subtle backdrop-blur-sm

**Photo Preview Card**:
- Aspect ratio 4:3 or square for plant photos
- Rounded corners (rounded-2xl)
- Shadow-lg for depth
- Re-take button positioned top-right as overlay with backdrop-blur-md

**Plant Information Card**:
- Expandable sections using disclosure pattern
- Plant image at top (aspect-ratio-16/9, object-cover)
- Sticky header with plant name when scrolling details

### Navigation

**Top Navigation**:
- Fixed header with backdrop-blur-lg
- App title/logo left-aligned
- History/saved plants icon right-aligned
- Height: h-16

**Bottom Actions** (when viewing results):
- Sticky bottom bar with primary actions
- Save to collection button
- Share results button
- Height: h-20 with safe-area-inset-bottom

### Forms & Data Display

**Care Information Grid**:
- 2-column grid on mobile (grid-cols-2)
- 3-column on tablet and up (md:grid-cols-3)
- Each care metric as card: icon, label, value
- Consistent padding p-4, gap-3

**Companion Plants Section**:
- Horizontal scrollable list (overflow-x-auto, snap-x)
- Plant cards: w-32, rounded-xl
- Small plant thumbnail with name beneath
- Snap-mandatory for smooth scrolling

**Information Sections**:
- Accordion-style expandable sections
- Icons from Heroicons (outline style)
- Clear visual separation with border-b
- Generous tap targets (min-h-12)

### Data Displays

**Difficulty Indicator**:
- Badge-style component
- Small icons with text label
- Rounded-full, px-3, py-1

**Soil Preference Display**:
- List format with checkmark icons
- pH level shown as visual bar indicator
- Height h-2, rounded-full

**Watering Schedule**:
- Calendar-style mini grid showing frequency
- Visual dots or icons to indicate watering days

### Overlays

**Loading State**:
- Full-screen overlay with backdrop-blur-sm
- Centered spinner with "Analyzing plant..." text
- Subtle pulsing animation on analysis

**Error States**:
- Toast-style notifications
- Slide up from bottom, rounded-t-2xl
- Dismissible with swipe down gesture
- Auto-dismiss after 5 seconds

## Images

**Hero/Welcome Screen**:
- Full-viewport botanical illustration or high-quality plant photography
- Subtle gradient overlay for text readability
- Primary CTA button with backdrop-blur-md background
- Welcome text centered, max-w-md

**Plant Result Images**:
- Large featured image at top of results (min-h-64)
- Additional reference images in horizontal scroll gallery
- Thumbnail size: w-24 h-24, rounded-lg

**Companion Plant Thumbnails**:
- Square format (1:1 aspect ratio)
- Placeholder botanical icons if photos unavailable
- Consistent sizing: w-20 h-20 minimum

**Empty States**:
- Illustrative imagery for "No saved plants" or "No results"
- Centered with instructional text below
- Size: w-48 h-48

## Accessibility

- Minimum tap target size: 44x44px for all interactive elements
- Form inputs with clear labels above, helper text below in smaller size
- Focus states with visible ring offset
- Sufficient contrast for text over images using overlays or blur
- Screen reader labels for icon-only buttons

## Animations

**Purposeful Motion Only**:
- Camera shutter animation on capture (quick flash)
- Smooth height transitions for accordion sections (transition-all duration-200)
- Loading spinner rotation
- No decorative scroll animations or parallax effects