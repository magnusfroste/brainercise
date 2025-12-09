import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Lightbulb, Brain, Target, Grid3X3, TrendingUp, Users, FileText } from 'lucide-react';
import { exportClassReport } from '@/lib/exportReport';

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

interface ClassOverviewProps {
  students: Student[];
  onSelectStudent: (student: Student) => void;
}

export function ClassOverview({ students, onSelectStudent }: ClassOverviewProps) {
  const getAverageLevel = (student: Student) => {
    return (student.level_logical + student.level_memory + student.level_focus + student.level_spatial) / 4;
  };

  const getLevelColor = (level: number) => {
    if (level >= 8) return 'text-green-600';
    if (level >= 5) return 'text-yellow-600';
    if (level >= 3) return 'text-orange-500';
    return 'text-muted-foreground';
  };

  const classStats = {
    avgLogical: students.length > 0 
      ? (students.reduce((sum, s) => sum + s.level_logical, 0) / students.length).toFixed(1) 
      : 0,
    avgMemory: students.length > 0 
      ? (students.reduce((sum, s) => sum + s.level_memory, 0) / students.length).toFixed(1) 
      : 0,
    avgFocus: students.length > 0 
      ? (students.reduce((sum, s) => sum + s.level_focus, 0) / students.length).toFixed(1) 
      : 0,
    avgSpatial: students.length > 0 
      ? (students.reduce((sum, s) => sum + s.level_spatial, 0) / students.length).toFixed(1) 
      : 0,
    totalPoints: students.reduce((sum, s) => sum + s.total_points, 0),
  };

  if (students.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center text-muted-foreground">
          <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>Inga elever tillagda ännu</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Class Summary */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card>
          <CardContent className="pt-4 text-center">
            <Lightbulb className="h-5 w-5 mx-auto mb-1 text-yellow-500" />
            <p className="text-2xl font-bold">{classStats.avgLogical}</p>
            <p className="text-xs text-muted-foreground">Snitt Logik</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 text-center">
            <Brain className="h-5 w-5 mx-auto mb-1 text-purple-500" />
            <p className="text-2xl font-bold">{classStats.avgMemory}</p>
            <p className="text-xs text-muted-foreground">Snitt Minne</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 text-center">
            <Target className="h-5 w-5 mx-auto mb-1 text-blue-500" />
            <p className="text-2xl font-bold">{classStats.avgFocus}</p>
            <p className="text-xs text-muted-foreground">Snitt Fokus</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 text-center">
            <Grid3X3 className="h-5 w-5 mx-auto mb-1 text-green-500" />
            <p className="text-2xl font-bold">{classStats.avgSpatial}</p>
            <p className="text-xs text-muted-foreground">Snitt Spatial</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 text-center">
            <TrendingUp className="h-5 w-5 mx-auto mb-1 text-primary" />
            <p className="text-2xl font-bold">{classStats.totalPoints}</p>
            <p className="text-xs text-muted-foreground">Totala poäng</p>
          </CardContent>
        </Card>
      </div>

      {/* Students Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Alla elever ({students.length})
          </CardTitle>
          <Button 
            variant="outline" 
            size="sm"
            className="gap-2"
            onClick={() => exportClassReport(students)}
          >
            <FileText className="h-4 w-4" />
            Exportera PDF
          </Button>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Elev</TableHead>
                  <TableHead className="text-center">
                    <div className="flex items-center justify-center gap-1">
                      <Lightbulb className="h-4 w-4 text-yellow-500" />
                      <span className="hidden sm:inline">Logik</span>
                    </div>
                  </TableHead>
                  <TableHead className="text-center">
                    <div className="flex items-center justify-center gap-1">
                      <Brain className="h-4 w-4 text-purple-500" />
                      <span className="hidden sm:inline">Minne</span>
                    </div>
                  </TableHead>
                  <TableHead className="text-center">
                    <div className="flex items-center justify-center gap-1">
                      <Target className="h-4 w-4 text-blue-500" />
                      <span className="hidden sm:inline">Fokus</span>
                    </div>
                  </TableHead>
                  <TableHead className="text-center">
                    <div className="flex items-center justify-center gap-1">
                      <Grid3X3 className="h-4 w-4 text-green-500" />
                      <span className="hidden sm:inline">Spatial</span>
                    </div>
                  </TableHead>
                  <TableHead className="text-center">Snitt</TableHead>
                  <TableHead className="text-right">Poäng</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {students
                  .sort((a, b) => b.total_points - a.total_points)
                  .map((student, index) => {
                    const avgLevel = getAverageLevel(student);
                    return (
                      <TableRow 
                        key={student.id} 
                        className="cursor-pointer hover:bg-muted/50"
                        onClick={() => onSelectStudent(student)}
                      >
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {index < 3 && (
                              <span className="text-lg">
                                {index === 0 ? '🥇' : index === 1 ? '🥈' : '🥉'}
                              </span>
                            )}
                            <span className="font-medium">{student.name}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant="outline" className={getLevelColor(student.level_logical)}>
                            {student.level_logical}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant="outline" className={getLevelColor(student.level_memory)}>
                            {student.level_memory}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant="outline" className={getLevelColor(student.level_focus)}>
                            {student.level_focus}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant="outline" className={getLevelColor(student.level_spatial)}>
                            {student.level_spatial}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <div className="flex items-center gap-2">
                            <Progress value={avgLevel * 10} className="h-2 w-12" />
                            <span className="text-sm text-muted-foreground">{avgLevel.toFixed(1)}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-right font-mono">
                          {student.total_points}
                        </TableCell>
                      </TableRow>
                    );
                  })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
