import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { Session } from '../models/Session';
import { createEmptyContext, mergeContext, computeNextState } from '../services/contextManager';
import { normalizeUserText, isAffirmative, isNegative } from '../services/inputNormalizer';
import { runOrchestrator } from '../services/llmOrchestrator';
import { formatAssistantPromptForState } from '../services/responseFormatter';
import { generateTicketId } from '../services/ticketGenerator';
import { postMessageRequestSchema } from '../validation/schemas';

const DEFAULT_TIMEOUT_MS = Number(process.env.REQUEST_TIMEOUT_MS || 10000);
const MAX_INPUT_CHARS = Number(process.env.MAX_INPUT_CHARS || 2000);

export async function createSession(_req: Request, res: Response, next: NextFunction) {
  try {
    const sessionId = uuidv4();
    const welcome = formatAssistantPromptForState(createEmptyContext());
    const now = Date.now();
    const doc = await Session.create({
      sessionId,
      messages: [
        { id: uuidv4(), role: 'assistant', text: welcome, ts: now },
      ],
      context: createEmptyContext(),
      lastLatencyMs: 0,
    });
    res.json({ sessionId: doc.sessionId });
  } catch (err) {
    next(err);
  }
}

export async function postMessage(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = postMessageRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      const err: any = new Error('Invalid request');
      err.status = 400;
      err.details = parsed.error.flatten();
      throw err;
    }

    const { sessionId, message } = parsed.data;
    const session = await Session.findOne({ sessionId });
    if (!session) {
      const err: any = new Error('Session not found');
      err.status = 404;
      throw err;
    }

    const normalized = normalizeUserText(message, MAX_INPUT_CHARS);
    if (normalized.empty) {
      const err: any = new Error('Message is empty');
      err.status = 400;
      throw err;
    }
    if (normalized.tooLong) {
      const err: any = new Error(`Input too long (>${MAX_INPUT_CHARS} chars)`);
      err.status = 413;
      throw err;
    }

    const now = Date.now();
    session.messages.push({ id: uuidv4(), role: 'user', text: normalized.trimmed, ts: now });

    // If confirmation expected and user says yes/no, handle without LLM for low latency
    if (session.context.state === 'confirming') {
      if (isAffirmative(normalized.trimmed)) {
        const ticketId = generateTicketId();
        session.context.ticketId = ticketId;
        session.context = computeNextState(session.context);
        const reply = `Ticket #${ticketId} submitted. We’ll follow up shortly.`;
        session.messages.push({ id: uuidv4(), role: 'assistant', text: reply, ts: Date.now() });
        await session.save();
        return res.json({ reply, context: session.context, latencyMs: 0 });
      }
      if (isNegative(normalized.trimmed)) {
        // Reset to collecting phase to allow edits
        session.context.ticketId = null;
        // Drop urgency first to re-confirm
        session.context = { ...session.context, state: 'collecting_urgency' } as any;
      }
    }

    // Call LLM orchestrator with a single automatic retry on transient failure
    const t0 = Date.now();
    let orchestratorError: any | null = null;
    let result: Awaited<ReturnType<typeof runOrchestrator>> | null = null;
    try {
      result = await runOrchestrator(normalized.trimmed, session.context, DEFAULT_TIMEOUT_MS);
    } catch (e1) {
      orchestratorError = e1;
      // brief backoff then retry once
      await new Promise((r) => setTimeout(r, 200));
      try {
        result = await runOrchestrator(normalized.trimmed, session.context, DEFAULT_TIMEOUT_MS);
        orchestratorError = null;
      } catch (e2) {
        orchestratorError = e2;
      }
    }
    const latencyMs = Date.now() - t0;
    session.lastLatencyMs = latencyMs;

    if (orchestratorError) {
      // Transient error response with retry hint
      await session.save();
      return res
        .status(503)
        .json({ error: 'Upstream LLM timeout', retryAfterMs: Math.min(800, DEFAULT_TIMEOUT_MS) });
    }

    const updated = mergeContext(session.context, result!.updatedContext);
    session.context = updated;
    const reply = result!.assistantText || formatAssistantPromptForState(updated);
    session.messages.push({ id: uuidv4(), role: 'assistant', text: reply, ts: Date.now() });
    await session.save();

    res.json({ reply, context: updated, latencyMs });
  } catch (err) {
    next(err);
  }
}


