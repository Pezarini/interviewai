import {
  findProportionalityViolation,
  isEvidenceType,
  isResolvableType,
  sectionForEvidenceType,
} from './proportionality';

describe('proportionality', () => {
  it('maps each evidence type to a writable section (or null for none)', () => {
    expect(sectionForEvidenceType('professional')).toBe('experience');
    expect(sectionForEvidenceType('freelance')).toBe('experience');
    expect(sectionForEvidenceType('personal_project')).toBe('projects');
    expect(sectionForEvidenceType('open_source')).toBe('projects');
    expect(sectionForEvidenceType('academic_project')).toBe('projects');
    expect(sectionForEvidenceType('certification')).toBe('skills');
    expect(sectionForEvidenceType('course')).toBe('skills');
    expect(sectionForEvidenceType('theoretical')).toBe('skills');
    expect(sectionForEvidenceType('none')).toBeNull();
  });

  it('flags none as unresolvable and the rest as resolvable', () => {
    expect(isResolvableType('none')).toBe(false);
    expect(isResolvableType('course')).toBe(true);
    expect(isResolvableType('professional')).toBe(true);
  });

  it('blocks professional-strength language for weak evidence types', () => {
    expect(
      findProportionalityViolation('Tenho experiência profissional com Java', 'course'),
    ).toBe('experiencia profissional');
    expect(
      findProportionalityViolation('Coloquei o sistema em produção', 'theoretical'),
    ).toBe('em producao');
  });

  it('blocks employment framing for project-type evidence', () => {
    expect(
      findProportionalityViolation('Trabalhei como dev no projeto', 'personal_project'),
    ).toBe('trabalhei como');
  });

  it('allows the same strong language for real professional experience', () => {
    expect(
      findProportionalityViolation('Experiência profissional com Java em produção', 'professional'),
    ).toBeNull();
    expect(
      findProportionalityViolation('Trabalhei como dev', 'freelance'),
    ).toBeNull();
  });

  it('guards evidence type values', () => {
    expect(isEvidenceType('course')).toBe(true);
    expect(isEvidenceType('nonsense')).toBe(false);
    expect(isEvidenceType(null)).toBe(false);
  });
});
