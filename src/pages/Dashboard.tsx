import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useStudents } from '@/hooks/useStudents';
import { useExercises } from '@/hooks/useExercises';
import { useBadges } from '@/hooks/useBadges';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { StudentCard } from '@/components/StudentCard';
import { AddStudentDialog } from '@/components/AddStudentDialog';
import { ImportStudentsDialog } from '@/components/ImportStudentsDialog';
import { GenerateExerciseDialog } from '@/components/GenerateExerciseDialog';
import { ExerciseCard } from '@/components/ExerciseCard';
import { StudentBadges } from '@/components/StudentBadges';
import { printExercise } from '@/components/PrintableExercise';
import { exportStudentReport } from '@/lib/exportReport';
import { ClassOverview } from '@/components/ClassOverview';
import { ABILITY_LABELS, ABILITY_ICONS, CognitiveAbility } from '@/types/database';
import { LogOut, Users, BookOpen, Brain, ArrowLeft, FileText, LayoutGrid } from 'lucide-react';
import { toast } from 'sonner';

type Student = {
  id: string;
  name: string;
  total_points: number;
  level_logical: number;
  level_memory: number;
  level_focus: number;
  level_spatial: number;
  created_at: string;
};

const abilities: CognitiveAbility[] = ['logical', 'memory', 'focus', 'spatial'];

