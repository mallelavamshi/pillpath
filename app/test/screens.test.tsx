import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NOT_FOUND, NOT_IN_DATA } from '../src/findings/copy';
import type { Finding, PathView } from '../src/findings/types';

const h = vi.hoisted(() => ({
  state: {} as Record<string, unknown>,
  canHave: vi.fn(),
  query: vi.fn(),
  removeMedicine: vi.fn(),
}));

vi.mock('../src/state', () => ({ useGraph: () => h.state }));
vi.mock('../src/findings/run', () => ({ canHave: h.canHave, getFindings: vi.fn() }));
vi.mock('../src/relate/client', () => ({
  PATIENT: 'walter',
  query: h.query,
  lastRun: () => undefined,
  onLog: () => () => {},
  addMedicine: vi.fn(),
  removeMedicine: h.removeMedicine,
  resetDemo: vi.fn(),
}));

import CanHave from '../src/screens/CanHave';
import { DoctorSheet } from '../src/screens/Doctors';
import FindingDetail from '../src/screens/FindingDetail';
import Medicines from '../src/screens/Medicines';
import Today from '../src/screens/Today';

let n = 0;
const node = (label: string, props: Record<string, unknown>) => ({ id: String(++n), label, name: String(props.name), props });
const rel = (from: { id: string }, type: string, to: { id: string }, props = {}) => ({ id: `r${++n}`, from: from.id, to: to.id, type, props });
const DOCS = {
  rao: { id: 'rao', name: 'Dr. Asha Rao', specialty: 'Cardiology' },
  lopez: { id: 'lopez', name: 'Dr. Maria Lopez', specialty: 'Primary care' },
  patel: { id: 'patel', name: 'Dr. Ken Patel', specialty: 'Orthopedics' },
  self: { id: 'self', name: 'Store-bought', specialty: 'Self' },
};

/** A direct DDInter finding between two products from two prescribers, shaped like mapRow's output. */
function direct(key: string, [d1, p1, i1]: [keyof typeof DOCS, string, string], [d2, p2, i2]: [keyof typeof DOCS, string, string], level = 'Major'): Finding {
  const a = node('Prescriber', DOCS[d1]);
  const b = node('Prescriber', DOCS[d2]);
  const pa = node('Product', { name: p1 });
  const pb = node('Product', { name: p2 });
  const ia = node('Ingredient', { name: i1 });
  const ib = node('Ingredient', { name: i2 });
  const path: PathView = {
    nodes: [a, pa, ia, ib, pb, b],
    rels: [rel(a, 'PRESCRIBED', pa), rel(pa, 'CONTAINS', ia), rel(ia, 'INTERACTS_WITH', ib, { level }), rel(pb, 'CONTAINS', ib), rel(b, 'PRESCRIBED', pb)],
  };
  return {
    key, kind: 'direct', severity: level === 'Major' ? 'major' : 'moderate', title: `${p1} + ${p2}`, products: [p1, p2],
    prescribers: [DOCS[d1], DOCS[d2]], path, cypher: `// direct query ${key}\nMATCH (pt:Patient {id: $patient}) RETURN pt`, why: [],
  };
}

const F = {
  eliquisAdvil: direct('k1', ['rao', 'Eliquis', 'apixaban'], ['self', 'Advil PM', 'ibuprofen']),
  norvascZocor: direct('k2', ['rao', 'Norvasc', 'amlodipine'], ['lopez', 'Zocor', 'simvastatin']),
  zoloftUltram: direct('k3', ['lopez', 'Zoloft', 'sertraline'], ['patel', 'Ultram', 'tramadol']),
};
const MEDS = [
  { id: 'eliquis', name: 'Eliquis', kind: 'rx', dose: '5 mg twice a day', doctor: 'rao', ingredients: ['apixaban'] },
  { id: 'norvasc', name: 'Norvasc', kind: 'rx', dose: '', doctor: 'rao', ingredients: ['amlodipine'] },
  { id: 'zocor', name: 'Zocor', kind: 'rx', dose: '', doctor: 'lopez', ingredients: ['simvastatin'] },
  { id: 'advil-pm', name: 'Advil PM', kind: 'otc', dose: '', doctor: 'self', ingredients: ['ibuprofen', 'diphenhydramine'] },
];
const DOCTOR_ROWS = Object.values(DOCS).map((d) => ({ ...d, patient: 'Walter Hughes', age: 78 }));

