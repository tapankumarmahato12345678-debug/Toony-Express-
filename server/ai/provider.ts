import crypto from 'node:crypto';
import type {
  AiProviderType,
  AuditRewrite,
  AuditScores,
  AuditSuggestion,
  CharacterProfile,
  CharacterRelationship,
  StoryBlueprint,
  StoryPart,
  StoryProject,
  TopicIdea,
} from '../../shared/types.ts';
import { callConfiguredLlm, extractJson } from './llmClient.ts';
import {
  demoAuditScript,
  demoContinueScript,
  demoGenerateBlueprint,
  demoGeneratePartScript,
  demoGenerateTopics,
  demoPlanParts,
  demoRegenerateSection,
} from './demoEngine.ts';
import { computeScriptMetrics } from '../utils/scriptMetrics.ts';

export interface AiResponse<T> {
  data: T;
  modeUsed: AiProviderType;
  notice?: string;
}

const SYSTEM_STORY_ARCHITECT =
  'You are Toony Express AI, an elite Hindi animated storytelling architect and scriptwriter. Always produce authentic, natural, emotionally resonant Hindi Devanagari content suitable for 15+ animated YouTube/OTT storytelling with high audience retention, suspense, logical cause-and-effect, and visually producible scenes.';

export async function generateTopicsAI(params: {
  category?: string;
  keyword?: string;
  count?: number;
}): Promise<AiResponse<Array<Omit<TopicIdea, 'id' | 'createdAt'>>>> {
  const count = Math.min(Math.max(params.count || 6, 3), 10);
  const llm = await callConfiguredLlm({
    systemPrompt: SYSTEM_STORY_ARCHITECT,
    userPrompt: `Generate ${count} unique, original Hindi animated story topics.
Category focus: ${params.category || 'Mixed (Emotional, Suspense, Thriller, Mystery, Family Drama, Moral)'}
Keyword/Seed theme: ${params.keyword || 'Any compelling human drama or mystery'}

Return strict JSON:
{
  "topics": [
    {
      "title": "Hindi Devanagari title",
      "description": "2-3 sentence Hindi description with emotional hook and central mystery/conflict",
      "category": "Category name in English (e.g. Emotional Stories, Suspense & Mystery, Thriller, Family Drama, Moral Stories, Inspirational Stories, Heart-Touching Stories)",
      "originalityScore": 8.9,
      "potentialScore": 9.3,
      "hookPreview": "1 sentence gripping opening hook in Hindi Devanagari"
    }
  ]
}`,
    expectJson: true,
    temperature: 0.9,
  });

  if (llm) {
    try {
      const parsed = extractJson<{ topics?: Array<Partial<TopicIdea>> }>(llm.text);
      if (Array.isArray(parsed.topics) && parsed.topics.length > 0) {
        return {
          modeUsed: llm.providerUsed,
          data: parsed.topics.map((t) => ({
            title: String(t.title || 'अनसुलझा सच'),
            description: String(t.description || ''),
            category: String(t.category || params.category || 'Emotional Stories'),
            originalityScore: Number(t.originalityScore || 8.8),
            potentialScore: Number(t.potentialScore || 9.0),
            hookPreview: String(t.hookPreview || ''),
            isCustom: false,
          })),
        };
      }
    } catch {
      // Fall through cleanly if malformed JSON
    }
  }

  return {
    modeUsed: 'demo',
    data: demoGenerateTopics({ category: params.category, keyword: params.keyword, count }),
  };
}

