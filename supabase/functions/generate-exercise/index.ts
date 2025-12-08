import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

type CognitiveAbility = "logical" | "memory" | "focus" | "spatial";
type DifficultyLevel = "beginner" | "easy" | "medium" | "hard" | "expert";

interface GenerateRequest {
  ability: CognitiveAbility;
  difficulty: DifficultyLevel;
  studentName?: string;
}

const abilityPrompts: Record<CognitiveAbility, string> = {
  logical: `Skapa en logisk tänkande-övning för barn. Typer av övningar:
- Mönstersekvenser (hitta nästa figur i sekvensen)
- Sudoku-liknande rutnät (enklare versioner för barn)
- Hitta regeln/mönstret
- Analogier (A är till B som C är till ?)
Övningen ska vara utskrivbar på papper.`,
  
  memory: `Skapa en arbetsminnesövning för barn. Typer av övningar:
- Kom ihåg och återge sifferserier
- Ordföljder att memorera
- Bildsekvenser att komma ihåg
- "Vad saknades?" övningar
Övningen ska vara utskrivbar på papper med instruktioner för pedagogen.`,
  
  focus: `Skapa en koncentrations- och fokusövning för barn. Typer av övningar:
- Labyrint att lösa
- Hitta skillnader mellan två bilder
- Stryk-ut-övningar (stryk alla bokstaven A)
- Spåra linjer med pennan
- Räkna specifika objekt i en bild
Övningen ska vara utskrivbar på papper.`,
  
  spatial: `Skapa en spatial förmåga-övning för barn. Typer av övningar:
- Rotera figurer mentalt
- Vika papper mentalt (visa resultat)
- Pussel/tangram
- Spegelvändning
- 3D-figurer från olika vinklar
Övningen ska vara utskrivbar på papper.`
};

const difficultyDescriptions: Record<DifficultyLevel, string> = {
  beginner: "Mycket enkel, för nybörjare (5-6 år)",
  easy: "Enkel nivå (6-7 år)",
  medium: "Medel nivå (7-9 år)",
  hard: "Svår nivå (9-11 år)",
  expert: "Expert nivå (11+ år)"
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { ability, difficulty, studentName } = await req.json() as GenerateRequest;
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    console.log(`Generating ${ability} exercise at ${difficulty} level for ${studentName || 'student'}`);

    const systemPrompt = `Du är en pedagogisk expert som skapar kognitiva träningsövningar för barn. 
Du skapar övningar som ska skrivas ut på papper - "från skärm till pärm"!
Övningarna ska vara roliga, engagerande och ha en retro/pixel-art känsla i beskrivningarna.
Svara ALLTID på svenska.

Dina svar ska vara strukturerade som JSON med följande format:
{
  "title": "Övningens titel",
  "description": "Kort beskrivning för pedagogen",
  "instructions": "Instruktioner för eleven (max 2-3 meningar)",
  "teacherNotes": "Anteckningar för pedagogen om hur övningen genomförs",
  "content": {
    "type": "pattern|memory|maze|difference|spatial",
    "data": [övningsspecifik data som kan renderas]
  },
  "estimatedTime": "5-10 minuter",
  "maxScore": 10
}`;

    const userPrompt = `${abilityPrompts[ability]}

Svårighetsgrad: ${difficultyDescriptions[difficulty]}
${studentName ? `Eleven heter: ${studentName}` : ''}

Skapa EN övning och returnera den som JSON.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt }
        ],
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again later." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Payment required. Please add funds to your workspace." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      throw new Error(`AI gateway error: ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;
    
    if (!content) {
      throw new Error("No content in AI response");
    }

    // Parse the JSON from the response
    let exerciseData;
    try {
      // Try to extract JSON from the response (it might be wrapped in markdown code blocks)
      const jsonMatch = content.match(/```json\n?([\s\S]*?)\n?```/) || content.match(/\{[\s\S]*\}/);
      const jsonStr = jsonMatch ? (jsonMatch[1] || jsonMatch[0]) : content;
      exerciseData = JSON.parse(jsonStr);
    } catch (parseError) {
      console.error("Failed to parse AI response as JSON:", content);
      // Create a fallback exercise
      exerciseData = {
        title: "Övning",
        description: content.substring(0, 200),
        instructions: "Följ övningen nedan",
        teacherNotes: "Se innehållet nedan",
        content: { type: "text", data: content },
        estimatedTime: "5-10 minuter",
        maxScore: 10
      };
    }

    console.log("Generated exercise:", exerciseData.title);

    return new Response(JSON.stringify({ exercise: exerciseData }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error in generate-exercise:", error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
