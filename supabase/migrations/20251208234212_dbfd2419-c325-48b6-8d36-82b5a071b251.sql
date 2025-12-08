-- Create function to update student level based on completed exercise
CREATE OR REPLACE FUNCTION public.update_student_progress(
  p_student_id UUID,
  p_ability cognitive_ability,
  p_score INTEGER
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_level INTEGER;
  new_level INTEGER;
  points_for_level INTEGER := 30; -- Points needed per level
BEGIN
  -- Add score to total points
  UPDATE students 
  SET total_points = total_points + p_score
  WHERE id = p_student_id;

  -- Get current level for the ability and calculate new level
  -- Level up if score is 7 or higher (good performance)
  IF p_score >= 7 THEN
    CASE p_ability
      WHEN 'logical' THEN
        UPDATE students 
        SET level_logical = LEAST(level_logical + 1, 10)
        WHERE id = p_student_id AND level_logical < 10;
      WHEN 'memory' THEN
        UPDATE students 
        SET level_memory = LEAST(level_memory + 1, 10)
        WHERE id = p_student_id AND level_memory < 10;
      WHEN 'focus' THEN
        UPDATE students 
        SET level_focus = LEAST(level_focus + 1, 10)
        WHERE id = p_student_id AND level_focus < 10;
      WHEN 'spatial' THEN
        UPDATE students 
        SET level_spatial = LEAST(level_spatial + 1, 10)
        WHERE id = p_student_id AND level_spatial < 10;
    END CASE;
  END IF;
END;
$$;