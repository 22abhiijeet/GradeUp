import { lazy, Suspense } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import CustomCursor from './components/layout/CustomCursor';
import { RequireAdmin, RequireAuth } from './components/layout/Guards';
import { Spinner } from './components/common/ui';
import Home from './pages/Home';
import ResourceTypes from './pages/ResourceTypes';
import Departments from './pages/Departments';
import Subjects from './pages/Subjects';
import ResourceList from './pages/ResourceList';
import SearchResults from './pages/SearchResults';
import { Login, Register } from './pages/AuthPages';
import Privacy from './pages/Privacy';
import NotFound from './pages/NotFound';

const MarksChecker = lazy(() => import('./pages/MarksChecker'));
const ResourcePreview = lazy(() => import('./pages/ResourcePreview'));
const UploadMaterial = lazy(() => import('./pages/UploadMaterial'));
const ContributorDashboard = lazy(() => import('./pages/ContributorDashboard'));
const FAQ = lazy(() => import('./pages/FAQ'));
const AdminLayout = lazy(() => import('./components/admin/AdminLayout'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const AdminPending = lazy(() => import('./pages/AdminPending'));
const AdminResources = lazy(() => import('./pages/AdminResources'));
const AdminDepartments = lazy(() => import('./pages/AdminTaxonomy').then((m) => ({ default: m.AdminDepartments })));
const AdminSubjects = lazy(() => import('./pages/AdminTaxonomy').then((m) => ({ default: m.AdminSubjects })));

export default function App() {
  const { pathname } = useLocation();
  const hideFooter = pathname === '/login' || pathname === '/register';

  return (
    <div className="flex min-h-screen w-full flex-col overflow-x-hidden">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[200] focus:rounded-lg focus:bg-indigo-500 focus:px-4 focus:py-2 focus:text-white">Skip to content</a>
      <CustomCursor />
      <Navbar />
      <motion.main id="main" key={pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="min-w-0 flex-1">
        <Suspense fallback={<Spinner />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/explore" element={<ResourceTypes />} />
            {['notes', 'pyq'].flatMap((t) => [
              <Route key={t} path={`/${t}`} element={<Departments />} />,
              <Route key={`${t}-d`} path={`/${t}/:dept`} element={<Subjects />} />,
              <Route key={`${t}-s`} path={`/${t}/:dept/:subject`} element={<ResourceList />} />,
            ])}
            <Route path="/marks-checker" element={<MarksChecker />} />
            <Route path="/resource/:id" element={<ResourcePreview />} />
            <Route path="/search" element={<SearchResults />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/faq" element={<FAQ />} />
            <Route path="/upload" element={<RequireAuth><UploadMaterial /></RequireAuth>} />
            <Route path="/dashboard" element={<RequireAuth><ContributorDashboard /></RequireAuth>} />
            <Route path="/admin" element={<RequireAdmin><AdminLayout /></RequireAdmin>}>
              <Route index element={<AdminDashboard />} />
              <Route path="pending" element={<AdminPending />} />
              <Route path="resources" element={<AdminResources />} />
              <Route path="departments" element={<AdminDepartments />} />
              <Route path="subjects" element={<AdminSubjects />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </motion.main>
      {!hideFooter && <Footer />}
    </div>
  );
}