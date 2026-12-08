import { useState } from 'react';
import { Link, useLocation, useNavigate, Navigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { GoogleLogin } from '@react-oauth/google';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import { Eye, EyeOff, GraduationCap } from 'lucide-react';
import { Button, Input } from '../components/common/ui';
import { useAuth } from '../context/AuthContext';
import { post, errMsg } from '../services/api';
import { useTitle } from '../hooks';

const GOOGLE_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

function Shell({ title, subtitle, children, footer }) {
  return (
    <div className="container-page flex h-[calc(100vh-64px)] items-center justify-center overflow-hidden py-1">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="card w-full max-w-lg p-5 shadow-glow my-auto">
        <span className="mb-3 grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-500"><GraduationCap className="h-5 w-5 text-white" aria-hidden /></span>
        <h1 className="text-2xl font-extrabold text-white">{title}</h1>
        <p className="mb-4 mt-1 text-sm text-slate-400">{subtitle}</p>
        {children}
        <p className="mt-4 text-center text-sm text-slate-400">{footer}</p>
      </motion.div>
    </div>
  );
}

function GoogleButton({ onDone }) {
  const { google } = useAuth();
  if (!GOOGLE_ID) return <p role="status" className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-2.5 text-center text-xs text-amber-200">Google sign-in is not configured (set VITE_GOOGLE_CLIENT_ID and GOOGLE_CLIENT_ID).</p>;
  return (
    <div className="flex justify-center">
      <div className="overflow-hidden rounded-full bg-ink-900 border border-white/10 shadow-inner">
        <GoogleLogin theme="filled_black" shape="pill" text="continue_with"
          onSuccess={async (c) => { try { await google(c.credential); toast.success('Signed in with Google'); onDone(); } catch (e) { toast.error(errMsg(e)); } }}
          onError={() => toast.error('Google sign-in was cancelled or failed.')} />
      </div>
    </div>
  );
}

const Divider = () => <div className="my-3 flex items-center gap-3 text-xs text-slate-500"><span className="h-px flex-1 bg-white/10" />or<span className="h-px flex-1 bg-white/10" /></div>;

function PasswordInput({ error, label = 'Password', reg, id, autoComplete }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input id={id} label={label} type={show ? 'text' : 'password'} error={error} autoComplete={autoComplete} {...reg} />
      <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-3 top-[34px] text-slate-400 hover:text-white">{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
    </div>
  );
}

const useAfterAuth = () => { const nav = useNavigate(); const loc = useLocation(); return () => nav(loc.state?.from || '/', { replace: true }); };

export function Login() {
  useTitle('Login');
  const { login, user } = useAuth();
  const loc = useLocation();
  const done = useAfterAuth();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(z.object({ email: z.string().email('Enter a valid email'), password: z.string().min(1, 'Enter your password') })) });
  const submit = async (v) => { try { await login(v); toast.success('Welcome back!'); done(); } catch (e) { toast.error(errMsg(e)); } };
  
  if (user) {
    return <Navigate to={loc.state?.from || '/'} replace />;
  }

  return (
    <Shell title="Welcome back" subtitle="Log in to upload material and track your submissions." footer={<>New here? <Link to="/register" state={useLocation().state} className="font-medium text-indigo-300 hover:underline">Create an account</Link></>}>
      <form onSubmit={handleSubmit(submit)} className="space-y-4" noValidate>
        <Input id="email" label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
        <PasswordInput id="password" reg={register('password')} error={errors.password?.message} autoComplete="current-password" />
        <Button type="submit" className="w-full" loading={isSubmitting}>Log in</Button>
      </form>
      <Divider /><GoogleButton onDone={done} />
      <p className="mt-4 text-center text-xs text-slate-500">Forgot your password? Password reset is not available yet. Sign in with Google or contact the maintainer.</p>
    </Shell>
  );
}

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Enter your full name'), email: z.string().email('Enter a valid email'),
  password: z.string().min(8, 'At least 8 characters').regex(/[A-Za-z]/, 'Include a letter').regex(/\d/, 'Include a number'),
  confirm: z.string(), acceptTerms: z.literal(true, { errorMap: () => ({ message: 'Please accept the terms' }) }),
}).refine((d) => d.password === d.confirm, { path: ['confirm'], message: 'Passwords do not match' });

export function Register() {
  useTitle('Sign up');
  const { user } = useAuth();
  const loc = useLocation();
  const done = useAfterAuth();
  const [pendingEmail, setPendingEmail] = useState(null);
  const [otpCode, setOtpCode] = useState('');
  const [verifying, setVerifying] = useState(false);

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(registerSchema) });

  if (user) {
    return <Navigate to={loc.state?.from || '/'} replace />;
  }

  const submitRegister = async ({ name, email, password, acceptTerms }) => { 
    try { 
      const res = await post('/auth/register', { name, email, password, acceptTerms });
      toast.success(res.message || 'OTP sent to your email!');
      setPendingEmail(email);
    } catch (e) { 
      toast.error(errMsg(e)); 
    } 
  };

  const verifyOtpSubmit = async (e) => {
    e.preventDefault();
    if (!otpCode || otpCode.length < 6) {
      toast.error('Enter a valid 6-digit OTP code.');
      return;
    }
    setVerifying(true);
    try {
      const res = await post('/auth/verify-otp', { email: pendingEmail, otp: otpCode });
      toast.success(res.message || 'Account created successfully!');
      done();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setVerifying(false);
    }
  };

  if (pendingEmail) {
    return (
      <Shell title="Verify your email" subtitle={`Enter the 6-digit code sent to ${pendingEmail}`}>
        <form onSubmit={verifyOtpSubmit} className="space-y-4">
          <Input id="otp" label="Verification Code" placeholder="123456" maxLength={6} value={otpCode} onChange={(e) => setOtpCode(e.target.value)} required />
          <Button type="submit" className="w-full" loading={verifying}>Verify & Complete</Button>
          <button type="button" onClick={() => setPendingEmail(null)} className="w-full text-center text-xs text-indigo-300 hover:underline mt-2">
            ← Back to registration form
          </button>
        </form>
      </Shell>
    );
  }

  return (
    <Shell title="Create your account" subtitle="Only needed to upload material. Browsing is always free." footer={<>Already registered? <Link to="/login" state={useLocation().state} className="font-medium text-indigo-300 hover:underline">Log in</Link></>}>
      <form onSubmit={handleSubmit(submitRegister)} className="space-y-2.5" noValidate>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <Input id="name" label="Full name" autoComplete="name" error={errors.name?.message} {...register('name')} />
          <Input id="email" label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <PasswordInput id="password" label="Password" reg={register('password')} error={errors.password?.message} autoComplete="new-password" />
          <PasswordInput id="confirm" label="Confirm password" reg={register('confirm')} error={errors.confirm?.message} autoComplete="new-password" />
        </div>
        <div>
          <label className="flex items-start gap-2 text-sm text-slate-300"><input type="checkbox" className="mt-1 accent-indigo-500" {...register('acceptTerms')} />
            <span>I accept the <Link to="/privacy" target="_blank" className="text-indigo-300 underline">privacy policy & acceptable use</Link>.</span></label>
          {errors.acceptTerms && <p role="alert" className="mt-1 text-xs text-red-400">{errors.acceptTerms.message}</p>}
        </div>
        <Button type="submit" className="w-full mt-1" loading={isSubmitting}>Send Verification Code</Button>
      </form>
      <Divider /><GoogleButton onDone={done} />
    </Shell>
  );
}