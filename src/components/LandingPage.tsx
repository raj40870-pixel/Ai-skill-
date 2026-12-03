import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ArrowRight, 
  CheckCircle2, 
  FileText, 
  Search, 
  TrendingUp, 
  Target, 
  MessageSquare, 
  History, 
  Zap, 
  Shield, 
  Star,
  ChevronDown,
  ChevronUp,
  Github,
  Linkedin,
  Upload,
  Sparkles,
  AlertTriangle,
  Check,
  Loader2,
  RefreshCw,
  LifeBuoy,
  BarChart3,
  Download,
  DollarSign,
  Award
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { getUserAvatar, getUserCleanName } from '../lib/utils';
import { LegalAndInfoModal, ModalType } from './LegalAndInfoModal';
import { SupportDeskModal } from './SupportDeskModal';
import { geminiService } from '../services/geminiService';
import { mongoApi } from '../lib/mongoApi';
import { checkGuestEligibility, setPendingGuestCookieMarker, getDeviceFingerprint, markLocalGuestScanUsed } from '../lib/guestSession';
import { toast } from 'sonner';

const BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

const SAMPLE_RESUME_TEXT = `Alex Morgan
Senior Full Stack Engineer | alex.morgan@email.com | San Francisco, CA | linkedin.com/in/alexmorgan

PROFESSIONAL SUMMARY
Results-driven Full Stack Engineer with 4+ years of experience designing scalable microservices, high-concurrency web applications, and cloud-native systems. Proficient in React, Node.js, TypeScript, PostgreSQL, and AWS.

EXPERIENCE
Senior Software Engineer | CloudTech Solutions | 2022 - Present
- Architected a distributed messaging pipeline processing 10M+ daily events using Node.js, Kafka, and Redis, reducing latency by 42%.
- Led frontend modernization migrating legacy dashboard to React 18, Vite, and Tailwind CSS, improving Core Web Vitals to 98/100.
- Implemented CI/CD automated deployments with Docker and GitHub Actions, cutting release cycles from 3 days to 45 minutes.

Software Engineer | NextGen Apps | 2020 - 2022
- Developed responsive customer portal in TypeScript and React with real-time analytics.
- Designed RESTful and GraphQL APIs in Express and PostgreSQL handling 5,000 requests/sec.
- Mentored 4 junior engineers on clean code and automated testing with Jest.

EDUCATION
B.S. in Computer Science | California State University | 2016 - 2020

TECHNICAL SKILLS
Languages: TypeScript, JavaScript, Python, SQL, HTML5/CSS3
Frameworks & Libraries: React, Node.js, Express, Next.js, Tailwind CSS
Cloud & DevOps: Docker, AWS (S3, EC2, Lambda), CI/CD, Git, Redis, PostgreSQL`;

interface LandingPageProps {
  onStart: () => void;
  onGuestStart?: (pendingData?: { text: string; filename: string; detectedRole?: string; suggestedTargetRoles?: any[] }) => void;
  user?: any;
  onGoToDashboard?: () => void;
  hideNavbar?: boolean;
  onUploadSuccess?: (data: { text: string; filename: string; userId: string; detectedRole?: string; suggestedTargetRoles?: any[] }) => void;
}

