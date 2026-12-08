import { Breadcrumbs } from '../components/common/ui';
import { useTitle } from '../hooks';

export default function Privacy() {
  useTitle('Privacy & Terms');
  const H = ({ id, children }) => <h2 id={id} className="mb-2 mt-8 text-xl font-bold text-white">{children}</h2>;
  return (
    <div className="container-page max-w-3xl py-12">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Privacy & Terms' }]} />
      <h1 className="text-3xl font-extrabold text-white">Privacy Policy & Acceptable Use</h1>
      <div className="mt-4 space-y-3 leading-relaxed text-slate-300">
        <p>GradeUp is a student-run resource sharing project. This page explains in plain language what we collect and how the platform works. It is not a legal certification of compliance with any specific law.</p>
        <H>What we collect</H>
        <p>Browsing, searching, previewing and downloading published resources needs no account. If you register we store your name, email address and a bcrypt hash of your password (or your Google account identifier if you use Google sign-in). We keep the files and details you upload: title, department, subject, type, optional semester, year, description and tags, plus the submission time.</p>
        <p>Your name appears as the uploader on resources you contribute once they are published. Your email address is never shown publicly; only administrators can see it while moderating.</p>
        <p>We use one HttpOnly cookie to keep you logged in. We do not run advertising or sell personal data.</p>
        <H>How moderation works</H>
        <p>Every upload starts as <strong>pending</strong> and is stored privately. An administrator reviews it, may correct its title, category or other details, and then publishes or rejects it. Rejection reasons are shown to the contributor. Moderation actions are recorded in an audit log.</p>
        <H>Acceptable use</H>
        <p>Only upload material you created or have permission to share. Do not upload leaked or confidential examination papers, copyrighted books you do not have rights to, personal documents, or anything unlawful or abusive. Videos are not accepted. Administrators may unpublish or delete any content at their discretion.</p>
        <H id="report">Reporting content</H>
        <p>If you believe a resource infringes your rights or should not be public, contact the maintainer through the LinkedIn link in the footer with the resource title and link. It will be reviewed and removed where appropriate.</p>
      </div>
    </div>
  );
}
