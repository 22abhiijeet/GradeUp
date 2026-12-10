import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Calculator, GraduationCap, LayoutDashboard, LogOut, Menu, Search, ShieldCheck, Upload, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../common/ui';
import { cn } from '../../utils';

const link = ({ isActive }) => cn('rounded-lg px-3 py-2 text-sm font-medium transition', isActive ? 'bg-white/10 text-white' : 'text-slate-400 hover:bg-white/5 hover:text-white');

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  const nav = useNavigate();
  const isHome = loc.pathname === '/';

  useEffect(() => setOpen(false), [loc.pathname]);

  const items = [
    { to: '/', label: 'Home', end: true },
    { to: '/notes', label: 'Notes' },
    { to: '/pyq', label: 'PYQ' },
    { to: '/marks-checker', label: 'Marks Checker', icon: Calculator },
    { to: '/upload', label: 'Upload Material', icon: Upload },
  ];
  const doLogout = async () => { await logout(); nav('/'); };

  return (
    <header className={cn('sticky top-0 z-50 transition-colors', isHome ? 'bg-transparent' : 'border-b border-white/10 bg-ink-950/75 backdrop-blur-xl')}>
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2 font-extrabold text-white" aria-label="GradeUp home">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-500"><GraduationCap className="h-5 w-5" /></span>
          <span className="hidden sm:inline"><span className="gradient-text">GradeUp</span></span>
        </Link>

        {/* Desktop Nav */}
        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          {items.map((i) => (
            <NavLink key={i.to} to={i.to} end={i.end} className={link}>
              {i.label}
            </NavLink>
          ))}
          {user && <NavLink to="/dashboard" className={link}>My Uploads</NavLink>}
          {isAdmin && <NavLink to="/admin" className={link}>Admin</NavLink>}
          <NavLink
            to="/search"
            aria-label="Search"
            title="Search"
            className={({ isActive }) =>
              cn(
                'ml-1 grid h-9 w-9 place-items-center rounded-lg transition',
                isActive ? 'bg-white/10 text-white' : 'text-slate-400 hover:bg-white/5 hover:text-white'
              )
            }
          >
            <Search className="h-4 w-4" />
          </NavLink>
        </nav>

        {/* Desktop Auth */}
        <div className="hidden items-center gap-2 lg:flex">
          {user ? (
            <>
              <span className="max-w-[140px] truncate text-sm text-slate-400" title={user.email}>{user.name}</span>
              <Button variant="secondary" size="sm" onClick={doLogout}><LogOut className="h-4 w-4" />Logout</Button>
            </>
          ) : (
            <><Button as={Link} to="/login" variant="ghost" size="sm">Login</Button><Button as={Link} to="/register" size="sm">Sign up</Button></>
          )}
        </div>

        {/* Mobile Right Controls: Search Icon + Menu Toggle */}
        <div className="flex items-center gap-1 lg:hidden">
          <NavLink
            to="/search"
            aria-label="Search"
            className={({ isActive }) =>
              cn(
                'rounded-lg p-2 transition',
                isActive ? 'bg-white/10 text-white' : 'text-slate-300 hover:bg-white/10'
              )
            }
          >
            <Search className="h-5 w-5" />
          </NavLink>
          <button className="rounded-lg p-2 text-slate-300 hover:bg-white/10" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="Toggle menu">
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      <AnimatePresence>
        {open && (
          <motion.nav aria-label="Mobile" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden border-t border-white/10 bg-ink-950/95 backdrop-blur-xl lg:hidden">
            <div className="container-page flex flex-col gap-1 py-3">
              {items.map((i) => <NavLink key={i.to} to={i.to} end={i.end} className={link}>{i.label}</NavLink>)}
              <NavLink to="/search" className={link}><Search className="mr-2 inline h-4 w-4" />Search</NavLink>
              {user && <NavLink to="/dashboard" className={link}><LayoutDashboard className="mr-2 inline h-4 w-4" />My Uploads</NavLink>}
              {isAdmin && <NavLink to="/admin" className={link}><ShieldCheck className="mr-2 inline h-4 w-4" />Admin Dashboard</NavLink>}
              <div className="mt-2 flex gap-2">
                {user ? <Button variant="secondary" className="flex-1" onClick={doLogout}>Logout</Button> : <><Button as={Link} to="/login" variant="secondary" className="flex-1">Login</Button><Button as={Link} to="/register" variant="secondary" className="flex-1">Sign up</Button></>}
              </div>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}