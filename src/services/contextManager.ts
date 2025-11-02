import { ConversationContext } from '../models/Session';

export function createEmptyContext(): ConversationContext {
  return {
    product: null,
    issue: null,
    urgency: null,
    ticketId: null,
    state: 'greeting',
  };
}

export function computeNextState(ctx: ConversationContext): ConversationContext {
  if (ctx.ticketId) {
    return { ...ctx, state: 'complete' };
  }
  if (!ctx.product) return { ...ctx, state: 'collecting_product' };
  if (!ctx.issue) return { ...ctx, state: 'collecting_issue' };
  if (!ctx.urgency) return { ...ctx, state: 'collecting_urgency' };
  return { ...ctx, state: 'confirming' };
}

export function mergeContext(base: ConversationContext, update: Partial<ConversationContext>): ConversationContext {
  const merged: ConversationContext = {
    product: update.product ?? base.product,
    issue: update.issue ?? base.issue,
    urgency: (update.urgency as any) ?? base.urgency,
    ticketId: update.ticketId ?? base.ticketId,
    state: update.state ?? base.state,
  };
  return computeNextState(merged);
}


