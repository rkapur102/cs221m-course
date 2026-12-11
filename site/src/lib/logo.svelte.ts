import { courseStoryId } from './course';

/** The trajectory the current page's top-left logo draws (each lead-in has its own). The navigator's home
 *  mark reads it, so the two logos on a page are always the same mark. TopBar sets it. */
export const logo = $state({ storyId: courseStoryId });
