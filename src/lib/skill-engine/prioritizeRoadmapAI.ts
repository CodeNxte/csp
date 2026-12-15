// src/lib/skill-engine/prioritizeRoadmapAI.ts
import { routePuterChat } from "@/lib/puter-ai-router";

/**
 * Uses CareerSphereAI backend to order the user's selected skills into a logical
 * foundational-to-advanced Roadmap sequence for their chosen Target Role.
 */
export async function prioritizeSkillsForRoadmap(
  targetRoleName: string,
  selectedSkills: string[],
): Promise<string[]> {
  if (selectedSkills.length <= 1) {
    return selectedSkills;
  }

  const prompt = `
You are an expert technical curriculum architect.
Target Role: "${targetRoleName}"
Candidate Selected Skills: ${JSON.stringify(selectedSkills)}

Task: Prioritize and sort these exact skills into the optimal sequential testing roadmap (from foundational core concepts first to advanced/specialized skills last).
Return ONLY a valid JSON array of strings containing these exact skill names. Do not add or omit any skill.
`;

  try {
    const rawText = await routePuterChat(prompt, {
      module: "roadmap",
      temperature: 0.2,
    });

    if (!rawText) return selectedSkills;

    const cleanedJson = rawText.replace(/```json|```/g, "").trim();
    const sortedSkills: unknown = JSON.parse(cleanedJson);

    if (
      Array.isArray(sortedSkills) &&
      sortedSkills.length === selectedSkills.length &&
      sortedSkills.every((s) => typeof s === "string")
    ) {
      return sortedSkills as string[];
    }
    return selectedSkills;
  } catch (error) {
    console.warn(
      "[prioritizeRoadmapAI] AI skill prioritization fallback to original order:",
      error,
    );
    return selectedSkills;
  }
}
