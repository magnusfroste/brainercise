// brainercise's own part of the backend (shipholm/server.mjs reads it).
// The policies are supabase/migrations' CREATE POLICY, with auth.uid() written auth_uid().
const own = 'auth_uid() = user_id';
const ownStudent = 'EXISTS (SELECT 1 FROM students WHERE students.id = student_badges.student_id AND students.user_id = auth_uid())';

export const policies = [
  { table: 'profiles', for: 'select', using: own },
  { table: 'profiles', for: 'insert', check: own },
  { table: 'profiles', for: 'update', using: own },
  { table: 'students', for: 'select', using: own },
  { table: 'students', for: 'insert', check: own },
  { table: 'students', for: 'update', using: own },
  { table: 'students', for: 'delete', using: own },
  { table: 'exercises', for: 'select', using: own },
  { table: 'exercises', for: 'insert', check: own },
  { table: 'exercises', for: 'update', using: own },
  { table: 'exercises', for: 'delete', using: own },
  { table: 'badges', for: 'select', using: 'true' },
  { table: 'student_badges', for: 'select', using: ownStudent },
  { table: 'student_badges', for: 'insert', check: ownStudent },
];

// The SQL functions the frontend calls with supabase.rpc(). sql() is not filtered by the
// policies – as this function was not in Postgres (SECURITY DEFINER).
const LEVEL = { logical: 'level_logical', memory: 'level_memory', focus: 'level_focus', spatial: 'level_spatial' };
export const rpc = {
  update_student_progress({ p_student_id, p_ability, p_score }, { sql }) {
    sql('UPDATE students SET total_points = total_points + ? WHERE id = ?', p_score, p_student_id);
    const col = LEVEL[p_ability];
    if (p_score >= 7 && col) sql(`UPDATE students SET ${col} = MIN(${col} + 1, 10) WHERE id = ? AND ${col} < 10`, p_student_id);
  },
};
