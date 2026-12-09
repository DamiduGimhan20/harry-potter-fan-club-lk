import { ComponentType, lazy, Suspense, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { Loading } from './components/PageStatus';
import { HomePage } from './pages/HomePage';

// Every page except the home page is downloaded only when it is first opened.
// If a page file is gone because a new version was deployed while the tab was open,
// reload once to pick up the new version instead of showing a blank page.
function lazyPage<K extends string>(load: () => Promise<Record<K, ComponentType>>, name: K) {
  return lazy(() =>
    load().then(
      (m) => {
        sessionStorage.removeItem('hp:reloadedForUpdate');
        return { default: m[name] };
      },
      (err) => {
        if (!sessionStorage.getItem('hp:reloadedForUpdate')) {
          sessionStorage.setItem('hp:reloadedForUpdate', '1');
          window.location.reload();
          return new Promise<never>(() => {});
        }
        throw err;
      }
    )
  );
}

const HousesPage = lazyPage(() => import('./pages/HousesPage'), 'HousesPage');
const HouseDetailPage = lazyPage(() => import('./pages/HouseDetailPage'), 'HouseDetailPage');
const CharactersPage = lazyPage(() => import('./pages/CharactersPage'), 'CharactersPage');
const CharacterDetailPage = lazyPage(() => import('./pages/CharacterDetailPage'), 'CharacterDetailPage');
const FanTheoriesPage = lazyPage(() => import('./pages/FanTheoriesPage'), 'FanTheoriesPage');
const TheoryDetailPage = lazyPage(() => import('./pages/TheoryDetailPage'), 'TheoryDetailPage');
const BlogPage = lazyPage(() => import('./pages/BlogPage'), 'BlogPage');
const BlogDetailPage = lazyPage(() => import('./pages/BlogDetailPage'), 'BlogDetailPage');
const QuizPage = lazyPage(() => import('./pages/QuizPage'), 'QuizPage');
const AdminPage = lazyPage(() => import('./pages/AdminPage'), 'AdminPage');
const SpellsPage = lazyPage(() => import('./pages/SpellsPage'), 'SpellsPage');

function ScrollToTop() {
  const {
    pathname
  } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}
export function App() {
  return <Router>
      <ScrollToTop />
      <div className="min-h-screen bg-slate-900 text-slate-200 font-sans selection:bg-gold selection:text-slate-900 flex flex-col">
        <Navbar />
        <main className="flex-grow">
          <Suspense fallback={<div className="min-h-screen pt-20"><Loading /></div>}>
            <AnimatePresence mode="wait">
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/houses" element={<HousesPage />} />
                <Route path="/houses/:id" element={<HouseDetailPage />} />
                <Route path="/characters" element={<CharactersPage />} />
                <Route path="/characters/:id" element={<CharacterDetailPage />} />
                <Route path="/theories" element={<FanTheoriesPage />} />
                <Route path="/theories/:id" element={<TheoryDetailPage />} />
                <Route path="/blog" element={<BlogPage />} />
                <Route path="/blog/:id" element={<BlogDetailPage />} />
                <Route path="/quiz" element={<QuizPage />} />
                <Route path="/admin" element={<AdminPage />} />
                <Route path="/spells" element={<SpellsPage />} />
              </Routes>
            </AnimatePresence>
          </Suspense>
        </main>
        <Footer />
      </div>
    </Router>;
}
