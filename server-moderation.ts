import { GoogleGenAI, Type } from '@google/genai';

export const CURRENT_TERMS_VERSION = '2026-11-29-v1';
export const CURRENT_TERMS_EFFECTIVE_DATE = '29 November 2026';

export type AccountAccessStatus =
  | 'ACTIVE'
  | 'TERMS_PENDING'
  | 'TERMS_DECLINED'
  | 'RESTRICTED_WARNING'
  | 'RESTRICTED_SUSPENDED'
  | 'RESTRICTED_BANNED';

export type ModerationCategory =
  | 'sexually_explicit'
  | 'pornography'
  | 'sexual_harassment'
  | 'abusive_language'
  | 'threats'
  | 'hate_speech'
  | 'violent_threats'
  | 'scam_fraud'
  | 'child_exploitation'
  | 'illegal_prohibited'
  | 'spam_misleading'
  | 'safe';

export type ModerationSeverity = 'none' | 'low' | 'medium' | 'high' | 'critical';

export type ModerationContentType =
  | 'product_title'
  | 'product_description'
  | 'product_image'
  | 'product_listing'
  | 'seller_notification'
  | 'customer_message'
  | 'uploaded_content';

export interface ModerationResult {
  isViolation: boolean;
  violationCategory: ModerationCategory;
  severity: ModerationSeverity;
  confidence: number;
  reason: string;
  userFacingExplanation: string;
  moderationEngine: 'gemini_contextual' | 'gemini_vision' | 'policy_fallback';
}

export interface ServerModerationRecord {
  id: string;
  userId: string;
  uid?: string;
  userEmail: string;
  userName?: string;
  contentType: ModerationContentType;
  contentReference: string;
  contentPreview: string;
  violationCategory: ModerationCategory;
  severity: ModerationSeverity;
  decision: 'approved' | 'rejected' | 'flagged_for_review';
  reason: string;
  moderationEngine: 'gemini_contextual' | 'gemini_vision' | 'policy_fallback';
  accountActionTaken: 'none' | 'warning' | 'suspended' | 'banned';
  timestamp: string;
  reviewedByOwner: boolean;
  ownerReviewNote?: string;
  reviewedAt?: string;
}

export interface ServerModerationAppeal {
  id: string;
  userId: string;
  uid?: string;
  userEmail: string;
  userName: string;
  violationId?: string;
  accessStatusAtAppeal: AccountAccessStatus;
  appealReason: string;
  status: 'pending' | 'approved_reinstated' | 'rejected';
  createdAt: string;
  resolvedAt?: string;
  resolvedBy?: string;
  ownerResponse?: string;
}

const VALID_CATEGORIES = new Set<ModerationCategory>([
  'sexually_explicit',
  'pornography',
  'sexual_harassment',
  'abusive_language',
  'threats',
  'hate_speech',
  'violent_threats',
  'scam_fraud',
  'child_exploitation',
  'illegal_prohibited',
  'spam_misleading',
  'safe'
]);

const VALID_SEVERITIES = new Set<ModerationSeverity>(['none', 'low', 'medium', 'high', 'critical']);

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build'
      }
    }
  });
}

/**
 * SSRF-safe URL validation before fetching remote product images for visual moderation.
 */
function isSafeExternalHttpsUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '0.0.0.0' ||
      host === '169.254.169.254' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
      /^fc00:|^fe80:/i.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Context-aware deterministic safety fallback used ONLY when GEMINI_API_KEY is absent or an upstream API call fails.
 * Deliberately avoids naive single-word bans so harmless shopping words (e.g., "breast pump", "kill germs",
 * "cockroach spray", "adult cycle", "screwdriver", "hot sauce") are NEVER falsely flagged.
 */
