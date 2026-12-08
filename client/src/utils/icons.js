import { Binary, Briefcase, Building2, Cpu, Database, GraduationCap, Hammer, BookOpen, Laptop, Brain, Zap, Wrench, BarChart3 } from 'lucide-react';

const DEPT = { cse: Laptop, it: Binary, ece: Cpu, ee: Zap, me: Wrench, ce: Building2, 'ai-ml': Brain, 'data-science': BarChart3, 'business-administration': Briefcase, other: GraduationCap };
export const deptIcon = (slug) => DEPT[slug] || Hammer;
export const subjectIcon = (name = '') => (/data|database|dbms/i.test(name) ? Database : BookOpen);
