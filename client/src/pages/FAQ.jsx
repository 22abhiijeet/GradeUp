import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, HelpCircle, MessageSquare, ShieldCheck, Upload, BookOpen } from 'lucide-react';
import { Breadcrumbs, PageHeader, stagger, rise } from '../components/common/ui';
import { useTitle } from '../hooks';
import { Link } from 'react-router-dom';

const FAQS = [
  {
    category: 'General & Account',
    icon: HelpCircle,
    questions: [
      {
        q: 'What is GradeUp?',
        a: 'GradeUp is your university study hub designed for sharing and discovering organized study notes and previous year question papers (PYQs) to make exam preparation smarter and faster.'
      },
      {
        q: 'Do I need an account to download notes or PYQs?',
        a: 'No! Browsing, searching, previewing, and downloading any published study material is completely free and does not require an account.'
      },
      {
        q: 'Why do I need to create an account?',
        a: 'An account is only required if you want to upload study notes or question papers and track the review status of your submissions via your personal dashboard.'
      }
    ]
  },
  {
    category: 'Uploading & Moderation',
    icon: Upload,
    questions: [
      {
        q: 'What file formats are supported for uploads?',
        a: 'You can upload PDF documents and image files (JPG, PNG, WEBP) up to 15 MB. Videos are not supported on the platform.'
      },
      {
        q: 'What happens after I submit study material?',
        a: 'Every upload starts with a "pending" status and is securely stored. An administrator reviews the details, corrects titles or metadata if needed, and approves it for public viewing.'
      },
      {
        q: 'Why was my upload rejected?',
        a: 'If an upload does not meet our guidelines (e.g., poor scan quality, duplicate content, or incorrect categorization), an admin will reject it with a specific reason visible in your "My Uploads" dashboard.'
      }
    ]
  },
  {
    category: 'Safety & Usage',
    icon: ShieldCheck,
    questions: [
      {
        q: 'Are the materials verified?',
        a: 'Materials are contributed by students and reviewed by administrators, but we encourage users to cross-verify important concepts with official textbooks and lecture slides.'
      },
      {
        q: 'How can I report incorrect or copyrighted content?',
        a: 'If you find any document that infringes on rights or violates acceptable use, please check our Privacy & Terms page to see how to contact the maintainer for immediate review and removal.'
      }
    ]
  }
];

function FaqItem({ q, a }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="card overflow-hidden transition hover:border-indigo-400/30">
      <button
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between gap-4 p-5 text-left text-white font-semibold focus:outline-none"
        aria-expanded={open}
      >
        <span className="flex items-center gap-3">
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-indigo-500/20 text-indigo-300 text-xs font-bold">Q</span>
          {q}
        </span>
        <ChevronDown className={`h-5 w-5 text-slate-400 transition-transform duration-300 ${open ? 'rotate-180 text-indigo-300' : ''}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <div className="px-5 pb-5 pt-0 text-sm text-slate-300 leading-relaxed border-t border-white/5 pt-4">
              {a}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function FAQ() {
  useTitle('Frequently Asked Questions');
  return (
    <div className="container-page py-12 max-w-4xl">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'FAQ' }]} />
      <PageHeader 
        title="Frequently Asked Questions" 
        subtitle="Got questions about GradeUp, uploading notes, or downloading PYQs? Find answers below." 
      />

      <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-10">
        {FAQS.map((group, idx) => {
          const Icon = group.icon;
          return (
            <motion.div key={idx} variants={rise} className="space-y-4">
              <div className="flex items-center gap-2.5 text-lg font-bold text-white border-b border-white/10 pb-2">
                <Icon className="h-5 w-5 text-indigo-400" />
                <h2>{group.category}</h2>
              </div>
              <div className="space-y-3">
                {group.questions.map((item, i) => (
                  <FaqItem key={i} q={item.q} a={item.a} />
                ))}
              </div>
            </motion.div>
          );
        })}

        <motion.div variants={rise} className="card p-8 text-center bg-gradient-to-br from-indigo-500/10 via-transparent to-violet-500/10">
          <MessageSquare className="mx-auto h-8 w-8 text-indigo-400 mb-3" />
          <h3 className="text-lg font-bold text-white">Still have questions?</h3>
          <p className="mt-1 text-sm text-slate-400 max-w-md mx-auto">
            If you couldn't find the answer you were looking for, feel free to reach out via our contact links.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link to="/explore" className="btn bg-white/10 hover:bg-white/15 px-5 py-2.5 rounded-xl text-sm font-semibold text-white transition">
              Explore Material
            </Link>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}