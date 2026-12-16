export type {
  InterviewType,
  ResumeProfile,
  InterviewProgress,
  InterviewTurn,
  FeedbackPriority,
  FeedbackStrength,
  FeedbackGrowthArea,
  FeedbackThemeBreakdown,
  FeedbackNextStep,
  FeedbackSenioritySignal,
  FeedbackDimensions,
  FeedbackScoreStatus,
  FeedbackScoreEvidence,
  InterviewFeedback,
  InterviewSession,
  InterviewCreateResult,
  InterviewTurnResult,
} from './types';

import type {
  InterviewType,
  InterviewSession,
  InterviewCreateResult,
  InterviewTurnResult,
  ResumeProfile,
} from './types';

import { authenticatedFetch, parseError } from './http';
import { resumeIntelligenceApi } from './resume-intelligence';

export const api = {
  resumeIntelligence: resumeIntelligenceApi,

  onboarding: {
    completeOnboarding: async (data: {
      professional_area?: string;
      current_position?: string;
      role?: string;
      seniority: string;
      interview_type: string;
      interview_language?: string;
      objective: string;
      preferences?: Record<string, unknown>;
    }) => {
      const response = await authenticatedFetch('/onboarding', {
        method: 'POST',
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        throw await parseError(response);
      }

      return response.json();
    },

    checkOnboardingStatus: async (): Promise<{ hasProfile: boolean }> => {
      const response = await authenticatedFetch('/onboarding/check', {
        method: 'GET',
      });

      if (!response.ok) {
        throw await parseError(response);
      }

      return response.json();
    },

    getProfile: async () => {
      const response = await authenticatedFetch('/onboarding', {
        method: 'GET',
      });

      if (!response.ok) {
        throw await parseError(response);
      }

      return response.json();
    },
  },

  user: {
    getProfile: async () => {
      const response = await authenticatedFetch('/user/profile', {
        method: 'GET',
      });

      if (!response.ok) {
        throw await parseError(response);
      }

      return response.json();
    },
  },

  resume: {
    get: async (): Promise<ResumeProfile | null> => {
      const response = await authenticatedFetch('/resume', {
        method: 'GET',
      });

      if (response.status === 404) {
        return null;
      }

      if (!response.ok) {
        throw await parseError(response);
      }

      return response.json();
    },

    upload: async (file: File): Promise<ResumeProfile> => {
      const formData = new FormData();
      formData.append('file', file);

      const response = await authenticatedFetch('/resume/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw await parseError(response);
      }

      return response.json();
    },
  },

  interviews: {
    getActive: async (): Promise<InterviewSession | null> => {
      const response = await authenticatedFetch('/interviews/active', {
        method: 'GET',
      });

      if (response.status === 404) {
        return null;
      }

      if (!response.ok) {
        throw await parseError(response);
      }

      return response.json();
    },

    create: async (interviewType: InterviewType): Promise<InterviewCreateResult> => {
      const response = await authenticatedFetch('/interviews', {
        method: 'POST',
        body: JSON.stringify({ mode: 'TEXT', interviewType }),
      });

      if (!response.ok) {
        throw await parseError(response);
      }

      return response.json();
    },

    list: async (): Promise<InterviewSession[]> => {
      const response = await authenticatedFetch('/interviews', {
        method: 'GET',
      });

      if (!response.ok) {
        throw await parseError(response);
      }

      return response.json();
    },

    get: async (id: string): Promise<InterviewSession> => {
      const response = await authenticatedFetch(`/interviews/${id}`, {
        method: 'GET',
      });

      if (!response.ok) {
        throw await parseError(response);
      }

      return response.json();
    },

    start: async (id: string): Promise<InterviewTurnResult> => {
      const response = await authenticatedFetch(`/interviews/${id}/start`, {
        method: 'POST',
        body: JSON.stringify({}),
      });

      if (!response.ok) {
        throw await parseError(response);
      }

      return response.json();
    },

    answer: async (id: string, answer: string): Promise<InterviewTurnResult> => {
      const response = await authenticatedFetch(`/interviews/${id}/answer`, {
        method: 'POST',
        body: JSON.stringify({ answer }),
      });

      if (!response.ok) {
        throw await parseError(response);
      }

      return response.json();
    },

    finish: async (id: string): Promise<InterviewTurnResult> => {
      const response = await authenticatedFetch(`/interviews/${id}/finish`, {
        method: 'POST',
        body: JSON.stringify({}),
      });

      if (!response.ok) {
        throw await parseError(response);
      }

      return response.json();
    },
  },
};