export async function generateBlueprintAI(
  project: StoryProject
): Promise<AiResponse<Omit<StoryBlueprint, 'updatedAt'>>> {
  const llm = await callConfiguredLlm({
    systemPrompt: SYSTEM_STORY_ARCHITECT,
    userPrompt: `Create a complete, logically consistent Story Blueprint in Hindi Devanagari for:
Title: ${project.title}
Topic: ${project.topic}
Synopsis: ${project.topicDescription}
Genre: ${project.genre}
Target Audience: ${project.targetAudience}
Target Duration: ${project.durationLabel}
Tone: ${project.tone}
Emotional Intensity: ${project.emotionalIntensity}/10
Suspense Level: ${project.suspenseLevel}/10
Moral Message: ${project.moralMessage || 'To be woven naturally'}
Language: ${project.language}

Return strict JSON matching this schema:
{
  "mainConcept": "string",
  "centralConflict": "string",
  "characters": [
    {
      "name": "Hindi name",
      "role": "Protagonist / Emotional Anchor / Antagonist / Ally",
      "ageOrType": "string",
      "personality": "string",
      "motivation": "string",
      "secretOrFlaw": "string"
    }
  ],
  "relationships": [
    {
      "fromCharacter": "string",
      "toCharacter": "string",
      "dynamic": "string",
      "tension": "string"
    }
  ],
  "settingEnvironment": "string",
  "beginning": "string",
  "conflictDevelopment": "string",
  "majorTwists": ["twist 1", "twist 2", "twist 3"],
  "climax": "string",
  "resolution": "string",
  "moralEnding": "string"
}`,
    expectJson: true,
    temperature: 0.75,
  });

  if (llm) {
    try {
      const parsed = extractJson<Record<string, unknown>>(llm.text);
      const rawChars = Array.isArray(parsed.characters) ? parsed.characters : [];
      const rawRels = Array.isArray(parsed.relationships) ? parsed.relationships : [];
      const characters: CharacterProfile[] = rawChars.map((c: Record<string, unknown>) => ({
        id: crypto.randomUUID(),
        name: String(c.name || ''),
        role: String(c.role || ''),
        ageOrType: String(c.ageOrType || ''),
        personality: String(c.personality || ''),
        motivation: String(c.motivation || ''),
        secretOrFlaw: String(c.secretOrFlaw || ''),
      }));
      const relationships: CharacterRelationship[] = rawRels.map((r: Record<string, unknown>) => ({
        id: crypto.randomUUID(),
        fromCharacter: String(r.fromCharacter || ''),
        toCharacter: String(r.toCharacter || ''),
        dynamic: String(r.dynamic || ''),
        tension: String(r.tension || ''),
      }));

      return {
        modeUsed: llm.providerUsed,
        data: {
          projectId: project.id,
          mainConcept: String(parsed.mainConcept || ''),
          centralConflict: String(parsed.centralConflict || ''),
          characters,
          relationships,
          settingEnvironment: String(parsed.settingEnvironment || ''),
          beginning: String(parsed.beginning || ''),
          conflictDevelopment: String(parsed.conflictDevelopment || ''),
          majorTwists: Array.isArray(parsed.majorTwists)
            ? parsed.majorTwists.map(String)
            : [],
          climax: String(parsed.climax || ''),
          resolution: String(parsed.resolution || ''),
          moralEnding: String(parsed.moralEnding || ''),
        },
      };
    } catch {
      // Fallback
    }
  }

  return {
    modeUsed: 'demo',
    data: demoGenerateBlueprint(project),
  };
}

export async function planPartsAI(
  project: StoryProject,
  blueprint: StoryBlueprint | null,
  partCount = 5
): Promise<
  AiResponse<
    Array<
      Omit<
        StoryPart,
        | 'id'
        | 'projectId'
        | 'scriptContent'
        | 'wordCount'
        | 'narrationRatio'
        | 'dialogueRatio'
        | 'estimatedMinutes'
        | 'status'
        | 'updatedAt'
      >
    >
  >
> {
  const count = Math.min(Math.max(partCount, 3), 8);
  const llm = await callConfiguredLlm({
    systemPrompt: SYSTEM_STORY_ARCHITECT,
    userPrompt: `Divide the story into ${count} tightly connected parts in Hindi Devanagari.
Story Title: ${project.title}
Genre: ${project.genre} | Duration: ${project.durationLabel} | Tone: ${project.tone}
Blueprint Concept: ${blueprint?.mainConcept || project.topicDescription}
Central Conflict: ${blueprint?.centralConflict || ''}
Characters: ${(blueprint?.characters || []).map((c) => `${c.name} (${c.role})`).join(', ')}
Twists: ${(blueprint?.majorTwists || []).join(' | ')}
Climax: ${blueprint?.climax || ''}
Moral: ${blueprint?.moralEnding || project.moralMessage}

Each part must connect logically to the next with a strong ending hook and continuity notes.
Return strict JSON:
{
  "parts": [
    {
      "partNumber": 1,
      "title": "Hindi title",
      "mainEvents": "string",
      "emotionalObjective": "string",
      "suspenseElements": "string",
      "importantRevelations": "string",
      "endingHook": "string",
      "continuityNotes": "string"
    }
  ]
}`,
    expectJson: true,
    temperature: 0.75,
  });

  if (llm) {
    try {
      const parsed = extractJson<{ parts?: Array<Record<string, unknown>> }>(llm.text);
      if (Array.isArray(parsed.parts) && parsed.parts.length > 0) {
        return {
          modeUsed: llm.providerUsed,
          data: parsed.parts.map((p, idx) => ({
            partNumber: Number(p.partNumber || idx + 1),
            title: String(p.title || `भाग ${idx + 1}`),
            mainEvents: String(p.mainEvents || ''),
            emotionalObjective: String(p.emotionalObjective || ''),
            suspenseElements: String(p.suspenseElements || ''),
            importantRevelations: String(p.importantRevelations || ''),
            endingHook: String(p.endingHook || ''),
            continuityNotes: String(p.continuityNotes || ''),
          })),
        };
      }
    } catch {
      // Fallback
    }
  }

  return {
    modeUsed: 'demo',
    data: demoPlanParts(project, blueprint, count),
  };
}

