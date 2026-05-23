import { Injectable } from '@nestjs/common';
import { Seniority } from '../catalog/catalog.types';
import { RoleCatalogService } from '../catalog/role-catalog.service';
import {
  selectAngle,
  selectFollowUpStrategy,
  selectScenario,
  selectTargetSeniorityLevel,
} from './angle-selection';
import { InterviewPlan } from './interview-plan.types';

const BREADTH_FIRST_MAX_QUESTIONS_PER_TOPIC = 2;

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
        const scenario = selectScenario(seed, theme.slug, theme.scenarios);
        const followUpStrategy = selectFollowUpStrategy(seed, theme.slug);
        const targetSeniorityLevel = selectTargetSeniorityLevel(
          seniority as Seniority,
          theme.difficulty,
        );

        return {
          slug: theme.slug,
          label: theme.label,
          guidance: theme.guidance,
          maxQuestions: Math.min(
            theme.maxQuestions,
            BREADTH_FIRST_MAX_QUESTIONS_PER_TOPIC,
          ),
          questionsAsked: 0,
          covered: false,
          ...(angle && {
            selectedAngle: { id: angle.id, text: angle.text },
          }),
          ...(scenario && {
            selectedScenario: { id: scenario.id, text: scenario.text },
          }),
          ...(targetSeniorityLevel && { targetSeniorityLevel }),
          followUpStrategy,
        };
      }),
    };
  }
}
