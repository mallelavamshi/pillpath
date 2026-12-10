import '@fontsource-variable/atkinson-hyperlegible-next';
import { useEffect } from 'react';
import { HashRouter, Route, Routes, useLocation } from 'react-router-dom';
import CanHave from './screens/CanHave';
import { DoctorSheet, Doctors } from './screens/Doctors';
import FindingDetail from './screens/FindingDetail';
import Graph from './screens/Graph';
import Medicines from './screens/Medicines';
import Today from './screens/Today';
import { GraphProvider, useGraph } from './state';
import { Loader } from './ui/Loader';
import { Sidebar, UnderTheHood } from './ui/Sidebar';
import { TabBar } from './ui/TabBar';

export { REPO } from './ui/Sidebar';

function Shell() {
  const { ready, progress, error } = useGraph();
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  if (!ready) return <Loader progress={progress} error={error} />;
  return (
    <div className="flex min-h-[100dvh]">
      <Sidebar />
      <main className="min-w-0 flex-1 pb-28 lg:pb-10">
        <div className="print-plain mx-auto w-full max-w-[780px] lg:px-6 lg:pt-4">
          <Routes>
            <Route path="/" element={<Today />} />
            <Route path="/finding/:key" element={<FindingDetail />} />
            <Route path="/meds" element={<Medicines />} />
            <Route path="/check" element={<CanHave />} />
            <Route path="/doctors" element={<Doctors />} />
            <Route path="/doctor/:id" element={<DoctorSheet />} />
            <Route path="/graph" element={<Graph />} />
          </Routes>
        </div>
      </main>
      <UnderTheHood />
      <TabBar />
    </div>
  );
}

export default function App() {
  return (
    <GraphProvider>
      <HashRouter>
        <Shell />
      </HashRouter>
    </GraphProvider>
  );
}