export async function generatePartScriptAI(params: {
  project: StoryProject;
  blueprint: StoryBlueprint | null;
  part: StoryPart;
  allParts: StoryPart[];
  targetWordsPerPart?: number;
}): Promise<AiResponse<string>> {
  const { project, blueprint, part, allParts } = params;
  const targetWords = params.targetWordsPerPart || Math.round(4000 / Math.max(allParts.length, 4));
  const previousParts = allParts.filter((p) => p.partNumber < part.partNumber);
  const nextPart = allParts.find((p) => p.partNumber === part.partNumber + 1);

  const prevSummary = previousParts
    .map(
      (p) =>
        `Part ${p.partNumber} (${p.title}): Events: ${p.mainEvents}. Ending Hook: ${p.endingHook}. Last lines: ${p.scriptContent.slice(-300)}`
    )
    .join('\n');

  const llm = await callConfiguredLlm({
    systemPrompt: SYSTEM_STORY_ARCHITECT,
    userPrompt: `Write Part ${part.partNumber} of the Hindi Devanagari animated script "${project.title}".
TARGET LENGTH: ~${targetWords} words (to ensure complete story reaches 3500-4500 words).
FORMAT RULES (CRITICAL):
- Pure Hindi Devanagari script (with brief [दृश्य: ...] or [संगीत: ...] cues only where needed).
- ~65% engaging visual Narration, ~35% natural Character Dialogue.
- Put Character Name on ONE line by itself, and their Dialogue on the NEXT line immediately underneath.
- Maintain strict continuity with characters, motivations, and previous parts.
- Strong opening hook, emotional connection, suspense, logical cause-and-effect, visually producible scenes.

STORY CONFIG:
Genre: ${project.genre} | Audience: ${project.targetAudience} | Tone: ${project.tone}
Emotional Intensity: ${project.emotionalIntensity}/10 | Suspense: ${project.suspenseLevel}/10

CHARACTERS:
${(blueprint?.characters || []).map((c) => `- ${c.name} (${c.role}): ${c.personality}. Motivation: ${c.motivation}`).join('\n')}

SETTING: ${blueprint?.settingEnvironment || ''}

PREVIOUS PARTS CONTEXT:
${prevSummary || 'This is Part 1 — start with an unforgettable hook.'}

CURRENT PART PLAN (Part ${part.partNumber}: ${part.title}):
- Main Events: ${part.mainEvents}
- Emotional Objective: ${part.emotionalObjective}
- Suspense Elements: ${part.suspenseElements}
- Important Revelations: ${part.importantRevelations}
- Ending Hook: ${part.endingHook}
- Continuity Notes: ${part.continuityNotes}
${nextPart ? `- Lead smoothly into Part ${nextPart.partNumber}: ${nextPart.title}` : `- Conclude with resolution and moral: ${blueprint?.moralEnding || project.moralMessage}`}

Return ONLY the Hindi Devanagari script text (no markdown code fences or English commentary).`,
    expectJson: false,
    temperature: 0.8,
    maxOutputTokens: 8192,
  });

  if (llm) {
    return {
      modeUsed: llm.providerUsed,
      data: llm.text.trim(),
    };
  }

  return {
    modeUsed: 'demo',
    data: demoGeneratePartScript({
      project,
      blueprint,
      part,
      previousParts,
      totalParts: allParts.length,
    }),
  };
}

