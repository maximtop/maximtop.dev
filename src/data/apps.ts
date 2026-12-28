// The apps in the order the homepage shows them. The homepage cards and the footers of the app
// pages both read this list, so a new app appears in all of them.
import { makeItSoundNatural } from './make-it-sound-natural';
import { minisnap } from './minisnap';

export const apps = [makeItSoundNatural, minisnap] as const;