function at(path: string, el: React.ReactNode, pattern = path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path={pattern} element={el} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  h.state = {
    findings: [F.eliquisAdvil, F.norvascZocor, F.zoloftUltram],
    meds: [...MEDS],
    doctors: DOCTOR_ROWS,
    talk: [],
    stats: null,
    refresh: vi.fn(async () => {}),
  };
  h.query.mockResolvedValue([]);
  h.canHave.mockReset();
  h.removeMedicine.mockReset();
});
afterEach(cleanup);

describe('Today', () => {
  it('shows the ranked finding titles and the disclaimer', () => {
    at('/', <Today />);
    const titles = screen.getAllByText(/ and /, { selector: 'p.font-bold' }).map((e) => e.textContent);
    expect(titles).toEqual(['Eliquis and Advil PM', 'Norvasc and Zocor', 'Zoloft and Ultram']);
    expect(screen.getByText(/Not medical advice\./)).toBeInTheDocument();
  });
});

describe('FindingDetail', () => {
  it('shows the prescribers and, on request, the Cypher', () => {
    at(`/finding/${encodeURIComponent('k1')}`, <FindingDetail />, '/finding/:key');
    expect(screen.getByText('Dr. Asha Rao')).toBeInTheDocument();
    expect(screen.getByText('Store shelf')).toBeInTheDocument();
    expect(screen.queryByText(/direct query k1/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Show the Cypher/ }));
    expect(screen.getByText(/direct query k1/)).toBeInTheDocument();
    expect(screen.getByText(/\$patient = "walter"/)).toBeInTheDocument();
  });
});

describe('Medicines', () => {
  it('groups products under each prescriber', () => {
    at('/meds', <Medicines />);
    const rao = screen.getByRole('region', { name: 'Dr. Asha Rao' });
    expect(within(rao).getByText('Eliquis')).toBeInTheDocument();
    expect(within(rao).getByText('Norvasc')).toBeInTheDocument();
    expect(within(rao).queryByText('Zocor')).not.toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'Store-bought' })).getByText('Advil PM')).toBeInTheDocument();
  });

  it('removing every product leaves the empty state and no findings', async () => {
    h.removeMedicine.mockImplementation(async (id: string) => {
      h.state.meds = (h.state.meds as typeof MEDS).filter((m) => m.id !== id);
      if (!(h.state.meds as typeof MEDS).length) h.state.findings = [];
    });
    at('/meds', <Medicines />);
    for (const m of MEDS) {
      fireEvent.click(screen.getByRole('button', { name: `Remove ${m.name}` }));
      await screen.findByText(`Removed ${m.name}.`, { exact: false });
    }
    expect(screen.getByText('No medicines yet')).toBeInTheDocument();
    cleanup();
    at('/', <Today />);
    expect(screen.getByText('Nothing urgent found')).toBeInTheDocument();
    expect(screen.queryByText('Eliquis and Advil PM')).not.toBeInTheDocument();
  });
});

describe('CanHave', () => {
  it('zero rows: says no known interaction, never "safe"', async () => {
    h.canHave.mockResolvedValue([]);
    at('/check', <CanHave />);
    fireEvent.click(screen.getByRole('button', { name: 'Melatonin' }));
    expect(await screen.findByText(NOT_FOUND)).toBeInTheDocument();
    expect(h.canHave).toHaveBeenCalledWith('walter', 'Melatonin');
    expect(document.body.textContent).not.toMatch(/\bsafe\b/i);
  });

  it('text that is not in the catalog: says so and runs no check', async () => {
    at('/check', <CanHave />);
    const box = screen.getByRole('textbox');
    fireEvent.change(box, { target: { value: 'zzqx tonic' } });
    fireEvent.submit(box.closest('form')!);
    expect(await screen.findByText(NOT_IN_DATA)).toBeInTheDocument();
    expect(h.canHave).not.toHaveBeenCalled();
    expect(document.body.textContent).not.toMatch(/\bsafe\b/i);
  });
});

describe('DoctorSheet', () => {
  it("lists only Dr. Rao's two findings and can print", () => {
    at('/doctor/rao', <DoctorSheet />, '/doctor/:id');
    const qs = within(document.querySelector('article ol') as HTMLElement).getAllByRole('listitem');
    expect(qs.map((li) => li.querySelector('p')!.textContent)).toEqual([
      expect.stringContaining('Eliquis and Advil PM'),
      expect.stringContaining('Norvasc and Zocor'),
    ]);
    expect(screen.getByRole('button', { name: 'Print' })).toBeInTheDocument();
  });
});
