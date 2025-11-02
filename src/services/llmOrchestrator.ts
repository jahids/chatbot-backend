import OpenAI from 'openai';
import { ConversationContext } from '../models/Session';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export interface OrchestratorResult {
  assistantText: string;
  updatedContext: Partial<ConversationContext>;
}

const MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini';

export async function runOrchestrator(
  userMessage: string,
  context: ConversationContext,
  timeoutMs: number
): Promise<OrchestratorResult> {
  const system = `You are a helpful support assistant. Your job is to extract three fields from the user's conversation: product name, issue description, and urgency (low/medium/high). Maintain a short, friendly tone.

ALWAYS return a single JSON object with keys: assistantText (string), updatedContext (object with optional keys: product, issue, urgency, state). Do not include markdown, code blocks, or extra text, only raw JSON.

Rules:
- If any field is missing, ask a brief question to collect it and set state accordingly: collecting_product | collecting_issue | collecting_urgency.
- Once you have product, issue, urgency, ask for confirmation: assistantText like "I’m creating a ticket for <product>: <issue> (<urgency>). Submit now?" and set state to confirming.
- Do not generate a ticket ID yourself.
- Keep responses concise (one or two sentences).
`;

  const prompt = `${system}\n\n${buildUserPrompt(userMessage, context)}`;
  const payload = {
    model: MODEL,
    input: prompt,
    temperature: 0.2,
  } as any;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    // Use Responses API
    const resp = await openai.responses.create(payload, { signal: controller.signal } as any);
    const text = resp.output_text || '';
    const parsed = safeParseJson(text);
    if (!parsed) {
      // Fallback: echo a safe prompt and do not change context
      return {
        assistantText: 'Sorry, I had trouble understanding that. Could you rephrase?',
        updatedContext: {},
      };
    }
    const assistantText = typeof parsed.assistantText === 'string' ? parsed.assistantText : '';
    const updatedContext = (parsed.updatedContext || {}) as Partial<ConversationContext>;
    return { assistantText, updatedContext };
  } finally {
    clearTimeout(timer);
  }
}

function buildUserPrompt(message: string, ctx: ConversationContext): string {
  const ctxLines = [
    `product: ${ctx.product ?? 'null'}`,
    `issue: ${ctx.issue ?? 'null'}`,
    `urgency: ${ctx.urgency ?? 'null'}`,
    `state: ${ctx.state}`,
  ].join('\n');
  return `Current context:\n${ctxLines}\n\nUser said: ${message}`;
}

function safeParseJson(text: string): any | null {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}


