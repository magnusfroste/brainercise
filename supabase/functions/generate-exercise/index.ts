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
  logical: `Skapa en logisk tänkande-övning för barn. Använd ALLTID type: "pattern".
Övningen ska vara en mönstersekvens där barnet hittar nästa element.

content.data MÅSTE vara ett objekt med:
- sequence: array med 4-6 element (emojis eller enkla symboler som 🔵, 🔴, ⭐, 🌙, 🔺, 🟢)
- answer: det korrekta svaret (nästa element i sekvensen)
- options: array med 3-4 svarsalternativ (inkludera rätt svar)

Exempel på bra sekvenser:
- Färgmönster: ["🔵", "🔴", "🔵", "🔴", "🔵"] → svar: "🔴"
- Formmönster: ["⭐", "⭐", "🌙", "⭐", "⭐"] → svar: "🌙"
- Ökande: ["🔵", "🔵🔵", "🔵🔵🔵"] → svar: "🔵🔵🔵🔵"`,
  
  memory: `Skapa en arbetsminnesövning för barn. Använd ALLTID type: "memory".
Övningen ska vara en lista med saker att memorera.

content.data MÅSTE vara ett objekt med:
- items: array med 6-10 saker att memorera (emojis fungerar bra: 🍎, 🚗, 🌸, 🎸, 🐕, 📚, ⚽, 🎨)
- question: frågan som ställs efter memorering (t.ex. "Vilka saker såg du?")
- missingItem: (valfritt) ett item som tas bort för "vad saknas"-övningar

Instruktioner ska förklara att pedagogen visar listan, täcker den, och sedan frågar eleven.`,
  
  focus: `Skapa en koncentrations- och fokusövning för barn. Välj EN av dessa typer slumpmässigt:

1. type: "maze" - Labyrint
content.data MÅSTE vara ett objekt med:
- grid: 2D-array med 0 (väg) och 1 (vägg), storlek 8x8 till 12x12
- start: {x: number, y: number} - startposition
- end: {x: number, y: number} - målposition
Se till att det finns en lösbar väg från start till mål!

2. type: "difference" - Hitta skillnader
content.data MÅSTE vara ett objekt med:
- grid1: 2D-array med emojis (5x5 rutnät)
- grid2: 2D-array med emojis (samma som grid1 men med 3-5 skillnader)
- differenceCount: antal skillnader att hitta

3. type: "strikeout" - Stryk alla X
content.data MÅSTE vara ett objekt med:
- grid: 2D-array med blandade emojis/symboler (6x8 eller 8x10 rutnät)
- target: symbolen som ska strykas (t.ex. "🍎" eller "⭐")
- targetCount: antal mål som finns i rutnätet
- instruction: "Stryk alla [target] du hittar!"

Exempel för strikeout:
{
  "grid": [["🍎","🍌","⭐","🍎","🚗","🌸"],["🐕","🍎","📚","⚽","🍎","🎨"]...],
  "target": "🍎",
  "targetCount": 8,
  "instruction": "Stryk alla äpplen du hittar!"
}

Välj slumpmässigt mellan maze, difference och strikeout.`,
  
  spatial: `Skapa en spatial förmåga-övning för barn. Välj EN av dessa typer slumpmässigt:

1. type: "spatial" - Rotation/spegling
content.data MÅSTE vara ett objekt med:
- figure: 2D-array som representerar en figur med 1 (fylld) och 0 (tom), storlek 3x3 eller 4x4
- transformation: "rotate90" | "rotate180" | "rotate270" | "mirrorH" | "mirrorV"
- options: array med 4 alternativ, varje alternativ är en 2D-array
- correctIndex: index för rätt svar (0-3)

Exempel på figur:
[[1,1,0],
 [0,1,0],
 [0,1,1]]

2. type: "tangram" - Bygg figurer med bitar
content.data MÅSTE vara ett objekt med:
- targetShape: namn på figuren som ska byggas (t.ex. "hus", "båt", "katt")
- targetImage: 2D-array med "1" (fylld) och "0" (tom) som visar siluetten (8x8 rutnät)
- pieces: array med bitar som ska användas, varje bit har:
  - shape: "triangle" | "square" | "parallelogram"
  - size: "small" | "medium" | "large"
  - color: färg som CSS-namn (red, blue, green, etc.)
- hint: valfritt tips för att hjälpa eleven

Exempel för tangram:
{
  "targetShape": "Hus",
  "targetImage": [["0","0","1","1","0","0"],["0","1","1","1","1","0"],["1","1","1","1","1","1"],["1","1","1","1","1","1"],["1","1","0","0","1","1"],["1","1","0","0","1","1"]],
  "pieces": [
    {"shape": "triangle", "size": "large", "color": "red"},
    {"shape": "triangle", "size": "large", "color": "blue"},
    {"shape": "square", "size": "medium", "color": "yellow"},
    {"shape": "triangle", "size": "small", "color": "green"},
    {"shape": "parallelogram", "size": "medium", "color": "purple"}
  ],
  "hint": "Börja med taket!"
}

Välj slumpmässigt mellan spatial och tangram.`
};

const difficultyDescriptions: Record<DifficultyLevel, string> = {
  beginner: "Mycket enkel, för nybörjare (5-6 år). Använd stora, tydliga symboler. Korta sekvenser (3-4 element). Enkla mönster.",
  easy: "Enkel nivå (6-7 år). Lite längre sekvenser (4-5 element). Tydliga mönster.",
  medium: "Medel nivå (7-9 år). Sekvenser med 5-6 element. Mer komplexa mönster.",
  hard: "Svår nivå (9-11 år). Längre sekvenser. Abstrakta mönster.",
  expert: "Expert nivå (11+ år). Komplexa sekvenser. Flera mönster samtidigt."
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

KRITISKT: Du MÅSTE returnera valid JSON. Följ strukturen EXAKT.
Använd BARA emojis och enkla symboler som fungerar överallt.

Ditt svar MÅSTE vara strukturerat som JSON med EXAKT detta format:
{
  "title": "Kreativ titel på svenska",
  "description": "Kort beskrivning för pedagogen (1 mening)",
  "instructions": "Instruktioner för eleven (max 2 meningar, enkelt språk)",
  "teacherNotes": "Tips till pedagogen om hur övningen genomförs",
  "content": {
    "type": "pattern|memory|maze|difference|strikeout|spatial|tangram",
    "data": { ... specifik data enligt instruktionerna ... }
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
