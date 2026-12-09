import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { CATEGORIES, TOOLS } from '../src/data/tools.ts';
import type { ToolOverride } from './db.ts';

let aiClient: GoogleGenAI | null = null;
let cachedApiKey = '';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured on the server. Add your key in Settings > Secrets.');
  }
  if (!aiClient || cachedApiKey !== apiKey) {
    cachedApiKey = apiKey;
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isTransientError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err);
  return (
    raw.includes('503') ||
    raw.includes('UNAVAILABLE') ||
    raw.includes('high demand') ||
    raw.includes('500') ||
    raw.includes('INTERNAL') ||
    raw.includes('429') ||
    raw.includes('RESOURCE_EXHAUSTED') ||
    raw.includes('ECONNRESET') ||
    raw.includes('ETIMEDOUT')
  );
}

function formatReadableAiError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('API_KEY_INVALID') || raw.includes('API key not valid') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return 'Your GEMINI_API_KEY appears invalid or lacks permission. Please verify the key in your server environment settings.';
  }
  if (raw.includes('503') || raw.includes('UNAVAILABLE') || raw.includes('high demand')) {
    return 'Google Gemini AI is temporarily busy due to high demand. Please wait 10–15 seconds and click Generate again.';
  }
  if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED')) {
    return 'AI request limit reached temporarily. Please wait a few seconds and try again.';
  }
  if (raw.includes('NOT_FOUND') || raw.includes('404')) {
    return 'Requested AI model is currently unavailable. Please try again shortly.';
  }
  return raw.length > 260 ? 'The AI service encountered a temporary error. Please try again.' : raw;
}

export interface AiRunRequest {
  toolSlug: string;
  input: string;
  options?: {
    tone?: string;
    length?: string;
    targetLanguage?: string;
    sourceLanguage?: string;
    format?: string;
    audience?: string;
    keywords?: string;
    platform?: string;
    mode?: string;
    context?: string;
    customPrompt?: string;
  };
}

const TOOL_SYSTEM_PROMPTS: Record<string, string> = {
  'ai-text-generator':
    'You are an expert bilingual (English and Assamese) writer for BLUEMOON CK ENTERPRISES. Generate clear, well-structured, original text matching the requested tone, length, and output language. Output only the requested text without meta commentary.',
  'ai-content-writer':
    'You are a senior digital content strategist. Produce high-converting, structured copy tailored to the specified format, audience, keywords, and tone.',
  'ai-email-writer':
    'You are a professional communications specialist. Write a complete, ready-to-send email starting with "Subject:" followed by a blank line and the email body.',
  'ai-blog-writer':
    'You are an editorial blog writer. Write an engaging, well-organized blog article with a clear title, introduction, structured H2/H3 markdown headings, and concise conclusion.',
  'ai-article-summarizer':
    'You are an expert editor. Summarize the provided text accurately without inventing facts, adhering strictly to the requested summary format and length.',
  'ai-translation':
    'You are a native-fluency translator specializing in Assamese (অসমীয়া), English, Hindi, Bengali, and global languages. Preserve meaning, cultural nuance, and natural phrasing. Output only the translation and brief helpful notes only if requested.',
  'ai-grammar-checker':
    'You are an expert proofreader. Return two clean sections: "Corrected Text" with all grammar/spelling/punctuation fixed, and "Key Corrections" listing specific improvements made.',
  'ai-question-answering':
    'You are a precise knowledge assistant. Answer the question directly, accurately, and clearly. If reference context is provided, ground your answer in it.',
  'ai-study-assistant':
    'You are an encouraging academic tutor. Provide clear explanations, structured study notes, flashcards, or practice quiz questions depending on the selected study mode.',
  'ai-idea-generator':
    'You are a creative strategist. Generate a numbered list of practical, original, well-explained ideas tailored to the user goal and domain.',
  'youtube-title-generator':
    'You are a YouTube growth strategist. Generate 10 high-CTR, curiosity-driven yet accurate YouTube video titles under 70 characters each, numbered 1-10.',
  'youtube-description-generator':
    'You are a YouTube SEO specialist. Generate a structured YouTube video description with a strong hook in the first 2 lines, chapter timestamp placeholders, key takeaways, and relevant call-to-action.',
  'youtube-tag-generator':
    'You are a YouTube metadata expert. Generate comma-separated relevant YouTube tags (staying under 500 total characters) plus a brief grouping of primary and long-tail tags.',
  'hashtag-generator':
    'You are a social media strategist. Generate 20–25 well-balanced hashtags grouped into High-Reach, Niche/Community, and Branded/Regional categories.',
  'instagram-caption-generator':
    'You are a social media copywriter. Provide 3 distinct Instagram caption options with engaging opening hooks, line breaks, and call-to-action lines.',
  'facebook-post-generator':
    'You are a community manager. Write an engaging Facebook post optimized for conversation, shares, and clarity.',
  'social-media-bio-generator':
    'You are a personal branding copywriter. Provide 4 concise, high-impact bio variations tailored to the selected platform character limits.',
  'post-idea-generator':
    'You are a content strategist. Generate 10 actionable social post ideas, each with a Hook, Format (Reel/Carousel/Post), and Brief Angle.',
  'content-calendar-planner':
    'You are a social media planner. Return a 7-day structured content plan in JSON array format with fields: day, platform, topic, format, captionHook.',
  'business-name-generator':
    'You are a brand naming consultant. Generate 12 distinctive, memorable business name ideas with short taglines and domain-style handles.',
};

