import { Linking } from 'react-native';
import { muscleWikiUrl } from '@/domain/muscleWikiUrl';

export { normalizeMuscleWikiUrl } from '@/domain/muscleWikiUrl';
export const openMuscleWiki = (e: { name: string; externalUrl: string | null }) => Linking.openURL(muscleWikiUrl(e));
