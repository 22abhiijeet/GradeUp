import { Link } from 'react-router-dom';
import { GraduationCap, Linkedin } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="mt-24 border-t border-white/10 bg-ink-900/60">
      <div className="container-page grid gap-8 py-10 md:grid-cols-3">
        <div>
          <div className="flex items-center gap-2 font-extrabold text-white"><GraduationCap className="h-5 w-5 text-indigo-400" aria-hidden />GradeUp</div>
          <p className="mt-2 text-sm text-slate-400">Learn Smarter. Prepare Better. Grade Up.</p>
        </div>
        <nav aria-label="Footer">
          <h2 className="mb-3 text-sm font-semibold text-white">Explore</h2>
          <ul className="grid grid-cols-2 gap-2 text-sm text-slate-400">
            {[['/', 'Home'], ['/notes', 'Notes'], ['/pyq', 'PYQ'], ['/upload', 'Upload Material'], ['/faq', 'FAQ'], ['/privacy', 'Privacy & Terms']].map(([to, l]) => <li key={to}><Link className="hover:text-white" to={to}>{l}</Link></li>)}
          </ul>
        </nav>
        <div id="contact">
          <h2 className="mb-3 text-sm font-semibold text-white">Contact</h2>
          <a href="https://www.linkedin.com/in/abhijeet-maurya-1638a725b/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-200 transition hover:border-indigo-400/50 hover:text-white">
            <Linkedin className="h-4 w-4 text-sky-400" aria-hidden />Abhijeet Maurya<span className="sr-only"> on LinkedIn (opens in a new tab)</span>
          </a>
        </div>
      </div>
      <div className="border-t border-white/5 py-4 text-center text-xs text-slate-500">© {new Date().getFullYear()} GradeUp. Built to help students learn better.</div>
    </footer>
  );
}
