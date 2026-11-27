export type AssistantLanguage = "en" | "fil" | "hil";
const disclaimer: Record<AssistantLanguage, string> = {
  en: "This is general educational guidance, not a diagnosis. AniConnect does not replace a licensed agriculturist, veterinarian, or your local agriculture office.",
  fil: "Pangkalahatang gabay lamang ito at hindi diagnosis. Hindi kapalit ng AniConnect ang lisensyadong agriculturist, veterinarian, o lokal na agriculture office.",
  hil: "Giya lamang ini kag indi diagnosis. Ang AniConnect indi kapuli sang lisensyado nga agriculturist, veterinarian, ukon lokal nga agriculture office.",
};
const openings: Record<AssistantLanguage, string> = { en: "Here is a practical starting point:", fil: "Narito ang praktikal na panimula:", hil: "Amo ini ang praktikal nga pag-umpisa:" };

export function offlineFarmingAnswer(question: string, language: AssistantLanguage) {
  const q = question.toLowerCase();
  let answer: string;
  if (/pest|ipm|insect|insekto|pray|peste/.test(q)) answer = "Scout before treating. Photograph the affected leaves (including their undersides), note the crop stage and how fast symptoms spread, and ask your municipal agriculture office to help identify the cause. Begin with field sanitation, healthy planting material, monitoring, and physical controls where appropriate. If a registered pesticide is professionally recommended, follow its approved label, protective equipment, dose and pre-harvest interval exactly. Never use a product merely because it worked on another crop.";
  else if (/tomato|kamatis/.test(q)) answer = "For tomatoes, record planting date, flowering, fruit set and harvest by plot. Use clean crates, harvest at the buyer’s requested maturity, remove field heat in shade, and sort damaged fruit before packing. Uneven watering and nutrition problems can have similar symptoms, so avoid guessing a fertilizer or pesticide treatment without checking the field and seeking local advice.";
  else if (/rice|palay|humay/.test(q)) answer = "Keep a plot-level rice calendar covering land preparation, seeding or transplanting, nutrient decisions, water observations, pest scouting and harvest. Compare expected and actual yield each cycle. For drying, use clean drying surfaces, turn grain appropriately and measure moisture with suitable equipment before storage; visual guesses can lead to mold or quality loss.";
  else if (/post.?harvest|storage|bulok|loss|pagtipig/.test(q)) answer = "Map losses at four points: harvest, sorting, packing and transport. Record the rejected weight and reason for each batch. Use clean containers, shade, gentle handling and a pre-arranged handoff. Leafy greens need especially short, cool handling; cassava needs prompt processing; tomatoes need ventilation and protection from compression.";
  else if (/fertil|abono|patama|nutri/.test(q)) answer = "Do not select fertilizer from crop appearance alone. Soil testing, crop stage, previous applications, organic matter and field symptoms all matter. Keep a record of product, rate, date and plot, and ask a qualified local adviser to interpret a soil analysis. More fertilizer is not automatically better and incorrect application can waste money or harm crops and waterways.";
  else if (/price|presyo|sell|baligya/.test(q)) answer = "Separate your production cost, expected grade, actual available volume and delivery cost before setting a listing price. Compare AniConnect marketplace observations only when unit, location and date are comparable. Reference prices need a named source; illustrative demo prices are not market evidence. Forecasts are estimates, never guaranteed selling prices.";
  else answer = "Start with a small record: crop and variety, plot, planting date, observed problem or goal, recent weather, and any input already applied. Clear observations make professional advice safer and more useful. For market planning, publish conservative harvest estimates and update them when field conditions change.";
  return `${openings[language]}\n\n${answer}\n\n${disclaimer[language]}`;
}

export async function farmingAnswer(question: string, language: AssistantLanguage) {
  if (!process.env.OPENAI_API_KEY) return { answer: offlineFarmingAnswer(question, language), mode: "offline_guidance" as const };
  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", { method: "POST", headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, "Content-Type": "application/json" }, body: JSON.stringify({ model: process.env.OPENAI_MODEL || "gpt-4o-mini", temperature: .2, messages: [{ role: "system", content: `You are AniConnect's cautious agricultural education assistant. Answer in ${language === "fil" ? "Filipino" : language === "hil" ? "Hiligaynon" : "simple English"}. Never diagnose with certainty. Never invent prices, regulations or pesticide prescriptions. Emphasize label compliance, protective equipment, pre-harvest intervals and local qualified experts. State that you do not replace professional agricultural experts.` }, { role: "user", content: question.slice(0, 3000) }] }) });
    if (!response.ok) throw new Error("Provider unavailable");
    const data = await response.json() as { choices?: { message?: { content?: string } }[] };
    const answer = data.choices?.[0]?.message?.content;
    if (!answer) throw new Error("Empty provider response");
    return { answer, mode: "ai_provider" as const };
  } catch {
    return { answer: offlineFarmingAnswer(question, language), mode: "offline_guidance" as const, providerNotice: "The AI provider was unavailable, so labelled offline guidance was used instead." };
  }
}

export async function generateProductDescription(input: { name: string; unit: string; harvestDate: string; location?: string; notes?: string }) {
  if (process.env.OPENAI_API_KEY) {
    try {
      const response = await fetch("https://api.openai.com/v1/chat/completions", { method: "POST", headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, "Content-Type": "application/json" }, body: JSON.stringify({ model: process.env.OPENAI_MODEL || "gpt-4o-mini", temperature: .4, messages: [{ role: "system", content: "Write a concise factual agricultural marketplace description. Use only supplied facts. Do not invent organic certification, quality claims, location, grade or availability. Remind the farmer to review the draft." }, { role: "user", content: JSON.stringify(input) }] }) });
      if (!response.ok) throw new Error("Provider unavailable");
      const data = await response.json() as { choices?: { message?: { content?: string } }[] };
      const description = data.choices?.[0]?.message?.content;
      if (description) return { description, mode: "ai_provider" as const, notice: "AI-generated draft. Review every fact before publishing." };
    } catch { /* fall through to the labelled offline template */ }
  }
  return { description: offlineDescription(input), mode: "offline_writing_template" as const, notice: "This is a labelled offline writing template, not a claim made by an AI service. Review all facts before publishing." };
}

export function offlineDescription(input: { name: string; unit: string; harvestDate: string; location?: string; notes?: string }) {
  const note = input.notes?.trim();
  return `${input.name} offered by the ${input.unit || "listed unit"} from ${input.location || "the farm location shown on this listing"}. Harvest or expected harvest date: ${input.harvestDate}. ${note ? `Farmer notes: ${note.replace(/[<>]/g, "").slice(0, 500)}. ` : ""}Please message the farmer to confirm current grade, sorting, packaging and pickup or delivery timing before ordering. Availability is checked again at checkout. This draft is a writing aid—review every claim and remove anything that is not accurate for your actual harvest.`;
}
