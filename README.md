# WM Writer Maps

**Draw your world, look inside its places, and plan your story on top of it. All inside Obsidian.**

![A world map with a town and an inn showing through cutouts](docs/map.png)

*The town and the inn are maps of their own. **Cutouts** let you see them right on the world map.*

![A sheet over the same map, with arrows, footprints and handwriting](docs/sheet.png)

*The same map with a **sheet** over it: armies, escapes and secrets, drawn with arrows and words. The map underneath never changes.*

## Two new kinds of files

| File | What it is |
|---|---|
| `.storymap` | **A map.** Land, roads, castles, towns, rooms, and other maps inside them |
| `.storysheet` | **A sheet over a map.** Arrows, words, pen and highlighter for your story. Make as many as you like for one map |

They are ordinary files in your vault, beside your notes. Free, open and readable, so your world stays yours.

## Made for your canvas

![An Obsidian canvas with a map, a sheet, an inn and notes joined by arrows](docs/canvas.png)

1. Right-click an empty spot on a canvas.
2. Choose **Add map**.
3. Pick your map or sheet. That's it.

They are live, not pictures: change a map, and every canvas shows it. *Locked*: dragging moves the card. *Unlocked*: dragging moves inside the map.

## Use your own pictures

Put pictures in a folder called `Map pieces`. The name decides what happens:

![Which file in the Map pieces folder does what](docs/own-pieces.png)

- PNG, WebP or SVG, with a see-through background, cropped close to the drawing.
- A `.riv` file made in [Rive](https://rive.app) plays as an animation. Put a PNG or SVG with the same name beside it: it is used where the animation cannot play. [MAKING-PIECES.md](MAKING-PIECES.md) explains how to make one that works, including windows that light up at night. The same text is in the plugin, under **How to make your own**.
- Delete or rename your file to get the built-in piece back.
- **Save drawing as SVG** gives you a built-in drawing to start from.

## Start

![The map editor, with pieces on the left](docs/editor.png)

1. Run the command **Open the example maps**, or **New map**.
2. Pick a piece on the left and click the map to place it.
3. Click a piece and choose **Make a map inside** to go deeper.

New maps go in a folder called `Maps`. You can change that in the settings.

## Everything you can do

- **Draw a map.** Land, roads, rivers, walls, words, and 41 kinds of pieces in 140 looks. Everything can be changed by clicking it.
- **Go inside.** Any piece can hold another map. Zoom in to enter, zoom out to leave.
- **Make portals.** Click a piece, choose **Make a portal**, then click the place it leads to, on this map or another.
- **Cut a hole.** Choose **Cutout**, draw a loop and pick a map: it shows through the shape. **Move the view** lets you drag and zoom what is inside. **Border** changes its edge.
- **Your own colours and order.** Click a piece of land and choose **Own colour**. **To front** and **To back** decide what lies over what.
- **Plan on a sheet.** Press **Plan** on a map to lay a sheet over it: write, highlight and draw arrows, from marching armies to footprints. The map itself never changes.
- **Save or print.** Choose **Save as** for a PDF, PNG or SVG, in colour or black and white. A PDF can be one page or a poster over 4 or 9 pages. It never replaces another file. A `.riv` piece is saved as its still picture, so keep a PNG or SVG with the same name beside it.
- **Copy and paste.** Ctrl+C, Ctrl+X and Ctrl+V work on anything on a map or sheet, also from one map to another. It lands where your mouse is.
- **Choose many.** Hold Shift and drag a box, or Shift and click one by one. Ctrl+A chooses everything. Then move, copy or delete them together.
- **Start from a picture.** See below.
- **Use maps on a canvas.** See above.
- **Use maps in notes.** Right-click in a note and choose **Insert map**.
- **Find your way.** The map button on the left edge opens the **Maps** pane, which shows every map inside the one it belongs to. You can drag a map from there onto a canvas.
- **Use your own art.** See above.

## A map from a picture

Do you already have a drawing of your map? Run **Make a map from a picture**, or choose **Use a picture** when you make a new map.

1. Copy the instructions.
2. Paste them into your AI of choice, and add your picture.
3. Paste the whole answer back. You see the new map beside your picture before it is made.

It redraws your map with the pieces of this plugin, so it is a good start, not an exact copy. Always check the names. The plugin sends nothing: you give the picture to the AI yourself, under that company's rules. You can also paste an answer straight onto an open map; it always becomes a new map.

## Backgrounds and packs

Open the **Background** tab on the right of a map to choose what lies behind it, or put `Backgrounds/Universe.jpg` in your pieces folder to use it on every universe. A `.riv` file works too, and moves. Busy pictures are softened so the map stays readable.

A **pack** is one folder with pieces and backgrounds that changes how maps look. Unzip it into `Map packs`, then use it on one map or on all of them. **Make a pack** gives you every built-in piece as a drawing to change. Your own pieces go before a pack, and nothing on your maps is lost when you switch. More in [MAKING-PIECES.md](MAKING-PIECES.md).

## Your files

- Maps are plain, readable text files. [FORMAT.md](FORMAT.md) explains them, so any program can draw your maps.
- The plugin changes only `.storymap` and `.storysheet` files, your canvas or note when you add a map to it, and its own settings. **Save as** adds a new file beside your map. It adds pictures to your pieces folder when you ask, and never overwrites one. **Make a pack** always makes a new folder.
- If a map was changed somewhere else, your changes are saved as a copy instead of overwriting it.
- **No network use, no account, no tracking.** Links only open when you click them. It reads the names of the files in your vault to list your maps and pieces.
- `.riv` files can contain small programs that run inside the Rive player. Only use files from people you trust, or turn off **Play .riv pieces and backgrounds** in the settings.
- Obsidian has no official way to add to the canvas right-click menu, so that one item uses an unofficial one. If it ever stops working, use the command **Add map or sheet to canvas**, or drag from the Maps pane.

Made for the writing community, with love.

WM Writer Maps is an independent project. It is not affiliated with or endorsed by Obsidian or Rive.

Desktop only. Free to use, share and change under the [MIT licence](LICENSE). Includes the Rive web runtime (MIT) and the open source software inside it, see [THIRD-PARTY.md](THIRD-PARTY.md).
