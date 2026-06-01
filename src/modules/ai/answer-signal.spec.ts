import { isLowSignalAnswer } from './answer-signal';

describe('isLowSignalAnswer', () => {
  describe('low-signal answers (true)', () => {
    const lowSignal = [
      '',
      '   ',
      '..',
      '...',
      '??',
      '-',
      'ok',
      'oi',
      'teste',
      'test',
      'testando',
      'nao sei',
      'não sei',
      'NÃO SEI',
      'sei la',
      'sei lá',
      'tanto faz',
      'muda de assunto',
      'mude de assunto',
      'próxima',
      'proxima',
      'pula',
      'passa',
      'nao lembro',
      'não lembro',
    ];

    it.each(lowSignal)('treats %p as low-signal', (answer) => {
      expect(isLowSignalAnswer(answer)).toBe(true);
    });
  });

  describe('substantive answers (false)', () => {
    const substantive = [
      'Usaria um índice composto em user_id e created_at pra acelerar a query',
      'Eu separaria o build em multi-stage pra reduzir a imagem final',
      'Colocaria um cache de leitura na frente do banco com invalidação por evento',
      'Primeiro mediria onde está o gargalo com profiling antes de otimizar',
    ];

    it.each(substantive)('treats %p as substantive', (answer) => {
      expect(isLowSignalAnswer(answer)).toBe(false);
    });
  });

  it('does not flag a real sentence that contains a non-answer word', () => {
    expect(
      isLowSignalAnswer('Eu sei la pelo monitoramento que o erro vem do retry'),
    ).toBe(false);
  });
});
