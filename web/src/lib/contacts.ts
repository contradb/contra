import "server-only";
import { getEnv } from "@/env";

// The people behind the site's contact links. Rails kept these in its
// encrypted credentials; here they come from the environment.
export type Contact = { name: string; email: string };

/** Helps people use the site, and fixes or takes down dances on request. */
export const helpDesk = (): Contact => ({ name: getEnv("HELP_DESK_NAME"), email: getEnv("HELP_DESK_EMAIL") });
/** Hears about bugs. */
export const coder = (): Contact => ({ name: getEnv("CODER_NAME"), email: getEnv("CODER_EMAIL") });
/** Hears about problems with individual dances. */
export const dataMaven = (): Contact => ({ name: getEnv("DATA_MAVEN_NAME"), email: getEnv("DATA_MAVEN_EMAIL") });
