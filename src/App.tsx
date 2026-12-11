import { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { SiteProvider } from './context/SiteContext';
import { useSmoothScroll } from './hooks/useSmoothScroll';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { CustomCursor } from './components/CustomCursor';
import { ScrollProgressBar } from './components/ScrollProgressBar';
import { HomePage } from './pages/HomePage';
import { FourseasonsPage } from './pages/FourseasonsPage';
import { PascalJourneyPage } from './pages/PascalJourneyPage';
import { PascalAcademyPage } from './pages/PascalAcademyPage';
import { WorkDetailPage } from './pages/WorkDetailPage';
import { JourneyPage } from './pages/JourneyPage';
import { ContactPage } from './pages/ContactPage';
import { AdminPage } from './admin/AdminPage';

function AppShell() {
  const location = useLocation();
  const isAdmin = location.pathname.startsWith('/admin');
  useSmoothScroll(!isAdmin);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <div className="min-h-screen flex flex-col">
      <CustomCursor />
      <Header />
      <main id="main-content" className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/fourseasons" element={<FourseasonsPage />} />
          <Route path="/pascal-journey" element={<PascalJourneyPage />} />
          <Route path="/pascal-academy" element={<PascalAcademyPage />} />
          <Route path="/work/:slug" element={<WorkDetailPage />} />
          <Route path="/journey" element={<JourneyPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/admin/*" element={<AdminPage />} />
        </Routes>
      </main>
      <Footer />
      <ScrollProgressBar />
    </div>
  );
}

export default function App() {
  return (
    <SiteProvider>
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </SiteProvider>
  );
}
