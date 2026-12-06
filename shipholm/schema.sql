-- brainercise's tables in SQLite's SQL, from supabase/migrations/*.sql.
-- The enums are TEXT with a CHECK; the types say how a value is written and read (BOOLEAN, JSONB).
CREATE TABLE profiles (
  id UUID NOT NULL DEFAULT (gen_random_uuid()) PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE,
  display_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT (now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT (now())
);

CREATE TABLE students (
  id UUID NOT NULL DEFAULT (gen_random_uuid()) PRIMARY KEY,
  user_id UUID NOT NULL,
  name TEXT NOT NULL,
  avatar_url TEXT,
  level_logical INTEGER NOT NULL DEFAULT 1,
  level_memory INTEGER NOT NULL DEFAULT 1,
  level_focus INTEGER NOT NULL DEFAULT 1,
  level_spatial INTEGER NOT NULL DEFAULT 1,
  total_points INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT (now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT (now())
);

CREATE TABLE exercises (
  id UUID NOT NULL DEFAULT (gen_random_uuid()) PRIMARY KEY,
  user_id UUID NOT NULL,
  student_id UUID REFERENCES students(id) ON DELETE CASCADE,
  ability TEXT NOT NULL CHECK (ability IN ('logical', 'memory', 'focus', 'spatial')),
  difficulty TEXT NOT NULL CHECK (difficulty IN ('beginner', 'easy', 'medium', 'hard', 'expert')),
  title TEXT NOT NULL,
  description TEXT,
  content JSONB NOT NULL,
  completed BOOLEAN NOT NULL DEFAULT 0,
  score INTEGER,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT (now())
);

CREATE TABLE badges (
  id UUID NOT NULL DEFAULT (gen_random_uuid()) PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  icon TEXT NOT NULL,
  ability TEXT CHECK (ability IN ('logical', 'memory', 'focus', 'spatial')),
  required_level INTEGER,
  required_points INTEGER
);

CREATE TABLE student_badges (
  id UUID NOT NULL DEFAULT (gen_random_uuid()) PRIMARY KEY,
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  badge_id UUID NOT NULL REFERENCES badges(id) ON DELETE CASCADE,
  earned_at TIMESTAMPTZ NOT NULL DEFAULT (now()),
  UNIQUE (student_id, badge_id)
);

-- update_updated_at_column()
CREATE TRIGGER update_profiles_updated_at AFTER UPDATE ON profiles FOR EACH ROW
BEGIN UPDATE profiles SET updated_at = now() WHERE id = NEW.id AND updated_at = OLD.updated_at; END;
CREATE TRIGGER update_students_updated_at AFTER UPDATE ON students FOR EACH ROW
BEGIN UPDATE students SET updated_at = now() WHERE id = NEW.id AND updated_at = OLD.updated_at; END;

-- handle_new_user(): on_auth_user_created
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth_users FOR EACH ROW
BEGIN
  INSERT INTO profiles (user_id, display_name) VALUES (NEW.id, json_extract(NEW.raw_user_meta_data, '$.display_name'));
END;

-- The ten badges the first migration inserts are not here: they come with the data (their ids
-- are what student_badges points at).