export async function continuePartScriptAI(params: {
  project: StoryProject;
  blueprint: StoryBlueprint | null;
  part: StoryPart;
  existingContent: string;
  previousParts: StoryPart[];
  instruction?: string;
}): Promise<AiResponse<string>> {
  const { project, blueprint, part, existingContent, previousParts, instruction } = params;
  const llm = await callConfiguredLlm({
    systemPrompt: SYSTEM_STORY_ARCHITECT,
    userPrompt: `Continue writing Part ${part.partNumber} ("${part.title}") of "${project.title}" in Hindi Devanagari.
Maintain ~65% narration, ~35% dialogue, character name on one line and dialogue underneath.
Characters: ${(blueprint?.characters || []).map((c) => c.name).join(', ')}
Part Plan Goal: ${part.mainEvents} | Ending Hook target: ${part.endingHook}
Previous parts context: ${previousParts.map((p) => p.endingHook).join(' | ')}
Writer Instruction: ${instruction || 'Continue the scene naturally with heightened emotion and suspense.'}

EXISTING SCRIPT SO FAR (continue seamlessly after the last sentence — return ONLY the NEW continuation text, ~350-500 words):
${existingContent.slice(-2500)}`,
    expectJson: false,
    temperature: 0.8,
  });

  if (llm) {
    return {
      modeUsed: llm.providerUsed,
      data: `${existingContent.trim()}\n\n${llm.text.trim()}`,
    };
  }

  return {
    modeUsed: 'demo',
    data: demoContinueScript({ project, blueprint, part, existingContent, instruction }),
  };
}

export async function regenerateSectionAI(params: {
  project: StoryProject;
  blueprint: StoryBlueprint | null;
  part: StoryPart;
  selectedText: string;
  instruction?: string;
}): Promise<AiResponse<string>> {
  const llm = await callConfiguredLlm({
    systemPrompt: SYSTEM_STORY_ARCHITECT,
    userPrompt: `Rewrite and elevate the following Hindi Devanagari script excerpt from Part ${params.part.partNumber} ("${params.part.title}") of "${params.project.title}".
Keep character names consistent (${(params.blueprint?.characters || []).map((c) => c.name).join(', ')}).
Format rule: Character name on one line, dialogue underneath.
Improvement instruction: ${params.instruction || 'Increase emotional impact, visual clarity, and suspense.'}

EXCERPT TO REWRITE:
${params.selectedText}

Return ONLY the rewritten Hindi Devanagari excerpt.`,
    expectJson: false,
    temperature: 0.8,
  });

  if (llm) {
    return {
      modeUsed: llm.providerUsed,
      data: llm.text.trim(),
    };
  }

  return {
    modeUsed: 'demo',
    data: demoRegenerateSection({
      project: params.project,
      blueprint: params.blueprint,
      selectedText: params.selectedText,
      instruction: params.instruction,
    }),
  };
}

export async function auditScriptAI(params: {
  project: StoryProject;
  blueprint: StoryBlueprint | null;
  parts: StoryPart[];
}): Promise<
  AiResponse<{
    scores: AuditScores;
    overallScore: number;
    summary: string;
    weaknesses: string[];
    suggestions: AuditSuggestion[];
    suggestedRewrites: AuditRewrite[];
  }>
