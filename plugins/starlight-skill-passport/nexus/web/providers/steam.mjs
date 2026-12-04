// The existing Gaming Passport build publishes its parser under /gaming/.
import {parseSteamAchievements} from '../../gaming/parse.mjs';
globalThis.NexusProviders.useSteamParser(parseSteamAchievements);
