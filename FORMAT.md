# The map file

A `.storymap` file is plain JSON text (UTF-8). It holds everything needed to draw the map. You do not need this plugin, Obsidian or Rive.
Anyone may read, write or convert these files.

**Positions** are `x, y` numbers. x grows to the right, y grows downwards. There is no fixed edge: the map is as big as what is on it.

**Ids** are any text, and each is used once in a file. When things in one list share an id, the first keeps it and the others get a new one the next time this plugin saves the file. An id that only another list has too is left as it is.

**Numbers:** this plugin rounds only what is worked out with the mouse: positions, points, the `x`, `y` and `zoom` of a cutout, and the size of words. They keep two decimals, or four digits when that is more, so a small number never becomes 0. Every other number is written as it was read, as an ordinary 64-bit number.

| Key | What it is |
|---|---|
| `format`, `version` | `"storymap"` and `2` |
| `level` | What kind of place it is: `universe`, `planet`, `world`, `island`, `town`, `building`, `room`, or any word |
| `night` | 0 is day, 1 is night |
| `pack` | The name of the pack this map uses. Empty means none. Without it, the map follows the pack chosen for all maps. Only programs that know packs need this, because `drawings` and `ground` already hold the result |
| `ground` | The background, see below. Without it, use a plain colour that suits the level |
| `areas` | Closed shapes such as land: `id`, `kind`, `points` (`[[x, y], ...]`), `fill`, `name`, `shows` (a cutout, see below) |
| `lines` | Roads, rivers, walls: `id`, `kind`, `points`, `line` (colour), `width`, `name` |
| `pieces` | Things standing on the map: `id`, `drawing`, `x`, `y`, `scale`, `turn` (degrees), `flip`, `name`, `note`, `inside` (vault path of the map inside it), `portal` (see below) |
| `texts` | Words on the map: `id`, `text`, `x`, `y`, `size` |
| `notes` | Links to notes: `id`, `file`, `x`, `y` |
| `drawings` | What each piece looks like, by name |

**Paint order:** areas, lines, pieces (smallest `y` first), cutouts, texts. Areas, lines and pieces may have a `layer` (a number, 0 when missing): paint everything on a lower layer first, and use the order above within one layer.

**A border:** an area may have `border` (`line`, `double`, `dashes`, `dots` or `none`), `borderColour` (`#5b4a36` when missing) and `borderWidth` (6 when missing). It takes the place of the coast or the frame. `shadow: false` turns off the shadow inside a cutout.

**The background** has `image` (vault path of a picture), `rive` (a `.riv` file that shows the same thing moving; you can always ignore it), `colour`, `still`, `size` and `soften`, all optional. Fill everything with `colour` first. With `still`, the picture fills the whole view and does not move with the map. Otherwise repeat it from position `0, 0` in tiles `size` wide (1200 when missing), every other one mirrored. Then paint `colour` over it, `soften` strong (0 to 1). With `spread`, use the picture as a small one instead: `size` wide (90 when missing), in rows where every middle is `spread` away from its neighbours, moved about by `mix` (0 to 1). `tint` paints the picture in one colour. `together` only matters for moving ones. With `shape`, draw that instead of a picture, in the colour `tint`: `kind` is `line` or `star`; `length`, `bend`, `sharp`, `thick` and `move` go from 0 to 1; `waves` and `points` are counts; `turn` is in degrees. `src/core/shape.ts` has the exact drawing. `auto` means it came from the person's folder or pack. An empty `ground` means the built-in background was chosen.

**A cutout** is an area with `shows`: `map` (vault path), `x`, `y`, `zoom`. The spot `x, y` of the other map sits in the middle of the shape's box, drawn `zoom` times its own size and clipped to the shape. Maps may show each other, so stop after a few levels. If you can't draw it, fill the shape with `fill`.

**A portal** has `map` (vault path) and `piece` (the id of the piece it leads to there). It does not mean one map is inside the other. If that piece is gone, just open the map.

**Curves:** an area goes through the middle of each pair of neighbouring points, with the points themselves as quadratic curve handles.
A line does the same, but starts and ends exactly on its first and last point.

**A drawing** has `width`, `height` and `anchor` (`[x, y]`, the spot that sits on the piece's position), and one or more of:
- `shapes`: a list painted in order, each with `path` (SVG path text), and `fill` and/or `line` with `width`. Colours are `#rrggbb` or `#rrggbbaa`.
  Extras you can ignore: `light` (fill colour when lamps are lit) and `spins` (`[x, y]`, the spot this part turns around).
- `image`: the vault path of a picture (PNG, WebP or SVG). Make it as big as fits in `width` by `height` without stretching it, standing on the bottom, in the middle.
- `rive`: the vault path of a `.riv` file that shows the same thing moving. It fits in the box the same way. You can always ignore it.

**Changing a drawing** in the file changes how this map looks, also when the name is one of the plugin's own, such as `castle/Stone`. The person's own picture or a pack with that name still goes before it. Your drawing then waits in `kept`, inside the one that took its place, and comes back when the picture is gone. Other programs can ignore `kept`, but must keep it.

Use `image` when you can load it, otherwise `shapes`. Pieces made with this plugin always have `shapes`, so a map can be drawn even without its pictures.

`moves` on a drawing (`sway` or `bob`) is only a hint for programs that can animate.

To draw a piece: move to `x, y`, turn, scale (and mirror if `flip`), move by minus `anchor`, paint the drawing.

**Unknown keys** must be kept when a program saves the file again.

# The sheet file

A `.storysheet` file is plain JSON laid over a map. It never changes the map. All positions are positions on that map.

| Key | What it is |
|---|---|
| `format`, `version` | `"storysheet"` and `1` |
| `map` | Vault path of the map underneath |
| `view` | What to show first: `x`, `y` (the middle), `width`, `height` |
| `strokes` | Pen and highlighter: `id`, `points`, `colour`, `width`, `opacity`. Curves work as for lines on a map |
| `arrows` | `id`, `points` (the curve goes through them), `style`, `colour`, `outline`, `width`, `moves`, `drawn` |
| `texts` | `id`, `text` (may have several lines, 1.2 times `size` apart), `x`, `y` (the middle), `size`, `colour`, `outline`, `outlineWidth`, `font` (`serif`, `sans`, `hand`, `old`, `carved`), `turn` (degrees) |
| `notes` | Links to notes: `id`, `file`, `x`, `y` |

**To show an arrow**, just paint its `drawn` list in order: each has `path`, and `fill` and/or `line` with `width`, `dash`, `opacity`.

**Paint order:** strokes, arrows, texts. Unknown keys must be kept. Ids and numbers follow the same rules as in a map; the size and `outlineWidth` of words are rounded too.
