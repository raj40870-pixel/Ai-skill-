const BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

import React, { useState, useEffect, Suspense, lazy } from 'react';
import { mongoApi, MongoUser } from './lib/mongoApi';
import { geminiService, ATSResult, RoadmapData } from './services/geminiService';
import { generateOnTheFlyRoadmap } from './lib/marketTelemetry';
import {
  getOrCreateGuestSession,
  getActiveGuestSession,
  saveGuestAnalysisState,
  loadGuestAnalysisState,
  markLocalGuestScanUsed,
  updateGuestSessionCompleted,
  clearGuestSession,
  checkGuestEligibility
} from './lib/guestSession';
import { Button } from '@/components/ui/button';
import { Toaster } from '@/components/ui/sonner';
import { toast } from 'sonner';
import { LogOut, Sparkles, Zap, Target, Briefcase, Github, Linkedin, LifeBuoy, CheckCircle2, Loader2 } from 'lucide-react';
import { cn, getUserCleanName } from '@/lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { LandingPage } from './components/LandingPage';
import { Header } from './components/Header';
import type { ModalType } from './components/LegalAndInfoModal';

const ResumeUpload = lazy(() => import('./components/ResumeUpload').then(m => ({ default: m.ResumeUpload })));
const ProcessingView = lazy(() => import('./components/ProcessingView').then(m => ({ default: m.ProcessingView })));
const LoginView = lazy(() => import('./components/LoginView').then(m => ({ default: m.LoginView })));
const Dashboard = lazy(() => import('./components/Dashboard').then(m => ({ default: m.Dashboard })));
const ATSScoreTab = lazy(() => import('./components/ATSScoreTab').then(m => ({ default: m.ATSScoreTab })));
const SalaryInsightsTab = lazy(() => import('./components/SalaryInsightsTab').then(m => ({ default: m.SalaryInsightsTab })));
const CareerRoadmapTab = lazy(() => import('./components/CareerRoadmapTab').then(m => ({ default: m.CareerRoadmapTab })));
const SkillGapTab = lazy(() => import('./components/SkillGapTab').then(m => ({ default: m.SkillGapTab })));
const LearningResourcesTab = lazy(() => import('./components/LearningResourcesTab').then(m => ({ default: m.LearningResourcesTab })));
const HistoryTab = lazy(() => import('./components/HistoryTab').then(m => ({ default: m.HistoryTab })));
const InterviewPrepTab = lazy(() => import('./components/InterviewPrepTab').then(m => ({ default: m.InterviewPrepTab })));
const ProfileTab = lazy(() => import('./components/ProfileTab').then(m => ({ default: m.ProfileTab })));
const SettingsTab = lazy(() => import('./components/SettingsTab').then(m => ({ default: m.SettingsTab })));
const UploadResumeTab = lazy(() => import('./components/UploadResumeTab').then(m => ({ default: m.UploadResumeTab })));
const AdminUsersTab = lazy(() => import('./components/AdminUsersTab').then(m => ({ default: m.AdminUsersTab })));
const MentorshipTab = lazy(() => import('./components/MentorshipTab'));
const LegalAndInfoModal = lazy(() => import('./components/LegalAndInfoModal').then(m => ({ default: m.LegalAndInfoModal })));
const SupportDeskModal = lazy(() => import('./components/SupportDeskModal').then(m => ({ default: m.SupportDeskModal })));

const TabLoader = () => (
  <div className="flex items-center justify-center min-h-[320px] w-full">
    <Loader2 className="w-7 h-7 animate-spin text-primary/70" />
  </div>
);

type AppState = 'landing' | 'auth' | 'onboarding' | 'dashboard' | 'public_view';

const FALLBACK_ROADMAP_DATA: RoadmapData = {
  title: "Personalized Flight Path",
  sprints: [
    {
      sprint_number: 1,
      theme: "Immediate Action — Foundational Alignments",
      weeks: [
        {
          week: 1,
          title: "Technical Refresh & Core Target Mastery",
          tasks: [
            { type: "course", title: "Target Domain In-Depth Mastery Course", details: "Review core system design, algorithmic standards, and domain metrics." },
            { type: "project", title: "Sandbox Architecture Validation", details: "Build a robust end-to-end framework applying design patterns." },
            { type: "skill", title: "Design Patterns Optimization", details: "Verify structure performance, modularity standards, and latency levels." }
          ]
        },
        {
          week: 2,
          title: "Architecture & Deployment Best Practices",
          tasks: [
            { type: "course", title: "Scale and Cluster Configuration Tutorial", details: "Study partitioning, multi-zone caching, and message broker protocols." },
            { type: "project", title: "Performance Benchmarking Dashboard", details: "Create diagnostic suite measuring system concurrency capabilities." },
            { type: "skill", title: "Performance Diagnostics Profiling", details: "Audit resource profiles to configure proper scaling indicators." }
          ]
        }
      ]
    }
  ],
  skill_gap_report: {
    missing_skills: [
      { category: "Technical Skill", skill: "System Design & Architecture", priority: "High", reason: "Standard requirement for progressive technical roles.", market_demand_trend: "High", suggested_improvement: "Study system architecture patterns and read developer docs." },
      { category: "Framework", skill: "React / Next.js", priority: "High", reason: "Industry standard frontend framework for modern interactive UIs.", market_demand_trend: "High", suggested_improvement: "Complete official tutorials and build a modular dashboard." },
      { category: "Tool", skill: "Docker & Containerization", priority: "Medium", reason: "Standard utility for establishing consistent environments.", market_demand_trend: "Medium", suggested_improvement: "Containerize existing frontend and backend applications." }
    ]
  },
  learning_resources: [
    {
      skill_or_topic: "System Design & Architecture",
      official_documentation: "https://github.com/donnemartin/system-design-primer",
      free_youtube_courses: "https://www.youtube.com/results?search_query=system+design+fundamentals",
      practice_websites: "https://www.bytebytego.com",
      project_ideas: "Design a distributed database caching wrapper.",
      certification_recommendation: "AWS Certified Solutions Architect"
    },
    {
      skill_or_topic: "React / Next.js",
      official_documentation: "https://react.dev",
      free_youtube_courses: "https://www.youtube.com/results?search_query=react+nextjs+crash+course",
      practice_websites: "https://www.freecodecamp.org",
      project_ideas: "Build a responsive task tracking dashboard.",
      certification_recommendation: "Meta Front-End Developer Certificate"
    }
  ]
};


