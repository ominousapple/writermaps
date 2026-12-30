// A map shown inside something else: a card on a canvas, or a note.
import { h, type Host } from './host'; import { Editor } from './editor'; import { SheetEditor } from './sheet';
/** On a canvas, makes box cover the whole card, whatever padding the card has. Waits until it is really on the page: cards are often built before that.
 *  Obsidian hides what sticks out of a card until the card is chosen, so any box that does not let things stick out counts as the card's edge. */
function fillCard(el: HTMLElement, box: HTMLElement): () => void {
  let card: HTMLElement | null = null;
  const find = () => { const node = el.closest('.canvas-node'); if (!node) return null; const win = el.ownerDocument.defaultView!; let e = el.parentElement; while (e && e !== node) { if (win.getComputedStyle(e).overflowY !== 'visible') return e; e = e.parentElement; } return null; };
  const fit = () => { if (!card?.isConnected) { if (card) ro.unobserve(card); card = find(); if (!card) return; box.classList.add('in-card'); ro.observe(card); } const c = card; if (!c.clientHeight || !c.offsetWidth) return; Object.assign(box.style, { position: 'absolute', margin: '0', left: '0', top: '0', maxWidth: 'none', width: c.offsetWidth - 2 * c.clientLeft + 'px', height: c.offsetHeight - 2 * c.clientTop + 'px' }); c.scrollTop = 0; const a = c.getBoundingClientRect(), f = a.width / c.offsetWidth || 1, b = box.getBoundingClientRect(); box.style.left = (a.left - b.left) / f + c.clientLeft + 'px'; box.style.top = (a.top - b.top) / f + c.clientTop + 'px'; };
  const ro = new ResizeObserver(() => { try { fit(); } catch (e) { console.warn('Map:', e); } }); ro.observe(el); return () => ro.disconnect();
}
export function showInline(el: HTMLElement, host: Host, path: string, text: string, sheet = false): () => void {
  const box = h(el, 'div', 'sm-inline'); let ed: Editor | SheetEditor | null = null, stop = () => {}; try { const o = { editing: false, inline: true, path: () => path }; ed = sheet ? new SheetEditor(box, host, o) : new Editor(box, host, o); ed.setData(text); stop = fillCard(el, box); } catch (e) { console.error('Map:', e); ed?.destroy(); ed = null; box.textContent = `This ${sheet ? 'sheet' : 'map'} could not be read.`; }
  return () => { stop(); ed?.destroy(); };
}
