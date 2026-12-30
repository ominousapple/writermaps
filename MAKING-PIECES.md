# How to make your own pieces, backgrounds and packs

## Where the files go

The folder and the file name decide what your picture does.

```
Map pieces
├─ Castle              the name of a built-in piece
│  ├─ Stone.png        takes the place of the stone castle
│  └─ Burned.png       a new look for the castle
├─ Dragon              any new name
│  └─ Red.png          a new piece: search for "Dragon"
└─ Backgrounds         always this name
   └─ World.jpg        behind every map that is a World
```

## With a picture

Use a PNG, WebP or SVG with a see-through background. Choose **Add your own piece** in the editor. For a PNG or WebP, a window opens where you crop it and make the file smaller; the empty edges are already cut off for you.

To crop it later, click the piece, open **Your own picture** and choose **Edit picture**. It changes on every map that uses it. The first version is kept in the `Originals` folder inside your pieces folder. Nothing in there shows up on maps, so you can delete it when you are sure.

**An SVG** is not cropped, because it is already small and sharp. For an SVG to start from, click a built-in piece, open **Your own picture** and choose **Save drawing as SVG**.

## With an animation from Rive

[Rive](https://rive.app) is a drawing and animation program that saves `.riv` files. A file works on a map when it follows these rules.

**1. The artboard**

- Draw one thing on one artboard. If the file has more artboards, make yours the default one, because only that one is shown.
- The shape of the artboard is the shape of your piece. Make it fit closely around the drawing. The bottom middle of the artboard is the spot that stands on the map.
- Remove the artboard's fill, or your piece will have a coloured box behind it.
- 200 to 500 pixels wide is plenty. Pieces are small on a map.

**2. The animation**

- Make a timeline that loops, and put it in a state machine, connected to **Entry**.
- Keep one state machine. If there are several, only the first one plays.
- Without a state machine, the first timeline plays.
- The first moment should already look right. People who turn off motion on their computer only see that.

**3. Night (if you want it)**

Your piece can change when the map gets dark, for example by lighting its windows.

- Make a **View Model** with a number called `night` and set it as the artboard's view model. It gets 0 by day and 100 at night, with everything in between. A yes/no (boolean) called `night` works too, and turns on when it is more than half dark.
- Use it in your state machine, or bind it to anything you like, such as the opacity of a glow.
- Give the view model a default instance.
- Older files with a state machine **input** called `night` also work.

**4. Exporting**

- Set pictures and fonts to **Embedded**. Files marked Referenced or Hosted are not loaded.
- Choose **Export**, then **For runtime**. You need the `.riv` file. A `.rev` file is a backup for the Rive editor and does not work here.
- Keep it under 20 MB. Much smaller is better.
- At the time of writing, Rive's free plan can export, but adds a Rive splash screen to the file. Paid plans don't. Check Rive's own pricing page.

**5. Adding it to your maps**

- Choose **Add your own piece** in the editor, or put the file in your `Map pieces` folder. `Map pieces/Dragon/Red.riv` becomes a red dragon.
- Put a PNG or SVG with the same name beside it, such as `Map pieces/Dragon/Red.png`. Export it from the same artboard, so both have the same shape. It is used for PDFs and pictures, and where the animation cannot play.

**What does not work on a map**

- Clicking or hovering inside the animation. A click on the map chooses the piece.
- Sound. It is always off.
- Different settings for each copy. All copies of a piece on a map move together.

## Backgrounds

Open the **Background** tab on the right of a map. **Add your own** puts a JPG, PNG, WebP, SVG or `.riv` file behind that map. **Use on every world** gives it to all maps of that kind. You can change it as often as you like. To undo it, choose **Built in** and then **Use on every world**. A picture you replace this way moves to the `Originals` folder.

Or put pictures in `Map pieces/Backgrounds`. These names are used by themselves: `Universe`, `Planet`, `World`, `Island`, `Town`, `Building` and `Room`. For example, `Backgrounds/Universe.jpg` goes behind every universe. A picture with another name can be picked on any map.

- **It never runs out.** Among the stars the picture stays still behind the map, like a sky. Everywhere else it moves with the map and repeats, every other copy mirrored, so there are no hard edges. You can switch between the two on each map.
- **It never drowns the map.** Busy pictures are softened by themselves. Use **Soften** to change how much.
- Calm pictures work best: paper, water, cloth, a night sky. Leave out words and faces, because they repeat and turn around.
- About 2000 pixels wide is plenty. Keep it under 8 MB, or it won't show inside cutouts.
- **It can move.** `Backgrounds/Universe.riv` plays behind every universe. Follow the Rive rules above, but let the drawing fill the whole artboard, about 1600 by 1000. Put a PNG with the same name beside it if you want to choose the still picture for PDFs and cutouts; otherwise the first moment is used.
- Keep moving backgrounds slow and simple. They are painted all the time.

### Waves, stars, rain and more, without a picture

Click **Shapes** under **Background** and pick a look: Waves, Stars, Rain, Snow, Sand or Grass. Change its colours, **Size**, **Apart** and **Movement**. To make something new, open **Change the shape**:

- A dot, a line and a wave are one shape. **Length** pulls a dot into a line, **Bend** makes the line wavy, **Waves** sets how many bumps it has, and **Sharpness** makes them pointed.
- A star has **Points** and **Sharpness**.
- **Movement** depends on the shape: stars twinkle, waves roll, and dots and straight lines travel the way **Turn** points, like snow and rain.

### Your own small picture, spread out

One small drawing can cover a whole sea. Add a picture of a single wave with a see-through background, and it is spread out over a colour by itself. For any picture, you can switch between **Fill the map** and **Spread it out**.

- **Colour** is what lies under it. **Picture in one colour** paints the picture itself, so one white wave works on any sea.
- **Size**, **Apart** and **Uneven** set how big they are, how far from each other, and how neatly they stand in rows.
- **A moving wave:** make a small `.riv` with one wave that rises and falls in a loop. Leave the artboard without a fill and keep some room around the wave. About 1 to 2 seconds works best, because the copies take turns within a second and a half. **All move together** turns that off.
- **Use on every world** also saves these settings, in a small file such as `Backgrounds/World.json` beside the picture. In a pack, share both files.

## Packs

A pack is one folder that changes how maps look. Use one for all your maps, and another for any map that should be different, such as a dark one for the underworld.

| In the pack | What it does |
|---|---|
| `Castle/Stone.png` | Takes the place of the stone castle |
| `Dragon/Red.riv` | A new piece |
| `Backgrounds/Universe.jpg` | Goes behind every universe |

- **Use a pack:** unzip it into the `Map packs` folder, so you get `Map packs/Winter/Castle/Stone.png`. Then open the **Background** tab on the right of a map and choose it under **Pack**. **Use on all maps** gives it to the rest; the settings have the same choice. A map where you picked a pack yourself keeps it.
- **Maps made inside a map** start with the same pack.
- **Make one:** run **Make a pack**. You get every built-in piece as an SVG to change. Delete the ones you leave as they are, because the built-in ones have lights and movement.
- **Share one:** zip its folder. Only share pictures you made or may share, and write in the Read me who made them.
- Whatever a pack does not have stays built in, and your own `Map pieces` go before the pack. Choosing a pack for all maps does not change your map files. Choosing one for a single map adds its name to that map.
- A piece that only exists in one pack stays on your maps when you swap, as long as that pack is still in your vault.
- A `.riv` file can contain a small program. Only use packs from people you trust, or turn off **Play .riv pieces and backgrounds**.

## If it does not show up

| What you see | What to try |
|---|---|
| A crossed box | The animation could not play and there is no picture. Check the file is a `.riv`, and add a PNG with the same name |
| Only the still picture | Turn on **Play .riv pieces and backgrounds** in the settings |
| A coloured box behind it | Remove the artboard's fill |
| It stands still | Connect the looping timeline to **Entry** in the first state machine |
| It floats or sinks | Crop the artboard so the drawing touches the bottom |
| A pack changes nothing | Check there is no extra folder around it, then choose it in the settings |
| Letters or pictures are missing | Set them to **Embedded** and export again |
