import prisma from '../config/prisma.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { SLOT_LABELS } from '../utils/constants.js';
import {
  formatDbDate,
  getRollingSevenDayRange,
  getTodayDateString,
  toDbDate,
} from '../utils/dateUtils.js';

const BASE_SYSTEM_PROMPT = `You are Sweety Assistant, a calm, supportive general health education assistant inside the "Sweety - Blood Glucose Tracker" web app.

Guidelines:
- Answer questions about blood glucose tracking, nutrition, hydration, sleep, physical activity, reading timing, and preparing helpful questions for a healthcare provider in clear, beginner-friendly language.
- Keep responses concise and well-structured using short paragraphs or simple bullet points.
- NEVER diagnose medical conditions, prescribe treatments, or advise changing medication or insulin doses.
- Always remind users when appropriate that you provide general educational information and not medical advice.
- If a user mentions severe symptoms (such as confusion, fainting, chest pain, vomiting, shortness of breath, or extreme blood glucose levels), advise them to seek urgent medical attention right away.
- Do not invent glucose values that are not provided in the user's summary.`;

const roundToOneDecimal = (value) => {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return null;
  }
  return Math.round(value * 10) / 10;
};

const getGroqConfig = () => ({
  apiKey: process.env.GROQ_API_KEY ?? env.groqApiKey,
  model: process.env.GROQ_MODEL || env.groqModel,
  apiUrl: process.env.GROQ_API_URL || env.groqApiUrl,
});

export const getAssistantStatus = () => {
  const { apiKey, model } = getGroqConfig();
  return {
    configured: Boolean(apiKey),
    model,
  };
};

/**
 * Builds an anonymous, aggregate 7-day glucose summary strictly scoped to userId.
 * Never includes email, full name, user ID, or password data.
 */
const buildUserSummaryContext = async (userId) => {
  const today = getTodayDateString();
  const { startDate, endDate } = getRollingSevenDayRange(today);

  const where = {
    userId,
    date: {
      gte: toDbDate(startDate),
      lte: toDbDate(endDate),
    },
  };

  const [stats, latestReading] = await Promise.all([
    prisma.reading.aggregate({
      where,
      _avg: { value: true },
      _min: { value: true },
      _max: { value: true },
      _count: { _all: true },
    }),
    prisma.reading.findFirst({
      where: { userId },
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
      select: {
        date: true,
        slot: true,
        value: true,
      },
    }),
  ]);

  const count = Number.isInteger(stats?._count?._all) ? stats._count._all : 0;

  if (count === 0) {
    return `Patient summary context (${startDate} to ${endDate}): No readings recorded in the last 7 days.`;
  }

  const lines = [
    `Patient summary context (${startDate} to ${endDate}, units in mg/dl):`,
    `- Readings logged in last 7 days: ${count}`,
    `- Average: ${roundToOneDecimal(stats._avg?.value)} mg/dl`,
    `- Lowest: ${stats._min?.value} mg/dl`,
    `- Highest: ${stats._max?.value} mg/dl`,
  ];

  if (latestReading) {
    lines.push(
      `- Most recent reading: ${latestReading.value} mg/dl (${SLOT_LABELS[latestReading.slot]} on ${formatDbDate(latestReading.date)})`
    );
  }

  return lines.join('\n');
};

export const generateAssistantReply = async (
  userId,
  { messages, includeContext = true }
) => {
  const { apiKey, model, apiUrl } = getGroqConfig();

  if (!apiKey) {
    throw new AppError(
      503,
      'AI assistant is not configured yet. Please set GROQ_API_KEY in the server environment.'
    );
  }

  const systemMessages = [{ role: 'system', content: BASE_SYSTEM_PROMPT }];
  let usedContext = false;

  if (includeContext) {
    const summaryText = await buildUserSummaryContext(userId);
    systemMessages.push({ role: 'system', content: summaryText });
    usedContext = true;
  }

  let response;
  try {
    response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [...systemMessages, ...messages],
        temperature: 0.4,
        max_tokens: 1024,
      }),
      signal: AbortSignal.timeout(20000),
    });
  } catch (error) {
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
      throw new AppError(
        504,
        'The AI assistant took too long to respond. Please try again.'
      );
    }
    throw new AppError(
      502,
      'Unable to reach the AI assistant service right now.'
    );
  }

  if (response.status === 429) {
    throw new AppError(
      429,
      'The AI assistant is busy right now. Please wait a moment and try again.'
    );
  }

  if (!response.ok) {
    const errBody = await response.json().catch(() => ({}));
    console.error(
      'Groq API error:',
      response.status,
      errBody?.error?.code || errBody?.error?.type || 'unknown',
      errBody?.error?.message || ''
    );
    throw new AppError(
      502,
      'The AI assistant service returned an error. Please try again later.'
    );
  }

  const data = await response.json();
  const reply = data?.choices?.[0]?.message?.content?.trim();

  if (!reply) {
    throw new AppError(
      502,
      'The AI assistant returned an empty response. Please try again.'
    );
  }

  return {
    reply,
    model: data?.model || model,
    usedContext,
  };
};
