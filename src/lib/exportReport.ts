import { ABILITY_LABELS, ABILITY_ICONS, CognitiveAbility } from '@/types/database';
import { BadgeWithStatus } from '@/hooks/useBadges';

interface StudentData {
  name: string;
  total_points: number;
  level_logical: number;
  level_memory: number;
  level_focus: number;
  level_spatial: number;
  created_at: string;
}

interface ExerciseStats {
  total: number;
  completed: number;
}

export function exportStudentReport(
  student: StudentData,
  badges: BadgeWithStatus[],
  exerciseStats: ExerciseStats
) {
  const earnedBadges = badges.filter(b => b.earned);
  const abilities: CognitiveAbility[] = ['logical', 'memory', 'focus', 'spatial'];
  
  const getLevelForAbility = (ability: CognitiveAbility): number => {
    switch (ability) {
      case 'logical': return student.level_logical;
      case 'memory': return student.level_memory;
      case 'focus': return student.level_focus;
      case 'spatial': return student.level_spatial;
    }
  };

  const totalLevel = abilities.reduce((sum, a) => sum + getLevelForAbility(a), 0);
  const maxLevel = abilities.length * 10;
  const progressPercent = Math.round((totalLevel / maxLevel) * 100);

  const printWindow = window.open('', '_blank');
  if (!printWindow) return;

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Elevrapport - ${student.name} - HjärnGym</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { 
          font-family: 'Courier New', monospace; 
          padding: 40px; 
          max-width: 800px; 
          margin: 0 auto;
          line-height: 1.5;
        }
        .header { 
          display: flex; 
          justify-content: space-between; 
          align-items: flex-start;
          border-bottom: 4px solid #000; 
          padding-bottom: 20px; 
          margin-bottom: 30px; 
        }
        .logo { font-size: 28px; font-weight: bold; }
        .subtitle { font-size: 12px; color: #666; }
        .date { font-size: 12px; color: #666; text-align: right; }
        
        .student-header {
          background: #f5f5f5;
          border: 2px solid #000;
          padding: 20px;
          margin-bottom: 30px;
        }
        .student-name { font-size: 24px; font-weight: bold; margin-bottom: 10px; }
        .student-stats { display: flex; gap: 30px; font-size: 14px; }
        .stat { display: flex; flex-direction: column; }
        .stat-value { font-size: 20px; font-weight: bold; }
        .stat-label { font-size: 11px; color: #666; }
        
        .section { margin-bottom: 30px; }
        .section-title { 
          font-size: 16px; 
          font-weight: bold; 
          border-bottom: 2px solid #000;
          padding-bottom: 8px;
          margin-bottom: 15px;
        }
        
        .abilities-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 15px;
        }
        .ability-card {
          border: 2px solid #000;
          padding: 15px;
          text-align: center;
        }
        .ability-icon { font-size: 28px; margin-bottom: 5px; }
        .ability-name { font-size: 12px; color: #666; }
        .ability-level { font-size: 24px; font-weight: bold; margin-top: 5px; }
        .ability-bar {
          height: 8px;
          background: #eee;
          border: 1px solid #000;
          margin-top: 10px;
        }
        .ability-bar-fill {
          height: 100%;
          background: #000;
        }
        
        .badges-grid {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
        }
        .badge {
          border: 2px solid #000;
          padding: 10px 15px;
          display: flex;
          align-items: center;
          gap: 8px;
          background: #f5f5f5;
        }
        .badge-icon { font-size: 20px; }
        .badge-name { font-size: 12px; font-weight: bold; }
        
        .no-badges {
          color: #666;
          font-style: italic;
        }
        
        .progress-section {
          background: #f5f5f5;
          border: 2px solid #000;
          padding: 20px;
          text-align: center;
        }
        .progress-bar {
          height: 20px;
          background: #eee;
          border: 2px solid #000;
          margin: 15px 0;
        }
        .progress-bar-fill {
          height: 100%;
          background: #000;
        }
        .progress-text { font-size: 14px; }
        
        .footer {
          margin-top: 40px;
          padding-top: 20px;
          border-top: 2px dashed #000;
          font-size: 11px;
          color: #666;
          text-align: center;
        }
        
        @media print {
          body { padding: 20px; }
        }
      </style>
    </head>
    <body>
      <div class="header">
        <div>
          <div class="logo">🧠 HjärnGym</div>
          <div class="subtitle">Elevrapport - Kognitiv träning</div>
        </div>
        <div class="date">
          Genererad: ${new Date().toLocaleDateString('sv-SE')}<br>
          Elev sedan: ${new Date(student.created_at).toLocaleDateString('sv-SE')}
        </div>
      </div>

      <div class="student-header">
        <div class="student-name">${student.name}</div>
        <div class="student-stats">
          <div class="stat">
            <span class="stat-value">${student.total_points}</span>
            <span class="stat-label">Totala poäng</span>
          </div>
          <div class="stat">
            <span class="stat-value">${exerciseStats.completed}/${exerciseStats.total}</span>
            <span class="stat-label">Övningar klara</span>
          </div>
          <div class="stat">
            <span class="stat-value">${earnedBadges.length}/${badges.length}</span>
            <span class="stat-label">Märken</span>
          </div>
        </div>
      </div>

      <div class="section">
        <div class="section-title">📊 Kognitiva förmågor</div>
        <div class="abilities-grid">
          ${abilities.map(ability => `
            <div class="ability-card">
              <div class="ability-icon">${ABILITY_ICONS[ability]}</div>
              <div class="ability-name">${ABILITY_LABELS[ability]}</div>
              <div class="ability-level">Nivå ${getLevelForAbility(ability)}</div>
              <div class="ability-bar">
                <div class="ability-bar-fill" style="width: ${getLevelForAbility(ability) * 10}%"></div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="section">
        <div class="section-title">🏆 Intjänade märken</div>
        ${earnedBadges.length > 0 ? `
          <div class="badges-grid">
            ${earnedBadges.map(badge => `
              <div class="badge">
                <span class="badge-icon">${badge.icon}</span>
                <span class="badge-name">${badge.name}</span>
              </div>
            `).join('')}
          </div>
        ` : `
          <p class="no-badges">Inga märken intjänade ännu. Fortsätt träna!</p>
        `}
      </div>

      <div class="section">
        <div class="progress-section">
          <div class="section-title" style="border: none; margin: 0; padding: 0;">Total framsteg</div>
          <div class="progress-bar">
            <div class="progress-bar-fill" style="width: ${progressPercent}%"></div>
          </div>
          <div class="progress-text">${progressPercent}% av maximal nivå uppnådd</div>
        </div>
      </div>

      <div class="footer">
        🖨️ Från skärm till pärm - HjärnGym kognitiv träning för barn<br>
        Rapport genererad automatiskt
      </div>

      <script>
        window.onload = function() { window.print(); }
      </script>
    </body>
    </html>
  `;

  printWindow.document.write(html);
  printWindow.document.close();
}

interface ClassStudent {
  id: string;
  name: string;
  total_points: number;
  level_logical: number;
  level_memory: number;
  level_focus: number;
  level_spatial: number;
}

export function exportClassReport(students: ClassStudent[]) {
  if (students.length === 0) return;

  const abilities: CognitiveAbility[] = ['logical', 'memory', 'focus', 'spatial'];
  
  const getLevelForAbility = (student: ClassStudent, ability: CognitiveAbility): number => {
    switch (ability) {
      case 'logical': return student.level_logical;
      case 'memory': return student.level_memory;
      case 'focus': return student.level_focus;
      case 'spatial': return student.level_spatial;
    }
  };

  const getAverageLevel = (student: ClassStudent) => {
    return (student.level_logical + student.level_memory + student.level_focus + student.level_spatial) / 4;
  };

  const classStats = {
    avgLogical: (students.reduce((sum, s) => sum + s.level_logical, 0) / students.length).toFixed(1),
    avgMemory: (students.reduce((sum, s) => sum + s.level_memory, 0) / students.length).toFixed(1),
    avgFocus: (students.reduce((sum, s) => sum + s.level_focus, 0) / students.length).toFixed(1),
    avgSpatial: (students.reduce((sum, s) => sum + s.level_spatial, 0) / students.length).toFixed(1),
    totalPoints: students.reduce((sum, s) => sum + s.total_points, 0),
    avgOverall: (students.reduce((sum, s) => sum + getAverageLevel(s), 0) / students.length).toFixed(1),
  };

  const sortedStudents = [...students].sort((a, b) => b.total_points - a.total_points);

  const printWindow = window.open('', '_blank');
  if (!printWindow) return;

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Klassrapport - HjärnGym</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { 
          font-family: 'Courier New', monospace; 
          padding: 40px; 
          max-width: 900px; 
          margin: 0 auto;
          line-height: 1.5;
        }
        .header { 
          display: flex; 
          justify-content: space-between; 
          align-items: flex-start;
          border-bottom: 4px solid #000; 
          padding-bottom: 20px; 
          margin-bottom: 30px; 
        }
        .logo { font-size: 28px; font-weight: bold; }
        .subtitle { font-size: 12px; color: #666; }
        .date { font-size: 12px; color: #666; text-align: right; }
        
        .summary-grid {
          display: grid;
          grid-template-columns: repeat(5, 1fr);
          gap: 15px;
          margin-bottom: 30px;
        }
        .summary-card {
          border: 2px solid #000;
          padding: 15px;
          text-align: center;
          background: #f5f5f5;
        }
        .summary-icon { font-size: 20px; margin-bottom: 5px; }
        .summary-value { font-size: 24px; font-weight: bold; }
        .summary-label { font-size: 10px; color: #666; }
        
        .section { margin-bottom: 30px; }
        .section-title { 
          font-size: 16px; 
          font-weight: bold; 
          border-bottom: 2px solid #000;
          padding-bottom: 8px;
          margin-bottom: 15px;
        }
        
        table {
          width: 100%;
          border-collapse: collapse;
          font-size: 12px;
        }
        th, td {
          border: 2px solid #000;
          padding: 10px 8px;
          text-align: center;
        }
        th {
          background: #000;
          color: #fff;
          font-weight: bold;
        }
        tr:nth-child(even) {
          background: #f5f5f5;
        }
        .student-name {
          text-align: left;
          font-weight: bold;
        }
        .rank { width: 40px; }
        .level { font-weight: bold; }
        .level-high { color: #22c55e; }
        .level-mid { color: #eab308; }
        .level-low { color: #f97316; }
        
        .footer {
          margin-top: 40px;
          padding-top: 20px;
          border-top: 2px dashed #000;
          font-size: 11px;
          color: #666;
          text-align: center;
        }
        
        @media print {
          body { padding: 20px; }
          .summary-grid { grid-template-columns: repeat(5, 1fr); }
        }
      </style>
    </head>
    <body>
      <div class="header">
        <div>
          <div class="logo">🧠 HjärnGym</div>
          <div class="subtitle">Klassrapport - Kognitiv träning</div>
        </div>
        <div class="date">
          Genererad: ${new Date().toLocaleDateString('sv-SE')}<br>
          Antal elever: ${students.length}
        </div>
      </div>

      <div class="summary-grid">
        <div class="summary-card">
          <div class="summary-icon">💡</div>
          <div class="summary-value">${classStats.avgLogical}</div>
          <div class="summary-label">Snitt Logik</div>
        </div>
        <div class="summary-card">
          <div class="summary-icon">🧠</div>
          <div class="summary-value">${classStats.avgMemory}</div>
          <div class="summary-label">Snitt Minne</div>
        </div>
        <div class="summary-card">
          <div class="summary-icon">🎯</div>
          <div class="summary-value">${classStats.avgFocus}</div>
          <div class="summary-label">Snitt Fokus</div>
        </div>
        <div class="summary-card">
          <div class="summary-icon">📐</div>
          <div class="summary-value">${classStats.avgSpatial}</div>
          <div class="summary-label">Snitt Spatial</div>
        </div>
        <div class="summary-card">
          <div class="summary-icon">⭐</div>
          <div class="summary-value">${classStats.totalPoints}</div>
          <div class="summary-label">Totala poäng</div>
        </div>
      </div>

      <div class="section">
        <div class="section-title">📊 Elevöversikt (sorterad efter poäng)</div>
        <table>
          <thead>
            <tr>
              <th class="rank">#</th>
              <th>Elev</th>
              <th>💡 Logik</th>
              <th>🧠 Minne</th>
              <th>🎯 Fokus</th>
              <th>📐 Spatial</th>
              <th>Snitt</th>
              <th>Poäng</th>
            </tr>
          </thead>
          <tbody>
            ${sortedStudents.map((student, index) => {
              const avg = getAverageLevel(student);
              const getLevelClass = (level: number) => {
                if (level >= 7) return 'level-high';
                if (level >= 4) return 'level-mid';
                return 'level-low';
              };
              return `
                <tr>
                  <td class="rank">${index < 3 ? ['🥇', '🥈', '🥉'][index] : index + 1}</td>
                  <td class="student-name">${student.name}</td>
                  <td class="level ${getLevelClass(student.level_logical)}">${student.level_logical}</td>
                  <td class="level ${getLevelClass(student.level_memory)}">${student.level_memory}</td>
                  <td class="level ${getLevelClass(student.level_focus)}">${student.level_focus}</td>
                  <td class="level ${getLevelClass(student.level_spatial)}">${student.level_spatial}</td>
                  <td class="level">${avg.toFixed(1)}</td>
                  <td>${student.total_points}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>

      <div class="footer">
        🖨️ Från skärm till pärm - HjärnGym kognitiv träning för barn<br>
        Rapport genererad automatiskt
      </div>

      <script>
        window.onload = function() { window.print(); }
      </script>
    </body>
    </html>
  `;

  printWindow.document.write(html);
  printWindow.document.close();
}
