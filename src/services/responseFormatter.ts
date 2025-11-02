import { ConversationContext } from '../models/Session';

export function formatAssistantPromptForState(ctx: ConversationContext): string {
  switch (ctx.state) {
    case 'greeting':
    case 'collecting_product':
      return "Hi! I’m your support assistant. What product can I help you with today?";
    case 'collecting_issue':
      return 'Got it — which issue are you running into?';
    case 'collecting_urgency':
      return 'Understood. How urgent is this — low, medium, or high?';
    case 'confirming': {
      const p = ctx.product ?? 'Unknown product';
      const i = ctx.issue ?? 'Unknown issue';
      const u = ctx.urgency ?? 'medium';
      return `I’m creating a ticket for ${p}: ${i} (${u}). Submit now?`;
    }
    case 'complete': {
      const id = ctx.ticketId ?? 'T-0000';
      return `Ticket #${id} submitted. We’ll follow up shortly.`;
    }
    default:
      return 'How can I help you today?';
  }
}