export default function App() {
  const [user, setUser] = useState<MongoUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [appState, setAppState] = useState<AppState>('landing');
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [resumeData, setResumeData] = useState<any>(null);
  const [activeResumeId, setActiveResumeId] = useState<string>('');
  const [userProfile, setUserProfile] = useState<any>(null);
  const [atsData, setAtsData] = useState<ATSResult | null>(null);
  const [roadmap, setRoadmap] = useState<RoadmapData | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectedModel, setSelectedModel] = useState<string>(() => {
    return localStorage.getItem('careernav_ai_model') || 'gemini-3.7-flash';
  });

  // Target career specifies state triggers
  const [isOnboardingPromptingTarget, setIsOnboardingPromptingTarget] = useState(false);
  const [pendingResumeData, setPendingResumeData] = useState<{ text: string; filename: string; userId: string } | null>(null);
  const [pendingParsedData, setPendingParsedData] = useState<any>(null);
  const [pendingRoleAnalysis, setPendingRoleAnalysis] = useState<{
    detectedRole: string;
    currentRole?: string;
    roleReasoning?: string;
    detectedIndustry?: string;
    candidateName?: string;
    skills?: string[];
    suggestedTargetRoles?: Array<{ role: string; matchPercent: number; reason: string }>;
  } | null>(null);
  const [targetRole, setTargetRole] = useState<string>("Career Search");
  const [targetRegion, setTargetRegion] = useState<string>("Global");
  const [marketAnalysis, setMarketAnalysis] = useState<any>(null);
  const [temporaryRoadmap, setTemporaryRoadmap] = useState<any | null>(null);
  const [authInitialMode, setAuthInitialMode] = useState<'login' | 'register'>('login');

  const openAuthView = (preferredMode?: 'login' | 'register') => {
    const isCurrentlyGuest = Boolean(user?.isGuest || getActiveGuestSession());
    setAuthInitialMode(preferredMode || (isCurrentlyGuest ? 'register' : 'login'));
    setAppState('auth');
  };

  const handleGenerateTemporaryRoadmap = (opportunityRole: string) => {
    const userSkills = resumeData?.parsedData?.skills || resumeData?.skills || ['TypeScript', 'React', 'Node.js', 'Docker', 'AWS'];
    const temp = generateOnTheFlyRoadmap(opportunityRole, userSkills);
    setTemporaryRoadmap(temp);
    setActiveTab('roadmap');
    toast.success(`Generated on-the-fly roadmap for: ${opportunityRole}`);
  };

  // Sharing states
  const [sharedRoadmap, setSharedRoadmap] = useState<RoadmapData | null>(null);
  const [isSharedLoading, setIsSharedLoading] = useState(false);

  // Legal & Info Modals
  const [infoModalType, setInfoModalType] = useState<ModalType>(null);
  const [isSupportDeskOpen, setIsSupportDeskOpen] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const shareUid = params.get('share');
    if (shareUid) {
      handleFetchSharedRoadmap(shareUid);
    }
  }, []);

  const handleFetchSharedRoadmap = async (uid: string) => {
    setIsSharedLoading(true);
    try {
      const response = await fetch(`${BASE_URL}/api/users/${uid}/roadmaps`);
      if (response.ok) {
        const data = await response.json();
        if (data) {
          setSharedRoadmap(data);
          setAppState('public_view');
        } else {
          toast.error("Public roadmap not found.");
        }
      }
    } catch (err) {
      console.error("Failed to fetch shared roadmap:", err);
      toast.error("Could not load shared roadmap.");
    } finally {
      setIsSharedLoading(false);
    }
  };

  useEffect(() => {
    const initializeAuth = async () => {
      try {
        localStorage.removeItem('careernav_guest_user');
        const savedUser = await mongoApi.getMe();
        if (savedUser) {
          clearGuestSession();
          setUser(savedUser);
          await checkUserResume(savedUser.uid, savedUser);
        } else {
          // Restore session-scoped guest account only if still in active browser session
          const activeGuest = getActiveGuestSession();
          if (activeGuest) {
            setUser(activeGuest as any);
            setUserProfile({ xpPoints: activeGuest.xpPoints, streak: activeGuest.streak });
            const cachedState = loadGuestAnalysisState();
            if (cachedState?.resumeData) {
              setResumeData(cachedState.resumeData);
              setActiveResumeId(cachedState.resumeData.id || cachedState.resumeData._id || '');
              if (cachedState.atsData) setAtsData(cachedState.atsData);
              if (cachedState.roadmap) setRoadmap(cachedState.roadmap);
              if (cachedState.marketAnalysis) setMarketAnalysis(cachedState.marketAnalysis);
              if (cachedState.targetRole) setTargetRole(cachedState.targetRole);
              if (cachedState.targetRegion) setTargetRegion(cachedState.targetRegion);
            }
            setAppState('dashboard');
          } else {
            setUser(null);
            setAppState('landing');
          }
        }
      } catch (err) {
        console.error("Auth session restore failed:", err);
        const fallbackUser = mongoApi.getToken() ? mongoApi.getCachedUser() : null;
        if (fallbackUser) {
          setUser(fallbackUser);
          setAppState('dashboard');
        } else {
          setUser(null);
          setAppState('landing');
        }
      } finally {
        setLoading(false);
      }
    };
    initializeAuth();
  }, []);

  useEffect(() => {
    if (appState === 'auth') {
      setIsProcessing(false);
    }
  }, [appState]);

  const checkUserResume = async (uid: string, passedUser?: any, preferredResumeId?: string) => {
    try {
      // Retrieve user profile XP points from the user state we already have if available
      const activeUser = passedUser || user;
      if (activeUser && activeUser.uid === uid) {
        setUserProfile({
          xpPoints: activeUser.xpPoints ?? 1250,
          streak: activeUser.streak ?? 7
        });
      }

      // Fetch preferences and resumes in parallel to cut startup latency
      const [prefData, resumesList] = await Promise.all([
        mongoApi.getPreferences(uid),
        mongoApi.getResumes(uid)
      ]);

      if (prefData && prefData.targetRole) {
        setTargetRole(prefData.targetRole);
      }
      if (prefData && prefData.targetLocation) {
        setTargetRegion(prefData.targetLocation);
      }
      if (prefData && prefData.aiModel) {
        setSelectedModel(prefData.aiModel);
        localStorage.setItem('careernav_ai_model', prefData.aiModel);
      }

      const validResumesList = (resumesList || [])
        .filter((item: any) => item && (item.id || item._id))
        .map((item: any) => {
          const rawId = item.id || item._id;
          // Handle potential MongoDB $oid format if it somehow leaks through
          const stringId = (typeof rawId === 'object' && rawId.$oid) ? rawId.$oid : rawId.toString();
          return { ...item, id: stringId, _id: stringId };
        })
        .sort((a: any, b: any) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());

      // 1. If user just scanned a resume as a guest (on Landing Page) and hasn't analyzed it yet, prioritize importing it
      const pendingGuestStr = !preferredResumeId
        ? (sessionStorage.getItem('pending_guest_resume') || localStorage.getItem('careernav_guest_pending_resume'))
        : null;
      if (pendingGuestStr) {
        try {
          const pendingGuest = JSON.parse(pendingGuestStr);
          sessionStorage.removeItem('pending_guest_resume');
          localStorage.removeItem('careernav_guest_pending_resume');
          if (pendingGuest && pendingGuest.text && pendingGuest.text.trim().length > 20) {
            toast.info("Importing your scanned resume into your account...");
            await handleUploadSuccess({
              text: pendingGuest.text,
              filename: pendingGuest.filename || 'Scanned_Resume.pdf',
              userId: uid,
              detectedRole: pendingGuest.detectedRole || pendingGuest.suggested_roles?.[0]?.role || "Software Engineer",
              suggestedTargetRoles: Array.isArray(pendingGuest.suggested_roles) ? pendingGuest.suggested_roles.map((r: any) => ({
                role: r.role || "Software Engineer",
                matchPercent: r.matchPercent || r.match_percent || 80,
                reason: r.reason || "High transferability"
              })) : undefined
            }, activeUser);
            return;
          }
        } catch (e) {
          console.error("Failed to parse pending guest resume", e);
        }
      }

      if (validResumesList.length > 0) {
        // Retrieve the saved active resume ID for this user from localStorage or explicit migrated ID
        const savedActiveId = preferredResumeId || localStorage.getItem(`careernav_active_resume_id_${uid}`);
        let selectedResume = validResumesList[0];
        if (savedActiveId) {
          const matched = validResumesList.find(r => r.id === savedActiveId);
          if (matched) {
            selectedResume = matched;
          }
        }
        setResumeData(selectedResume);
        setActiveResumeId(selectedResume.id);
        
        const restoredRole = selectedResume.targetRole || prefData?.targetRole || selectedResume.parsedData?.experience?.[0]?.role;
        if (restoredRole) {
          setTargetRole(restoredRole);
        }
        
        // Populate ATS Result and Roadmap in parallel when not already embedded
        const [atsSnap, roadmapSnap] = await Promise.all([
          selectedResume.ats ? Promise.resolve(selectedResume.ats) : (selectedResume.id ? mongoApi.getAtsResult(uid, selectedResume.id) : Promise.resolve(null)),
          selectedResume.roadmap ? Promise.resolve(selectedResume.roadmap) : (selectedResume.id ? mongoApi.getRoadmap(uid, selectedResume.id) : Promise.resolve(null))
        ]);
        if (atsSnap) setAtsData(atsSnap);
        if (roadmapSnap) setRoadmap(roadmapSnap);
        setAppState('dashboard');
      } else if (pendingResumeData && pendingParsedData) {
        // Associate the guest/pending resume with the newly authenticated user ID
        setPendingResumeData(prev => prev ? { ...prev, userId: uid } : null);
        setIsOnboardingPromptingTarget(true);
        setAppState('dashboard');
      } else {
        setResumeData(null);
        setActiveResumeId(null);
        setAtsData(null);
        setRoadmap(null);
        // Ensure authenticated users stay on dashboard even if history is empty
        setAppState('dashboard');
      }
    } catch (err) {
      console.error("Error checking resume list:", err);
      setAppState('dashboard');
    }
  };

  const migrateGuestAnalysisToRealUser = async (authUser: MongoUser): Promise<string | undefined> => {
    try {
      const cached = loadGuestAnalysisState();
      const wasGuest = Boolean(user?.isGuest || getActiveGuestSession() || cached?.resumeData);
      if (!wasGuest) return undefined;

      const sourceResume = cached?.resumeData || (resumeData?.isGuest || user?.isGuest ? resumeData : null);
      if (!sourceResume || !sourceResume.text) return undefined;

      const imported = await mongoApi.importGuestAnalysis(authUser.uid, {
        resumeData: sourceResume,
        atsData: cached?.atsData || atsData,
        roadmap: cached?.roadmap || roadmap,
        marketAnalysis: cached?.marketAnalysis || marketAnalysis,
        targetRole: cached?.targetRole || targetRole
      });

      const savedId = imported?.resume?.id || imported?.resume?._id;
      if (savedId) {
        localStorage.setItem(`careernav_active_resume_id_${authUser.uid}`, savedId);
        try {
          sessionStorage.removeItem('pending_guest_resume');
          localStorage.removeItem('careernav_guest_pending_resume');
        } catch {}
        return savedId;
      }
    } catch (migErr: any) {
      console.warn("[SaveAccount] Guest analysis migration warning:", migErr?.message || migErr);
    }
    return undefined;
  };

  const login = async (emailInput: string, passwordInput: string, adminOtp?: string) => {
    try {
      const res = await mongoApi.login(emailInput, passwordInput, user?.uid, adminOtp);
      if (res.requiresAdminOtp) {
        return res;
      }
      localStorage.removeItem('careernav_guest_user');
      const migratedResumeId = res.user ? await migrateGuestAnalysisToRealUser(res.user) : undefined;
      setUser(res.user);
      clearGuestSession();
      await checkUserResume(res.user.uid, res.user, migratedResumeId);
      toast.success(migratedResumeId ? "Signed in & Guest Analysis saved to MongoDB!" : "Successfully logged in!");
      return res;
    } catch (err: any) {
      console.error("Login Error:", err);
      toast.error(err.message || "Invalid email or password.");
      throw err;
    }
  };

  const register = async (emailInput: string, passwordInput: string, nameInput: string) => {
    try {
      const res = await mongoApi.register(emailInput, passwordInput, nameInput, user?.uid);
      localStorage.removeItem('careernav_guest_user');
      if (res.token) {
        mongoApi.setToken(res.token);
      }
      const migratedResumeId = res.user ? await migrateGuestAnalysisToRealUser(res.user) : undefined;
      setUser(res.user);
      clearGuestSession();
      await checkUserResume(res.user.uid, res.user, migratedResumeId);
      toast.success(migratedResumeId ? "Account saved! Your resume & roadmap are now stored in MongoDB." : "Account created successfully!");
    } catch (err: any) {
      console.error("Registration Error:", err);
      toast.error(err.message || "Registration failed. Try again.");
      throw err;
    }
  };

  const handleResetPassword = async (emailInput: string, passwordInput: string, nameInput: string) => {
    try {
      const res = await mongoApi.resetPassword(emailInput, passwordInput, nameInput);
      return res;
    } catch (err: any) {
      console.error("Reset Password Error:", err);
      throw err;
    }
  };

  const logout = () => {
    mongoApi.clearToken();
    localStorage.removeItem('careernav_guest_user');
    clearGuestSession();
    setUser(null);
    setResumeData(null);
    setAtsData(null);
    setRoadmap(null);
    setAppState('landing');
  };

  const handleGuestStart = async (pendingData?: { text: string; filename: string; detectedRole?: string; suggestedTargetRoles?: any[] }) => {
    const guest = getOrCreateGuestSession();
    setUser(guest as any);
    setUserProfile({ xpPoints: guest.xpPoints, streak: guest.streak });
    setAppState('dashboard');

    if (pendingData && pendingData.text) {
      await handleUploadSuccess(
        {
          text: pendingData.text,
          filename: pendingData.filename || 'Scanned_Resume.pdf',
          userId: guest.uid,
          detectedRole: pendingData.detectedRole,
          suggestedTargetRoles: pendingData.suggestedTargetRoles
        },
        guest
      );
    } else {
      setActiveTab('upload');
    }
  };

  const handleUploadSuccess = async (data: { 
    text: string; 
    filename: string; 
    userId: string; 
    detectedRole?: string; 
    currentRole?: string;
    roleReasoning?: string;
    suggestedTargetRoles?: Array<{ role: string; matchPercent: number; reason: string }>;
    detectedIndustry?: string;
    candidateName?: string;
    parsedData?: any;
    extractionMethod?: string;
  }, overrideUser?: any) => {
    const activeUser = overrideUser || user || getActiveGuestSession();
    if (!activeUser || !activeUser.uid) {
      toast.error("Please sign in or use a free guest pass to analyze your resume.");
      setAppState('auth');
      setIsProcessing(false);
      return;
    }

    const isGuestUser = Boolean(activeUser.isGuest || activeUser.email === 'guest@careernav.ai');
    if (isGuestUser) {
      const eligibility = await checkGuestEligibility();
      if (!eligibility.allowed || eligibility.guest_free_scan_used) {
        toast.info("Your 1-time free Guest Analysis has already been used. Please Sign In or Create a Free Account!");
        setAppState('auth');
        setIsProcessing(false);
        return;
      }
    }

    const detectedTarget = (data.detectedRole || '').trim() || data.suggestedTargetRoles?.[0]?.role?.trim() || 'Software Engineer';

    const extractedSkills: string[] = Array.isArray(data.parsedData?.skills) ? data.parsedData.skills : [];
    const structuredData = data.parsedData || {
      skills: extractedSkills,
      experience: [{ role: data.currentRole || detectedTarget, company: "", years: 2, bullets: [] }],
      education: [],
      projects: [],
      keywords: extractedSkills.length > 0 ? extractedSkills : [detectedTarget]
    };

    setPendingResumeData(data);
    setPendingParsedData(structuredData);
    setPendingRoleAnalysis({
      detectedRole: detectedTarget,
      currentRole: data.currentRole,
      roleReasoning: data.roleReasoning,
      detectedIndustry: data.detectedIndustry,
      candidateName: data.candidateName,
      skills: extractedSkills,
      suggestedTargetRoles: data.suggestedTargetRoles || []
    });
    setTargetRole(detectedTarget);
    setTargetRegion("Global");

    toast.success(`Gemini AI Assigned Target Role: ${detectedTarget}`);

    // Seamlessly transition to Target Role confirmation board
    setIsProcessing(false);
    setIsOnboardingPromptingTarget(true);
  };

  const executeTargetMapping = async (
    rData: { text: string; filename: string; userId: string },
    pData: any,
    selectedRole: string,
    selectedRegion: string
  ) => {
    const activeUser = user || getActiveGuestSession();
    const userId = rData.userId || activeUser?.uid || '';
    if (!userId || !activeUser) {
      toast.error("Please sign in or create an account to start career analysis.");
      setAppState('auth');
      setIsProcessing(false);
      return;
    }
    const isGuestUser = Boolean(activeUser.isGuest || activeUser.email === 'guest@careernav.ai' || userId.startsWith('guest_'));
    if (isGuestUser) {
      const eligibility = await checkGuestEligibility();
      if (!eligibility.allowed || eligibility.guest_free_scan_used) {
        toast.info("Your 1-time free Guest Analysis has already been used on this device. Please Sign In to continue!");
        setIsOnboardingPromptingTarget(false);
        setAppState('auth');
        setIsProcessing(false);
        return;
      }
    }
    setIsProcessing(true);
    const id = toast.loading(`Mapping your career profile & scanning global listings for ${selectedRole}...`);
    try {
      // Perform the comprehensive Stage 1-5 analysis in a single backend orchestration (reusing parsedData from Step 1)
      const result = await geminiService.analyzeCareer(
        rData.text,
        rData.filename,
        selectedRole,
        selectedRegion,
        selectedModel,
        pData
      );

      const { resume, ats, roadmap, market, analysis_id } = result;
      
      const resumeId = resume.id || resume._id;
      const normalizedResume = { ...resume, id: resumeId, _id: resumeId };
      const normalizedRoadmap = roadmap ? { ...roadmap, targetRole: selectedRole } : roadmap;
      setResumeData(normalizedResume);
      setActiveResumeId(resumeId);
      setAtsData(ats);
      setTemporaryRoadmap(null);
      setRoadmap(normalizedRoadmap);
      setMarketAnalysis(market);

      if (userId) {
        localStorage.setItem(`careernav_active_resume_id_${userId}`, resumeId);
      }

      setTargetRole(selectedRole);
      setTargetRegion(selectedRegion);

      // Award 250 XP on completion of a new upload/analysis!
      const finalXP = (userProfile?.xpPoints || 1250) + 250;
      setUserProfile({
        ...userProfile,
        xpPoints: finalXP
      });

      if (isGuestUser) {
        markLocalGuestScanUsed();
        updateGuestSessionCompleted(true);
        saveGuestAnalysisState({
          resumeData: normalizedResume,
          atsData: ats,
          roadmap: normalizedRoadmap,
          marketAnalysis: market,
          targetRole: selectedRole,
          targetRegion: selectedRegion
        });
      } else {
        // Save XP inside MongoDB User Document
        await mongoApi.saveXP(userId, finalXP, userProfile?.streak || 7);
      }

      toast.success(
        isGuestUser
          ? "1-Time Free Guest Analysis Complete! Sign in before closing browser to save permanently."
          : "AI Profile Mapping Complete! +250 XP Awarded!",
        { id }
      );
      
      setIsOnboardingPromptingTarget(false);
      setPendingResumeData(null);
      setPendingParsedData(null);
      setPendingRoleAnalysis(null);

      setAppState('dashboard');
      setActiveTab('dashboard'); 
    } catch (err: any) {
      console.error(err);
      if (err?.requiresAuth || err?.guestUsed) {
        markLocalGuestScanUsed();
        setIsOnboardingPromptingTarget(false);
        toast.info(err.message || "Your 1 free Guest Analysis has already been used. Please Sign In!", { id });
        setAppState('auth');
      } else {
        toast.error(`Target career mapping failed: ${err.message || 'Unknown error'}`, { id });
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const handleTargetConfirm = async (selectedRole: string, selectedRegion: string) => {
    if (!pendingResumeData || !pendingParsedData) {
      toast.error("Initialization failed. Please drop your resume file again.");
      setIsOnboardingPromptingTarget(false);
      return;
    }
    await executeTargetMapping(pendingResumeData, pendingParsedData, selectedRole, selectedRegion);
  };

  const handleSelectResume = async (resumeId: string, item: any) => {
    try {
      setResumeData(item);
      setActiveResumeId(resumeId);
      const matchedRole = item.targetRole || item.preferences?.targetRole || item.parsedData?.experience?.[0]?.role;
      if (matchedRole) {
        setTargetRole(matchedRole);
      }
      if (user?.uid) {
        localStorage.setItem(`careernav_active_resume_id_${user.uid}`, resumeId);
      }
      
      // 1. Load ATS Result
      if (item.ats) {
        setAtsData(item.ats);
      } else {
        // Load matching ATS for this historic resume from MongoDB API
        const atsDataSnap = await mongoApi.getAtsResult(user?.uid || '', resumeId);
        if (atsDataSnap) {
          setAtsData(atsDataSnap);
        } else {
          try {
            const roleForAudit = matchedRole || targetRole || 'Software Engineer';
            const ats = await geminiService.getATSScore(item.text, roleForAudit, user?.uid);
            setAtsData(ats);
            await mongoApi.saveAtsResult(user?.uid || '', resumeId, ats);
          } catch (atsErr: any) {
            console.error("Historical ATS score calculation failed:", atsErr);
            setAtsData(null);
            toast.error(atsErr?.message || "ATS audit temporarily unavailable. Please try again.");
          }
        }
      }

      // 2. Load Roadmap
      setTemporaryRoadmap(null);
      if (item.roadmap) {
        setRoadmap(item.roadmap);
        if (item.roadmap.marketAnalysis) {
          setMarketAnalysis(item.roadmap.marketAnalysis);
        } else {
          setMarketAnalysis(null);
        }
        if (item.roadmap.title) {
          setTargetRole(item.roadmap.title.replace("Learning Roadmap for ", ""));
        } else {
          setTargetRole(item.parsedData?.experience?.[0]?.role || userProfile?.preferences?.targetRole || 'Software Engineer');
        }
      } else {
        // Check for corresponding roadmap via MongoDB API
        const roadmapDataSnap = await mongoApi.getRoadmap(user?.uid || '', resumeId);
        if (roadmapDataSnap) {
          setRoadmap(roadmapDataSnap);
          if (roadmapDataSnap.marketAnalysis) {
            setMarketAnalysis(roadmapDataSnap.marketAnalysis);
          } else {
            setMarketAnalysis(null);
          }
          if (roadmapDataSnap.title) {
            setTargetRole(roadmapDataSnap.title.replace("Learning Roadmap for ", ""));
          } else {
            setTargetRole(item.parsedData?.experience?.[0]?.role || userProfile?.preferences?.targetRole || 'Software Engineer');
          }
        } else {
          setRoadmap(null);
          setMarketAnalysis(null);
          setTargetRole(item.parsedData?.experience?.[0]?.role || userProfile?.preferences?.targetRole || 'Software Engineer');
        }
      }

      setTargetRegion(userProfile?.preferences?.targetLocation || 'Global');

      setActiveTab('dashboard');
      toast.success(`Restored state from parsed asset: ${item.filename}`);
    } catch (err: any) {
      console.error(err);
      toast.error("Failed to swap historical context.");
    }
  };

  const handleDeleteResume = async (deletedId: string) => {
    if (activeResumeId === deletedId) {
      if (user?.uid) {
        localStorage.removeItem(`careernav_active_resume_id_${user.uid}`);
      }
      try {
        const remaining = await mongoApi.getResumes(user?.uid || '');
        const valid = (remaining || []).filter((r: any) => (r.id || r._id) !== deletedId);
        if (valid.length > 0) {
          const nextResume = valid[0];
          const nextId = nextResume.id || nextResume._id;
          handleSelectResume(nextId, nextResume);
        } else {
          setResumeData(null);
          setActiveResumeId('');
          setAtsData(null);
          setRoadmap(null);
          setMarketAnalysis(null);
        }
      } catch (err) {
        console.error("Error refreshing active state after delete:", err);
      }
    }
  };

  const handleClearAllHistory = () => {
    if (user?.uid) {
      localStorage.removeItem(`careernav_active_resume_id_${user.uid}`);
    }
    setResumeData(null);
    setActiveResumeId('');
    setAtsData(null);
    setRoadmap(null);
    setMarketAnalysis(null);
  };

  const handleApplyReward = async (amount: number) => {
    if (!user) return;
    try {
      const finalXP = (userProfile?.xpPoints || 1250) + amount;
      const updatedProfile = {
        ...userProfile,
        xpPoints: finalXP
      };
      setUserProfile(updatedProfile);
      await mongoApi.saveXP(user.uid, finalXP, userProfile?.streak || 7);
    } catch (err) {
      console.error(err);
    }
  };

  const handleGenerateRoadmap = async (targetRole: string) => {
    setIsProcessing(true);
    const id = toast.loading(`Generating custom Flight Path for ${targetRole}...`);
    try {
      const currentSkills = resumeData?.parsedData?.skills || [];
      const currentRole = resumeData?.parsedData?.experience?.[0]?.role || "Software Engineer";
      const yoe = resumeData?.parsedData?.experience?.[0]?.years || 3;
      
      const parsedResumeContext = resumeData?.parsedData || {
        skills: currentSkills,
        experience: [{ role: currentRole, company: "Tech Company", years: yoe, bullets: [] }],
        education: [],
        projects: [],
        keywords: []
      };

      const generated = await geminiService.generateRoadmap(
        parsedResumeContext,
        currentRole,
        targetRole,
        yoe,
        user?.uid
      );

      setRoadmap(generated);
      setTargetRole(targetRole);

      if (user && activeResumeId) {
        await mongoApi.saveRoadmap(user.uid, activeResumeId, generated);
        try {
          const prefData = await mongoApi.getPreferences(user.uid);
          await mongoApi.savePreferences(user.uid, {
            ...prefData,
            targetRole: targetRole
          });
        } catch (prefErr) {
          console.error("Failed to update preferences targetRole:", prefErr);
        }
      }

      toast.success(`Welcome to your customized flight path to ${targetRole}!`, { id });
      setActiveTab('skillgap');
    } catch (err: any) {
      console.error(err);
      toast.error(`Roadmap generation failed: ${err.message || 'Unknown error'}`, { id });
    } finally {
      setIsProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <motion.div 
          animate={{ scale: [1, 1.2, 1], rotate: [0, 180, 360] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#2563EB] flex items-center justify-center shadow-lg"
        >
          <Sparkles className="text-white w-6 h-6" />
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground selection:bg-primary/20 selection:text-primary">
      <Toaster position="bottom-right" expand={true} richColors />

      {/* Target Spec Board Overlay */}
      <AnimatePresence>
        {isOnboardingPromptingTarget && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[200] flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 15 }}
              className="w-full max-w-xl bg-white dark:bg-zinc-950 rounded-3xl sm:rounded-[2.5rem] border border-gray-100 dark:border-zinc-800 p-5 sm:p-8 shadow-2xl space-y-5 sm:space-y-6 max-h-[92vh] overflow-y-auto my-auto"
            >
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/45 flex items-center justify-center text-[#2563EB] shrink-0">
                  <Target className="w-5 h-5 sm:w-6 sm:h-6 text-[#2563EB]" />
                </div>
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground block font-mono">STEP 2: TARGET SELECTION</span>
                  <h3 className="text-lg sm:text-2xl font-black tracking-tight text-foreground">Specify Your Target Role</h3>
                </div>
              </div>

              <p className="text-xs text-muted-foreground italic leading-relaxed">
                Enter your desired career landing role. Based on your target selection, Career Nav AI will evaluate your profile and compile your custom 6-month learning journey.
              </p>

              {/* Gemini AI Verification Indicator & Evidence */}
              <div className="p-3.5 sm:p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 space-y-2.5">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div className="text-left min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="text-[10px] font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400 font-mono">
                        All 4 Resume Indexes Verified by Gemini AI
                      </span>
                      {pendingRoleAnalysis?.detectedIndustry && (
                        <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                          {pendingRoleAnalysis.detectedIndustry}
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-bold text-foreground mt-0.5">
                      AI Assigned Target Role: <span className="text-primary font-black">{pendingRoleAnalysis?.detectedRole || targetRole}</span>
                    </div>
                    {pendingRoleAnalysis?.roleReasoning && (
                      <p className="text-[11px] text-muted-foreground mt-1 leading-relaxed">
                        {pendingRoleAnalysis.roleReasoning}
                      </p>
                    )}
                  </div>
                </div>
                {pendingRoleAnalysis?.skills && pendingRoleAnalysis.skills.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1 border-t border-emerald-500/15">
                    <span className="text-[9px] font-black uppercase tracking-wider text-muted-foreground self-center mr-1 font-mono">
                      Extracted Skills:
                    </span>
                    {pendingRoleAnalysis.skills.slice(0, 6).map((skill, idx) => (
                      <span key={idx} className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-background/70 border border-border/60 text-foreground">
                        {skill}
                      </span>
                    ))}
                    {pendingRoleAnalysis.skills.length > 6 && (
                      <span className="text-[10px] font-bold text-muted-foreground self-center">
                        +{pendingRoleAnalysis.skills.length - 6} more
                      </span>
                    )}
                  </div>
                )}
              </div>

              <form onSubmit={(e) => {
                e.preventDefault();
                const fData = new FormData(e.currentTarget);
                const role = fData.get('targetRole') as string;
                const region = fData.get('targetRegion') as string;
                handleTargetConfirm(role, region);
              }} className="space-y-4 sm:space-y-5">
                
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-foreground uppercase tracking-widest block font-mono">
                    Desired Target Job Role (Auto-Detected — Edit Anytime)
                  </label>
                  <div className="relative">
                    <Briefcase className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input 
                      name="targetRole"
                      type="text"
                      value={targetRole}
                      onChange={(e) => setTargetRole(e.target.value)}
                      placeholder="e.g. Data Analyst, Agentic AI Developer, Digital Marketer..."
                      className="w-full bg-muted/45 border border-border rounded-xl h-11 sm:h-12 pl-11 pr-4 text-xs font-bold focus:outline-none focus:border-[#2563EB] transition-all text-foreground"
                      required
                      autoFocus
                    />
                  </div>
                </div>

                {/* 4 AI-Recommended Target Roles & Transferable Pathways */}
                <div className="space-y-2">
                  <span className="text-[9px] font-black text-muted-foreground uppercase tracking-widest block font-mono">
                    {pendingRoleAnalysis?.suggestedTargetRoles && pendingRoleAnalysis.suggestedTargetRoles.length > 0
                      ? "Transferable Pathways & Best-Fit Roles (1-Click Select):"
                      : "Quick Role Suggestions:"}
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {(pendingRoleAnalysis?.suggestedTargetRoles && pendingRoleAnalysis.suggestedTargetRoles.length > 0
                      ? pendingRoleAnalysis.suggestedTargetRoles.slice(0, 4)
                      : [
                          { role: targetRole || "Full Stack Developer", matchPercent: 92, reason: "Direct core stack match" },
                          { role: "Frontend Developer", matchPercent: 80, reason: "UI architecture alignment" },
                          { role: "Backend Developer", matchPercent: 78, reason: "API & data pipeline overlap" },
                          { role: "Software Engineer", matchPercent: 75, reason: "Broad engineering track" }
                        ]
                    ).map((item, idx) => {
                      const isSelected = targetRole.trim().toLowerCase() === item.role.trim().toLowerCase();
                      return (
                        <button
                          key={`${item.role}-${idx}`}
                          type="button"
                          onClick={() => setTargetRole(item.role)}
                          className={cn(
                            "p-2.5 rounded-xl border transition-all text-left cursor-pointer flex flex-col gap-1",
                            isSelected
                              ? "bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-500/20"
                              : "bg-blue-50/40 hover:bg-blue-50 dark:bg-zinc-900 dark:hover:bg-zinc-850 text-foreground border-blue-500/15"
                          )}
                        >
                          <div className="flex items-center justify-between gap-2 w-full">
                            <span className={cn(
                              "text-[11px] font-black leading-tight truncate",
                              isSelected ? "text-white" : "text-blue-700 dark:text-blue-300"
                            )}>
                              {item.role}
                            </span>
                            {item.matchPercent ? (
                              <span className={cn(
                                "text-[9px] font-mono font-black px-1.5 py-0.5 rounded shrink-0",
                                isSelected ? "bg-white/20 text-white" : "bg-blue-500/10 text-blue-700 dark:text-blue-300"
                              )}>
                                {item.matchPercent}%
                              </span>
                            ) : null}
                          </div>
                          {item.reason && (
                            <span className={cn(
                              "text-[10px] leading-snug line-clamp-2",
                              isSelected ? "text-blue-100" : "text-muted-foreground"
                            )}>
                              {item.reason}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black text-foreground uppercase tracking-widest block font-mono">
                    Target Market Region
                  </label>
                  <input type="hidden" name="targetRegion" value={targetRegion} />
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {["Global", "India", "USA", "Remote"].map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setTargetRegion(r)}
                        className={cn(
                          "py-2.5 rounded-xl border text-[11px] font-extrabold transition-all hover:scale-[1.01] cursor-pointer text-center",
                          targetRegion === r 
                            ? "bg-blue-600 text-white border-blue-600 shadow-lg shadow-blue-500/25" 
                            : "bg-muted/40 border-border/40 hover:bg-muted/65 text-foreground"
                        )}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col-reverse sm:flex-row gap-2.5 sm:gap-3 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setIsOnboardingPromptingTarget(false);
                      setPendingResumeData(null);
                      setPendingParsedData(null);
                      setPendingRoleAnalysis(null);
                    }}
                    className="w-full sm:w-1/3 rounded-xl h-11 sm:h-12 text-xs font-bold uppercase tracking-wider cursor-pointer border-gray-200 dark:border-zinc-800"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    className="w-full sm:flex-1 rounded-xl h-11 sm:h-12 text-xs font-black uppercase tracking-wider bg-blue-600 hover:bg-blue-700 text-white gap-2 shadow-lg shadow-blue-500/20 cursor-pointer justify-center px-4"
                  >
                    <Zap className="w-4 h-4 text-amber-300 fill-amber-300 animate-pulse shrink-0" />
                    <span className="truncate">Analyze & Generate Roadmap</span>
                  </Button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      
      {/* 1. Global Processing Overlay - Highest Priority */}
      {isProcessing && appState !== 'auth' && (
        <Suspense fallback={<TabLoader />}>
          <ProcessingView key="processing" />
        </Suspense>
      )}

      {/* 2. Main App Content - Mutually exclusive with Processing Overlay */}
      <Suspense fallback={<TabLoader />}>
      <AnimatePresence mode="wait">
        {!(isProcessing && appState !== 'auth') && appState === 'landing' && (
          <motion.div 
            key="landing" 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }}
          >
            <LandingPage 
              onStart={() => {
                if (user && !user.isGuest) {
                  setAppState('dashboard');
                } else {
                  openAuthView(user?.isGuest ? 'register' : 'login');
                }
              }} 
              onGuestStart={handleGuestStart}
              user={user}
              onGoToDashboard={() => setAppState('dashboard')}
              onUploadSuccess={handleUploadSuccess}
            />
          </motion.div>
        )}

        {!(isProcessing && appState !== 'auth') && appState === 'auth' && (
          <motion.div 
            key="auth" 
            initial={{ x: 100, opacity: 0 }} 
            animate={{ x: 0, opacity: 1 }} 
            exit={{ x: -100, opacity: 0 }}
            className="w-full"
          >
            <LoginView 
              onLogin={login} 
              onRegister={register}
              onBack={() => setAppState('landing')} 
              onResetPassword={handleResetPassword}
              guestUid={user?.uid || getActiveGuestSession()?.uid}
              initialMode={authInitialMode}
              isSavingGuest={Boolean((user?.isGuest || getActiveGuestSession()) && (resumeData?.text || loadGuestAnalysisState()?.resumeData?.text))}
              guestFilename={resumeData?.filename || loadGuestAnalysisState()?.resumeData?.filename}
              onAuthSuccess={async (authUser) => {
                localStorage.removeItem('careernav_guest_user');
                mongoApi.setCachedUser(authUser);
                const migratedResumeId = await migrateGuestAnalysisToRealUser(authUser);
                setUser(authUser);
                clearGuestSession();
                await checkUserResume(authUser.uid, authUser, migratedResumeId);
                if (migratedResumeId) {
                  toast.success("Account saved! Your resume & roadmap are now permanently stored in MongoDB.");
                }
              }}
            />
          </motion.div>
        )}

        {!(isProcessing && appState !== 'auth') && appState === 'onboarding' && (
          <motion.div 
            key="onboarding" 
            initial={{ opacity: 0, scale: 0.95 }} 
            animate={{ opacity: 1, scale: 1 }} 
            exit={{ opacity: 0, scale: 1.05 }} 
            className="min-h-screen flex flex-col p-6 items-center justify-center bg-gradient-to-br from-background to-muted/50"
          >
            <div className="max-w-3xl w-full text-center space-y-8">
              <div className="space-y-4">
                <h2 className="text-3xl md:text-5xl font-black tracking-tight">Ready for <span className="text-primary italic">Lift Off?</span></h2>
                <p className="text-muted-foreground text-base md:text-lg">
                  Analyze your resume with real market intelligence.
                </p>
              </div>
              <div className="glass p-1 rounded-[2.5rem] shadow-2xl bg-white/50 dark:bg-black/20 border border-white/20">
                <ResumeUpload onSuccess={handleUploadSuccess} userId={user?.uid || ''} />
              </div>
              <div className="flex justify-center gap-4">
                <Button variant="ghost" onClick={logout} className="text-muted-foreground hover:text-red-500 transition-colors">
                  <LogOut className="w-4 h-4 mr-2" /> Sign out
                </Button>
                <Button variant="outline" onClick={() => setAppState('dashboard')} className="text-muted-foreground hover:text-primary transition-colors border-gray-200 dark:border-zinc-800 rounded-xl">
                  Explore Dashboard First
                </Button>
              </div>
            </div>
          </motion.div>
        )}

        {!(isProcessing && appState !== 'auth') && appState === 'dashboard' && (
          <motion.div 
            key="dashboard" 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            className="min-h-screen bg-background flex flex-col"
          >
            <Header 
              activeTab={activeTab} 
              onTabChange={(tab) => {
                if (tab === 'logout') {
                  logout();
                } else if (tab === 'register_account') {
                  openAuthView('register');
                } else if (tab === 'support') {
                  setIsSupportDeskOpen(true);
                } else {
                  setActiveTab(tab);
                }
              }} 
              onLogout={logout} 
              user={user}
            />
            <main className="flex-1 min-h-[calc(100vh-110px)] bg-neutral-50/50 dark:bg-zinc-950/40 pt-[114px] sm:pt-[122px] lg:pt-[128px] flex flex-col overflow-x-hidden">
              {user?.isGuest && (
                <div className="bg-gradient-to-r from-amber-500/15 via-blue-500/10 to-purple-500/15 border-b border-amber-500/30 px-4 py-2.5">
                  <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2 font-semibold text-foreground">
                      <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
                      <span>
                        <strong>Guest Mode Active (1-Time Free Trial):</strong> Temporary browser session only (not saved in MongoDB). Save your account before closing to store permanently!
                      </span>
                    </div>
                    <Button
                      size="sm"
                      onClick={() => openAuthView('register')}
                      className="h-7 px-3 rounded-lg bg-primary text-white font-bold text-[11px] shrink-0 cursor-pointer"
                    >
                      Save Account / Sign In
                    </Button>
                  </div>
                </div>
              )}
              <div className="flex-1 p-3 sm:p-5 md:p-8 w-full max-w-7xl mx-auto overflow-x-hidden">
                <Suspense fallback={<TabLoader />}>
                <AnimatePresence mode="wait">
                  {activeTab === 'dashboard' && (
                    <motion.div key="main_dashboard" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                      <Dashboard 
                        user={{
                          uid: user?.uid || '',
                          name: getUserCleanName(user || userProfile) || 'User',
                          xpPoints: userProfile?.xpPoints ?? 1500,
                          streak: userProfile?.streak ?? 9
                        }} 
                        resume={resumeData} 
                        atsData={atsData} 
                        targetRole={targetRole}
                        onNavigate={(tab) => setActiveTab(tab)} 
                        onGenerateRoadmap={handleGenerateRoadmap}
                        onGenerateTemporaryRoadmap={handleGenerateTemporaryRoadmap}
                        onUploadComplete={handleUploadSuccess}
                      />
                    </motion.div>
                  )}
                  {activeTab === 'mentorship' && (
                    <motion.div key="mentorship" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                      <MentorshipTab user={user} onRequireAuth={() => openAuthView('register')} />
                    </motion.div>
                  )}
                  {activeTab === 'ats' && (
                    <motion.div key="ats" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                      <ATSScoreTab 
                        resumeData={resumeData} 
                        atsData={atsData} 
                        roadmap={temporaryRoadmap || roadmap}
                        user={user}
                        onNavigate={(tab) => setActiveTab(tab)}
                        onUpdateAts={(newAts, newRole) => {
                          setAtsData(newAts);
                          const nextRole = newRole || targetRole;
                          if (user?.isGuest || user?.uid?.startsWith('guest_')) {
                            const updatedResume = resumeData ? { ...resumeData, targetRole: nextRole, ats: newAts } : resumeData;
                            const updatedRoadmap = roadmap ? { ...roadmap, targetRole: nextRole, title: `30-60-90 Day Career Roadmap for ${nextRole}` } : roadmap;
                            if (newRole) {
                              setTargetRole(newRole);
                              setTemporaryRoadmap(null);
                              setResumeData(updatedResume);
                              setRoadmap(updatedRoadmap);
                            }
                            saveGuestAnalysisState({
                              resumeData: updatedResume,
                              atsData: newAts,
                              roadmap: updatedRoadmap,
                              marketAnalysis,
                              targetRole: nextRole,
                              targetRegion
                            });
                            return;
                          }
                          if (newRole) {
                            const prevRole = targetRole;
                            setTargetRole(newRole);
                            setTemporaryRoadmap(null);
                            setResumeData((prev: any) => prev ? { ...prev, targetRole: newRole, ats: newAts } : prev);
                            setRoadmap((prev: any) => prev ? { ...prev, targetRole: newRole, title: `30-60-90 Day Career Roadmap for ${newRole}` } : prev);
                            if (newRole.toLowerCase().trim() !== (prevRole || '').toLowerCase().trim() && user?.uid && !user?.isGuest && !user.uid.startsWith('guest_') && resumeData?.parsedData) {
                              const currentRole = resumeData?.parsedData?.experience?.[0]?.role || newRole;
                              const yoe = resumeData?.parsedData?.experience?.[0]?.years || 2;
                              geminiService.generateRoadmap(resumeData.parsedData, currentRole, newRole, yoe, user.uid)
                                .then(async (freshRoadmap) => {
                                  if (freshRoadmap) {
                                    const enriched = { ...freshRoadmap, targetRole: newRole };
                                    setRoadmap(enriched);
                                    if (activeResumeId) {
                                      await mongoApi.saveRoadmap(user.uid, activeResumeId, enriched).catch(() => {});
                                    }
                                  }
                                })
                                .catch(() => {});
                            }
                          }
                        }}
                      />
                    </motion.div>
                  )}
                  {activeTab === 'salary' && (
                    <motion.div key="salary" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                      <SalaryInsightsTab 
                        resumeData={resumeData}
                        targetRole={targetRole}
                        onNavigate={(tab) => setActiveTab(tab)}
                        onGenerateTemporaryRoadmap={handleGenerateTemporaryRoadmap}
                      />
                    </motion.div>
                  )}
                   {activeTab === 'roadmap' && (
                    <motion.div key="roadmap" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                      <CareerRoadmapTab 
                        roadmap={temporaryRoadmap || roadmap}
                        targetRole={temporaryRoadmap?.targetRole || targetRole}
                        resumeData={resumeData}
                        isTemporary={!!temporaryRoadmap}
                        onClearTemporary={() => setTemporaryRoadmap(null)}
                        onNavigate={(tab) => setActiveTab(tab)} 
                      />
                    </motion.div>
                  )}
                  {activeTab === 'skillgap' && (
                    <motion.div key="skillgap" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                      <SkillGapTab 
                        roadmap={roadmap} 
                        onNavigate={(tab) => setActiveTab(tab)} 
                      />
                    </motion.div>
                  )}
                  {activeTab === 'resources' && (
                    <motion.div key="resources" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                      <LearningResourcesTab 
                        roadmap={roadmap} 
                        onNavigate={(tab) => setActiveTab(tab)} 
                      />
                    </motion.div>
                  )}
                  {activeTab === 'upload' && (
                    <motion.div key="upload" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                      <UploadResumeTab 
                        userId={user?.uid || ''} 
                        onSuccess={handleUploadSuccess} 
                        onNavigate={(tab) => setActiveTab(tab)}
                        onRequireAuth={() => openAuthView('register')}
                        isAdmin={Boolean(
                          user?.email && user.email.toLowerCase().trim() === "kamaljit444501@gmail.com"
                        )}
                      />
                    </motion.div>
                  )}
                  {activeTab === 'history' && (
                    <motion.div key="history" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                      <HistoryTab 
                        userId={user?.uid || ''} 
                        onSelectResume={handleSelectResume} 
                        activeResumeId={activeResumeId || undefined} 
                        onDeleteResume={handleDeleteResume}
                        onClearAllHistory={handleClearAllHistory}
                        onNavigate={(tab) => setActiveTab(tab)}
                        onRequireAuth={() => openAuthView('register')}
                        isAdmin={Boolean(
                          user?.email && user.email.toLowerCase().trim() === "kamaljit444501@gmail.com"
                        )}
                      />
                    </motion.div>
                  )}
                  {activeTab === 'interview' && (
                    <motion.div key="interview" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                      <InterviewPrepTab 
                        resumeData={resumeData} 
                        targetRole={targetRole} 
                        user={user}
                        onNavigate={(tab) => setActiveTab(tab)}
                        onRequireAuth={() => openAuthView('register')}
                      />
                    </motion.div>
                  )}
                  {activeTab === 'profile' && (
                    <motion.div key="profile" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                      <ProfileTab user={user} resumeData={resumeData} onUserUpdate={setUser} onNavigate={(tab) => setActiveTab(tab)} onRequireAuth={() => openAuthView('register')} />
                    </motion.div>
                  )}
                  {activeTab === 'settings' && (
                    <motion.div key="settings" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                      <SettingsTab 
                        userId={user?.uid || ''}
                        selectedModel={selectedModel}
                        onNavigate={(tab) => setActiveTab(tab)}
                        onRequireAuth={() => openAuthView('register')}
                        onModelChange={async (newModel) => {
                          setSelectedModel(newModel);
                          localStorage.setItem('careernav_ai_model', newModel);
                          if (user?.uid && !user?.isGuest && !user.uid.startsWith('guest_')) {
                            try {
                              const prefData = await mongoApi.getPreferences(user.uid);
                              await mongoApi.savePreferences(user.uid, {
                                ...prefData,
                                aiModel: newModel
                              });
                            } catch (err) {
                              console.error("Failed to save model preference to DB:", err);
                            }
                          }
                        }}
                      />
                    </motion.div>
                  )}
                  {activeTab === 'admin' && (
                    <motion.div key="admin" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                      <AdminUsersTab />
                    </motion.div>
                  )}
                </AnimatePresence>
                </Suspense>
              </div>
            </main>

            {/* Professional Footer */}
            <footer className="w-full border-t border-zinc-200 dark:border-zinc-800/80 bg-zinc-50/50 dark:bg-zinc-950/20 py-8 px-6 mt-auto">
              <div className="max-w-7xl mx-auto space-y-8">
                {/* System Configuration Display */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pb-8 border-b border-zinc-200/50 dark:border-zinc-800/30">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      <span className="text-[10px] font-black uppercase tracking-widest text-foreground">Verified Access</span>
                    </div>
                    <p className="text-[9px] text-muted-foreground leading-tight">Secure OTP-based email verification.</p>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      <span className="text-[10px] font-black uppercase tracking-widest text-foreground">Email Integrity</span>
                    </div>
                    <p className="text-[9px] text-muted-foreground leading-tight">Strict email uniqueness enforced across database.</p>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      <span className="text-[10px] font-black uppercase tracking-widest text-foreground">Cloud Resilience</span>
                    </div>
                    <p className="text-[9px] text-muted-foreground leading-tight">Encrypted high-availability data storage.</p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-zinc-500 dark:text-zinc-400 text-xs font-medium">
                  <div>
                    Career Navigation building by <strong className="text-foreground">Kamaljit</strong> from BCA, Lovely Professional University, 2026
                  </div>
                  <div className="flex items-center gap-6">
                    <a 
                      href="https://www.linkedin.com/in/kamal-jit-a6a081396/" 
                      target="_blank" 
                      rel="noreferrer" 
                      className="hover:text-[#0A66C2] transition-colors flex items-center gap-1.5 cursor-pointer font-bold"
                    >
                      <Linkedin className="w-3.5 h-3.5 text-[#0A66C2]" />
                      <span>LinkedIn</span>
                    </a>
                    <a 
                      href="https://github.com/raj40870-pixel" 
                      target="_blank" 
                      rel="noreferrer" 
                      className="hover:text-primary transition-colors flex items-center gap-1.5 cursor-pointer font-bold"
                    >
                      <Github className="w-3.5 h-3.5" />
                      <span>GitHub</span>
                    </a>
                    <button onClick={() => setInfoModalType('privacy')} className="hover:text-primary transition-colors cursor-pointer">Privacy Policy</button>
                    <button onClick={() => setInfoModalType('terms')} className="hover:text-primary transition-colors cursor-pointer">Terms of Service</button>
                    <button onClick={() => setInfoModalType('about')} className="hover:text-primary transition-colors cursor-pointer">About</button>
                    <button 
                      onClick={() => setIsSupportDeskOpen(true)} 
                      className="text-red-600 dark:text-red-400 font-bold hover:underline transition-colors flex items-center gap-1.5 cursor-pointer bg-red-500/10 hover:bg-red-500/20 px-2.5 py-1 rounded-xl border border-red-500/25 shadow-xs"
                      title="Report an issue or bug to founder"
                    >
                      <LifeBuoy className="w-3.5 h-3.5" />
                      <span>Help & Support Desk</span>
                    </button>
                  </div>
                </div>
              </div>
            </footer>
          </motion.div>
        )}

        {appState === 'public_view' && sharedRoadmap && (
          <motion.div 
            key="public_view" 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            className="min-h-screen bg-background flex flex-col"
          >
            <div className="w-full h-16 border-b border-border flex items-center justify-between px-6 bg-white dark:bg-zinc-950 sticky top-0 z-[100]">
               <div className="flex items-center gap-2">
                 <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                   <Target className="w-5 h-5 text-primary" />
                 </div>
                 <span className="font-black text-sm tracking-tight">Public Roadmap Share</span>
               </div>
               <Button variant="ghost" onClick={() => setAppState('landing')} className="text-xs font-bold gap-2">
                 Join CareerNav <Sparkles className="w-3.5 h-3.5" />
               </Button>
            </div>
            <main className="flex-1 bg-neutral-50/30 dark:bg-zinc-950/20">
               <div className="max-w-5xl mx-auto w-full px-6 py-12 md:py-20 space-y-16">
                 <div className="space-y-6 text-center max-w-2xl mx-auto">
                    <motion.div 
                      initial={{ scale: 0.9, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/5 border border-primary/10 text-primary text-[10px] font-black uppercase tracking-widest"
                    >
                      <Sparkles className="w-3 h-3" />
                      Shared Intelligence
                    </motion.div>
                    <h1 className="text-4xl md:text-5xl font-black tracking-tight leading-[1.1]">{sharedRoadmap.title || "Career Success Roadmap"}</h1>
                    <p className="text-muted-foreground text-sm font-medium leading-relaxed">
                      This career flight path was generated by CareerNav AI. It outlines the specific technical sprints, skill gaps, and learning resources required to land a target role.
                    </p>
                 </div>
                 
                 <div className="space-y-24">
                   <section id="roadmap_sprints">
                     <div className="flex items-center justify-between mb-8">
                       <h2 className="text-2xl font-black tracking-tight flex items-center gap-3">
                         <div className="w-2 h-8 bg-primary rounded-full shadow-lg shadow-primary/20" />
                         Execution Sprints
                       </h2>
                     </div>
                     <CareerRoadmapTab roadmap={sharedRoadmap} />
                   </section>

                   <section id="skill_gaps">
                     <h2 className="text-2xl font-black tracking-tight mb-8 flex items-center gap-3">
                       <div className="w-2 h-8 bg-amber-500 rounded-full shadow-lg shadow-amber-500/20" />
                       Skill Gap Analysis
                     </h2>
                     <SkillGapTab roadmap={sharedRoadmap} />
                   </section>

                   <section id="resources">
                     <h2 className="text-2xl font-black tracking-tight mb-8 flex items-center gap-3">
                       <div className="w-2 h-8 bg-blue-500 rounded-full shadow-lg shadow-blue-500/20" />
                       Recommended Resources
                     </h2>
                     <LearningResourcesTab roadmap={sharedRoadmap} />
                   </section>
                 </div>

                 <div className="pt-24 pb-12 text-center border-t border-border mt-32">
                   <div className="max-w-md mx-auto space-y-6">
                     <h3 className="text-2xl font-black tracking-tight">Want your own personalized roadmap?</h3>
                     <p className="text-muted-foreground text-sm font-medium">
                       Upload your resume today and get a custom AI-generated career strategy in seconds.
                     </p>
                     <Button onClick={() => setAppState('landing')} className="rounded-2xl px-10 h-14 text-sm font-black uppercase tracking-widest shadow-2xl shadow-primary/30 transition-all active:scale-95 bg-primary">
                       Build My Free Roadmap
                     </Button>
                   </div>
                 </div>
               </div>
            </main>
            <footer className="w-full border-t border-zinc-200 dark:border-zinc-800/80 bg-zinc-50/50 dark:bg-zinc-950/20 py-8 px-6 mt-auto">
              <div className="max-w-7xl mx-auto space-y-8">
                {/* System Configuration Display */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pb-8 border-b border-zinc-200/50 dark:border-zinc-800/30">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      <span className="text-[10px] font-black uppercase tracking-widest text-foreground">Verified Access</span>
                    </div>
                    <p className="text-[9px] text-muted-foreground leading-tight">Secure OTP-based email verification.</p>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      <span className="text-[10px] font-black uppercase tracking-widest text-foreground">Email Integrity</span>
                    </div>
                    <p className="text-[9px] text-muted-foreground leading-tight">Strict email uniqueness enforced across database.</p>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      <span className="text-[10px] font-black uppercase tracking-widest text-foreground">Cloud Resilience</span>
                    </div>
                    <p className="text-[9px] text-muted-foreground leading-tight">Encrypted high-availability data storage.</p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-zinc-500 dark:text-zinc-400 text-xs font-medium">
                  <div>Career Navigation building by <strong className="text-foreground">Kamaljit</strong> from BCA, Lovely Professional University, 2026</div>
                  <div className="flex items-center gap-6">
                    <a 
                      href="https://www.linkedin.com/in/kamal-jit-a6a081396/" 
                      target="_blank" 
                      rel="noreferrer" 
                      className="hover:text-[#0A66C2] transition-colors flex items-center gap-1.5 cursor-pointer font-bold"
                    >
                      <Linkedin className="w-3.5 h-3.5 text-[#0A66C2]" />
                      <span>LinkedIn</span>
                    </a>
                    <a 
                      href="https://github.com/raj40870-pixel" 
                      target="_blank" 
                      rel="noreferrer" 
                      className="hover:text-primary transition-colors flex items-center gap-1.5 cursor-pointer font-bold"
                    >
                      <Github className="w-3.5 h-3.5" />
                      <span>GitHub</span>
                    </a>
                    <button onClick={() => setInfoModalType('privacy')} className="hover:text-primary transition-colors cursor-pointer">Privacy Policy</button>
                    <button onClick={() => setInfoModalType('terms')} className="hover:text-primary transition-colors cursor-pointer">Terms of Service</button>
                    <button onClick={() => setInfoModalType('about')} className="hover:text-primary transition-colors cursor-pointer">About</button>
                    <button 
                      onClick={() => setIsSupportDeskOpen(true)} 
                      className="text-red-600 dark:text-red-400 font-bold hover:underline transition-colors flex items-center gap-1.5 cursor-pointer bg-red-500/10 hover:bg-red-500/20 px-2.5 py-1 rounded-xl border border-red-500/25 shadow-xs"
                      title="Report an issue or bug to founder"
                    >
                      <LifeBuoy className="w-3.5 h-3.5" />
                      <span>Help & Support Desk</span>
                    </button>
                  </div>
                </div>
              </div>
            </footer>
          </motion.div>
        )}
      </AnimatePresence>
      </Suspense>

      {/* Global Legal & Information Modal */}
      {infoModalType && (
        <Suspense fallback={null}>
          <LegalAndInfoModal type={infoModalType} onClose={() => setInfoModalType(null)} />
        </Suspense>
      )}

      {/* Help & Support Desk Modal */}
      {isSupportDeskOpen && (
        <Suspense fallback={null}>
          <SupportDeskModal 
            isOpen={isSupportDeskOpen} 
            onClose={() => setIsSupportDeskOpen(false)} 
            currentUser={user} 
          />
        </Suspense>
      )}
    </div>
  );
}
