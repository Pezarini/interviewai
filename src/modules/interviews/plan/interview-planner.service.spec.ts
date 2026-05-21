import { RoleCatalogService } from '../catalog/role-catalog.service';
import { InterviewPlannerService } from './interview-planner.service';

describe('InterviewPlannerService', () => {
  let catalog: RoleCatalogService;
  let planner: InterviewPlannerService;

  beforeAll(() => {
    catalog = new RoleCatalogService();
    catalog.onModuleInit();
    planner = new InterviewPlannerService(catalog);
  });

  it('includes only junior-floor themes for a junior candidate', () => {
    const plan = planner.buildPlan('backend-node', 'junior');

    expect(plan.roleSlug).toBe('backend-node');
    expect(plan.status).toBe('IN_PROGRESS');
    expect(plan.currentTopicIndex).toBe(0);
    expect(plan.topics.map((t) => t.slug)).toEqual([
      'apis',
      'banco-de-dados',
      'clean-code',
    ]);
  });

  it('includes every theme for a senior candidate', () => {
    const plan = planner.buildPlan('backend-node', 'senior');

    expect(plan.topics).toHaveLength(6);
    expect(plan.topics.map((t) => t.slug)).toContain('system-design');
  });

  it('orders topics by their catalog order', () => {
    const plan = planner.buildPlan('devops', 'lideranca');

    expect(plan.topics.map((t) => t.slug)).toEqual([
      'ci-cd',
      'containers',
      'infra-as-code',
      'observabilidade',
      'redes-seguranca',
      'confiabilidade',
    ]);
  });

  it('initializes every topic with zero questions asked and not covered', () => {
    const plan = planner.buildPlan('frontend-react', 'pleno');

    plan.topics.forEach((topic) => {
      expect(topic.questionsAsked).toBe(0);
      expect(topic.covered).toBe(false);
      expect(topic.maxQuestions).toBeGreaterThanOrEqual(1);
    });
  });

  it('throws for an unknown role', () => {
    expect(() => planner.buildPlan('unknown-role', 'senior')).toThrow();
  });
});
