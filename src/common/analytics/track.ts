import { Logger } from '@nestjs/common';

/**
 * Eventos de produto do MVP privado — o mínimo para medir ativação e funil dos
 * primeiros usuários. Os nomes são a chave da análise: mantenha-os estáveis.
 */
export type AnalyticsEvent =
  | 'user.signed_up'
  | 'user.signed_in'
  | 'resume.uploaded'
  | 'analysis.started'
  | 'analysis.completed'
  | 'interview.started'
  | 'interview.finished'
  | 'resume.exported';

const logger = new Logger('Analytics');

/**
 * Emite um evento como linha estruturada de log — mesmo padrão do
 * FEEDBACK_GROUNDING. Sem dependência externa: funciona no Render e é grepável
 * (`grep ANALYTICS`). Um adaptador para provider externo (PostHog etc.) pode
 * consumir exatamente estes mesmos eventos depois, sem tocar nos call sites.
 *
 * Duas regras: identifica por `userId` (nunca e-mail ou outro PII) e **nunca
 * lança** — telemetria não pode derrubar o fluxo do usuário.
 */
export function trackEvent(
  event: AnalyticsEvent,
  userId: string | null,
  props: Record<string, unknown> = {},
): void {
  try {
    logger.log(
      `ANALYTICS ${JSON.stringify({
        event,
        userId,
        ts: new Date().toISOString(),
        ...props,
      })}`,
    );
  } catch {
    /* telemetria nunca quebra o fluxo do usuário */
  }
}