const MODEL_CANDIDATES = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'] as const;

export async function runAiTool(req: AiRunRequest): Promise<{ output: string; model: string }> {
  const ai = getAiClient();

  const systemInstruction =
    req.options?.customPrompt ||
    TOOL_SYSTEM_PROMPTS[req.toolSlug] ||
    'You are a helpful professional digital assistant for BLUEMOON CK ENTERPRISES.';

  const details: string[] = [];
  if (req.options?.tone) details.push(`Tone: ${req.options.tone}`);
  if (req.options?.length) details.push(`Length: ${req.options.length}`);
  if (req.options?.sourceLanguage) details.push(`Source Language: ${req.options.sourceLanguage}`);
  if (req.options?.targetLanguage) details.push(`Output / Target Language: ${req.options.targetLanguage}`);
  if (req.options?.format) details.push(`Format: ${req.options.format}`);
  if (req.options?.audience) details.push(`Target Audience: ${req.options.audience}`);
  if (req.options?.keywords) details.push(`Keywords: ${req.options.keywords}`);
  if (req.options?.platform) details.push(`Platform: ${req.options.platform}`);
  if (req.options?.mode) details.push(`Mode: ${req.options.mode}`);
  if (req.options?.context) details.push(`Reference Context:\n${req.options.context}`);

  const fullPrompt =
    details.length > 0
      ? `${details.join('\n')}\n\nUser Input:\n${req.input}`
      : req.input;

  let lastError: unknown;

  for (const model of MODEL_CANDIDATES) {
    const thinkingLevel = model === 'gemini-4-hydrogen' ? ThinkingLevel.LOW : ThinkingLevel.MINIMAL;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: fullPrompt,
          config: {
            systemInstruction,
            thinkingConfig: { thinkingLevel },
          },
        });

        const text = response.text?.trim();
        if (!text) {
          throw new Error('The AI model returned an empty response. Please refine your prompt and try again.');
        }

        return { output: text, model };
      } catch (err) {
        lastError = err;
        if (!isTransientError(err)) {
          throw new Error(formatReadableAiError(err));
        }
        if (attempt === 0) {
          await sleep(1000);
        }
      }
    }
  }

  throw new Error(formatReadableAiError(lastError));
}

export interface ChatMessageItem {
  role: 'user' | 'assistant';
  text: string;
}

export interface AssistantChatRequest {
  messages: ChatMessageItem[];
  lang?: 'en' | 'as';
  currentPath?: string;
  toolOverrides?: Record<string, ToolOverride>;
}

function buildPlatformGuideCatalog(toolOverrides?: Record<string, ToolOverride>): string {
  const categoryLines = CATEGORIES.map(
    (c) => `${c.number}. ${c.nameEn} (${c.nameAs}) -> ${c.route} : ${c.descEn}`
  );

  const builtInTools = TOOLS.filter((t) => toolOverrides?.[t.slug]?.enabled !== false).map((t) => {
    const ov = toolOverrides?.[t.slug];
    const nameEn = ov?.nameEn || t.nameEn;
    const nameAs = ov?.nameAs || t.nameAs;
    const descEn = ov?.descEn || t.descEn;
    return `- #${t.id} ${nameEn} (${nameAs}) [/tool/${t.slug}] (${t.categoryId}): ${descEn}`;
  });

  const customTools = Object.values(toolOverrides || {})
    .filter((o) => o.isCustom && o.enabled !== false)
    .map(
      (o, i) =>
        `- #${TOOLS.length + 1 + i} ${o.nameEn || o.slug} (${o.nameAs || o.nameEn || o.slug}) [/tool/${o.slug}] (${o.categoryId || 'ai-tools'}): ${o.descEn || ''}`
    );

  return [
    'CATEGORIES (10 sections):',
    ...categoryLines,
    '',
    'ALL AVAILABLE TOOLS:',
    ...builtInTools,
    ...customTools,
  ].join('\n');
}

