// The homepage reel (hero D). Covers: Ian's mockups, exported from moobercover.png and buzzitmockup.png (5760 x 4096)
// at 2400px. Crate has no mockup yet: a soft drifting material with the app in a white window (src/scripts/reel.js).
import moober from '../assets/reel/moober.jpg';
import buzzit from '../assets/reel/buzzit.jpg';
import crateUi from '../assets/reel/crate-ui.jpg';

export const reel = [
  { slug: 'moober', name: 'Moober', desc: 'Rides for Davis students', tag: 'Live, 2,000+ students', href: '/work/moober', cover: moober,
    alt: 'Moober mockup: the rideshare app on phone and laptop.' },
  { slug: 'buzzit', name: 'Buzzit', desc: 'Student marketplace redesign', tag: 'Relaunched Oct 1', href: '/work/buzzit', cover: buzzit,
    alt: 'Buzzit mockup: the student marketplace app on phones.' },
  { slug: 'crate', name: 'Crate', desc: 'A library for my beats', tag: 'Side project', href: 'https://kkim248.github.io/Crate/', external: true, screen: crateUi,
    alt: 'Crate: a library of unfinished beats, sorted by stage, with Post Monterey Trip open.' },
];