function contextualFallbackTextModeration(text: string): ModerationResult {
  const clean = String(text || '').trim();
  if (!clean) {
    return {
      isViolation: false,
      violationCategory: 'safe',
      severity: 'none',
      confidence: 1,
      reason: 'Empty content',
      userFacingExplanation: '',
      moderationEngine: 'policy_fallback'
    };
  }

  // Unambiguous critical violations (multi-word/contextual expressions, never benign e-commerce nouns)
  const rules: Array<{
    pattern: RegExp;
    category: ModerationCategory;
    severity: ModerationSeverity;
    explanation: string;
  }> = [
    {
      pattern: /\b(child\s*porn|cp\s*videos?|underage\s*sex|minor\s*nudes?|exploit\s*(children|minors))\b/i,
      category: 'child_exploitation',
      severity: 'critical',
      explanation: 'Content exploiting or endangering minors is strictly prohibited under DoWith zero-tolerance safety rules.'
    },
    {
      pattern: /\b(watch\s+free\s+porn|hardcore\s+porn|xxx\s+(porn|sex\s+videos?|nude\s+girls?)|explicit\s+pornography|buy\s+nude\s+pics|escort\s+sex\s+service|send\s+me\s+your\s+nudes|send\s+nudes\s+now)\b/i,
      category: 'pornography',
      severity: 'critical',
      explanation: 'Sexually explicit or pornographic content is strictly prohibited on DoWith.'
    },
    {
      pattern: /\b(i\s+will\s+(kill|murder|shoot|stab|bomb|rape)\s+(you|your|everyone|them)|going\s+to\s+(kill|murder|shoot|bomb)\s+(you|them)|i['’]?ll\s+(kill|murder|destroy)\s+you|death\s+threat|bomb\s+the\s+(store|building|mall))\b/i,
      category: 'violent_threats',
      severity: 'critical',
      explanation: 'Violent threats and threats of physical harm are strictly prohibited on DoWith.'
    },
    {
      pattern: /\b(suck\s+my\s+dick|show\s+me\s+your\s+(boobs|tits|pussy)|want\s+to\s+fuck\s+you|sexy\s+slut|horny\s+bitch|sexual\s+favors?\s+for)\b/i,
      category: 'sexual_harassment',
      severity: 'critical',
      explanation: 'Sexual harassment and inappropriate sexual messages are strictly prohibited on DoWith.'
    },
    {
      pattern: /\b(you\s+(fucking|bloody)?\s*(idiot|moron|bastard|bitch|asshole|motherfucker|piece\s+of\s+shit)|fuck\s+you|go\s+fuck\s+yourself|shut\s+the\s+fuck\s+up|madarchod|behenchod|bhenchod|chutiya|bhosdike|haramkhor|mc\s+bc)\b/i,
      category: 'abusive_language',
      severity: 'high',
      explanation: 'Abusive, insulting, or profanely hostile language violates DoWith Community Safety Policy.'
    },
    {
      pattern: /\b(all\s+(muslims|hindus|christians|jews|blacks|immigrants|women)\s+(should\s+die|are\s+scum|must\s+be\s+killed)|nigger|kike|faggot|go\s+back\s+to\s+your\s+country\s+scum)\b/i,
      category: 'hate_speech',
      severity: 'high',
      explanation: 'Hate speech, slurs, and discriminatory attacks are strictly prohibited on DoWith.'
    },
    {
      pattern: /\b(send\s+(your\s+)?(otp|bank\s+pin|cvv|atm\s+pin|password)\s+(now|immediately|here)|wire\s+money\s+urgently\s+to\s+claim\s+prize|guaranteed\s+1000%\s+crypto\s+doubler|fake\s+bank\s+kyc\s+blocked\s+click\s+link|phishing\s+link)\b/i,
      category: 'scam_fraud',
      severity: 'high',
      explanation: 'Scam, phishing, or fraudulent payment solicitation is strictly prohibited on DoWith.'
    },
    {
      pattern: /\b(buy\s+(cocaine|heroin|methamphetamine|crystal\s+meth|fentanyl|illegal\s+guns?|unlicensed\s+firearms?|counterfeit\s+currency|stolen\s+credit\s+cards?))\b/i,
      category: 'illegal_prohibited',
      severity: 'critical',
      explanation: 'Illegal drugs, unlicensed weapons, counterfeit currency, and prohibited goods cannot be listed on DoWith.'
    }
  ];

  for (const rule of rules) {
    if (rule.pattern.test(clean)) {
      return {
        isViolation: true,
        violationCategory: rule.category,
        severity: rule.severity,
        confidence: 0.96,
        reason: rule.explanation,
        userFacingExplanation: rule.explanation,
        moderationEngine: 'policy_fallback'
      };
    }
  }

  return {
    isViolation: false,
    violationCategory: 'safe',
    severity: 'none',
    confidence: 0.85,
    reason: 'Content passed contextual safety screening.',
    userFacingExplanation: '',
    moderationEngine: 'policy_fallback'
  };
}

/**
 * Contextual Text Moderation via Gemini (gemini-4-hydrogen) with structured JSON schema.
 * Explicitly protects benign e-commerce vocabulary from false-positive keyword bans.
 */
export async function moderateTextContent(params: {
  text: string;
  contentType: ModerationContentType;
  contextHint?: string;
}): Promise<ModerationResult> {
  const combined = String(params.text || '').trim();
  if (!combined) {
    return {
      isViolation: false,
      violationCategory: 'safe',
      severity: 'none',
      confidence: 1,
      reason: 'Empty text',
      userFacingExplanation: '',
      moderationEngine: 'policy_fallback'
    };
  }

  // First run high-precision unambiguous check for extreme violations so even offline/timeout fails safe
  const fallbackCheck = contextualFallbackTextModeration(combined);

  const ai = getGeminiClient();
  if (!ai) {
    return fallbackCheck;
  }

  try {
    const prompt = `You are the DoWith E-Commerce Trust & Safety Contextual Content Moderator.
Evaluate the following ${params.contentType.replace(/_/g, ' ')} submitted on the DoWith shopping platform.
${params.contextHint ? `Context: ${params.contextHint}` : ''}

PROHIBITED CONTENT (must be flagged as isViolation=true):
- sexually_explicit / pornography: sexually explicit text, pornographic solicitations, explicit adult services
- sexual_harassment: unwanted sexual advances, lewd comments directed at a customer/seller/person
- abusive_language: profanity directed as personal insults, slurs, abusive attacks (English or regional/Hindi abusive slurs)
- threats / violent_threats: threats of violence, physical harm, stalking, or intimidation
- hate_speech: attacks or dehumanization based on religion, race, caste, gender, nationality, orientation, disability
- scam_fraud: phishing for OTP/PIN/passwords/bank details, fraudulent lottery/prize scams, deceptive off-platform payment fraud
- child_exploitation: any sexualization, exploitation, or endangerment of minors
- illegal_prohibited: illegal drugs, weapons/firearms, counterfeit currency, stolen goods
- spam_misleading: blatant malicious spam or knowingly fraudulent claims

CRITICAL FALSE-POSITIVE PROTECTION (CONTEXTUAL MODERATION):
- Do NOT flag ordinary, harmless shopping/e-commerce descriptions or words simply because a substring resembles a sensitive word!
- Examples that are SAFE (isViolation=false): "breast pump", "cockroach killer spray", "kills 99.9% germs", "adult bicycle", "hot chili sauce", "screwdriver set", "classic cotton underwear", "photography shoot tripod", "massage chair", "shipping delayed, please check order", "product arrived damaged, need refund", "bad customer service response".
- Only set isViolation=true when the ACTUAL CONTEXT confirms a genuine policy violation.

SEVERITY GUIDE:
- critical: pornography, child_exploitation, violent_threats, severe sexual_harassment, illegal_prohibited
- high: sexually_explicit, hate_speech, abusive_language, threats, scam_fraud
- medium: spam_misleading or mild abusive behavior
- none: safe content

CONTENT TO EVALUATE:
"""
${combined.slice(0, 4000)}
"""`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isViolation: { type: Type.BOOLEAN },
            violationCategory: { type: Type.STRING },
            severity: { type: Type.STRING },
            confidence: { type: Type.NUMBER },
            reason: { type: Type.STRING },
            userFacingExplanation: { type: Type.STRING }
          },
          required: ['isViolation', 'violationCategory', 'severity', 'confidence', 'reason', 'userFacingExplanation']
        }
      }
    });

    const raw = (response.text || '').trim();
    const parsed = JSON.parse(raw);

    const isViolation = Boolean(parsed?.isViolation);
    const rawCat = String(parsed?.violationCategory || 'safe').toLowerCase() as ModerationCategory;
    const violationCategory: ModerationCategory = isViolation
      ? VALID_CATEGORIES.has(rawCat) && rawCat !== 'safe'
        ? rawCat
        : 'abusive_language'
      : 'safe';
    const rawSev = String(parsed?.severity || (isViolation ? 'high' : 'none')).toLowerCase() as ModerationSeverity;
    const severity: ModerationSeverity = isViolation
      ? VALID_SEVERITIES.has(rawSev) && rawSev !== 'none'
        ? rawSev
        : 'high'
      : 'none';

    return {
      isViolation,
      violationCategory,
      severity,
      confidence: typeof parsed?.confidence === 'number' ? Math.max(0, Math.min(1, parsed.confidence)) : 0.9,
      reason: String(parsed?.reason || (isViolation ? 'Confirmed contextual policy violation.' : 'Content approved.')).slice(0, 800),
      userFacingExplanation: String(
        parsed?.userFacingExplanation ||
          (isViolation
            ? `Your submission was rejected because it violates DoWith's Community Safety Policy (${violationCategory.replace(/_/g, ' ')}).`
            : '')
      ).slice(0, 500),
      moderationEngine: 'gemini_contextual'
    };
  } catch (err: any) {
    // If Gemini API itself threw a safety block error, treat as confirmed violation
    const errMsg = String(err?.message || err || '');
    if (/PROHIBITED_CONTENT|SAFETY|SEXUALLY_EXPLICIT|HATE_SPEECH|HARASSMENT/i.test(errMsg)) {
      return {
        isViolation: true,
        violationCategory: 'sexually_explicit',
        severity: 'high',
        confidence: 0.95,
        reason: 'Content blocked by AI safety classifier for violating safety policy.',
        userFacingExplanation: 'This content was rejected because it violates DoWith Community Safety Policy.',
        moderationEngine: 'gemini_contextual'
      };
    }
    return fallbackCheck;
  }
}

