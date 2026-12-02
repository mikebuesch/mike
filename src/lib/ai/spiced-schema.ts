import { z } from "zod";

export const StakeholderTrackSchema = z.object({
  persona: z.enum(["executive", "technical", "agency"]),
  title: z.string().min(3).max(120),
  primaryCareAbout: z.string().min(10).max(320),
  openingHook: z.string().min(15).max(400),
  discoveryQuestions: z.array(z.string().min(10).max(260)).min(2).max(4),
});

export const MspPhaseSchema = z.object({
  phase: z.enum(["Day 1–30", "Day 31–60", "Day 61–90"]),
  theme: z.string().min(3).max(120),
  owner: z.string().min(2).max(120),
  milestones: z.array(z.string().min(6).max(220)).min(2).max(4),
  exitCriteria: z.string().min(8).max(240),
});

export const SpicedBriefPayloadSchema = z.object({
  executiveSummary: z.string().min(20).max(520),
  confirmedFindings: z.array(z.string().min(10).max(280)).min(1).max(6),
  hypothesesToValidate: z.array(z.string().min(10).max(280)).min(2).max(5),
  spiced: z.object({
    situation: z.string().min(20).max(520),
    painAndRiskSignals: z.array(z.string().min(12).max(280)).min(2).max(5),
    impact: z.string().min(20).max(460),
    criticalEvent: z.string().min(15).max(360),
    expectedDecisionCriteria: z.array(z.string().min(8).max(220)).min(2).max(4),
  }),
  stakeholderTracks: z.array(StakeholderTrackSchema).length(3),
  mutualSuccessPlan: z.array(MspPhaseSchema).length(3),
  outreachDraft: z.object({
    subject: z.string().min(5).max(140),
    body: z.string().min(40).max(1500),
  }),
});

export type SpicedBriefPayload = z.infer<typeof SpicedBriefPayloadSchema>;
