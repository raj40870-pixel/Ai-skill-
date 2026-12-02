import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'motion/react';
import { 
  Check, 
  Code, 
  Target, 
  Calendar,
  Sparkles,
  Copy,
  CheckSquare,
  Square,
  Award,
  RotateCcw,
  Clock,
  Download,
  ExternalLink,
  Layers,
  CheckCircle2,
  Compass,
  BookOpen
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { generateRoadmapPdf } from '../lib/pdfGenerator';
import { OFFICIAL_ROLE_ROADMAPS, matchOfficialRoadmap, OfficialRoleRoadmap } from '../lib/officialRoadmaps';

interface CareerRoadmapTabProps {
  roadmap?: any;
  targetRole?: string;
  resumeData?: any;
  isTemporary?: boolean;
  onClearTemporary?: () => void;
  onNavigate?: (tab: string) => void;
}

function cleanRoleFromTitle(title?: string): string {
  if (!title) return '';
  return title
    .replace(/^30-60-90 Day Career Roadmap for\s*/i, '')
    .replace(/^Learning Roadmap for\s*/i, '')
    .replace(/^Target Opportunity Sprint Roadmap:\s*/i, '')
    .trim();
}

export function CareerRoadmapTab({ 
  roadmap, 
  targetRole,
  resumeData,
  isTemporary = false, 
  onClearTemporary,
  onNavigate 
}: CareerRoadmapTabProps) {
  const isTemp = Boolean(isTemporary || roadmap?.isTemporary);

  // Resolve the exact target role without ever overwriting it with generic labels
  const exactTargetRole = useMemo(() => {
    if (isTemp && roadmap?.targetRole) return roadmap.targetRole;
    if (roadmap?.targetRole && roadmap.targetRole !== 'Career Search') return roadmap.targetRole;
    if (targetRole && targetRole !== 'Career Search') return targetRole;
    const fromTitle = cleanRoleFromTitle(roadmap?.title);
    if (fromTitle) return fromTitle;
    if (resumeData?.targetRole && resumeData.targetRole !== 'Career Search') return resumeData.targetRole;
    return 'Full Stack Developer';
  }, [isTemp, roadmap, targetRole, resumeData]);

  // Match official real-world roadmap track for this exact target role
  const matchedOfficialTrack = useMemo(
    () => matchOfficialRoadmap(exactTargetRole),
    [exactTargetRole]
  );

  const hasBackendSprints = Array.isArray(roadmap?.sprints) && roadmap.sprints.length > 0;

  // View mode: 'official' (Real Industry Path) vs 'sprints' (Personalized 30-60-90 Day Action Plan)
  const [viewMode, setViewMode] = useState<'official' | 'sprints'>('official');
  const [browsedTrackId, setBrowsedTrackId] = useState<string>(matchedOfficialTrack.id);
  const [selectedTasks, setSelectedTasks] = useState<Record<string, boolean>>({});
  const [masteredTopics, setMasteredTopics] = useState<Record<string, boolean>>({});

  // Sync automatically whenever target role or uploaded roadmap changes
  useEffect(() => {
    setBrowsedTrackId(matchedOfficialTrack.id);
  }, [matchedOfficialTrack.id, exactTargetRole, roadmap]);

  useEffect(() => {
    if (roadmap?.sprints) {
      const initial: Record<string, boolean> = {};
      roadmap.sprints.forEach((sprint: any, sIdx: number) => {
        sprint.weeks?.forEach((week: any, wIdx: number) => {
          week.tasks?.forEach((_: any, tIdx: number) => {
            initial[`${sIdx}-${wIdx}-${tIdx}`] = true;
          });
        });
      });
      setSelectedTasks(initial);
    }
  }, [roadmap]);

  const activeOfficialTrack: OfficialRoleRoadmap =
    OFFICIAL_ROLE_ROADMAPS[browsedTrackId] || matchedOfficialTrack;

  const isViewingMatchedTrack = activeOfficialTrack.id === matchedOfficialTrack.id;

  // Gather candidate's verified skills from resume / skill gap report
  const candidateSkillsLower = useMemo(() => {
    const raw: string[] = [
      ...(Array.isArray(resumeData?.parsedData?.skills) ? resumeData.parsedData.skills : []),
      ...(Array.isArray(roadmap?.skill_gap_report?.matched_skills) ? roadmap.skill_gap_report.matched_skills : []),
      ...(Array.isArray(roadmap?.skill_gap_report?.verified_strengths)
        ? roadmap.skill_gap_report.verified_strengths.map((s: any) => (typeof s === 'string' ? s : s?.skill || ''))
        : [])
    ];
    return Array.from(new Set(raw.map(s => String(s).toLowerCase().trim()).filter(Boolean)));
  }, [resumeData, roadmap]);

  const isTopicInResume = (keywords: string[]): boolean => {
    if (candidateSkillsLower.length === 0) return false;
    return keywords.some(kw =>
      candidateSkillsLower.some(skill => skill.includes(kw.toLowerCase()) || kw.toLowerCase().includes(skill))
    );
  };

  const toggleTopicMastered = (topicName: string) => {
    setMasteredTopics(prev => ({
      ...prev,
      [topicName]: !prev[topicName]
    }));
  };

  const toggleSelect = (sIdx: number, wIdx: number, tIdx: number) => {
    const key = `${sIdx}-${wIdx}-${tIdx}`;
    setSelectedTasks(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const selectAll = (val: boolean) => {
    const updated: Record<string, boolean> = {};
    roadmap?.sprints?.forEach((sprint: any, sIdx: number) => {
      sprint.weeks?.forEach((week: any, wIdx: number) => {
        week.tasks?.forEach((_: any, tIdx: number) => {
          updated[`${sIdx}-${wIdx}-${tIdx}`] = val;
        });
      });
    });
    setSelectedTasks(updated);
    toast.success(val ? 'All tasks selected!' : 'Deselected all tasks.');
  };

  const copyChecklistToClipboard = () => {
    if (viewMode === 'official' || !hasBackendSprints) {
      let md = `# ${isViewingMatchedTrack ? exactTargetRole : activeOfficialTrack.roleLabel} — Official Learning Roadmap\n`;
      md += `Official Reference: ${activeOfficialTrack.officialRefUrl}\n\n`;
      md += `${activeOfficialTrack.overview}\n\n`;

      activeOfficialTrack.stages.forEach((stage) => {
        md += `## ${stage.phaseLabel}: ${stage.stageTitle}\n`;
        md += `Goal: ${stage.goal}\n\n`;
        stage.topics.forEach((topic) => {
          const verified = isTopicInResume(topic.keywords) || masteredTopics[topic.name];
          md += `- [${verified ? 'x' : ' '}] **${topic.name}** (${topic.priority}) — ${topic.description}\n`;
        });
        md += `\n`;
      });

      navigator.clipboard.writeText(md.trim())
        .then(() => toast.success('Official roadmap copied to clipboard!'))
        .catch(() => toast.error('Failed writing to clipboard.'));
      return;
    }

    let md = `# ${roadmap.title || `Career Roadmap for ${exactTargetRole}`}\n\n`;
    let hasSelection = false;

    roadmap.sprints?.forEach((sprint: any, sIdx: number) => {
      let sprintAdded = false;
      sprint.weeks?.forEach((week: any, wIdx: number) => {
        let weekAdded = false;
        week.tasks?.forEach((task: any, tIdx: number) => {
          const key = `${sIdx}-${wIdx}-${tIdx}`;
          if (selectedTasks[key] !== false) {
            hasSelection = true;
            if (!sprintAdded) {
              md += `## SPRINT ${sprint.sprint_number || sIdx + 1}: ${sprint.theme}\n\n`;
              sprintAdded = true;
            }
            if (!weekAdded) {
              md += `### Week ${week.week}: ${week.title}\n\n`;
              weekAdded = true;
            }
            md += `- [ ] **[${(task.type || 'TASK').toUpperCase()}]** ${task.title}\n`;
            if (task.platform) md += `  - Platform: ${task.platform}\n`;
            if (task.hours) md += `  - Duration: ${task.hours} hours\n`;
            if (task.tech && task.tech.length > 0) md += `  - Tech: ${task.tech.join(', ')}\n`;
            if (task.details) md += `  - Detail: ${task.details}\n`;
            md += `\n`;
          }
        });
      });
    });

    if (!hasSelection) {
      toast.error('Please select at least one step to copy!');
      return;
    }

    navigator.clipboard.writeText(md.trim())
      .then(() => toast.success('Roadmap checklist copied to clipboard!'))
      .catch(() => toast.error('Failed writing to clipboard.'));
  };

  // Build PDF-compatible roadmap payload whether viewing official blueprint or backend sprints
  const handleDownloadPdf = () => {
    toast.info('Generating Career Roadmap (PDF)...');
    const sprintsForPdf = hasBackendSprints
      ? roadmap.sprints
      : activeOfficialTrack.stages.map((st) => ({
          sprint_number: st.stageNumber,
          phase: st.phaseLabel,
          theme: st.stageTitle,
          milestone_goal: st.goal,
          practical_project: `Complete hands-on production project covering ${st.topics.map(t => t.name).join(', ')}`,
          weeks: [
            {
              week: st.stageNumber,
              title: st.stageTitle,
              tasks: st.topics.map(t => ({
                type: 'skill',
                title: t.name,
                hours: 8,
                details: t.description
              }))
            }
          ]
        }));

    generateRoadmapPdf({
      candidateName: resumeData?.parsedData?.candidateName || 'Candidate',
      targetRole: isViewingMatchedTrack ? exactTargetRole : activeOfficialTrack.roleLabel,
      roadmap: {
        title: `Career Roadmap for ${isViewingMatchedTrack ? exactTargetRole : activeOfficialTrack.roleLabel}`,
        sprints: sprintsForPdf
      }
    });
    toast.success('Career Roadmap (PDF) downloaded!');
  };

  const displayRoleHeading = isViewingMatchedTrack ? exactTargetRole : activeOfficialTrack.roleLabel;

  return (
    <div className="max-w-5xl mx-auto space-y-10 animate-in fade-in duration-500 pb-20 px-2 sm:px-4">
      
      {/* Temporary Roadmap Banner */}
      {isTemp && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl p-5 sm:p-6 bg-gradient-to-r from-amber-500/15 via-orange-500/10 to-amber-500/15 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg"
        >
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 border border-amber-500/30">
              <Sparkles className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-black uppercase tracking-wider text-amber-700 dark:text-amber-400">
                  On-The-Fly Target Opportunity Roadmap
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300">
                  Temporary View
                </span>
              </div>
              <p className="text-xs text-muted-foreground font-medium mt-0.5">
                Viewing roadmap for <strong>&ldquo;{exactTargetRole}&rdquo;</strong>. Click return to go back to your uploaded resume roadmap.
              </p>
            </div>
          </div>

          {onClearTemporary && (
            <Button
              onClick={onClearTemporary}
              variant="outline"
              size="sm"
              className="rounded-xl border-amber-500/40 hover:bg-amber-500/10 text-amber-700 dark:text-amber-300 font-bold text-xs gap-1.5 h-10 px-4 shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Return to Primary Roadmap</span>
            </Button>
          )}
        </motion.div>
      )}

      {/* HEADER SECTION */}
      <section className="text-center space-y-5 relative pt-2">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 h-72 bg-primary/10 blur-[100px] -z-10 rounded-full" />
        
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-primary/10 text-primary text-xs font-black uppercase tracking-widest mb-1 border border-primary/20">
          <Target className="w-3.5 h-3.5" />
          <span>
            {roadmap
              ? `Calibrated for Target Role: ${exactTargetRole}`
              : 'Official Industry Career Roadmaps'}
          </span>
        </div>

        <h1 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight leading-tight text-foreground">
          {viewMode === 'sprints' && roadmap?.title
            ? roadmap.title
            : `${displayRoleHeading} Roadmap`}
        </h1>

        <p className="text-sm md:text-base text-muted-foreground max-w-2xl mx-auto font-medium leading-relaxed px-4">
          {viewMode === 'official'
            ? activeOfficialTrack.overview
            : `Personalized 30-60-90 day sprint execution timeline calibrated from your resume for "${exactTargetRole}".`}
        </p>

        {/* MODE SWITCHER: REAL INDUSTRY BLUEPRINT vs PERSONALIZED SPRINTS */}
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          <button
            type="button"
            onClick={() => setViewMode('official')}
            className={cn(
              'px-4 py-2.5 rounded-2xl text-xs font-black transition-all cursor-pointer flex items-center gap-2 border',
              viewMode === 'official'
                ? 'bg-primary text-primary-foreground border-primary shadow-lg shadow-primary/20'
                : 'bg-card hover:bg-muted text-muted-foreground border-border'
            )}
          >
            <Compass className="w-4 h-4" />
            <span>Real Industry Roadmap ({activeOfficialTrack.roleLabel})</span>
          </button>

          {hasBackendSprints && (
            <button
              type="button"
              onClick={() => setViewMode('sprints')}
              className={cn(
                'px-4 py-2.5 rounded-2xl text-xs font-black transition-all cursor-pointer flex items-center gap-2 border',
                viewMode === 'sprints'
                  ? 'bg-primary text-primary-foreground border-primary shadow-lg shadow-primary/20'
                  : 'bg-card hover:bg-muted text-muted-foreground border-border'
              )}
            >
              <Calendar className="w-4 h-4" />
              <span>Personalized 30-60-90 Day Sprints ({exactTargetRole})</span>
            </button>
          )}
        </div>

        {/* ACTION CONTROLS */}
        <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
          <Button
            onClick={handleDownloadPdf}
            className="rounded-2xl h-11 px-5 font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-lg flex items-center gap-2 text-xs cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Download Roadmap (PDF)</span>
          </Button>

          <Button
            onClick={copyChecklistToClipboard}
            className="rounded-2xl h-11 px-6 font-black bg-primary text-primary-foreground hover:bg-primary/95 shadow-lg flex items-center gap-2 text-xs cursor-pointer"
          >
            <Copy className="w-4 h-4" />
            Copy Roadmap Checklist
          </Button>

          {viewMode === 'official' && (
            <a
              href={activeOfficialTrack.officialRefUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-2xl h-11 px-5 font-bold border border-border bg-card hover:bg-muted text-foreground flex items-center gap-2 text-xs transition-colors"
            >
              <BookOpen className="w-4 h-4 text-primary" />
              <span>Open Official roadmap.sh Diagram</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}

          {viewMode === 'sprints' && hasBackendSprints && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => selectAll(true)}
                className="rounded-xl h-11 border text-xs font-bold px-4 cursor-pointer"
              >
                Select All
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => selectAll(false)}
                className="rounded-xl h-11 border text-xs font-bold px-4 text-rose-500 hover:text-rose-600 hover:bg-rose-500/5 cursor-pointer"
              >
                Deselect All
              </Button>
            </>
          )}
        </div>
      </section>

      {/* VIEW 1: REAL INDUSTRY-STANDARD VISUAL ROADMAP */}
      {viewMode === 'official' && (
        <section className="space-y-8">
          {/* Reference Role Browser (lets user inspect other standard role paths without breaking their uploaded target role) */}
          <div className="p-4 rounded-2xl bg-card/70 border border-border/80 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
                <Layers className="w-4 h-4 text-primary" />
                <span>Standard Industry Roadmaps (Matched to Your Target Role: <strong className="text-foreground">{exactTargetRole}</strong>)</span>
              </div>
              {!isViewingMatchedTrack && (
                <button
                  type="button"
                  onClick={() => setBrowsedTrackId(matchedOfficialTrack.id)}
                  className="text-xs font-bold text-primary hover:underline cursor-pointer"
                >
                  Reset to {exactTargetRole} Path
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {Object.values(OFFICIAL_ROLE_ROADMAPS).map((track) => {
                const isSelected = track.id === activeOfficialTrack.id;
                const isPrimaryMatch = track.id === matchedOfficialTrack.id;
                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => setBrowsedTrackId(track.id)}
                    className={cn(
                      'px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 border',
                      isSelected
                        ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                        : 'bg-muted/40 hover:bg-muted text-muted-foreground hover:text-foreground border-border'
                    )}
                  >
                    <span>{track.roleLabel}</span>
                    {isPrimaryMatch && roadmap && (
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 font-black">
                        YOUR ROLE
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Connected Step-by-Step Stages */}
          <div className="space-y-8 relative">
            <div className="absolute top-6 bottom-6 left-7 w-0.5 bg-gradient-to-b from-primary/50 via-primary/20 to-transparent hidden md:block" />

            {activeOfficialTrack.stages.map((stage) => (
              <div key={stage.stageNumber} className="relative flex flex-col md:flex-row gap-5 md:gap-7">
                {/* Stage Badge */}
                <div className="md:w-16 shrink-0 flex justify-center md:block">
                  <div className="w-14 h-14 rounded-2xl bg-primary text-primary-foreground font-black text-lg flex items-center justify-center shadow-lg shadow-primary/20 relative z-10">
                    {stage.stageNumber}
                  </div>
                </div>

                {/* Stage Card */}
                <div className="flex-1 glass p-6 md:p-7 rounded-[2rem] border border-border bg-card/80 shadow-md space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-black uppercase tracking-widest px-3 py-1 rounded-full bg-primary/10 text-primary border border-primary/20">
                      {stage.phaseLabel}
                    </span>
                    <span className="text-xs font-semibold text-muted-foreground">
                      {stage.topics.length} Core Milestones
                    </span>
                  </div>

                  <div>
                    <h3 className="text-xl font-black tracking-tight text-foreground">
                      {stage.stageTitle}
                    </h3>
                    <p className="text-xs sm:text-sm text-muted-foreground mt-1 font-medium">
                      {stage.goal}
                    </p>
                  </div>

                  {/* Topic Nodes Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {stage.topics.map((topic) => {
                      const inResume = isTopicInResume(topic.keywords);
                      const isDone = inResume || !!masteredTopics[topic.name];

                      return (
                        <div
                          key={topic.name}
                          onClick={() => toggleTopicMastered(topic.name)}
                          className={cn(
                            'p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-3 select-none',
                            isDone
                              ? 'bg-emerald-500/5 border-emerald-500/30 hover:bg-emerald-500/10'
                              : 'bg-muted/30 border-border hover:bg-muted/50'
                          )}
                        >
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={cn(
                                  'text-[10px] font-black uppercase px-2 py-0.5 rounded-md border',
                                  topic.priority === 'Core'
                                    ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20'
                                    : topic.priority === 'Recommended'
                                    ? 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20'
                                    : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
                                )}
                              >
                                {topic.priority}
                              </span>

                              {inResume ? (
                                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                                  <CheckCircle2 className="w-3 h-3" /> In Resume
                                </span>
                              ) : isDone ? (
                                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                                  <Check className="w-3 h-3" /> Mastered
                                </span>
                              ) : (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                                  Focus Next
                                </span>
                              )}
                            </div>

                            <h4 className="font-extrabold text-sm text-foreground">
                              {topic.name}
                            </h4>
                            <p className="text-xs text-muted-foreground leading-relaxed">
                              {topic.description}
                            </p>
                          </div>

                          {topic.docUrl && (
                            <div className="pt-1">
                              <a
                                href={topic.docUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:underline"
                              >
                                <span>Official Docs</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {!roadmap && onNavigate && (
            <Card className="p-6 rounded-3xl border border-primary/20 bg-primary/5 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-left">
                <h4 className="font-black text-base text-foreground">Want this roadmap calibrated to your own resume?</h4>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Upload your resume to automatically detect verified skills and unlock your personalized 30-60-90 day sprint plan.
                </p>
              </div>
              <Button onClick={() => onNavigate('upload')} className="rounded-xl font-bold px-6 shrink-0 cursor-pointer">
                Upload Resume
              </Button>
            </Card>
          )}
        </section>
      )}

      {/* VIEW 2: PERSONALIZED 30-60-90 DAY SPRINT PLAN (FROM BACKEND AI + RESUME CONTEXT) */}
      {viewMode === 'sprints' && hasBackendSprints && (
        <section className="space-y-10">
          <div className="flex items-center justify-between px-2">
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-primary" />
              <h2 className="text-xl md:text-2xl font-extrabold tracking-tight text-foreground">
                Sprint & Weekly Timeline Path ({exactTargetRole})
              </h2>
            </div>
            <span className="text-xs font-bold text-muted-foreground">
              {roadmap.sprints.length} Sprints • Tailored to Your Resume
            </span>
          </div>

          <div className="space-y-12 relative px-2">
            <div className="absolute top-0 bottom-0 left-[2.5rem] w-1 bg-gradient-to-b from-primary/20 via-primary/5 to-transparent hidden md:block" />

            {roadmap.sprints.map((sprint: any, sIdx: number) => (
              <div key={sIdx} className="relative">
                <div className="flex flex-col md:flex-row gap-6 md:gap-8">
                  <div className="md:w-28 shrink-0 relative">
                    <div className="w-14 h-14 md:w-16 md:h-16 rounded-2xl bg-primary flex items-center justify-center text-primary-foreground font-black text-lg md:text-xl shadow-xl shadow-primary/25 md:sticky md:top-24 z-20 mx-auto md:mx-0">
                      {sprint.sprint_number || sIdx + 1}
                      <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-card border border-border rounded-lg flex items-center justify-center text-primary text-[9px] font-black shadow-sm">
                        S{sIdx + 1}
                      </div>
                    </div>
                  </div>

                  <div className="flex-1 space-y-6">
                    <div className="glass p-6 md:p-7 rounded-[2rem] border border-border bg-card/80 shadow-md space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-black uppercase tracking-[0.25em] text-primary">
                            SPRINT {sprint.sprint_number || sIdx + 1}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-extrabold">
                            {sprint.phase || (sIdx < 2 ? 'Phase 1: Days 1-30' : sIdx < 4 ? 'Phase 2: Days 31-60' : 'Phase 3: Days 61-90')}
                          </span>
                        </div>
                      </div>

                      <h3 className="text-lg md:text-xl font-black tracking-tight text-foreground">
                        {sprint.theme}
                      </h3>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs pt-1">
                        {sprint.milestone_goal && (
                          <div className="p-3.5 rounded-2xl bg-muted/40 border border-border/60 space-y-1">
                            <span className="font-black text-[10px] uppercase text-primary flex items-center gap-1.5">
                              <Target className="w-3.5 h-3.5" />
                              Milestone Goal
                            </span>
                            <p className="text-muted-foreground leading-relaxed">
                              {sprint.milestone_goal}
                            </p>
                          </div>
                        )}

                        {sprint.practical_project && (
                          <div className="p-3.5 rounded-2xl bg-blue-500/5 border border-blue-500/20 space-y-1">
                            <span className="font-black text-[10px] uppercase text-blue-600 dark:text-blue-400 flex items-center gap-1.5">
                              <Code className="w-3.5 h-3.5" />
                              Hands-on Production Deliverable
                            </span>
                            <p className="text-foreground/90 font-medium leading-relaxed">
                              {sprint.practical_project}
                            </p>
                          </div>
                        )}
                      </div>

                      {sprint.certification_focus && (
                        <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-between gap-3 text-xs">
                          <div className="flex items-center gap-2">
                            <Award className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            <span className="font-bold text-foreground">
                              Target Certification:{' '}
                              <strong className="text-emerald-600 dark:text-emerald-400">
                                {sprint.certification_focus.name || sprint.certification_focus}
                              </strong>
                              {sprint.certification_focus.issuer && ` (${sprint.certification_focus.issuer})`}
                            </span>
                          </div>
                          {sprint.certification_focus.url && (
                            <a 
                              href={sprint.certification_focus.url} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-bold shrink-0 hover:bg-emerald-700 transition-all"
                            >
                              Explore Exam
                            </a>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
                      {sprint.weeks?.map((week: any, wIdx: number) => (
                        <Card key={wIdx} className="glass border border-border/80 rounded-[2rem] overflow-hidden shadow-md bg-card/60">
                          <div className="p-6 md:p-7 space-y-5">
                            <div className="flex items-center gap-3">
                              <span className="px-3 py-1 rounded-xl bg-primary/10 text-primary text-xs font-black">
                                Week {week.week}
                              </span>
                              <h4 className="font-extrabold text-base tracking-tight leading-snug text-foreground">
                                {week.title}
                              </h4>
                            </div>

                            <div className="space-y-3.5">
                              {week.tasks?.map((task: any, tIdx: number) => {
                                const isChecked = selectedTasks[`${sIdx}-${wIdx}-${tIdx}`] !== false;
                                return (
                                  <div 
                                    key={tIdx}
                                    onClick={() => toggleSelect(sIdx, wIdx, tIdx)}
                                    className={cn(
                                      'p-3.5 rounded-2xl border transition-all cursor-pointer flex items-start gap-3 select-none',
                                      isChecked 
                                        ? 'bg-muted/40 border-border hover:bg-muted/60' 
                                        : 'bg-muted/10 border-transparent opacity-60 hover:opacity-100'
                                    )}
                                  >
                                    <div className="mt-0.5 shrink-0">
                                      {isChecked ? (
                                        <CheckSquare className="w-4 h-4 text-primary" />
                                      ) : (
                                        <Square className="w-4 h-4 text-muted-foreground" />
                                      )}
                                    </div>

                                    <div className="flex-1 min-w-0">
                                      <div className="flex items-center gap-2 flex-wrap mb-1">
                                        <span className={cn(
                                          'text-[9px] font-black uppercase px-2 py-0.5 rounded-md',
                                          (task.type === 'course' || task.type === 'cert') ? 'bg-blue-500/10 text-blue-600 border border-blue-500/20' :
                                          (task.type === 'project' || task.type === 'deliverable') ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20' :
                                          'bg-purple-500/10 text-purple-600 border border-purple-500/20'
                                        )}>
                                          {task.type}
                                        </span>
                                        {task.hours && (
                                          <span className="text-[10px] text-muted-foreground font-semibold flex items-center gap-1">
                                            <Clock className="w-3 h-3" />
                                            {task.hours}h
                                          </span>
                                        )}
                                        {task.platform && (
                                          <span className="text-[10px] text-muted-foreground truncate">
                                            • {task.platform}
                                          </span>
                                        )}
                                      </div>

                                      <p className="text-xs font-bold text-foreground">
                                        {task.title}
                                      </p>

                                      {task.details && (
                                        <p className="text-[11px] text-muted-foreground mt-1 leading-relaxed">
                                          {task.details}
                                        </p>
                                      )}

                                      {task.tech && task.tech.length > 0 && (
                                        <div className="flex flex-wrap gap-1 mt-2">
                                          {task.tech.map((tc: string, tcIdx: number) => (
                                            <span key={tcIdx} className="text-[9px] font-medium px-2 py-0.5 rounded bg-background text-muted-foreground border border-border">
                                              {tc}
                                            </span>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
