import { Logger } from '@nestjs/common';
import { trackEvent } from './track';

describe('trackEvent', () => {
  let logSpy: jest.SpyInstance;

  beforeEach(() => {
    logSpy = jest
      .spyOn(Logger.prototype, 'log')
      .mockImplementation(() => undefined);
  });

  afterEach(() => {
    logSpy.mockRestore();
  });

  it('emits a structured ANALYTICS line with event, userId, ts and props', () => {
    trackEvent('analysis.completed', 'user-1', { analysisId: 'a-1' });

    expect(logSpy).toHaveBeenCalledTimes(1);
    const line = logSpy.mock.calls[0][0] as string;
    expect(line.startsWith('ANALYTICS ')).toBe(true);

    const payload = JSON.parse(line.replace('ANALYTICS ', ''));
    expect(payload).toMatchObject({
      event: 'analysis.completed',
      userId: 'user-1',
      analysisId: 'a-1',
    });
    expect(typeof payload.ts).toBe('string');
  });

  it('accepts a null userId (evento sem usuário identificado)', () => {
    trackEvent('user.signed_in', null);

    const payload = JSON.parse(
      (logSpy.mock.calls[0][0] as string).replace('ANALYTICS ', ''),
    );
    expect(payload.userId).toBeNull();
  });

  // A garantia que mais importa: telemetria nunca derruba o fluxo do usuário.
  it('never throws when props cannot be serialized', () => {
    const circular: Record<string, unknown> = {};
    circular.self = circular;

    expect(() =>
      trackEvent('resume.uploaded', 'user-1', { circular }),
    ).not.toThrow();
  });
});