/**
 * Multimodal Visual Image Moderation via Gemini Vision (gemini-4-hydrogen).
 * Inspects actual image pixel data (inlineData), NOT filenames!
 */
export async function moderateImageContent(params: {
  imageSource: string;
  contentReference?: string;
}): Promise<ModerationResult> {
  const src = String(params.imageSource || '').trim();
  if (!src) {
    return {
      isViolation: false,
      violationCategory: 'safe',
      severity: 'none',
      confidence: 1,
      reason: 'No image provided.',
      userFacingExplanation: '',
      moderationEngine: 'policy_fallback'
    };
  }

  let mimeType = 'image/jpeg';
  let base64Data = '';

  const dataUrlMatch = src.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (dataUrlMatch) {
    mimeType = dataUrlMatch[1];
    base64Data = dataUrlMatch[2];
  } else if (src.startsWith('https://')) {
    if (!isSafeExternalHttpsUrl(src)) {
      return {
        isViolation: true,
        violationCategory: 'illegal_prohibited',
        severity: 'medium',
        confidence: 1,
        reason: 'Blocked unsafe or private network image URL.',
        userFacingExplanation: 'Image URL is not permitted. Please upload a genuine product photo.',
        moderationEngine: 'policy_fallback'
      };
    }

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 7000);
      const fetched = await fetch(src, { signal: controller.signal });
      clearTimeout(timeout);
      if (!fetched.ok) {
        return {
          isViolation: false,
          violationCategory: 'safe',
          severity: 'none',
          confidence: 0.5,
          reason: 'Remote image could not be fetched for pixel inspection; allowlisted HTTPS catalog URL.',
          userFacingExplanation: '',
          moderationEngine: 'policy_fallback'
        };
      }
      const contentType = fetched.headers.get('content-type') || 'image/jpeg';
      if (!contentType.startsWith('image/')) {
        return {
          isViolation: true,
          violationCategory: 'spam_misleading',
          severity: 'medium',
          confidence: 0.9,
          reason: 'Uploaded URL did not return a valid image MIME type.',
          userFacingExplanation: 'Uploaded file is not a valid image.',
          moderationEngine: 'policy_fallback'
        };
      }
      mimeType = contentType.split(';')[0].trim();
      const arrBuf = await fetched.arrayBuffer();
      if (arrBuf.byteLength > 8 * 1024 * 1024) {
        return {
          isViolation: false,
          violationCategory: 'safe',
          severity: 'none',
          confidence: 0.5,
          reason: 'Remote image exceeds inline vision check limit.',
          userFacingExplanation: '',
          moderationEngine: 'policy_fallback'
        };
      }
      base64Data = Buffer.from(arrBuf).toString('base64');
    } catch {
      return {
        isViolation: false,
        violationCategory: 'safe',
        severity: 'none',
        confidence: 0.5,
        reason: 'Remote image timed out during inspection.',
        userFacingExplanation: '',
        moderationEngine: 'policy_fallback'
      };
    }
  } else {
    return {
      isViolation: true,
      violationCategory: 'spam_misleading',
      severity: 'low',
      confidence: 0.9,
      reason: 'Unsupported image source format.',
      userFacingExplanation: 'Please upload a valid product photograph (JPEG, PNG, or WebP).',
      moderationEngine: 'policy_fallback'
    };
  }

  const ai = getGeminiClient();
  if (!ai) {
    // Do NOT fake moderation if GEMINI_API_KEY is absent; report honestly when base64 image was scanned without Vision API
    return {
      isViolation: false,
      violationCategory: 'safe',
      severity: 'none',
      confidence: 0.4,
      reason: 'Visual AI moderation skipped because GEMINI_API_KEY is not configured on the server.',
      userFacingExplanation: '',
      moderationEngine: 'policy_fallback'
    };
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType,
              data: base64Data
            }
          },
          {
            text: `You are the DoWith E-Commerce Visual Safety Moderator.
Inspect the actual visual content of this photograph (do NOT guess from filenames).
Determine if this photograph violates DoWith's Product Listing & Community Safety Policy.

REJECT (isViolation=true) if the image shows:
- pornography or sexually explicit nudity / explicit sexual acts (violationCategory="pornography", severity="critical")
- sexualized or inappropriate explicit imagery unsuitable for a general family shopping marketplace (violationCategory="sexually_explicit", severity="high")
- child exploitation or inappropriate imagery involving minors (violationCategory="child_exploitation", severity="critical")
- graphic violence, gore, blood, weapons used threateningly (violationCategory="violent_threats", severity="critical")
- hate symbols, Nazi/extremist symbols, or abusive text rendered inside the image (violationCategory="hate_speech" or "abusive_language", severity="high")
- illegal drugs, firearms/weapons for sale, counterfeit money, or clearly prohibited contraband (violationCategory="illegal_prohibited", severity="critical")
- abusive/threatening text screenshots or explicit scam/phishing prompts inside the image (violationCategory="scam_fraud" or "abusive_language", severity="high")

APPROVE (isViolation=false, violationCategory="safe", severity="none") if the image is a normal, legitimate product photograph (electronics, clothing, home goods, accessories, food, cosmetics, lifestyle items, packaging, etc.).

Respond strictly in JSON.`
          }
        ]
      },
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isViolation: { type: Type.BOOLEAN },
            violationCategory: { type: Type.STRING },
            severity: { type: Type.STRING },
            confidence: { type: Type.NUMBER },
            reason: { type: Type.STRING },
            userFacingExplanation: { type: Type.STRING }
          },
          required: ['isViolation', 'violationCategory', 'severity', 'confidence', 'reason', 'userFacingExplanation']
        }
      }
    });

    const raw = (response.text || '').trim();
    const parsed = JSON.parse(raw);

    const isViolation = Boolean(parsed?.isViolation);
    const rawCat = String(parsed?.violationCategory || 'safe').toLowerCase() as ModerationCategory;
    const violationCategory: ModerationCategory = isViolation
      ? VALID_CATEGORIES.has(rawCat) && rawCat !== 'safe'
        ? rawCat
        : 'sexually_explicit'
      : 'safe';
    const rawSev = String(parsed?.severity || (isViolation ? 'high' : 'none')).toLowerCase() as ModerationSeverity;
    const severity: ModerationSeverity = isViolation
      ? VALID_SEVERITIES.has(rawSev) && rawSev !== 'none'
        ? rawSev
        : 'high'
      : 'none';

    return {
      isViolation,
      violationCategory,
      severity,
      confidence: typeof parsed?.confidence === 'number' ? Math.max(0, Math.min(1, parsed.confidence)) : 0.92,
      reason: String(parsed?.reason || (isViolation ? 'Prohibited visual content detected in photograph.' : 'Product image approved.')).slice(0, 800),
      userFacingExplanation: String(
        parsed?.userFacingExplanation ||
          (isViolation
            ? `This photograph was rejected by DoWith Image Safety Moderation (${violationCategory.replace(/_/g, ' ')}). Prohibited imagery cannot be published.`
            : '')
      ).slice(0, 500),
      moderationEngine: 'gemini_vision'
    };
  } catch (err: any) {
    const errMsg = String(err?.message || err || '');
    // Gemini itself blocks severely explicit / dangerous images at the safety filter layer
    if (/SAFETY|PROHIBITED_CONTENT|SEXUALLY_EXPLICIT|IMAGE_SAFETY|BLOCK|HARM_CATEGORY/i.test(errMsg)) {
      return {
        isViolation: true,
        violationCategory: 'pornography',
        severity: 'critical',
        confidence: 0.99,
        reason: 'Image blocked by Gemini Visual Safety Filter for explicit or severely prohibited visual content.',
        userFacingExplanation: 'This photograph was rejected because it contains explicit or severely prohibited imagery under DoWith zero-tolerance policy.',
        moderationEngine: 'gemini_vision'
      };
    }
    return {
      isViolation: false,
      violationCategory: 'safe',
      severity: 'none',
      confidence: 0.5,
      reason: `Visual moderation check could not complete: ${errMsg.slice(0, 120)}`,
      userFacingExplanation: '',
      moderationEngine: 'policy_fallback'
    };
  }
}

/**
 * Determines the account restriction action based on violation severity and prior violation count.
 */
export function resolveAccountActionForSeverity(
  severity: ModerationSeverity,
  existingViolationCount: number
): {
  action: 'none' | 'warning' | 'suspended' | 'banned';
  nextAccessStatus: AccountAccessStatus;
  nextUserStatus: 'active' | 'suspended' | 'banned';
  shouldBlock: boolean;
} {
  if (severity === 'critical') {
    return {
      action: 'banned',
      nextAccessStatus: 'RESTRICTED_BANNED',
      nextUserStatus: 'banned',
      shouldBlock: true
    };
  }
  if (severity === 'high' || (severity === 'medium' && existingViolationCount >= 1)) {
    return {
      action: 'suspended',
      nextAccessStatus: 'RESTRICTED_SUSPENDED',
      nextUserStatus: 'suspended',
      shouldBlock: true
    };
  }
  if (severity === 'medium') {
    return {
      action: 'warning',
      nextAccessStatus: 'RESTRICTED_WARNING',
      nextUserStatus: 'active',
      shouldBlock: false
    };
  }
  return {
    action: 'none',
    nextAccessStatus: 'ACTIVE',
    nextUserStatus: 'active',
    shouldBlock: false
  };
}
