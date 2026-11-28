# @indxsearch/systm

Base UI component library for indxSearch applications.

## Installation

```bash
npm install @indxsearch/systm
```

**Note:** `@indxsearch/pixl` (icon library) is included as a dependency and will be installed automatically.

## Usage

```tsx
import { Button, Checkbox, InputField } from '@indxsearch/systm';
import '@indxsearch/systm/styles.css';

function App() {
  return (
    <div>
      <Button variant="primary">Click me</Button>
      <Checkbox label="Accept terms" />
      <InputField placeholder="Enter text" />
    </div>
  );
}
```

## Components

- **Button** - Customizable button with variants
- **Checkbox** - Checkbox input component
- **InputField** - Text input field
- **Textarea** - Multi-line text input
- **RadioButton** - Radio button input
- **SearchField** - Search input with icon
- **Select** - Radix UI select dropdown
- **Slider** - Range slider component
- **ToggleSwitch** - Toggle switch input
- **DatePicker** - Single-date calendar picker in a popover
- **Popover** - Radix UI popover component
- **Modal** - Accessible dialog (Radix) with overlay, title, and close
- **Table** - Composable table (TableHeader, TableRow, TableCell, TableValue, TableIcon)
- **Tabs** - Tab list for switching between views
- **ProgressBar** - Progress indicator with optional label
- **Chip** - Compact label/tag with custom colors
- **Tooltip** - Radix UI tooltip with positioning
- **Chart** - Line and bar chart component
- **Base** - Base container component
- **FilterPanelBase** - Filter panel container

## Custom Cursors (Optional)

Systm includes an optional custom cursor system with 12 cursor utilities. Import the cursors stylesheet to enable:

```tsx
import '@indxsearch/systm/styles.css';
import '@indxsearch/systm/cursors.css'; // Optional custom cursors
```

**Available cursor utilities:**
- `.cursor-pointer` - Hand cursor for clickable elements
- `.cursor-text` - I-beam cursor for text selection
- `.cursor-resize-col` - Column resize cursor
- `.cursor-resize-ew` - Horizontal resize (↔)
- `.cursor-resize-ns` - Vertical resize (↕)
- `.cursor-resize-nwse` - Diagonal resize (↖↘)
- `.cursor-resize-nesw` - Diagonal resize (↗↙)
- `.cursor-move` - Four-way move cursor
- `.cursor-crosshair` - Crosshair for precise selection
- `.cursor-help` - Help cursor
- `.cursor-wait` - Loading cursor
- `.cursor-not-allowed` - Disabled state cursor

All cursors automatically adapt to dark mode via `prefers-color-scheme`.

## Patterns

Systm includes SVG patterns as CSS custom properties, automatically bundled in `styles.css`:

```tsx
import '@indxsearch/systm/styles.css'; // Patterns included by default
import '@indxsearch/systm/patterns.css'; // Or import patterns standalone
```

**Available patterns:**
- `--pattern-checkerboard-light/dark` - 2x2 tight checkerboard
- `--pattern-checkerboard-spaced-4-light/dark` - 1x1 squares with 1px spacing
- `--pattern-checkerboard-spaced-6-light/dark` - 1x1 squares with 2px spacing
- `--pattern-checkerboard-spaced-8-light/dark` - 1x1 squares with 3px spacing
- `--pattern-checkerboard-spaced-10-light/dark` - 1x1 squares with 4px spacing
- `--pattern-grid-6-light/dark` - 6x6 grid with 1x1 dot
- `--pattern-grid-12-light/dark` - 12x12 grid with 1x1 dot
- `--pattern-grid-24-light/dark` - 24x24 grid with 1x1 dot

**Usage:**
```css
.element {
  background-image: var(--pattern-checkerboard-light);
  background-repeat: repeat;
  background-size: 2px 2px;
}

@media (prefers-color-scheme: dark) {
  .element {
    background-image: var(--pattern-checkerboard-dark);
  }
}
```

## NavigationMenu

Composable site navigation with direct links and dropdown panels, powered by
Radix and styled with Systm colors, sharp corners, and Pixl dropdown icons.
Use `micro` (30px, `--indx-text-xs`), `default` (40px, `--indx-text-sm`) or `large` (50px,
`--indx-text-base`, matching Button `large`). Leading icons on triggers and navigation
links are 14px, or 21px at `large`, with Button-matched gaps.

```tsx
import {
  NavigationMenu, NavigationMenuList, NavigationMenuItem,
  NavigationMenuTrigger, NavigationMenuContent, NavigationMenuLink,
} from '@indxsearch/systm';

<NavigationMenu size="default" aria-label="Site navigation">
  <NavigationMenuList>
    <NavigationMenuItem>
      <NavigationMenuTrigger>Explore</NavigationMenuTrigger>
      <NavigationMenuContent>
        <NavigationMenuLink href="/datasets">Datasets</NavigationMenuLink>
        <NavigationMenuLink href="/teams">Teams</NavigationMenuLink>
      </NavigationMenuContent>
    </NavigationMenuItem>
    <NavigationMenuItem>
      <NavigationMenuLink variant="navigation" href="/" active>
        Overview
      </NavigationMenuLink>
    </NavigationMenuItem>
  </NavigationMenuList>
</NavigationMenu>
```

Use `asChild` on links to wrap a router Link. Triggers accept an `icon` element
and `disabled`; links accept `active` for the current page and, in the navigation
variant, an `icon` so a link matches a trigger beside it. Panels support custom
layouts such as grids and descriptions. The shared dropdown viewport is included
by the root and fits its width up to 560px, or `panelWidth`. For a menu at the
right edge of a header set `align="end"`, which pins the list and the panel to
that edge. `orientation="vertical"` stacks the items for a mobile menu. Radix
root props such as `value`, `onValueChange`, and `delayDuration` are forwarded. See `/navigation-menu` in the
component viewer for interactive examples.

## Dependencies

- `@radix-ui/react-navigation-menu` - Site navigation primitives

- `@indxsearch/pixl` - Icon library
- `@radix-ui/react-dialog` - Modal/dialog primitives
- `@radix-ui/react-popover` - Popover component primitives
- `@radix-ui/react-select` - Select component primitives
- `@radix-ui/react-tooltip` - Tooltip component primitives
- `react-range` - Range slider component

## Peer Dependencies

- React 19.0.0+
- React DOM 19.0.0+