> {
  const fullScript = params.parts
    .map((p) => `### Part ${p.partNumber}: ${p.title}\n${p.scriptContent}`)
    .join('\n\n');
  const metrics = computeScriptMetrics(fullScript);

  const llm = await callConfiguredLlm({
    systemPrompt: SYSTEM_STORY_ARCHITECT,
    userPrompt: `Perform a rigorous 12-point script audit for "${params.project.title}" (${params.project.genre}, Target Audience: ${params.project.targetAudience}).
Measured metrics: Total Words = ${metrics.wordCount} (target 3500-4500), Narration = ${metrics.narrationRatio}%, Dialogue = ${metrics.dialogueRatio}% (target ~65%/35%).

Evaluate on a 0-10 scale:
1. openingHook
2. audienceRetention
3. emotionalConnection
4. suspense
5. storyOriginality
6. characterDevelopment
7. dialogueQuality
8. logicalConsistency
9. pacing
10. climax
11. ending
12. overallQuality

SCRIPT CONTENT:
${fullScript.slice(0, 24000)}

Return strict JSON:
{
  "scores": {
    "openingHook": 8.8,
    "audienceRetention": 8.6,
    "emotionalConnection": 9.0,
    "suspense": 8.5,
    "storyOriginality": 8.7,
    "characterDevelopment": 8.4,
    "dialogueQuality": 8.6,
    "logicalConsistency": 8.9,
    "pacing": 8.3,
    "climax": 8.8,
    "ending": 8.9,
    "overallQuality": 8.7
  },
  "overallScore": 8.7,
  "summary": "Detailed Hindi/English executive assessment",
  "weaknesses": ["weakness 1", "weakness 2"],
  "suggestions": [
    {
      "criterion": "Opening Hook",
      "partNumber": 1,
      "issue": "string",
      "suggestion": "string"
    }
  ],
  "suggestedRewrites": [
    {
      "partNumber": 1,
      "targetExcerpt": "exact short excerpt from script if possible",
      "improvedHindiText": "improved Hindi Devanagari rewrite with character name on one line and dialogue underneath",
      "reason": "why this strengthens retention/emotion"
    }
  ]
}`,
    expectJson: true,
    temperature: 0.4,
  });

  if (llm) {
    try {
      const parsed = extractJson<Record<string, unknown>>(llm.text);
      const s = (parsed.scores || {}) as Record<string, unknown>;
      const scores: AuditScores = {
        openingHook: Number(s.openingHook || 8.0),
        audienceRetention: Number(s.audienceRetention || 8.0),
        emotionalConnection: Number(s.emotionalConnection || 8.0),
        suspense: Number(s.suspense || 8.0),
        storyOriginality: Number(s.storyOriginality || 8.0),
        characterDevelopment: Number(s.characterDevelopment || 8.0),
        dialogueQuality: Number(s.dialogueQuality || 8.0),
        logicalConsistency: Number(s.logicalConsistency || 8.0),
        pacing: Number(s.pacing || 8.0),
        climax: Number(s.climax || 8.0),
        ending: Number(s.ending || 8.0),
        overallQuality: Number(s.overallQuality || 8.0),
      };
      const avg =
        Object.values(scores).reduce((acc, v) => acc + v, 0) / Object.values(scores).length;

      return {
        modeUsed: llm.providerUsed,
        data: {
          scores,
          overallScore: Number(parsed.overallScore || avg.toFixed(1)),
          summary: String(parsed.summary || ''),
          weaknesses: Array.isArray(parsed.weaknesses) ? parsed.weaknesses.map(String) : [],
          suggestions: Array.isArray(parsed.suggestions)
            ? parsed.suggestions.map((sg: Record<string, unknown>) => ({
                id: crypto.randomUUID(),
                criterion: String(sg.criterion || 'General'),
                partNumber: Number(sg.partNumber || 1),
                issue: String(sg.issue || ''),
                suggestion: String(sg.suggestion || ''),
              }))
            : [],
          suggestedRewrites: Array.isArray(parsed.suggestedRewrites)
            ? parsed.suggestedRewrites.map((rw: Record<string, unknown>) => ({
                id: crypto.randomUUID(),
                partNumber: Number(rw.partNumber || 1),
                targetExcerpt: String(rw.targetExcerpt || ''),
                improvedHindiText: String(rw.improvedHindiText || ''),
                reason: String(rw.reason || ''),
                applied: false,
              }))
            : [],
        },
      };
    } catch {
      // Fallback
    }
  }

  return {
    modeUsed: 'demo',
    data: demoAuditScript({
      project: params.project,
      blueprint: params.blueprint,
      parts: params.parts,
    }),
  };
}

export async function improveScriptAI(params: {
  project: StoryProject;
  blueprint: StoryBlueprint | null;
  part: StoryPart;
  targetExcerpt?: string;
  improvedText?: string;
  feedbackInstruction: string;
}): Promise<AiResponse<string>> {
  const { part, targetExcerpt, improvedText, feedbackInstruction } = params;

  if (improvedText && targetExcerpt && part.scriptContent.includes(targetExcerpt)) {
    return {
      modeUsed: 'demo',
      data: part.scriptContent.replace(targetExcerpt, improvedText),
    };
  }

  const llm = await callConfiguredLlm({
    systemPrompt: SYSTEM_STORY_ARCHITECT,
    userPrompt: `Improve Part ${part.partNumber} ("${part.title}") of "${params.project.title}" based on this audit feedback:
${feedbackInstruction}

Maintain character consistency (${(params.blueprint?.characters || []).map((c) => c.name).join(', ')}), ~65% narration, ~35% dialogue, character name on one line and dialogue underneath.

CURRENT PART SCRIPT:
${part.scriptContent}

Return the complete improved Hindi Devanagari script for this part.`,
    expectJson: false,
    temperature: 0.7,
  });

  if (llm) {
    return {
      modeUsed: llm.providerUsed,
      data: llm.text.trim(),
    };
  }

  if (improvedText) {
    const updated = part.scriptContent.trim()
      ? `${part.scriptContent.trim()}\n\n${improvedText.trim()}`
      : improvedText.trim();
    return { modeUsed: 'demo', data: updated };
  }

  return {
    modeUsed: 'demo',
    data: demoContinueScript({
      project: params.project,
      blueprint: params.blueprint,
      part,
      existingContent: part.scriptContent,
      instruction: feedbackInstruction,
    }),
  };
}
