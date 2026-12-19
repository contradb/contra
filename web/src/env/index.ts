import "server-only";
// Importing the definitions here means every server bundle that can call
// getEnv has registered the settings first.
import "./definitions.mts";

export { getEnv, getEnvBool } from "./core.mts";
