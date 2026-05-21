import { Injectable } from '@nestjs/common';
import { RoleCatalogService } from '../catalog/role-catalog.service';
import { InterviewPlan } from './interview-plan.types';

/**
 * Builds the topic plan for a new interview session. Fully deterministic —
 * no LLM call. The plan = every theme the candidate's seniority is eligible
 * for, ordered by `order`.
 */
@Injectable()
export class InterviewPlannerService {
  constructor(private readonly catalog: RoleCatalogService) {}

  buildPlan(roleSlug: string, seniority: string): InterviewPlan {
    const role = this.catalog.getRole(roleSlug);
    const themes = this.catalog.getThemesForSeniority(roleSlug, seniority);

    if (themes.length === 0) {
      throw new Error(
        `No themes available for role "${roleSlug}" and seniority "${seniority}".`,
      );
    }

    return {
      roleSlug: role.slug,
      catalogVersion: role.version,
      status: 'IN_PROGRESS',
      currentTopicIndex: 0,
      topics: themes.map((theme) => ({
        slug: theme.slug,
        label: theme.label,
        guidance: theme.guidance,
        maxQuestions: theme.maxQuestions,
        questionsAsked: 0,
        covered: false,
      })),
    };
  }
}
