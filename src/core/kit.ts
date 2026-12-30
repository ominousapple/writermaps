// The built-in medieval pieces. The drawings are the SVG files in the pieces folder, packed into pieces.json by pieces.mjs.
import type { Drawing } from './atlas'; import packed from './pieces.json';
export interface Kind { id: string; name: string; words: string; levels: string; looks: Record<string, Drawing> }
const drawn = packed as unknown as Record<string, Drawing>;
/** The looks are the files in pieces/<name>, in the order people see them. The first one is the usual look. */
const K = (id: string, name: string, levels: string, words: string, ...looks: string[]): Kind => ({ id, name, levels, words, looks: Object.fromEntries(looks.map((l) => { const d = drawn[`${name}/${l}`]; if (!d) throw new Error(`pieces/${name}/${l}.svg is missing`); return [l, d]; })) });
export const KIT: Kind[] = [
  K('castle', 'Castle', 'world island town', 'fort keep stronghold palace', 'Stone', 'Sandstone', 'White', 'Black', 'Ruined'),
  K('city', 'City', 'world island', 'capital settlement', 'Red roofs', 'Blue roofs', 'Desert', 'Dark'),
  K('village', 'Village', 'world island', 'hamlet houses settlement', 'Thatched', 'Red tile', 'Slate', 'Snowy'),
  K('house', 'House', 'world island town', 'home cottage hut', 'Red tile', 'Thatched', 'Timber', 'Slate', 'Snowy', 'Ruined'),
  K('inn', 'Inn', 'town island', 'tavern pub alehouse', 'Timber', 'Green', 'Red'),
  K('tower', 'Tower', 'world island town', 'watchtower wizard lookout', 'Stone', 'Roofed', 'Wizard', 'Wooden'),
  K('church', 'Church', 'town island world', 'temple chapel abbey monastery', 'Stone', 'White', 'Dark'),
  K('mill', 'Windmill', 'world island town', 'farm flour', 'White', 'Stone', 'Red'),
  K('market', 'Market stall', 'town', 'shop trade merchant', 'Red', 'Blue', 'Green', 'Yellow'),
  K('well', 'Well', 'town', 'water', 'Stone', 'Mossy'),
  K('bridge', 'Bridge', 'world island town', 'river crossing', 'Stone', 'Wooden'),
  K('lamp', 'Torch', 'town building room', 'light lantern fire lamp', 'Torch', 'Iron'),
  K('pine', 'Pine tree', 'world island town', 'forest wood fir', 'Green', 'Dark', 'Snowy', 'Dead'),
  K('oak', 'Tree', 'world island town', 'forest wood oak', 'Summer', 'Autumn', 'Blossom', 'Bare'),
  K('mountain', 'Mountain', 'world island planet', 'peak hill range', 'Snowy', 'Rock', 'Red', 'Volcano'),
  K('hill', 'Hills', 'world island', 'mound', 'Green', 'Dry', 'Snowy'),
  K('cave', 'Cave', 'world island', 'dungeon mine entrance', 'Rock', 'Brown'),
  K('stones', 'Standing stones', 'world island town', 'circle ritual henge', 'Grey', 'Mossy'),
  K('graves', 'Graves', 'town island', 'graveyard cemetery dead', 'Grey', 'Mossy'),
  K('camp', 'Camp', 'world island town', 'tent army travellers', 'Canvas', 'Red', 'Blue'),
  K('boat', 'Ship', 'world island planet', 'boat sail sea cog', 'White sail', 'Red sail', 'Black sail', 'Blue sail'),
  K('serpent', 'Sea serpent', 'world planet', 'monster beast dragon', 'Green', 'Red', 'Blue'),
  K('banner', 'Banner', 'world island town building room', 'flag army kingdom mark', 'Red', 'Blue', 'Green', 'Gold', 'Black'),
  K('battle', 'Battle', 'world island town', 'swords war fight event', 'Steel', 'Gold'),
  K('mark', 'Mark', 'universe planet world island town building room', 'cross x treasure place pin', 'Red', 'White', 'Black'),
  K('planet', 'Planet', 'universe', 'world globe', 'Green', 'Desert', 'Ice', 'Fire', 'Purple', 'Ringed'),
  K('sun', 'Sun', 'universe', 'star light', 'Yellow', 'Red', 'Blue', 'White'),
  K('moon', 'Moon', 'universe planet', 'satellite', 'Grey', 'Gold', 'Red'),
  K('galaxy', 'Galaxy', 'universe', 'stars', 'Blue', 'Rose', 'Gold'),
  K('table', 'Table', 'room building', 'furniture desk', 'Oak', 'Dark', 'Pale', 'Round'),
  K('chair', 'Chair', 'room building', 'furniture seat stool', 'Oak', 'Dark', 'Pale'),
  K('bed', 'Bed', 'room building', 'sleep furniture', 'Red', 'Blue', 'Green', 'Brown'),
  K('chest', 'Chest', 'room building', 'treasure box gold', 'Oak', 'Gold', 'Iron'),
  K('hearth', 'Fireplace', 'room building', 'fire kitchen', 'Stone', 'Brick'),
  K('barrel', 'Barrel', 'room building town', 'ale wine cellar', 'Oak', 'Dark', 'Pale'),
  K('shelf', 'Bookshelf', 'room building', 'books library', 'Oak', 'Dark', 'Pale'),
  K('rug', 'Rug', 'room building', 'carpet floor', 'Red', 'Blue', 'Green'),
  K('door', 'Door', 'room building', 'gate entrance', 'Oak', 'Dark', 'Pale'),
  K('stairs', 'Stairs', 'room building', 'steps up down', 'Stone', 'Wood'),
  K('throne', 'Throne', 'room building', 'king queen seat', 'Gold', 'Stone', 'Black'),
  K('portal', 'Portal', 'universe planet world island town building room', 'magic gate door teleport travel way passage', 'Stone arch', 'Mossy arch', 'Rune circle', 'Fire circle', 'Mirror', 'Silver mirror', 'Whirlpool', 'Landing'),
];
export const kindOf = (drawing: string) => KIT.find((k) => k.id === drawing.split('/')[0]);
export const DRAWINGS: Record<string, Drawing> = {}; for (const k of KIT) for (const [l, d] of Object.entries(k.looks)) DRAWINGS[`${k.id}/${l}`] = d;
for (const k of KIT) DRAWINGS[k.id] = Object.values(k.looks)[0]!; // maps from the first version name no look
/** What land and lines can be: kind, name, colour, and how wide. */
export const SURFACES: [string, string, string][] = [['land', 'Grass', '#9fc27c'], ['forest', 'Forest', '#6f9a5c'], ['sand', 'Sand', '#e4cf97'], ['snow', 'Snow', '#e9f0f3'], ['rock', 'Rock', '#a39c92'], ['stone', 'Paving', '#c9c2b2'], ['wood', 'Wood', '#b98a5c'], ['water', 'Water', '#5aa3b5'], ['lava', 'Lava', '#d8623a']];
export const WAYS: [string, string, string, number][] = [['road', 'Road', '#e8d6a8', 7], ['river', 'River', '#5aa3b5', 11], ['wall', 'Wall', '#6f6a66', 12], ['border', 'Border', '#b3402f', 4]];
