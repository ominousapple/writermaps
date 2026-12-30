// The parts of the panel on the right that fold away. What someone opened stays open for the next thing they click.
import { h } from './host';

type On = (el: EventTarget, type: string, f: () => unknown) => void;
const opened = new Map<string, boolean>();
/** One folding part. key: what is remembered; now: what it is set to, readable while folded. */
export function section(into: HTMLElement, on: On, title: string, key: string, open: boolean, now = '', cls = ''): { body: HTMLElement; now: HTMLElement } {
  const d = h(into, 'details', 'sm-sec' + (cls && ' ' + cls)), s = h(d, 'summary'); d.dataset.sec = key; d.open = opened.get(key) ?? open; h(s, 'span', '', title); const n = h(s, 'span', 'sm-sec-now', now);
  on(s, 'click', () => opened.set(key, !d.open)); /* a click comes before it folds; keys send a click too */ return { body: h(d, 'div', 'sm-sec-body'), now: n };
}
