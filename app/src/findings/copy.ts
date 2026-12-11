import type { Route } from './route';
import type { Finding, Severity } from './types';

export const STICKER: Record<Severity, { text: string; cls: string }> = {
  major: { text: 'Major interaction', cls: 'bg-sticker-red text-white' },
  strong: { text: 'Strong effect', cls: 'bg-sticker-orange text-white' },
  stacked: { text: 'Adds up', cls: 'bg-sticker-yellow text-ink' },
  moderate: { text: 'Moderate', cls: 'bg-sticker-blue text-ink' },
  minor: { text: 'Minor or unclear', cls: 'bg-sticker-gray text-ink' },
};

export const NOT_FOUND = 'Nothing on record with his medicines.';
export const NOT_IN_DATA = "Not in PillPath's data — ask the pharmacist.";
export const DISCLAIMER = 'Not medical advice. PillPath helps you ask better questions; it does not replace a doctor or pharmacist.';

const list = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Big line and the sentence under it, in plain words. */
export function headline(f: Finding, r: Route): { big: string; small: string } {
  const prods = r.branches.map((b) => b.product);
  switch (f.kind) {
    case 'direct':
      return {
        big: `${list(prods)}`,
        small: f.why.length
          ? `${cap(list(r.branches.flatMap((b) => b.ingredients)))} both raise the risk of ${list(f.why.map((w) => w.toLowerCase()))}.`
          : `${cap(list(r.branches.flatMap((b) => b.ingredients)))}: DDInter rates this interaction ${r.hub.name.toLowerCase()}.`,
      };
    case 'enzyme': {
      const [cause, ...rest] = r.branches;
      const speeds = cause?.link === 'speeds up';
      return {
        big: `${cause?.product} ${speeds ? 'speeds up' : 'slows'} ${r.hub.name}`,
        small: `${r.hub.name} is the liver enzyme that clears ${list(rest.map((b) => `${b.ingredients[0]} (${b.product})`))}. ${speeds ? 'They may stop working as well.' : 'Their levels can build up.'}`,
      };
    }
    case 'stacked':
      return { big: `${prods.length} medicines add to ${r.hub.name.toLowerCase()}`, small: r.hub.detail };
    case 'duplicate':
      if (prods.length === 1) return { big: `He already takes ${r.hub.name}`, small: `${prods[0]} contains ${r.hub.name}. It is easy to take a double dose.` };
      return { big: `${cap(r.hub.name)} in ${prods.length} products`, small: `${list(prods)} both contain ${r.hub.name}. It is easy to take a double dose.` };
  }
}

export function whatToDo(f: Finding, r: Route): string {
  const docs = [...new Set(r.branches.filter((b) => b.doctor && b.specialty !== 'Self' && b.doctorId !== 'candidate').map((b) => b.doctor))];
  const store = r.branches.filter((b) => b.specialty === 'Self').map((b) => b.product);
  const ask = docs.length ? list(docs) : 'his pharmacist';
  switch (f.kind) {
    case 'direct':
      return store.length
        ? `Before he takes ${list(store)} again, ask ${ask} or the pharmacist whether it is OK with his other medicines.`
        : `Ask ${ask} to look at these together. Each was prescribed without the other in view.`;
    case 'enzyme':
      return `Ask the pharmacist whether he should avoid ${r.branches[0]?.product ?? 'it'}, or change the timing or dose. Tell ${ask}.`;
    case 'stacked':
      return `Ask ${ask} whether every one of these is still needed. Watch for ${r.hub.name.toLowerCase()} signs.`;
    case 'duplicate':
      return `Add up the ${r.hub.name} from all products for one day. Ask the pharmacist what his daily limit is.`;
  }
}
