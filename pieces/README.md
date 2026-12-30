# The built-in pieces

Each file here is one look of one piece: `House/Snowy.svg` is the snowy house. They are ordinary SVG files, so you can open them in Inkscape, Illustrator or a browser.

After changing a file, run `npm run pieces`. It packs them into `src/core/pieces.json`, which goes inside `main.js`. A new file also needs its name in the list in `src/core/kit.ts`.

## Rules

- Only `<path>` elements, painted from first to last. No groups, transforms, styles or classes.
- Colours look like `#a1b2c3`. For see-through paint use `fill-opacity` or `stroke-opacity`.
- `viewBox` starts at `0 0`. Paths use the commands M, L, C, Q and Z in capitals.

Drawing programs often add more than this. `npm run pieces` then says which file and what to remove.

## What SVG cannot say

| Attribute | On | Meaning |
|---|---|---|
| `data-anchor="35 63"` | `<svg>` | The spot that stands on the map |
| `data-moves="sway"` | `<svg>` | Sways like a tree. `bob` rocks like a ship |
| `data-light="#ffd982"` | `<path>` | The colour of this part when the lamps are lit at night |
| `data-spins="60 40"` | `<path>` | This part turns around that spot, like the sails of a mill |

These attributes work only for the built-in pieces. Pictures people add to their own `Map pieces` folder stand still.
