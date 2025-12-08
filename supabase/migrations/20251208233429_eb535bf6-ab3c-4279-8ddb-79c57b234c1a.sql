-- Create enum for cognitive ability types
CREATE TYPE public.cognitive_ability AS ENUM ('logical', 'memory', 'focus', 'spatial');

-- Create enum for difficulty levels
CREATE TYPE public.difficulty_level AS ENUM ('beginner', 'easy', 'medium', 'hard', 'expert');

-- Create profiles table for pedagogues
CREATE TABLE public.profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE,
  display_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile" 
ON public.profiles FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own profile" 
ON public.profiles FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own profile" 
ON public.profiles FOR UPDATE 
USING (auth.uid() = user_id);

-- Create students table
CREATE TABLE public.students (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  name TEXT NOT NULL,
  avatar_url TEXT,
  level_logical INTEGER NOT NULL DEFAULT 1,
  level_memory INTEGER NOT NULL DEFAULT 1,
  level_focus INTEGER NOT NULL DEFAULT 1,
  level_spatial INTEGER NOT NULL DEFAULT 1,
  total_points INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Pedagogues can view own students" 
ON public.students FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Pedagogues can insert students" 
ON public.students FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Pedagogues can update own students" 
ON public.students FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Pedagogues can delete own students" 
ON public.students FOR DELETE 
USING (auth.uid() = user_id);

-- Create exercises table
CREATE TABLE public.exercises (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  student_id UUID REFERENCES public.students(id) ON DELETE CASCADE,
  ability cognitive_ability NOT NULL,
  difficulty difficulty_level NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  content JSONB NOT NULL,
  completed BOOLEAN NOT NULL DEFAULT false,
  score INTEGER,
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.exercises ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Pedagogues can view own exercises" 
ON public.exercises FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Pedagogues can insert exercises" 
ON public.exercises FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Pedagogues can update own exercises" 
ON public.exercises FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Pedagogues can delete own exercises" 
ON public.exercises FOR DELETE 
USING (auth.uid() = user_id);

-- Create badges table for gamification
CREATE TABLE public.badges (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  icon TEXT NOT NULL,
  ability cognitive_ability,
  required_level INTEGER,
  required_points INTEGER
);

-- Insert default badges
INSERT INTO public.badges (name, description, icon, ability, required_level) VALUES
  ('Logik Nybörjare', 'Nått nivå 2 i logiskt tänkande', '🧩', 'logical', 2),
  ('Logik Mästare', 'Nått nivå 5 i logiskt tänkande', '🧠', 'logical', 5),
  ('Minnes Nybörjare', 'Nått nivå 2 i arbetsminne', '📝', 'memory', 2),
  ('Minnes Mästare', 'Nått nivå 5 i arbetsminne', '🎯', 'memory', 5),
  ('Fokus Nybörjare', 'Nått nivå 2 i koncentration', '👁️', 'focus', 2),
  ('Fokus Mästare', 'Nått nivå 5 i koncentration', '🔮', 'focus', 5),
  ('Spatial Nybörjare', 'Nått nivå 2 i spatial förmåga', '📐', 'spatial', 2),
  ('Spatial Mästare', 'Nått nivå 5 i spatial förmåga', '🌟', 'spatial', 5),
  ('Hjärnstjärna', 'Samlat 100 poäng totalt', '⭐', NULL, NULL),
  ('Superhjärna', 'Samlat 500 poäng totalt', '🏆', NULL, NULL);

ALTER TABLE public.badges ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view badges" 
ON public.badges FOR SELECT 
USING (true);

-- Create student_badges junction table
CREATE TABLE public.student_badges (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id UUID REFERENCES public.students(id) ON DELETE CASCADE NOT NULL,
  badge_id UUID REFERENCES public.badges(id) ON DELETE CASCADE NOT NULL,
  earned_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE (student_id, badge_id)
);

ALTER TABLE public.student_badges ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Pedagogues can view student badges" 
ON public.student_badges FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.students 
    WHERE students.id = student_badges.student_id 
    AND students.user_id = auth.uid()
  )
);

CREATE POLICY "Pedagogues can insert student badges" 
ON public.student_badges FOR INSERT 
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.students 
    WHERE students.id = student_badges.student_id 
    AND students.user_id = auth.uid()
  )
);

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create triggers for timestamp updates
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_students_updated_at
  BEFORE UPDATE ON public.students
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Create function to handle new user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, display_name)
  VALUES (new.id, new.raw_user_meta_data ->> 'display_name');
  RETURN new;
END;
$$;

-- Create trigger for new user signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();