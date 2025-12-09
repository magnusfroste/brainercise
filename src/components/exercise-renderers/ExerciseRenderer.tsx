import { PatternExercise } from './PatternExercise';
import { MemoryExercise } from './MemoryExercise';
import { MazeExercise } from './MazeExercise';
import { DifferenceExercise } from './DifferenceExercise';
import { SpatialExercise } from './SpatialExercise';
import { StrikeoutExercise } from './StrikeoutExercise';
import { TangramExercise } from './TangramExercise';
import { TextExercise } from './TextExercise';

interface ExerciseRendererProps {
  content: {
    type?: string;
    data?: unknown;
  } | unknown;
  ability?: string;
}

export function ExerciseRenderer({ content, ability }: ExerciseRendererProps) {
  // Handle case where content is the data directly
  if (!content) {
    return <TextExercise data="Inget innehåll" />;
  }

  // Try to extract type and data
  let type: string | undefined;
  let data: unknown;

  if (typeof content === 'object' && content !== null) {
    const contentObj = content as { type?: string; data?: unknown };
    type = contentObj.type;
    data = contentObj.data ?? content;
  } else {
    data = content;
  }

  // If no explicit type, try to infer from ability
  if (!type && ability) {
    switch (ability) {
      case 'logical':
        type = 'pattern';
        break;
      case 'memory':
        type = 'memory';
        break;
      case 'focus':
        type = 'maze'; // or difference, will check data
        break;
      case 'spatial':
        type = 'spatial';
        break;
    }
  }

  // Render based on type
  switch (type?.toLowerCase()) {
    case 'pattern':
    case 'sequence':
    case 'logical':
    case 'analogy':
      return <PatternExercise data={data as Parameters<typeof PatternExercise>[0]['data']} />;
    
    case 'memory':
    case 'memorize':
    case 'recall':
      return <MemoryExercise data={data as Parameters<typeof MemoryExercise>[0]['data']} />;
    
    case 'maze':
    case 'labyrinth':
    case 'labyrint':
      return <MazeExercise data={data as Parameters<typeof MazeExercise>[0]['data']} />;
    
    case 'difference':
    case 'differences':
    case 'find':
    case 'count':
      return <DifferenceExercise data={data as Parameters<typeof DifferenceExercise>[0]['data']} />;
    
    case 'strikeout':
    case 'strike_out':
    case 'strike':
      return <StrikeoutExercise data={data as Parameters<typeof StrikeoutExercise>[0]['data']} />;
    
    case 'tangram':
    case 'puzzle':
    case 'build':
      return <TangramExercise data={data as Parameters<typeof TangramExercise>[0]['data']} />;
    
    case 'spatial':
    case 'rotation':
    case 'rotate':
    case 'mirror':
    case 'fold':
      return <SpatialExercise data={data as Parameters<typeof SpatialExercise>[0]['data']} />;
    
    case 'text':
    default:
      // Try to detect type from data structure
      if (data && typeof data === 'object') {
        const dataObj = data as Record<string, unknown>;
        
        if ('maze' in dataObj || 'grid' in dataObj && ability === 'focus') {
          return <MazeExercise data={data as Parameters<typeof MazeExercise>[0]['data']} />;
        }
        if ('sequence' in dataObj || 'options' in dataObj && ability === 'logical') {
          return <PatternExercise data={data as Parameters<typeof PatternExercise>[0]['data']} />;
        }
        if ('items' in dataObj || 'words' in dataObj || ability === 'memory') {
          return <MemoryExercise data={data as Parameters<typeof MemoryExercise>[0]['data']} />;
        }
        if ('figure' in dataObj || 'original' in dataObj || ability === 'spatial') {
          return <SpatialExercise data={data as Parameters<typeof SpatialExercise>[0]['data']} />;
        }
        if ('imageA' in dataObj || 'left' in dataObj || 'target' in dataObj) {
          return <DifferenceExercise data={data as Parameters<typeof DifferenceExercise>[0]['data']} />;
        }
      }
      
      return <TextExercise data={data} />;
  }
}