export default function Dashboard() {
  const { user, loading, signOut } = useAuth();
  const { students, isLoading: studentsLoading, addStudent, importStudents, deleteStudent, isAdding, isImporting } = useStudents();
  const { exercises, isLoading: exercisesLoading, generateExercise, isGenerating, completeExercise, deleteExercise } = useExercises();
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const { badges, isLoading: badgesLoading } = useBadges(selectedStudent);

  // Redirect to auth if not logged in
  if (!loading && !user) {
    return <Navigate to="/auth" replace />;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center font-mono">
          <div className="text-4xl mb-4">🧠</div>
          <p>Laddar HjärnGym...</p>
        </div>
      </div>
    );
  }

  const handleSignOut = async () => {
    await signOut();
    toast.success('Du har loggat ut');
  };

  const handleDeleteStudent = async (id: string) => {
    if (confirm('Är du säker på att du vill ta bort denna elev? Alla övningar för eleven kommer också att tas bort.')) {
      await deleteStudent(id);
      toast.success('Elev borttagen');
    }
  };

  const studentExercises = selectedStudent 
    ? exercises.filter(e => e.student_id === selectedStudent.id)
    : [];

  const recentExercises = exercises.slice(0, 5);

  const stats = {
    totalStudents: students.length,
    totalExercises: exercises.length,
    completedExercises: exercises.filter(e => e.completed).length,
  };

  if (selectedStudent) {
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b-2 border-foreground bg-card">
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Button variant="ghost" onClick={() => setSelectedStudent(null)} className="gap-2">
                  <ArrowLeft className="w-4 h-4" />
                  Tillbaka
                </Button>
                <div>
                  <h1 className="text-xl font-mono font-bold">{selectedStudent.name}</h1>
                  <p className="text-sm text-muted-foreground font-mono">
                    {selectedStudent.total_points} poäng
                  </p>
                </div>
              </div>
              <Button 
                variant="outline" 
                className="gap-2 border-2 font-mono"
                onClick={() => {
                  const fullStudent = students.find(s => s.id === selectedStudent.id);
                  if (fullStudent) {
                    exportStudentReport(
                      { ...fullStudent, created_at: fullStudent.created_at },
                      badges,
                      { total: studentExercises.length, completed: studentExercises.filter(e => e.completed).length }
                    );
                  }
                }}
              >
                <FileText className="w-4 h-4" />
                Exportera PDF
              </Button>
            </div>
          </div>
        </header>

        <main className="container mx-auto px-4 py-8">
          {/* Ability Progress */}
          <Card className="border-2 border-foreground shadow-md mb-8">
            <CardHeader>
              <CardTitle className="font-mono">Framsteg per förmåga</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {abilities.map((ability) => {
                  const level = ability === 'logical' ? selectedStudent.level_logical
                    : ability === 'memory' ? selectedStudent.level_memory
                    : ability === 'focus' ? selectedStudent.level_focus
                    : selectedStudent.level_spatial;
                  
                  return (
                    <div key={ability} className="text-center p-4 border-2 border-foreground bg-secondary">
                      <div className="text-3xl mb-2">{ABILITY_ICONS[ability]}</div>
                      <div className="font-mono text-sm">{ABILITY_LABELS[ability]}</div>
                      <div className="font-mono text-2xl font-bold mt-2">Lv.{level}</div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Badges Section */}
          <StudentBadges badges={badges} isLoading={badgesLoading} />

          {/* Student Exercises */}
          <div className="flex items-center justify-between mb-4 mt-8">
            <h2 className="text-xl font-mono font-bold">Övningar</h2>
            <GenerateExerciseDialog
              students={[selectedStudent]}
              onGenerate={generateExercise}
              isGenerating={isGenerating}
            />
          </div>

          {studentExercises.length === 0 ? (
            <Card className="border-2 border-dashed border-muted-foreground">
              <CardContent className="py-12 text-center">
                <BookOpen className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                <p className="text-muted-foreground font-mono">
                  Inga övningar ännu. Generera den första!
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {studentExercises.map((exercise) => (
                <ExerciseCard
                  key={exercise.id}
                  exercise={exercise}
                  onPrint={printExercise}
                  onComplete={completeExercise}
                  onDelete={deleteExercise}
                />
              ))}
            </div>
          )}
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b-2 border-foreground bg-card">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-primary text-primary-foreground border-2 border-foreground flex items-center justify-center shadow-sm">
                <Brain className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-xl font-mono font-bold">🧠 HjärnGym</h1>
                <p className="text-xs text-muted-foreground font-mono">Från skärm till pärm!</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <Button variant="outline" asChild><Link to="/spel"><Brain className="w-4 h-4" /> Uppdragen</Link></Button>
              <span className="text-sm font-mono hidden md:block">{user?.email}</span>
              <Button variant="outline" onClick={handleSignOut} className="gap-2 border-2">
                <LogOut className="w-4 h-4" />
                Logga ut
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          <Card className="border-2 border-foreground shadow-sm">
            <CardContent className="py-4 text-center">
              <div className="text-3xl font-mono font-bold">{stats.totalStudents}</div>
              <div className="text-sm text-muted-foreground font-mono">Elever</div>
            </CardContent>
          </Card>
          <Card className="border-2 border-foreground shadow-sm">
            <CardContent className="py-4 text-center">
              <div className="text-3xl font-mono font-bold">{stats.totalExercises}</div>
              <div className="text-sm text-muted-foreground font-mono">Övningar</div>
            </CardContent>
          </Card>
          <Card className="border-2 border-foreground shadow-sm">
            <CardContent className="py-4 text-center">
              <div className="text-3xl font-mono font-bold">{stats.completedExercises}</div>
              <div className="text-sm text-muted-foreground font-mono">Slutförda</div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="overview" className="space-y-4">
          <TabsList className="border-2 border-foreground">
            <TabsTrigger value="overview" className="gap-2 font-mono">
              <LayoutGrid className="w-4 h-4" />
              Översikt
            </TabsTrigger>
            <TabsTrigger value="students" className="gap-2 font-mono">
              <Users className="w-4 h-4" />
              Elever
            </TabsTrigger>
            <TabsTrigger value="exercises" className="gap-2 font-mono">
              <BookOpen className="w-4 h-4" />
              Övningar
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-mono font-bold">Klassöversikt</h2>
              <div className="flex gap-2">
                <ImportStudentsDialog onImport={importStudents} isLoading={isImporting} />
                <AddStudentDialog onAdd={addStudent} isLoading={isAdding} />
              </div>
            </div>
            {studentsLoading ? (
              <div className="text-center py-12 font-mono">Laddar elever...</div>
            ) : (
              <ClassOverview students={students} onSelectStudent={setSelectedStudent} />
            )}
          </TabsContent>

          <TabsContent value="students">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-mono font-bold">Dina elever</h2>
              <div className="flex gap-2">
                <ImportStudentsDialog onImport={importStudents} isLoading={isImporting} />
                <AddStudentDialog onAdd={addStudent} isLoading={isAdding} />
              </div>
            </div>

            {studentsLoading ? (
              <div className="text-center py-12 font-mono">Laddar elever...</div>
            ) : students.length === 0 ? (
              <Card className="border-2 border-dashed border-muted-foreground">
                <CardContent className="py-12 text-center">
                  <Users className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                  <p className="text-muted-foreground font-mono mb-4">
                    Inga elever ännu. Lägg till din första elev!
                  </p>
                  <AddStudentDialog onAdd={addStudent} isLoading={isAdding} />
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {students.map((student) => (
                  <StudentCard
                    key={student.id}
                    student={student}
                    onSelect={setSelectedStudent}
                    onDelete={handleDeleteStudent}
                  />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="exercises">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-mono font-bold">Senaste övningar</h2>
              <GenerateExerciseDialog
                students={students}
                onGenerate={generateExercise}
                isGenerating={isGenerating}
              />
            </div>

            {exercisesLoading ? (
              <div className="text-center py-12 font-mono">Laddar övningar...</div>
            ) : recentExercises.length === 0 ? (
              <Card className="border-2 border-dashed border-muted-foreground">
                <CardContent className="py-12 text-center">
                  <BookOpen className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                  <p className="text-muted-foreground font-mono mb-4">
                    Inga övningar ännu. Generera den första!
                  </p>
                  <GenerateExerciseDialog
                    students={students}
                    onGenerate={generateExercise}
                    isGenerating={isGenerating}
                  />
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {recentExercises.map((exercise) => (
                  <ExerciseCard
                    key={exercise.id}
                    exercise={exercise}
                    onPrint={printExercise}
                    onComplete={completeExercise}
                    onDelete={deleteExercise}
                  />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