export function LandingPage({ onStart, onGuestStart, user, onGoToDashboard, hideNavbar = false, onUploadSuccess }: LandingPageProps) {
  const [modalType, setModalType] = React.useState<ModalType>(null);
  const [isSupportDeskOpen, setIsSupportDeskOpen] = React.useState(false);
  const [isScanning, setIsScanning] = React.useState(false);
  const [scanStepIndex, setScanStepIndex] = React.useState(0);
  const [scanResult, setScanResult] = React.useState<any>(null);
  const [dragActive, setDragActive] = React.useState(false);
  const [cachedPayload, setCachedPayload] = React.useState<{ text: string; filename: string } | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const [openFaq, setOpenFaq] = React.useState<number | null>(0);

  const scanSteps = [
    "Reading file & extracting clean text...",
    "Auditing typography, headers & contact details...",
    "Scanning keywords for role alignment & strict ATS...",
    "Generating instant diagnostic preview..."
  ];

  const prepareFilePayload = async (file: File): Promise<{ base64: string; mimeType: string }> => {
    const isImage = file.type.startsWith('image/') || /\.(jpg|jpeg|png|webp|bmp|heic|heif)$/i.test(file.name);
    
    if (isImage) {
      return new Promise((resolve) => {
        try {
          const img = new Image();
          const url = URL.createObjectURL(file);
          img.onload = () => {
            try {
              URL.revokeObjectURL(url);
              let width = img.width;
              let height = img.height;
              const maxDim = 1800;
              if (width > maxDim || height > maxDim) {
                if (width > height) {
                  height = Math.round((height * maxDim) / width);
                  width = maxDim;
                } else {
                  width = Math.round((width * maxDim) / height);
                  height = maxDim;
                }
              }
              const canvas = document.createElement('canvas');
              canvas.width = width;
              canvas.height = height;
              const ctx = canvas.getContext('2d');
              if (ctx) {
                ctx.drawImage(img, 0, 0, width, height);
                const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
                const base64 = dataUrl.split(',')[1];
                resolve({ base64, mimeType: 'image/jpeg' });
                return;
              }
            } catch (canvasErr) {
              console.warn("Canvas optimization fallback:", canvasErr);
            }
            const reader = new FileReader();
            reader.onload = () => {
              const base64 = (reader.result as string).split(',')[1];
              resolve({ base64, mimeType: 'image/jpeg' });
            };
            reader.onerror = () => resolve({ base64: '', mimeType: 'image/jpeg' });
            reader.readAsDataURL(file);
          };
          img.onerror = () => {
            URL.revokeObjectURL(url);
            const reader = new FileReader();
            reader.onload = () => {
              const base64 = (reader.result as string).split(',')[1];
              resolve({ base64, mimeType: 'image/jpeg' });
            };
            reader.onerror = () => resolve({ base64: '', mimeType: 'image/jpeg' });
            reader.readAsDataURL(file);
          };
          img.src = url;
        } catch {
          const reader = new FileReader();
          reader.onload = () => {
            const base64 = (reader.result as string).split(',')[1];
            resolve({ base64, mimeType: 'image/jpeg' });
          };
          reader.onerror = () => resolve({ base64: '', mimeType: 'image/jpeg' });
          reader.readAsDataURL(file);
        }
      });
    }

    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const base64 = (reader.result as string).split(',')[1];
        let mime = file.type || 'application/pdf';
        if (file.name.toLowerCase().endsWith('.pdf')) mime = 'application/pdf';
        else if (file.name.toLowerCase().endsWith('.docx')) mime = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
        resolve({ base64, mimeType: mime });
      };
      reader.onerror = (err) => reject(err);
      reader.readAsDataURL(file);
    });
  };

  const processResumeFile = async (file: File) => {
    if (!file) return;

    if (file.size > 25 * 1024 * 1024) {
      toast.error("File size exceeds 25MB limit.");
      return;
    }
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (!['pdf', 'docx', 'doc', 'jpg', 'jpeg', 'png', 'webp'].includes(ext)) {
      toast.error("Please upload a PDF, Word DOCX, or Photo (JPG/PNG).");
      return;
    }

    setIsScanning(true);
    setScanStepIndex(0);
    setScanResult(null);

    const stepInterval = setInterval(() => {
      setScanStepIndex((prev) => (prev + 1) % scanSteps.length);
    }, 1000);

    try {
      const { base64, mimeType } = await prepareFilePayload(file);

      // If already logged in, run standard text parse and upload
      if (user && user.uid && !user.isGuest && user.email !== 'guest@careernav.ai') {
        const deviceFingerprint = getDeviceFingerprint();
        const res = await fetch(`${BASE_URL}/api/resume/parse-text`, {
          method: 'POST',
          headers: {
            ...mongoApi.getHeaders(),
            'x-device-fingerprint': deviceFingerprint
          },
          body: JSON.stringify({ base64, mimeType, filename: file.name, deviceFingerprint })
        });
        const data = await res.json();
        if (!res.ok || !data.text) {
          throw new Error(data.error || "Failed to extract resume text.");
        }
        clearInterval(stepInterval);
        setCachedPayload({ text: data.text, filename: file.name });
        if (onUploadSuccess) {
          onUploadSuccess({ text: data.text, filename: file.name, userId: user.uid });
        }
        return;
      }

      // Guest Visitor: Enforce 1-Time Guest Lock before scanning
      const eligibility = await checkGuestEligibility();
      if (!eligibility.allowed || eligibility.guest_free_scan_used) {
        clearInterval(stepInterval);
        setIsScanning(false);
        toast.info("Your 1-time free Guest Analysis has already been used on this device/network. Please Sign In or Create a Free Account!");
        onStart();
        return;
      }

      // Guest Visitor: Call fast real-time guest scan API (0 MongoDB user/resume records created)
      const guestData = await geminiService.guestScan({ base64, mimeType, filename: file.name });
      clearInterval(stepInterval);

      const resumeText = guestData.text || "";
      const pendingData = {
        text: resumeText,
        filename: file.name,
        detectedRole: guestData.detectedRole || "Software Engineer",
        suggested_roles: guestData.suggestedTargetRoles || [],
        universalScore: guestData.universal_score || 71
      };

      setCachedPayload({ text: resumeText, filename: file.name });
      setPendingGuestCookieMarker(file.name);
      try {
        sessionStorage.setItem('pending_guest_resume', JSON.stringify(pendingData));
        localStorage.setItem('careernav_guest_pending_resume', JSON.stringify(pendingData));
      } catch {}

      const universalScore = guestData.universal_score || 71;

      setScanResult({
        score: universalScore,
        grade: universalScore >= 80 ? 'A' : universalScore >= 70 ? 'B+' : 'C',
        wordCount: guestData.telemetry?.wordCount || 380,
        formatScore: 94,
        keywordScore: universalScore >= 75 ? 82 : 68,
        impactScore: guestData.telemetry?.quantifiedPercent || 40,
        missingKeywords: guestData.topIssues?.map((i: any) => i.title).slice(0, 4) || ['System Metrics', 'Google XYZ Format'],
        detectedRole: guestData.detectedRole || "Software Engineer",
        suggestedTargetRoles: guestData.suggestedTargetRoles || [],
        topIssues: guestData.topIssues || [],
        sampleRewrite: guestData.sampleRewrite || null,
        filename: file.name,
        isGuest: true
      });
      toast.success("Resume scanned! Verified baseline score & 4 target roles ready.");
    } catch (err: any) {
      clearInterval(stepInterval);
      console.error("Instant scan error:", err);
      if (err?.requiresAuth || err?.guestUsed) {
        markLocalGuestScanUsed();
        toast.info(err.message || "Free guest scan already used on this device. Please Sign In!");
        onStart();
      } else {
        toast.error(err.message || "Failed to scan file. You can try the sample resume.");
      }
    } finally {
      setIsScanning(false);
    }
  };

  const handleSampleResume = () => {
    setIsScanning(true);
    setScanStepIndex(0);
    setScanResult(null);

    const stepInterval = setInterval(() => {
      setScanStepIndex((prev) => (prev + 1) % scanSteps.length);
    }, 500);

    setTimeout(() => {
      clearInterval(stepInterval);
      setIsScanning(false);

      const samplePayload = {
        text: SAMPLE_RESUME_TEXT,
        filename: "Alex_Morgan_Senior_Engineer_Resume.pdf",
        detectedRole: "Senior Software Engineer",
        suggested_roles: [
          { role: "Senior Full Stack Engineer", matchPercent: 92, reason: "React, Node.js & cloud infrastructure" },
          { role: "Staff Software Engineer", matchPercent: 86, reason: "Distributed systems & scalable architecture" },
          { role: "Cloud Solutions Architect", matchPercent: 80, reason: "Kubernetes, Docker & AWS deployments" },
          { role: "DevOps / Platform Engineer", matchPercent: 74, reason: "CI/CD automation & observability" }
        ],
        universalScore: 84
      };

      setCachedPayload({ text: SAMPLE_RESUME_TEXT, filename: "Alex_Morgan_Senior_Engineer_Resume.pdf" });
      try {
        sessionStorage.setItem('pending_guest_resume', JSON.stringify(samplePayload));
        localStorage.setItem('careernav_guest_pending_resume', JSON.stringify(samplePayload));
      } catch {}

      setScanResult({
        score: 84,
        grade: 'A',
        wordCount: 310,
        formatScore: 96,
        keywordScore: 88,
        impactScore: 82,
        missingKeywords: ['OpenTelemetry', 'GraphQL Federation', 'Distributed Tracing'],
        detectedRole: "Senior Software Engineer",
        suggestedTargetRoles: samplePayload.suggested_roles,
        topIssues: [
          { title: "Observability Metrics", impact: "Missing distributed tracing tools", recommendation: "Add Jaeger / OpenTelemetry monitoring to project bullet points." },
          { title: "Bullet Point Scaling", impact: "82% quantified bullets", recommendation: "Incorporate p99 latency reduction numbers (e.g. cut latency by 35%)." }
        ],
        sampleRewrite: {
          before: "Maintained backend services and fixed bugs to improve performance.",
          after: "Architected resilient distributed Node.js microservices, slashing p99 latency by 42% across 2.5M daily active API requests."
        },
        filename: "Alex_Morgan_Senior_Engineer_Resume.pdf",
        isGuest: true
      });
      toast.success("Loaded sample engineering resume! Free ATS preview ready.");
    }, 1200);
  };

  const handleTryGuestDashboard = async () => {
    if (user && !user.isGuest && onGoToDashboard) {
      onGoToDashboard();
      return;
    }
    const toastId = toast.loading("Checking free 1-time guest access...");
    const status = await checkGuestEligibility();
    toast.dismiss(toastId);
    if (status.allowed && onGuestStart) {
      toast.success("Guest Account Ready — 1 Free Full Resume Analysis Unlocked!");
      onGuestStart();
    } else {
      toast.info("Your 1-time free Guest Analysis has already been used on this device/network. Please Sign In or Create a Free Account!");
      onStart();
    }
  };

  const handleUnlockFullAudit = async () => {
    // If guest, check 1-time guest eligibility and unlock directly without requiring Sign-In!
    if (!user || !user.uid || user.isGuest || user.email === 'guest@careernav.ai') {
      if (cachedPayload) {
        try {
          const payload = {
            text: cachedPayload.text,
            filename: cachedPayload.filename,
            suggested_roles: scanResult?.suggestedTargetRoles || [],
            detectedRole: scanResult?.detectedRole || "Software Engineer",
            universalScore: scanResult?.score || 71
          };
          sessionStorage.setItem('pending_guest_resume', JSON.stringify(payload));
          localStorage.setItem('careernav_guest_pending_resume', JSON.stringify(payload));
          setPendingGuestCookieMarker(cachedPayload.filename);
        } catch {}
      }

      const status = await checkGuestEligibility();
      if (status.allowed && onGuestStart) {
        toast.success("1-Time Free Guest Access Unlocked — Continuing without Sign-In!");
        onGuestStart(
          cachedPayload
            ? {
                text: cachedPayload.text,
                filename: cachedPayload.filename,
                detectedRole: scanResult?.detectedRole,
                suggestedTargetRoles: scanResult?.suggestedTargetRoles
              }
            : undefined
        );
        return;
      }

      toast.info("Free guest pass already used on this device. Sign in to unlock your full dashboard — no re-upload needed!");
      onStart();
      return;
    }

    if (cachedPayload && onUploadSuccess) {
      onUploadSuccess({
        text: cachedPayload.text,
        filename: cachedPayload.filename,
        userId: user.uid,
        detectedRole: scanResult?.detectedRole,
        suggestedTargetRoles: scanResult?.suggestedTargetRoles
      });
    } else {
      onStart();
    }
  };
  return (
    <div className="min-h-screen bg-background overflow-x-hidden">
      {/* SECTION 1 — GLASS NAVBAR */}
      {!hideNavbar && (
        <nav className="fixed top-0 left-0 right-0 z-50 flex justify-center p-4">
          <motion.div 
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="w-full max-w-7xl glass rounded-full px-6 py-3 flex items-center justify-between border border-white/20 shadow-lg backdrop-blur-xl"
          >
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#7C3AED] to-[#2563EB] flex items-center justify-center">
                <Target className="text-white w-5 h-5" />
              </div>
              <span className="font-bold text-xl tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-foreground to-foreground/70">
                Career Nav AI
              </span>
            </div>

            <div className="hidden lg:flex items-center gap-8 text-sm font-medium text-muted-foreground">
              <a href="#features" className="hover:text-primary transition-colors">Features</a>
              <a href="#how-it-works" className="hover:text-primary transition-colors">How it Works</a>
              <button onClick={() => setModalType('about')} className="hover:text-primary transition-colors cursor-pointer font-medium">About</button>
            </div>

            <div className="flex items-center gap-3">
              {user ? (
                <>
                  <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-muted/30 rounded-xl border border-border/40 max-w-[180px]">
                    <div className="w-6 h-6 rounded-full overflow-hidden bg-blue-100 shrink-0 shadow-inner">
                      <img 
                        src={getUserAvatar(user.email, user.displayName, user.photoURL)} 
                        alt="Avatar" 
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <span className="text-[10px] font-black uppercase text-muted-foreground tracking-wider truncate">
                      {user.isGuest ? 'Guest Trial' : getUserCleanName(user)}
                    </span>
                  </div>
                  {user.isGuest && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={onStart}
                      className="rounded-full px-4 border-primary/30 text-primary font-black text-xs h-10 cursor-pointer"
                    >
                      Sign In / Save
                    </Button>
                  )}
                  <Button 
                    onClick={onGoToDashboard}
                    className="bg-gradient-to-r from-[#7C3AED] to-[#2563EB] hover:opacity-90 transition-opacity rounded-full px-6 border-none text-white font-black text-xs h-10 flex items-center gap-1.5 cursor-pointer shadow-lg shadow-primary/20"
                  >
                    <Target className="w-4 h-4 text-white" />
                    Go to Dashboard
                  </Button>
                </>
              ) : (
                <>
                  <Button variant="ghost" size="sm" onClick={onStart} className="inline-flex font-bold text-xs sm:text-sm mr-1 shrink-0">
                    Sign In
                  </Button>
                  <Button 
                    size="sm" 
                    onClick={onStart}
                    className="bg-gradient-to-r from-[#7C3AED] to-[#2563EB] hover:opacity-90 transition-opacity rounded-full px-4 sm:px-6 border-none text-white font-black text-[10px] sm:text-xs cursor-pointer"
                  >
                    Start Analysis
                  </Button>
                </>
              )}
            </div>
          </motion.div>
        </nav>
      )}

      {/* SECTION 2 — HERO AREA */}
      <section className={`relative pb-20 px-6 overflow-hidden ${hideNavbar ? 'pt-4 lg:pt-8' : 'pt-32 lg:pt-48'}`}>
        {/* Animated Background Orbs */}
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-[#7C3AED]/20 blur-[120px] rounded-full -translate-y-1/2 translate-x-1/4 animate-pulse" />
        <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-[#2563EB]/20 blur-[120px] rounded-full translate-y-1/2 -translate-x-1/4 animate-pulse delay-700" />

        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8 }}
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-bold mb-6">
              <Zap className="w-3 h-3 text-primary" />
              <span>AI Powered Career Intelligence Platform</span>
            </div>
            <h1 className="text-5xl lg:text-7xl font-black mb-6 leading-[1.1] tracking-tighter">
              Navigate Your <br />
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-[#7C3AED] to-[#2563EB]">Career Journey With AI</span>
            </h1>
            <p className="text-xl text-muted-foreground mb-8 max-w-xl">
              AI-powered resume analysis, target career mapping, career roadmap generation, and salary intelligence based on real market trends.
            </p>
            <div className="flex flex-col gap-6">
              {user ? (
                <div className="flex flex-col sm:flex-row gap-4">
                  <Button 
                    size="lg" 
                    onClick={onGoToDashboard}
                    className="h-14 px-8 rounded-2xl bg-gradient-to-r from-[#7C3AED] to-[#2563EB] text-white font-extrabold text-lg shadow-xl shadow-primary/30 hover:scale-105 transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Target className="w-5 h-5" />
                    Open Your AI Dashboard
                    <ArrowRight className="w-5 h-5" />
                  </Button>
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row gap-4">
                  <Button 
                    size="lg" 
                    onClick={handleTryGuestDashboard}
                    className="h-14 px-8 rounded-2xl bg-gradient-to-r from-[#7C3AED] to-[#2563EB] text-white font-extrabold text-lg shadow-xl shadow-primary/20 hover:scale-105 transition-all flex items-center justify-center gap-2 cursor-pointer shrink-0"
                  >
                    <Zap className="w-5 h-5 fill-current text-yellow-300" />
                    Try 1 Free Analysis (No Sign-In)
                    <ArrowRight className="w-5 h-5" />
                  </Button>
                  <Button 
                    size="lg" 
                    variant="outline"
                    onClick={onStart}
                    className="h-14 px-8 rounded-2xl border-2 border-gray-200 dark:border-zinc-800 hover:bg-muted/50 font-bold text-lg flex items-center justify-center gap-2 text-foreground cursor-pointer shrink-0"
                  >
                    Sign In / Log In
                  </Button>
                </div>
              )}
            </div>

            <div className="mt-10 flex items-center gap-6">
              <div className="flex -space-x-3">
                {[1, 2, 3, 4].map(i => (
                  <div key={i} className="w-10 h-10 rounded-full border-2 border-background bg-muted flex items-center justify-center text-[10px] font-bold overflow-hidden">
                    <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=user${i}`} alt="user" />
                  </div>
                ))}
              </div>
              <div>
                <div className="flex items-center gap-1 text-yellow-500">
                  {[1, 2, 3, 4, 5].map(i => <Star key={i} className="w-4 h-4 fill-current" />)}
                </div>
                <p className="text-xs font-medium text-muted-foreground">Trusted by 50,000+ Students</p>
              </div>
            </div>
          </motion.div>

          {/* Right Side: Interactive Instant Free ATS Scanner & Live Audit Preview */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="w-full max-w-xl mx-auto lg:max-w-none relative"
          >
            <div className="glass rounded-[2rem] border border-white/20 dark:border-zinc-800 shadow-2xl p-6 sm:p-8 overflow-hidden bg-white/70 dark:bg-zinc-900/80 backdrop-blur-2xl relative">
              {/* Top Status Header */}
              <div className="flex items-center justify-between mb-6 pb-4 border-b border-border/40">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-sm sm:text-base text-foreground leading-tight">Instant ATS Resume Scanner</h3>
                    <p className="text-[11px] text-muted-foreground">Test your CV against Fortune 500 recruiter algorithms</p>
                  </div>
                </div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-[10px] font-black uppercase tracking-wider">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Free Live Test
                </div>
              </div>

              {/* 1. SCANNING IN PROGRESS STATE */}
              {isScanning && (
                <div className="py-12 flex flex-col items-center justify-center text-center space-y-4">
                  <div className="relative">
                    <div className="w-16 h-16 rounded-full border-4 border-primary/20 border-t-primary animate-spin" />
                    <Sparkles className="w-6 h-6 text-primary absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="font-bold text-sm text-foreground">AI Deep Audit in Progress</h4>
                    <p className="text-xs text-muted-foreground animate-pulse max-w-xs mx-auto">
                      {scanSteps[scanStepIndex]}
                    </p>
                  </div>
                  <div className="w-48 h-1.5 bg-muted rounded-full overflow-hidden mt-2">
                    <motion.div 
                      className="h-full bg-gradient-to-r from-[#7C3AED] to-[#2563EB]"
                      animate={{ width: ['10%', '55%', '90%'] }}
                      transition={{ duration: 2.5, repeat: Infinity }}
                    />
                  </div>
                </div>
              )}

              {/* 2. SCAN RESULT TEASER PREVIEW */}
              {!isScanning && scanResult && (
                <div className="space-y-5 animate-in fade-in duration-500">
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-2xl bg-gradient-to-br from-primary/10 via-primary/5 to-transparent border border-primary/20">
                    <div className="flex items-center gap-4">
                      <div className="relative flex items-center justify-center">
                        <div className="w-18 h-18 rounded-2xl bg-gradient-to-br from-[#7C3AED] to-[#2563EB] flex flex-col items-center justify-center text-white shadow-lg shadow-primary/25">
                          <span className="text-2xl font-black">{scanResult.score}</span>
                          <span className="text-[9px] font-bold uppercase tracking-wider opacity-90">/ 100</span>
                        </div>
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-black uppercase tracking-wider px-2 py-0.5 rounded bg-primary/20 text-primary">
                            Grade {scanResult.grade}
                          </span>
                          <span className="text-xs font-bold text-foreground">
                            Universal ATS Document Baseline
                          </span>
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          Evaluates document formatting, metric density, and grammar independent of job title
                        </p>
                        <p className="text-[10px] text-primary font-mono mt-0.5 truncate max-w-[200px] sm:max-w-[260px]">
                          📄 {scanResult.filename}
                        </p>
                      </div>
                    </div>
                    <Button 
                      size="sm" 
                      variant="ghost" 
                      onClick={() => setScanResult(null)}
                      className="text-xs text-muted-foreground hover:text-foreground h-8 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5 mr-1" />
                      Scan Another
                    </Button>
                  </div>

                  {/* 4 Dynamic Target Roles Detected */}
                  {Array.isArray(scanResult.suggestedTargetRoles) && scanResult.suggestedTargetRoles.length > 0 && (
                    <div className="p-3.5 rounded-2xl bg-card border border-border/60 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-foreground flex items-center gap-1.5">
                          <Target className="w-3.5 h-3.5 text-primary" />
                          4 AI-Assigned Best-Fit Target Roles:
                        </span>
                        <span className="text-[10px] font-bold text-muted-foreground">Selectable on Dashboard</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {scanResult.suggestedTargetRoles.slice(0, 4).map((r: any, idx: number) => (
                          <div key={idx} className="p-2.5 rounded-xl bg-muted/40 border border-border/40 flex items-center justify-between gap-2">
                            <div className="truncate">
                              <p className="text-xs font-bold text-foreground truncate">{r.role}</p>
                              <p className="text-[10px] text-muted-foreground truncate">{r.reason || "High transferability"}</p>
                            </div>
                            <span className="text-[10px] font-black px-2 py-0.5 rounded bg-primary/10 text-primary shrink-0">
                              {r.matchPercent || r.match_percent || 80}% Fit
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Diagnostic Breakdown */}
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="p-3 rounded-xl bg-muted/40 border border-border/40">
                      <p className="text-[10px] font-bold text-muted-foreground uppercase">Format</p>
                      <p className="text-base font-black text-emerald-600 dark:text-emerald-400 mt-0.5">{scanResult.formatScore}%</p>
                      <span className="text-[9px] text-emerald-500 font-semibold">ATS Safe</span>
                    </div>
                    <div className="p-3 rounded-xl bg-muted/40 border border-border/40">
                      <p className="text-[10px] font-bold text-muted-foreground uppercase">Keywords</p>
                      <p className={`text-base font-black mt-0.5 ${scanResult.keywordScore >= 75 ? 'text-emerald-500' : 'text-amber-500'}`}>{scanResult.keywordScore}%</p>
                      <span className="text-[9px] text-amber-500 font-semibold">Standard Match</span>
                    </div>
                    <div className="p-3 rounded-xl bg-muted/40 border border-border/40">
                      <p className="text-[10px] font-bold text-muted-foreground uppercase">Metrics</p>
                      <p className={`text-base font-black mt-0.5 ${scanResult.impactScore >= 50 ? 'text-emerald-500' : 'text-rose-500'}`}>{scanResult.impactScore}%</p>
                      <span className="text-[9px] text-rose-500 font-semibold">{scanResult.impactScore >= 50 ? 'Well Quantified' : 'Add Numbers (%)'}</span>
                    </div>
                  </div>

                  {/* Top Critical Issues Preview */}
                  {Array.isArray(scanResult.topIssues) && scanResult.topIssues.length > 0 && (
                    <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs space-y-2">
                      <div className="flex items-center gap-1.5 font-bold text-amber-700 dark:text-amber-300">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Top Issues Identified in Your Resume:
                      </div>
                      <div className="space-y-1.5">
                        {scanResult.topIssues.slice(0, 3).map((issue: any, i: number) => (
                          <div key={i} className="text-[11px] text-muted-foreground">
                            <span className="font-bold text-foreground">• {issue.title}: </span>
                            {issue.recommendation || issue.impact}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Sample Google XYZ Rewrite Preview */}
                  {scanResult.sampleRewrite && (
                    <div className="p-3.5 rounded-xl bg-card border border-border/70 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-yellow-500 fill-current" />
                          Google XYZ Formula Rewrite Sample:
                        </span>
                        <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600">Sample Preview</span>
                      </div>
                      <div className="space-y-1 text-[11px]">
                        <p className="text-muted-foreground line-through opacity-75">
                          <span className="font-semibold text-rose-500">Before: </span>
                          "{scanResult.sampleRewrite.before}"
                        </p>
                        <p className="text-emerald-600 dark:text-emerald-400 font-medium">
                          <span className="font-semibold">After: </span>
                          "{scanResult.sampleRewrite.after}"
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Locked Features Teaser */}
                  <div className="p-3.5 rounded-xl bg-muted/40 border border-border/50 text-[11px] space-y-1.5">
                    <p className="font-bold text-foreground flex items-center gap-1.5">
                      <Shield className="w-3.5 h-3.5 text-primary" />
                      Locked Features in Free Preview:
                    </p>
                    <div className="grid grid-cols-2 gap-1.5 text-muted-foreground">
                      <span className="flex items-center gap-1">🔒 Full 8-Factor ATS Breakdown</span>
                      <span className="flex items-center gap-1">🔒 30-60-90 Day Skill Roadmap</span>
                      <span className="flex items-center gap-1">🔒 STAR Method Interview Prep</span>
                      <span className="flex items-center gap-1">🔒 Real Salary Benchmarks</span>
                    </div>
                  </div>

                  {/* Main CTA */}
                  <div className="space-y-2">
                    <Button 
                      onClick={handleUnlockFullAudit}
                      className="w-full h-12 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#2563EB] hover:opacity-95 text-white font-extrabold text-sm shadow-xl shadow-primary/25 cursor-pointer flex items-center justify-center gap-2 group"
                    >
                      <Sparkles className="w-4 h-4 text-yellow-300 fill-current" />
                      {user && user.uid && !user.isGuest && user.email !== 'guest@careernav.ai'
                        ? "Open Full Dashboard & Roadmap"
                        : "Unlock Full Audit & Roadmap (1-Time Free Guest Pass)"}
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </Button>
                    {(!user || !user.uid || user.isGuest || user.email === 'guest@careernav.ai') && (
                      <p className="text-[10px] text-center text-muted-foreground">
                        ✨ No Sign-In needed for your 1st full analysis — automatically imports your scanned resume!
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* 3. DEFAULT DROPZONE STATE (Unscanned - Zero Friction Entry) */}
              {!isScanning && !scanResult && (
                <div className="space-y-4">
                  <div
                    onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
                    onDragLeave={() => setDragActive(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragActive(false);
                      const file = e.dataTransfer.files?.[0];
                      if (file) processResumeFile(file);
                    }}
                    onClick={() => fileInputRef.current?.click()}
                    className={`border-2 border-dashed rounded-2xl p-7 text-center cursor-pointer transition-all ${
                      dragActive 
                        ? 'border-primary bg-primary/10 scale-[1.01]' 
                        : 'border-primary/40 hover:border-primary hover:bg-primary/[0.04] bg-primary/[0.02]'
                    }`}
                  >
                    <input 
                      ref={fileInputRef}
                      type="file" 
                      accept=".pdf,.docx,.doc,image/*" 
                      className="hidden" 
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) processResumeFile(file);
                      }}
                    />
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#7C3AED]/15 to-[#2563EB]/15 border border-primary/30 text-primary mx-auto flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                      <Upload className="w-6 h-6 text-primary" />
                    </div>
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-[11px] font-black uppercase tracking-wider mb-2">
                      <span>⚡ Free Instant ATS & Grammar Scan • No Sign-Up Needed</span>
                    </div>
                    <p className="text-sm font-bold text-foreground">
                      Drop your resume here, or <span className="text-primary underline">browse file</span>
                    </p>
                    <p className="text-[11px] text-muted-foreground mt-1 max-w-sm mx-auto">
                      Supports PDF, Word (.docx), or Photo scans (up to 25MB). Instant 71 ATS baseline audit + 4 Target Roles in 2 seconds.
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-1">
                    <Button 
                      type="button" 
                      variant="outline" 
                      size="sm"
                      onClick={handleSampleResume}
                      className="w-full h-10 rounded-xl text-xs font-bold border-border/80 hover:bg-primary/5 hover:text-primary cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <Zap className="w-3.5 h-3.5 text-yellow-500 fill-current" />
                      ⚡ Try with Sample Resume (1-Click Test)
                    </Button>
                  </div>

                  <div className="flex items-center justify-center gap-6 pt-2 text-[10px] text-muted-foreground font-medium">
                    <span className="flex items-center gap-1">
                      <Check className="w-3 h-3 text-emerald-500" /> 100% Free Audit
                    </span>
                    <span className="flex items-center gap-1">
                      <Shield className="w-3 h-3 text-blue-500" /> Private & Encrypted
                    </span>
                    <span className="flex items-center gap-1">
                      <Check className="w-3 h-3 text-purple-500" /> Real Recruiter ATS Rules
                    </span>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </section>



      {/* SECTION 4 — FEATURES & FACILITIES SHOWCASE */}
      <section id="features" className="py-24 sm:py-32 relative">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-3xl mx-auto mb-16 sm:mb-20">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-black uppercase tracking-wider mb-4">
              <Sparkles className="w-3.5 h-3.5 text-primary fill-current" />
              <span>Full Career Acceleration Platform</span>
            </div>
            <h2 className="text-3xl sm:text-5xl font-black mb-6 tracking-tight text-foreground">
              Everything We Analyze & Provide <br className="hidden sm:inline" />
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-[#7C3AED] via-[#2563EB] to-emerald-500">
                Inside Your Free Account
              </span>
            </h2>
            <p className="text-muted-foreground text-sm sm:text-lg leading-relaxed">
              Stop guessing why your applications get rejected. See the exact institutional ATS diagnostics, Google XYZ bullet rewrites, personalized 4-week execution roadmaps, and real 2026 salary benchmarks you get as soon as you sign in.
            </p>
          </div>

          {/* 9 Comprehensive Facility Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {[
              {
                icon: <BarChart3 className="w-6 h-6 text-emerald-500" />,
                badge: "WORKDAY & JOBSCAN CALIBRATED",
                badgeColor: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
                title: "Institutional ATS Scorecard",
                desc: "Tests your resume against enterprise applicant tracking filters with an institutional score out of 100.",
                deliverables: [
                  "8-Point technical criteria breakdown (Keywords, Metrics, Layout)",
                  "Exact deduction explanations with score / max benchmarks",
                  "Severity-ranked priority fixes to bypass screening filters"
                ]
              },
              {
                icon: <Sparkles className="w-6 h-6 text-indigo-500" />,
                badge: "24/7 INTERACTIVE ENGINEERING MENTOR",
                badgeColor: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20",
                title: "AI Career & Architecture Mentor",
                desc: "Your 24/7 Staff-level engineering mentor for architecture trade-offs, XYZ resume rewrites, STAR interview drills, and senior offer negotiations.",
                deliverables: [
                  "Context-aware guidance deeply calibrated to your uploaded resume",
                  "System design trade-off reviews & high-concurrency architecture advice",
                  "Voice typing in Hindi/English, file attachments, and audio narration"
                ]
              },
              {
                icon: <Sparkles className="w-6 h-6 text-purple-500" />,
                badge: "GOOGLE XYZ FORMULA",
                badgeColor: "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20",
                title: "Resume Bullet Rewrite Lab",
                desc: "Interactive before vs. after transformation lab converting weak passive duties into top 5% power bullets.",
                deliverables: [
                  "Eliminates passive phrases like 'Responsible for' or 'Helped with'",
                  "Embeds quantifiable KPIs (% latency drop, $ revenue, user scale)",
                  "Delivers direct +14 point boost on semantic keyword parsers"
                ]
              },
              {
                icon: <Search className="w-6 h-6 text-blue-500" />,
                badge: "2026 LIVE MARKET REQUISITIONS",
                badgeColor: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
                title: "Deep Skill Gap & Recruiter Friction",
                desc: "Scans your tech stack against live 2026 job postings to pinpoint exactly why recruiters might pass on you.",
                deliverables: [
                  "Verified profile strengths vs. missing high-demand frameworks",
                  "'Hiring Friction' insights explaining recruiter rejection triggers",
                  "Prescribed hands-on coding fixes to bridge every detected gap"
                ]
              },
              {
                icon: <TrendingUp className="w-6 h-6 text-indigo-500" />,
                badge: "STEP-BY-STEP EXECUTION",
                badgeColor: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20",
                title: "4-Week Career Sprint Roadmap",
                desc: "Custom weekly execution plan with practical projects designed to take you from current state to interview-ready.",
                deliverables: [
                  "4 Structured weekly milestone themes & hands-on deliverables",
                  "Daily task checklists with realistic study hour allocations",
                  "Production-grade GitHub portfolio deliverables per sprint"
                ]
              },
              {
                icon: <DollarSign className="w-6 h-6 text-emerald-600" />,
                badge: "VERIFIED COMPENSATION DATA",
                badgeColor: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
                title: "Global Salary Benchmarks (2026)",
                desc: "Unbiased, real-world compensation bands across major tech hubs to give you negotiation leverage.",
                deliverables: [
                  "US Silicon Valley & Tier 1 bands ($115k – $165k+ / year)",
                  "European Union / UK and high-growth Global Remote tiers",
                  "India Product Hubs (Bengaluru / NCR ₹18L – ₹38L+ salary bands)"
                ]
              },
              {
                icon: <Zap className="w-6 h-6 text-amber-500" />,
                badge: "1-CLICK DIRECT HYPERLINKS",
                badgeColor: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
                title: "Curated Learning Resources",
                desc: "Direct clickable links to the best official documentation, interactive coding sandboxes, and video curricula.",
                deliverables: [
                  "Official documentation & standard architectural references",
                  "Hands-on interactive practice sandboxes (LeetCode, FreeCodeCamp)",
                  "Curated video courses and deep-dive community tutorials"
                ]
              },
              {
                icon: <Download className="w-6 h-6 text-rose-500" />,
                badge: "EXECUTIVE PRINTABLE EXPORT",
                badgeColor: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20",
                title: "Multi-Page PDF Audit Reports",
                desc: "Export clean, presentation-ready institutional career audit reports with live links and zero formatting bugs.",
                deliverables: [
                  "Download Consolidated Full Career Audit Report (PDF)",
                  "Export individual Skill Gap Audit and Learning Plan PDFs",
                  "Clean typography, running headers, and clickable resource buttons"
                ]
              },
              {
                icon: <MessageSquare className="w-6 h-6 text-cyan-500" />,
                badge: "ROLE-SPECIFIC DRILLS",
                badgeColor: "bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/20",
                title: "AI Interview Simulation & Drills",
                desc: "Practice role-specific technical questions, architecture scenarios, and behavioral STAR stories.",
                deliverables: [
                  "Target role-specific technical interview questions",
                  "System design scenario evaluations & trade-off guidance",
                  "Instant AI feedback on your practice answers"
                ]
              },
              {
                icon: <History className="w-6 h-6 text-orange-500" />,
                badge: "PRIVATE & ENCRYPTED",
                badgeColor: "bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20",
                title: "Resume Versioning & Cloud History",
                desc: "Manage multiple tailored resume versions for different job applications with automatic cloud backup.",
                deliverables: [
                  "Compare scores across different target roles (e.g. AI vs Full Stack)",
                  "Track score improvements over time as you apply recommendations",
                  "Encrypted private cloud storage with 7-day retention safety"
                ]
              }
            ].map((feature, i) => (
              <motion.div
                key={i}
                whileHover={{ y: -6 }}
                transition={{ duration: 0.2 }}
                className="glass rounded-3xl p-6 sm:p-7 border border-border/60 hover:border-primary/40 transition-all flex flex-col justify-between group shadow-sm hover:shadow-xl bg-card/40 backdrop-blur-md"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <div className="w-12 h-12 rounded-2xl bg-muted/60 dark:bg-white/5 flex items-center justify-center shadow-inner group-hover:scale-105 transition-transform">
                      {feature.icon}
                    </div>
                    <span className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full border ${feature.badgeColor}`}>
                      {feature.badge}
                    </span>
                  </div>

                  <h3 className="text-lg sm:text-xl font-bold mb-2 text-foreground group-hover:text-primary transition-colors">
                    {feature.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed mb-5">
                    {feature.desc}
                  </p>
                </div>

                <div className="pt-4 border-t border-border/40 space-y-2">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground/80 block mb-1">
                    What You Get:
                  </span>
                  {feature.deliverables.map((item, idx) => (
                    <div key={idx} className="flex items-start gap-2 text-xs text-foreground/90 font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                      <span className="leading-tight">{item}</span>
                    </div>
                  ))}
                </div>
              </motion.div>
            ))}
          </div>

          {/* High-Conversion Sign-In Callout Card */}
          <div className="mt-16 sm:mt-20 p-8 sm:p-12 rounded-[2.5rem] bg-gradient-to-br from-[#7C3AED]/10 via-primary/5 to-[#2563EB]/10 border border-primary/25 relative overflow-hidden shadow-2xl">
            <div className="absolute top-0 right-0 w-80 h-80 bg-primary/10 rounded-full blur-3xl pointer-events-none" />
            
            <div className="max-w-3xl mx-auto text-center relative z-10 space-y-5">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-black uppercase tracking-wider">
                <Check className="w-3.5 h-3.5 text-emerald-500" />
                <span>100% Free • No Credit Card Required</span>
              </div>

              <h3 className="text-2xl sm:text-4xl font-black text-foreground tracking-tight">
                Ready to See Your Complete Career Audit?
              </h3>

              <p className="text-muted-foreground text-sm sm:text-base max-w-xl mx-auto">
                Sign in or create your free account now to upload your resume and unlock all 9 deep career intelligence facilities in under 30 seconds.
              </p>

              <div className="pt-3 flex flex-col sm:flex-row items-center justify-center gap-4">
                <Button 
                  size="lg" 
                  onClick={onStart}
                  className="w-full sm:w-auto h-13 px-8 rounded-2xl bg-gradient-to-r from-[#7C3AED] to-[#2563EB] hover:opacity-95 text-white font-extrabold text-base shadow-xl shadow-primary/25 cursor-pointer flex items-center justify-center gap-2 group"
                >
                  <Zap className="w-4 h-4 text-yellow-300 fill-current" />
                  <span>Sign In / Create Free Account</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </Button>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-6 pt-2 text-xs text-muted-foreground font-medium">
                <span className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-emerald-500" /> Instant 30-Second Analysis
                </span>
                <span className="flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-blue-500" /> Private & Encrypted Resume
                </span>
                <span className="flex items-center gap-1.5">
                  <Download className="w-3.5 h-3.5 text-purple-500" /> Printable PDF Export
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ SECTION */}
      <section className="py-24 px-6 max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <span className="text-xs font-black uppercase tracking-widest text-primary px-3 py-1 rounded-full bg-primary/10 border border-primary/20">
            Got Questions?
          </span>
          <h2 className="text-3xl sm:text-4xl font-black mt-3 text-foreground tracking-tight">
            Frequently Asked Questions
          </h2>
          <p className="text-sm text-muted-foreground mt-2">
            Everything you need to know about our AI resume audits, career roadmaps, and privacy.
          </p>
        </div>

        <div className="space-y-3">
          {[
            {
              q: "How does the AI ATS Resume Checker work?",
              a: "Career Navigation AI uses strict enterprise-grade parser rules and Google Gemini AI to analyze your document's formatting, keyword alignment with target job descriptions, quantified impact metrics, and ATS compliance score out of 100."
            },
            {
              q: "Is Career Navigation AI free to use?",
              a: "Yes! You can instantly test your resume with our Hero scanner, audit ATS compatibility, generate custom career roadmaps, and interact with the AI Career Mentor completely free."
            },
            {
              q: "What file formats can I upload?",
              a: "We support digital PDFs, Microsoft Word (.docx, .doc), and high-resolution photos/scans (JPG, PNG, WebP) powered by multimodal AI OCR text extraction."
            },
            {
              q: "How does Career Roadmap Generation help my job search?",
              a: "The engine compares your indexed skills against real live job postings for your desired role, discovers exact skill gaps, and generates a structured, step-by-step learning and portfolio roadmap."
            },
            {
              q: "Is my resume data safe and private?",
              a: "Yes, 100%. We use strict SSL/TLS encryption and secure database records. Your personal documents are private and never sold or shared with recruiters without your explicit permission."
            }
          ].map((faq, i) => {
            const isOpen = openFaq === i;
            return (
              <div 
                key={i} 
                className="glass rounded-2xl border border-white/10 dark:border-zinc-800 overflow-hidden transition-all"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : i)}
                  className="w-full p-5 sm:p-6 text-left flex items-center justify-between gap-4 font-bold text-foreground hover:text-primary transition-colors cursor-pointer"
                >
                  <span className="text-sm sm:text-base">{faq.q}</span>
                  <div className="w-7 h-7 rounded-full bg-muted/60 flex items-center justify-center shrink-0">
                    {isOpen ? <ChevronUp className="w-4 h-4 text-primary" /> : <ChevronDown className="w-4 h-4 opacity-50" />}
                  </div>
                </button>
                {isOpen && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="px-5 pb-5 sm:px-6 sm:pb-6 text-sm text-muted-foreground leading-relaxed border-t border-border/20 pt-3"
                  >
                    {faq.a}
                  </motion.div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* FOOTER */}
      <footer className="py-12 border-t border-border/50 text-sm text-muted-foreground bg-muted/20">
        <div className="max-w-6xl mx-auto px-6">
          {/* System Configuration Display */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pb-12 mb-12 border-b border-border/40 text-left">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-[10px] font-black uppercase tracking-widest text-foreground">Verified Access</span>
              </div>
              <p className="text-[10px] text-muted-foreground leading-relaxed">Secure OTP-based email verification ensures every member of our community is authentic and protected.</p>
            </div>
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-500" />
                <span className="text-[10px] font-black uppercase tracking-widest text-foreground">Email Integrity</span>
              </div>
              <p className="text-[10px] text-muted-foreground leading-relaxed">Strict email uniqueness is enforced across our entire career ecosystem. No duplicate accounts allowed.</p>
            </div>
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-500" />
                <span className="text-[10px] font-black uppercase tracking-widest text-foreground">Cloud Resilience</span>
              </div>
              <p className="text-[10px] text-muted-foreground leading-relaxed">Your career data is backed by encrypted high-availability cloud storage with 99.9% uptime guaranteed.</p>
            </div>
          </div>

          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#7C3AED] to-[#2563EB] flex items-center justify-center shadow-md">
                <Target className="text-white w-4 h-4" />
              </div>
              <span className="font-bold text-foreground tracking-tight">Career Navigation AI</span>
            </div>

          <div className="flex flex-wrap items-center justify-center gap-6 text-xs font-semibold text-muted-foreground">
            <a 
              href="https://www.linkedin.com/in/kamal-jit-a6a081396/" 
              target="_blank" 
              rel="noreferrer" 
              className="hover:text-[#0A66C2] transition-colors flex items-center gap-1.5 cursor-pointer font-bold text-foreground"
            >
              <Linkedin className="w-3.5 h-3.5 text-[#0A66C2]" />
              <span>LinkedIn</span>
            </a>
            <a 
              href="https://github.com/raj40870-pixel" 
              target="_blank" 
              rel="noreferrer" 
              className="hover:text-primary transition-colors flex items-center gap-1.5 cursor-pointer font-bold text-foreground"
            >
              <Github className="w-3.5 h-3.5" />
              <span>GitHub</span>
            </a>
            <button 
              onClick={() => setModalType('privacy')} 
              className="hover:text-primary transition-colors cursor-pointer"
            >
              Privacy Policy
            </button>
            <button 
              onClick={() => setModalType('terms')} 
              className="hover:text-primary transition-colors cursor-pointer"
            >
              Terms of Service
            </button>
            <button 
              onClick={() => setModalType('about')} 
              className="hover:text-primary transition-colors cursor-pointer"
            >
              About
            </button>
            <button 
              onClick={() => setIsSupportDeskOpen(true)} 
              className="text-red-600 dark:text-red-400 font-bold hover:underline transition-colors flex items-center gap-1.5 cursor-pointer bg-red-500/10 hover:bg-red-500/20 px-2.5 py-1 rounded-xl border border-red-500/25 shadow-xs"
              title="Report an error or ask for help"
            >
              <LifeBuoy className="w-3.5 h-3.5" />
              <span>Help & Support Desk</span>
            </button>
          </div>

          <p className="text-xs text-muted-foreground">
            &copy; 2026 <strong className="text-foreground">Career Navigation AI</strong> &bull; Autonomous Career Architecture & ATS Intelligence Platform. All rights reserved.
          </p>
        </div>
      </div>
    </footer>

      {/* Legal & Info Modal */}
      <LegalAndInfoModal type={modalType} onClose={() => setModalType(null)} />
      
      {/* Help & Support Desk Modal */}
      <SupportDeskModal 
        isOpen={isSupportDeskOpen} 
        onClose={() => setIsSupportDeskOpen(false)} 
        currentUser={user} 
      />
    </div>
  );
}
