import { GoogleGenAI, Type } from '@google/genai';
import {
  COUNTRY_DIRECTORY,
  searchMarketplaceNumbers,
  type MarketplaceNumber,
} from '../telecom/providers.ts';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export interface SmartSearchResponse {
  interpretedCriteria: {
    countryCode?: string;
    cityOrRegion?: string;
    maxMonthlyPrice?: number;
    numberType?: string;
    voiceRequired: boolean;
    smsRequired: boolean;
    mmsRequired: boolean;
  };
  summary: string;
  recommendations: MarketplaceNumber[];
  alternatives: MarketplaceNumber[];
  mode: 'gemini' | 'deterministic_fallback';
}

export async function runAiSmartNumberSearch(naturalQuery: string): Promise<SmartSearchResponse> {
  const ai = getGeminiClient();
  let criteria: SmartSearchResponse['interpretedCriteria'] = {
    voiceRequired: false,
    smsRequired: false,
    mmsRequired: false,
  };
  let summary = '';
  let mode: 'gemini' | 'deterministic_fallback' = 'deterministic_fallback';

  if (ai) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Parse this virtual phone number marketplace search query into structured search filters.
Available country codes: ${COUNTRY_DIRECTORY.map((c) => `${c.code} (${c.name})`).join(', ')}.
Available number types: local, toll_free, national, mobile, business, vanity.
User query: "${naturalQuery}"`,
        config: {
          systemInstruction:
            'You are a telecom inventory query parser for Global Number Hub. Never invent phone numbers or prices. Extract only filter parameters present or clearly implied in the user query.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              countryCode: { type: Type.STRING, description: 'ISO 2-letter country code if specified' },
              cityOrRegion: { type: Type.STRING, description: 'City, state, or region name if specified' },
              maxMonthlyPrice: { type: Type.NUMBER, description: 'Maximum monthly USD price budget if specified' },
              numberType: { type: Type.STRING, description: 'One of local, toll_free, national, mobile, business, vanity' },
              voiceRequired: { type: Type.BOOLEAN },
              smsRequired: { type: Type.BOOLEAN },
              mmsRequired: { type: Type.BOOLEAN },
              explanation: { type: Type.STRING, description: 'Concise 1-sentence summary of what the user is looking for' },
            },
            required: ['voiceRequired', 'smsRequired', 'mmsRequired', 'explanation'],
          },
        },
      });
      const parsed = JSON.parse((response.text ?? '{}').trim()) as {
        countryCode?: string;
        cityOrRegion?: string;
        maxMonthlyPrice?: number;
        numberType?: string;
        voiceRequired: boolean;
        smsRequired: boolean;
        mmsRequired: boolean;
        explanation: string;
      };
      criteria = {
        countryCode: parsed.countryCode || undefined,
        cityOrRegion: parsed.cityOrRegion || undefined,
        maxMonthlyPrice: parsed.maxMonthlyPrice || undefined,
        numberType: parsed.numberType || undefined,
        voiceRequired: Boolean(parsed.voiceRequired),
        smsRequired: Boolean(parsed.smsRequired),
        mmsRequired: Boolean(parsed.mmsRequired),
      };
      summary = parsed.explanation || '';
      mode = 'gemini';
    } catch (err) {
      console.error('Gemini smart search parsing error:', err);
    }
  }

  // Deterministic keyword fallback if GEMINI_API_KEY is unset or call errored
  if (mode === 'deterministic_fallback') {
    const q = naturalQuery.toLowerCase();
    for (const c of COUNTRY_DIRECTORY) {
      if (q.includes(c.name.toLowerCase()) || q.includes(` ${c.code.toLowerCase()} `)) {
        criteria.countryCode = c.code;
        break;
      }
    }
    if (q.includes('london')) {
      criteria.countryCode = 'GB';
      criteria.cityOrRegion = 'London';
    } else if (q.includes('us ') || q.includes('american') || q.includes('new york')) {
      criteria.countryCode = 'US';
    } else if (q.includes('canadian') || q.includes('toronto')) {
      criteria.countryCode = 'CA';
    }
    const priceMatch = q.match(/(?:under|below|max|\$)\s*(\d+(?:\.\d+)?)/);
    if (priceMatch) criteria.maxMonthlyPrice = Number(priceMatch[1]);
    if (q.includes('toll-free') || q.includes('toll free') || q.includes('800')) criteria.numberType = 'toll_free';
    if (q.includes('business') || q.includes('support')) criteria.numberType = criteria.numberType || 'business';
    if (q.includes('voice') || q.includes('call')) criteria.voiceRequired = true;
    if (q.includes('sms') || q.includes('text') || q.includes('messag')) criteria.smsRequired = true;
    summary = 'Matched verified marketplace inventory using structured search filters.';
  }

  // Query real inventory with parsed criteria
  const primary = await searchMarketplaceNumbers({
    countryCode: criteria.countryCode,
    city: criteria.cityOrRegion,
    maxMonthlyPrice: criteria.maxMonthlyPrice,
    numberType: criteria.numberType,
    voice: criteria.voiceRequired,
    sms: criteria.smsRequired,
    mms: criteria.mmsRequired,
    sort: 'lowest_price',
    pageSize: 6,
  });

  // If city filter yielded 0, relax city filter for alternatives
  let alternatives: MarketplaceNumber[] = [];
  if (primary.items.length < 3) {
    const alt = await searchMarketplaceNumbers({
      countryCode: criteria.countryCode,
      voice: criteria.voiceRequired,
      sms: criteria.smsRequired,
      sort: 'most_popular',
      pageSize: 4,
    });
    const seen = new Set(primary.items.map((i) => i.id));
    alternatives = alt.items.filter((i) => !seen.has(i.id));
  }

  return {
    interpretedCriteria: criteria,
    summary,
    recommendations: primary.items,
    alternatives,
    mode,
  };
}

export async function runAiSupportAssistant(params: {
  message: string;
  history: Array<{ role: 'user' | 'assistant'; text: string }>;
  userContext: {
    email: string;
    planId: string;
    verificationStatus: string;
    activeNumbersCount: number;
  };
}): Promise<{ reply: string; suggestTicketEscalation: boolean }> {
  const ai = getGeminiClient();
  const q = params.message.toLowerCase();
  const suggestTicketEscalation =
    q.includes('refund') || q.includes('human') || q.includes('agent') || q.includes('escalat') || q.includes('approve');

  if (!ai) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }

  const systemInstruction = `You are the Global Number Hub Assistant, an official customer support AI for Global Number Hub.
Authenticated user context (use ONLY these verified facts):
- Email: ${params.userContext.email}
- Active Plan: ${params.userContext.planId}
- Verification Status: ${params.userContext.verificationStatus}
- Active Virtual Numbers: ${params.userContext.activeNumbersCount}

Strict Guardrails:
1. NEVER promise or perform identity verification approvals, issue refunds, or transfer phone number ownership. Direct the user to human Support Ticket escalation for those actions.
2. NEVER guarantee that virtual numbers work for third-party bank or social media OTP/verification codes; explain clearly that third-party platforms may block VoIP/virtual numbers.
3. NEVER invent prices, carrier coverage, or unpublished features. Mention that country availability and KYC rules vary by jurisdiction (e.g., Germany, UK, France, UAE, Japan require regulatory verification).
4. Keep answers concise, structured, and actionable.`;

  const contents = [
    ...params.history.slice(-6).map((h) => ({
      role: h.role === 'user' ? ('user' as const) : ('model' as const),
      parts: [{ text: h.text }],
    })),
    { role: 'user' as const, parts: [{ text: params.message }] },
  ];

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents,
    config: { systemInstruction },
  });

  return {
    reply: response.text || 'I could not generate a response. Please open a human support ticket if you need direct assistance.',
    suggestTicketEscalation,
  };
}

export async function runAiUsageInsights(usageSummary: {
  activeNumbers: number;
  monthlySpendUsd: number;
  totalSms: number;
  deliveredSms: number;
  totalCalls: number;
  missedCalls: number;
  avgCallDurationSec: number;
}): Promise<{ insights: string[] }> {
  const ai = getGeminiClient();
  if (!ai) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Analyze these verified telecom usage metrics for a Global Number Hub customer and return 3 concise, factual operational recommendations:
${JSON.stringify(usageSummary)}`,
    config: {
      systemInstruction:
        'Provide 3 concise, grounded operational insights based strictly on the provided numbers. Do not invent numbers not present in the input.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          insights: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: ['insights'],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{"insights":[]}').trim()) as { insights?: string[] };
  return { insights: parsed.insights || [] };
}
