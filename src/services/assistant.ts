import "server-only";
import { modes } from "@/config/env";
import { explainWithLlm, extractWithLlm } from "@/lib/ai/llm";
import { parseRequirements } from "@/lib/ai/parse";
import { recommend, type Recommendation } from "@/lib/ai/recommend";
import { estimateTrip } from "@/lib/ai/usage";
import { formatDays, plural } from "@/lib/utils";
import type { Requirements } from "@/lib/validation";
import { getDestinations, getProducts } from "./catalog";

export interface AssistantReply {
  /** "rules" replies are deterministic and labelled as such in the interface. */
  engine: "llm" | "rules";
  reply: string;
  requirements: Requirements;
  estimateGb: number | null;
  recommendations: Recommendation[];
  /** Quick answers for the next missing fact. */
  suggestions: string[];
}

export async function advise(message: string, previous?: Requirements): Promise<AssistantReply> {
  const [destinations, products] = await Promise.all([getDestinations(), getProducts()]);
  const available = destinations.filter((d) => d.productCount > 0);

  let engine: AssistantReply["engine"] = modes.ai;
  let requirements: Requirements | undefined;
  if (engine === "llm") {
    try {
      requirements = await extractWithLlm(message, previous, available);
    } catch (error) {
      console.warn("[assistant] LLM extraction failed, using rules:", error instanceof Error ? error.message.slice(0, 160) : "unknown");
      engine = "rules";
    }
  }
  requirements ??= parseRequirements(message, available, previous);

  if (!requirements.destinationCode) {
    return {
      engine, requirements, estimateGb: null, recommendations: [],
      reply: `Which destination are you travelling to? Our catalogue currently covers ${available.map((d) => d.name).join(", ")}.`,
      suggestions: available.filter((d) => d.isPopular).slice(0, 4).map((d) => d.name),
    };
  }
  const destination = available.find((d) => d.code === requirements.destinationCode)!;
  if (!requirements.days) {
    return {
      engine, requirements, estimateGb: null, recommendations: [],
      reply: `${destination.name}, noted. How many days will you be there?`,
      suggestions: ["5 days", "7 days", "14 days", "30 days"],
    };
  }

  const estimateGb = estimateTrip(requirements);
  const recommendations = recommend(products, requirements);
  const travelers = requirements.travelers ?? 1;
  const basis = requirements.usage.length || requirements.dataGb ? "" : " I assumed maps and social media, so tell me if you also make video calls or stream.";
  const reply = recommendations.length
    ? `For ${formatDays(requirements.days)} in ${destination.name} with ${plural(travelers, "traveler")}, plan for about ${estimateGb} GB in total. These plans fit best.${basis}`
    : `I could not find an available plan for ${destination.name} that matches. Try a different trip length, or browse the destination page.`;

  if (engine === "llm" && recommendations.length) {
    try {
      const explained = await explainWithLlm(message, requirements, estimateGb, recommendations);
      return { engine, requirements, estimateGb, reply: explained.reply, recommendations: explained.options, suggestions: [] };
    } catch (error) {
      console.warn("[assistant] LLM explanation failed, using rules:", error instanceof Error ? error.message.slice(0, 160) : "unknown");
      engine = "rules";
    }
  }
  return {
    engine, requirements, estimateGb, reply, recommendations,
    suggestions: [
      ...(requirements.travelers ? [] : ["We are 4 people"]),
      ...(requirements.usage.includes("calls") ? [] : ["I also make video calls"]),
      ...(requirements.budgetIdr ? [] : ["My budget is Rp 500.000"]),
    ],
  };
}
