import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { Brain, Mail, Lock, User } from 'lucide-react';

export default function Auth() {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('demo@skolappar.com');
  const [password, setPassword] = useState('skolappar');
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);
  const { user, signIn, signUp } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      navigate('/');
    }
  }, [user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isSignUp) {
        const { error } = await signUp(email, password, displayName);
        if (error) {
          if (error.message.includes('already registered')) {
            toast.error('Denna e-postadress är redan registrerad');
          } else {
            toast.error(error.message);
          }
        } else {
          toast.success('Konto skapat! Du är nu inloggad.');
        }
      } else {
        const { error } = await signIn(email, password);
        if (error) {
          if (error.message.includes('Invalid login')) {
            toast.error('Fel e-postadress eller lösenord');
          } else {
            toast.error(error.message);
          }
        } else {
          toast.success('Välkommen tillbaka!');
        }
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-md border-2 border-foreground shadow-lg">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <div className="w-20 h-20 bg-primary text-primary-foreground border-2 border-foreground flex items-center justify-center shadow-md">
              <Brain className="w-10 h-10" />
            </div>
          </div>
          <CardTitle className="text-2xl font-mono">🧠 HjärnGym</CardTitle>
          <CardDescription className="font-mono">
            {isSignUp ? 'Skapa ett pedagogkonto' : 'Logga in för att fortsätta'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignUp && (
              <div className="space-y-2">
                <Label htmlFor="displayName" className="font-mono flex items-center gap-2">
                  <User className="w-4 h-4" />
                  Ditt namn
                </Label>
                <Input
                  id="displayName"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Anna Pedagog"
                  className="border-2"
                />
              </div>
            )}
            
            <div className="space-y-2">
              <Label htmlFor="email" className="font-mono flex items-center gap-2">
                <Mail className="w-4 h-4" />
                E-postadress
              </Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="pedagog@skola.se"
                required
                className="border-2"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="font-mono flex items-center gap-2">
                <Lock className="w-4 h-4" />
                Lösenord
              </Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                minLength={6}
                className="border-2"
              />
            </div>

            <Button type="submit" className="w-full font-mono border-2" disabled={loading}>
              {loading ? 'Laddar...' : isSignUp ? 'Skapa konto' : 'Logga in'}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <Button
              variant="link"
              onClick={() => setIsSignUp(!isSignUp)}
              className="font-mono"
            >
              {isSignUp
                ? 'Har du redan ett konto? Logga in'
                : 'Inget konto? Registrera dig'}
            </Button>
          </div>

          <div className="mt-4 p-3 bg-primary/10 border-2 border-primary/30 rounded-md text-sm font-mono">
            <p className="text-center font-medium mb-1">🎓 Demo-konto</p>
            <p className="text-center text-muted-foreground text-xs">
              Använd de förifyllda uppgifterna för att testa appen direkt!
            </p>
          </div>

          <div className="mt-4 p-3 bg-secondary border-2 border-dashed border-foreground text-sm font-mono">
            <p className="text-center text-muted-foreground">
              🖨️ Från skärm till pärm - träna barns kognitiva förmågor med utskrivbara övningar!
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
