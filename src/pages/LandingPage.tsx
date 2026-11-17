import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useNavigate } from 'react-router-dom';
import { 
  Brain, 
  Target, 
  Lightbulb, 
  Grid3X3, 
  Printer, 
  TrendingUp, 
  Trophy, 
  FileText,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  Star
} from 'lucide-react';

export default function LandingPage() {
  const navigate = useNavigate();

  const abilities = [
    { icon: Lightbulb, name: 'Logik', description: 'Problemlösning och mönsterigenkänning', color: 'text-yellow-500' },
    { icon: Brain, name: 'Minne', description: 'Arbetsminne och återkallelse', color: 'text-purple-500' },
    { icon: Target, name: 'Fokus', description: 'Koncentration och uppmärksamhet', color: 'text-blue-500' },
    { icon: Grid3X3, name: 'Spatial', description: 'Rumslig uppfattning och visualisering', color: 'text-green-500' },
  ];

  const features = [
    { icon: Sparkles, title: 'AI-genererade övningar', description: 'Unika övningar anpassade till varje elevs nivå och förmåga' },
    { icon: Printer, title: 'Utskrivbara', description: 'Perfekt för klassrummet - inga skärmar behövs' },
    { icon: TrendingUp, title: 'Automatisk nivåuppgradering', description: 'Systemet anpassar svårigheten baserat på elevens framsteg' },
    { icon: Trophy, title: 'Belöningssystem', description: 'Motiverande märken och trofeer för uppnådda mål' },
    { icon: FileText, title: 'Rapporter', description: 'Exportera PDF-rapporter med elevens framsteg och badges' },
  ];

  const exampleBadges = [
    { icon: '🧠', name: 'Minnesmästare' },
    { icon: '🎯', name: 'Fokuserad' },
    { icon: '⭐', name: 'Stjärnelev' },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-background to-secondary/10" />
        <div className="container mx-auto px-4 py-20 relative">
          <div className="text-center max-w-4xl mx-auto">
            <div className="text-6xl mb-6">🧠</div>
            <h1 className="text-4xl md:text-6xl font-bold text-foreground mb-6">
              HjärnGym
            </h1>
            <p className="text-xl md:text-2xl text-muted-foreground mb-4 font-mono">
              Träna barns kognitiva förmågor
            </p>
            <p className="text-lg text-muted-foreground mb-8">
              Från skärm till pärm — AI-genererade utskrivbara övningar 
              anpassade till varje elevs nivå
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button size="lg" onClick={() => navigate('/auth')} className="text-lg px-8">
                Kom igång gratis <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
              <Button size="lg" variant="outline" onClick={() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })}>
                Se hur det fungerar
              </Button>
              <Button size="lg" variant="outline" onClick={() => navigate('/spel')}>
                Prova uppdragen <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Cognitive Abilities Section */}
      <section className="py-16 bg-muted/30">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl font-bold text-center mb-4">4 Kognitiva förmågor</h2>
          <p className="text-muted-foreground text-center mb-12 max-w-2xl mx-auto">
            HjärnGym tränar fyra viktiga kognitiva förmågor som är avgörande för 
            inlärning och utveckling
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {abilities.map((ability) => (
              <Card key={ability.name} className="text-center hover:shadow-lg transition-shadow">
                <CardContent className="pt-6">
                  <ability.icon className={`h-12 w-12 mx-auto mb-4 ${ability.color}`} />
                  <h3 className="text-xl font-semibold mb-2">{ability.name}</h3>
                  <p className="text-muted-foreground text-sm">{ability.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-16">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl font-bold text-center mb-4">Allt du behöver</h2>
          <p className="text-muted-foreground text-center mb-12 max-w-2xl mx-auto">
            HjärnGym ger dig verktygen för att skapa engagerande och effektiva 
            övningar för dina elever
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature) => (
              <div key={feature.title} className="flex gap-4">
                <div className="flex-shrink-0">
                  <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
                    <feature.icon className="h-6 w-6 text-primary" />
                  </div>
                </div>
                <div>
                  <h3 className="font-semibold mb-2">{feature.title}</h3>
                  <p className="text-muted-foreground text-sm">{feature.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Demo Section */}
      <section className="py-16 bg-muted/30">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl font-bold text-center mb-4">Se det i aktion</h2>
          <p className="text-muted-foreground text-center mb-12 max-w-2xl mx-auto">
            Så här ser det ut när du arbetar med HjärnGym
          </p>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-5xl mx-auto">
            {/* Example Student Card */}
            <Card className="overflow-hidden">
              <CardContent className="p-6">
                <div className="flex items-center gap-4 mb-6">
                  <div className="h-16 w-16 rounded-full bg-primary/20 flex items-center justify-center text-2xl">
                    👧
                  </div>
                  <div>
                    <h3 className="text-xl font-semibold">Emma Svensson</h3>
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Star className="h-4 w-4 text-yellow-500" />
                      <span>245 poäng</span>
                    </div>
                  </div>
                </div>
                
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="flex items-center gap-2">
                        <Lightbulb className="h-4 w-4 text-yellow-500" /> Logik
                      </span>
                      <span>Nivå 4</span>
                    </div>
                    <Progress value={80} className="h-2" />
                  </div>
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="flex items-center gap-2">
                        <Brain className="h-4 w-4 text-purple-500" /> Minne
                      </span>
                      <span>Nivå 3</span>
                    </div>
                    <Progress value={60} className="h-2" />
                  </div>
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="flex items-center gap-2">
                        <Target className="h-4 w-4 text-blue-500" /> Fokus
                      </span>
                      <span>Nivå 5</span>
                    </div>
                    <Progress value={100} className="h-2" />
                  </div>
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="flex items-center gap-2">
                        <Grid3X3 className="h-4 w-4 text-green-500" /> Spatial
                      </span>
                      <span>Nivå 2</span>
                    </div>
                    <Progress value={40} className="h-2" />
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t">
                  <p className="text-sm text-muted-foreground mb-2">Intjänade märken</p>
                  <div className="flex gap-2">
                    {exampleBadges.map((badge) => (
                      <Badge key={badge.name} variant="secondary" className="gap-1">
                        {badge.icon} {badge.name}
                      </Badge>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Example Exercise Card */}
            <Card className="overflow-hidden">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <Badge variant="outline" className="gap-1">
                    <Lightbulb className="h-3 w-3" /> Logik
                  </Badge>
                  <Badge variant="secondary">Medium</Badge>
                </div>
                
                <h3 className="text-xl font-semibold mb-2">Talmönster</h3>
                <p className="text-muted-foreground text-sm mb-4">
                  Hitta nästa tal i serien genom att identifiera mönstret
                </p>
                
                <div className="bg-muted rounded-lg p-4 mb-4 font-mono text-center text-lg">
                  2, 4, 8, 16, ?
                </div>
                
                <div className="space-y-2 mb-4">
                  <p className="text-sm font-medium">Svarsalternativ:</p>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="p-2 rounded border text-center">A) 24</div>
                    <div className="p-2 rounded border text-center bg-primary/10 border-primary">B) 32</div>
                    <div className="p-2 rounded border text-center">C) 20</div>
                    <div className="p-2 rounded border text-center">D) 28</div>
                  </div>
                </div>
                
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Printer className="h-4 w-4" />
                  <span>Redo att skrivas ut</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Use Cases Section */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl font-bold text-center mb-12">Perfekt för</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            <div className="text-center">
              <div className="text-4xl mb-4">👩‍🏫</div>
              <h3 className="font-semibold mb-2">Specialpedagoger</h3>
              <p className="text-muted-foreground text-sm">
                Skapa individanpassade övningar för elever med särskilda behov
              </p>
            </div>
            <div className="text-center">
              <div className="text-4xl mb-4">👨‍🏫</div>
              <h3 className="font-semibold mb-2">Resurslärare</h3>
              <p className="text-muted-foreground text-sm">
                Stötta elever med målinriktad kognitiv träning
              </p>
            </div>
            <div className="text-center">
              <div className="text-4xl mb-4">👨‍👩‍👧</div>
              <h3 className="font-semibold mb-2">Föräldrar</h3>
              <p className="text-muted-foreground text-sm">
                Hjälp ditt barn utvecklas med roliga utmaningar
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-primary/5">
        <div className="container mx-auto px-4 text-center">
          <div className="max-w-2xl mx-auto">
            <h2 className="text-3xl font-bold mb-4">
              Börja träna kognitiva förmågor idag
            </h2>
            <p className="text-muted-foreground mb-8">
              Registrera dig gratis och skapa din första övning på några minuter
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button size="lg" onClick={() => navigate('/auth')} className="text-lg px-8">
                Skapa konto gratis <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </div>
            <div className="mt-8 flex flex-wrap justify-center gap-6 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-green-500" />
                Ingen kreditkort krävs
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-green-500" />
                Kom igång direkt
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-green-500" />
                Obegränsade elever
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 border-t">
        <div className="container mx-auto px-4 text-center text-muted-foreground text-sm">
          <p>🧠 HjärnGym — Från skärm till pärm</p>
        </div>
      </footer>
    </div>
  );
}
