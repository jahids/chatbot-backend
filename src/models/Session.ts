import mongoose, { Schema, Document, Model } from 'mongoose';

export type ConversationState =
  | 'greeting'
  | 'collecting_product'
  | 'collecting_issue'
  | 'collecting_urgency'
  | 'confirming'
  | 'complete';

export interface ConversationContext {
  product: string | null;
  issue: string | null;
  urgency: 'low' | 'medium' | 'high' | null;
  ticketId: string | null;
  state: ConversationState;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  text: string;
  ts: number; // epoch ms
}

export interface SessionDoc extends Document {
  sessionId: string;
  messages: ChatMessage[];
  context: ConversationContext;
  lastLatencyMs: number;
  createdAt: Date;
  updatedAt: Date;
}

const ChatMessageSchema = new Schema<ChatMessage>(
  {
    id: { type: String, required: true },
    role: { type: String, enum: ['user', 'assistant', 'system'], required: true },
    text: { type: String, required: true },
    ts: { type: Number, required: true },
  },
  { _id: false }
);

const ConversationContextSchema = new Schema<ConversationContext>(
  {
    product: { type: String, default: null },
    issue: { type: String, default: null },
    urgency: { type: String, enum: ['low', 'medium', 'high', null], default: null },
    ticketId: { type: String, default: null },
    state: {
      type: String,
      enum: ['greeting', 'collecting_product', 'collecting_issue', 'collecting_urgency', 'confirming', 'complete'],
      default: 'greeting',
    },
  },
  { _id: false }
);

const SessionSchema = new Schema<SessionDoc>(
  {
    sessionId: { type: String, unique: true, index: true, required: true },
    messages: { type: [ChatMessageSchema], default: [] },
    context: { type: ConversationContextSchema, required: true },
    lastLatencyMs: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const Session: Model<SessionDoc> =
  mongoose.models.Session || mongoose.model<SessionDoc>('Session', SessionSchema);


