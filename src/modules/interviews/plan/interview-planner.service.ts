import { Injectable } from '@nestjs/common';
import { RoleCatalogService } from '../catalog/role-catalog.service';
import { selectAngle } from './angle-selection';
import { InterviewPlan } from './interview-plan.types';

/**
 * Builds the topic plan for a new interview session. Fully deterministic —
 * no LLM call. The plan = every theme the candidate's seniority is eligible
 * for, ordered by `order`. Each topic also gets one angle, picked
 * deterministically from `seed` so different sessions explore the role
 * through different perspectives.
 */
@Injectable()
export class InterviewPlannerService {
  constructor(private readonly catalog: RoleCatalogService) {}

  buildPlan(
    roleSlug: string,
    seniority: string,
    seed: string,
  ): InterviewPlan {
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
      topics: themes.map((theme) => {
        const angle = selectAngle(seed, theme.slug, theme.angles);
        return {
          slug: theme.slug,
          label: theme.label,
          guidance: theme.guidance,
          maxQuestions: theme.maxQuestions,
          questionsAsked: 0,
          covered: false,
          ...(angle && {
            selectedAngle: { id: angle.id, text: angle.text },
          }),
        };
      }),
    };
  }
}