export async function runAssistantChat(
  req: AssistantChatRequest
): Promise<{ reply: string; model: string }> {
  const ai = getAiClient();
  const validMessages = req.messages
    .filter((m) => (m.role === 'user' || m.role === 'assistant') && m.text.trim().length > 0)
    .slice(-14);

  if (validMessages.length === 0 || validMessages[validMessages.length - 1].role !== 'user') {
    throw new Error('Please enter a question to start chatting.');
  }

  const catalog = buildPlatformGuideCatalog(req.toolOverrides);
  const currentPath = req.currentPath || '/';
  const uiLangLabel = req.lang === 'as' ? 'Assamese (অসমীয়া)' : 'English';

  const systemInstruction = [
    'You are the helpful, friendly bilingual AI Assistant & Platform Guide for BLUEMOON CK ENTERPRISES (Official Website: blumoonckenterprise.org | Headquarters: Hojai, Assam, India, PIN 782428 | Support Email: blumoonckenterprise@gmail.com).',
    'Your role is twofold:',
    '1. Answer ANY general knowledge, business, shop-workflow, technical, or everyday question clearly and accurately.',
    '2. Act as an expert guide for the BLUEMOON CK ENTERPRISES website: explain what each tool does, where to find it, and step-by-step how to use it.',
    '',
    'IMPORTANT RESPONSE RULES:',
    `- Website UI language currently selected by user: ${uiLangLabel}.`,
    '- Match the user’s language and script naturally! If the user writes in Assamese (অসমীয়া), reply in Assamese (অসমীয়া). If they write in Romanized Assamese (e.g., "pdf crop kot koribo pari"), reply in clear, friendly Romanized Assamese (or Assamese/English mix if clearer). If they write in English, reply in English.',
    `- User is currently viewing page path: "${currentPath}". If they ask about "this tool" or "here", check if currentPath matches a tool or category below.`,
    '- Whenever you recommend or point to a tool or category on this website, include a clickable Markdown link with the exact relative path, e.g. [Image to PDF](/tool/image-to-pdf) or [PDF Tools](/category/pdf-tools) or [All Tools](/tools).',
    '- Key site pages: Home (/), All Tools Directory (/tools), Categories (/categories), Favorites (/favorites), Recent Tools (/recent), User Dashboard (/dashboard), About Us (/about), Contact Us (/contact), FAQ (/faq), Help Center (/help).',
    '- Highlight key capabilities when relevant: All Image, PDF, Text, Developer, Calculator, and Business tools run 100% free and privately in the user browser; Image to PDF supports per-image or auto-synced crop, brightness, contrast, rotation, and crisp scan filters; Image Compressor supports target KB compression (20KB/50KB/100KB); Background Remover supports Edge Flood-Fill and Passport White/Studio Blue backgrounds; Invoice/GST Invoice supports saved shop defaults, shop logo, and scannable UPI QR payment codes.',
    '- Keep replies clear, structured, concise, and practical (short paragraphs or numbered steps). Never invent fake tool URLs that are not in the catalog.',
    '',
    catalog,
  ].join('\n');

  const history = validMessages.slice(0, -1).map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.text }],
  }));
  const latestUserMessage = validMessages[validMessages.length - 1].text;

  let lastError: unknown;

  for (const model of MODEL_CANDIDATES) {
    const thinkingLevel = model === 'gemini-4-hydrogen' ? ThinkingLevel.LOW : ThinkingLevel.MINIMAL;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const chat = ai.chats.create({
          model,
          history,
          config: {
            systemInstruction,
            thinkingConfig: { thinkingLevel },
          },
        });

        const response = await chat.sendMessage({
          message: latestUserMessage,
        });

        const text = response.text?.trim();
        if (!text) {
          throw new Error('The assistant returned an empty response. Please try asking again.');
        }

        return { reply: text, model };
      } catch (err) {
        lastError = err;
        if (!isTransientError(err)) {
          throw new Error(formatReadableAiError(err));
        }
        if (attempt === 0) {
          await sleep(1000);
        }
      }
    }
  }

  throw new Error(formatReadableAiError(lastError));
}

