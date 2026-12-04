// The homepage reel (hero D). Covers (2026-12-04): Ian's screens exactly where his mockups placed them, on light pastel
// grounds (Moober Sky, Buzzit Sage, Crate Blush) that settle into a deep tone of the same hue, with grain. Rendered from
// exports/covers-set/cover.html at 4800 x 3412; the earlier covers (moober.jpg, buzzit.jpg, crate.jpg) are kept beside them.
import moober from '../assets/reel/moober-pastel.jpg';
import buzzit from '../assets/reel/buzzit-pastel.jpg';
import crate from '../assets/reel/crate-pastel.jpg';

export const reel = [
  { slug: 'moober', name: 'Moober', desc: 'Rides for Davis students', tag: 'Live, 2,000+ students', href: '/work/moober', cover: moober,
    glow: ['64, 86, 140', '150, 185, 225'],   // the hover glow: the cover's deep tone on the left, its pastel on the right
    alt: 'Moober mockup: the rideshare app on phone and laptop.' },
  { slug: 'buzzit', name: 'Buzzit', desc: 'Student marketplace redesign', tag: 'Relaunched Oct 1', href: '/work/buzzit', cover: buzzit,
    glow: ['56, 104, 84', '150, 196, 132'],
    alt: 'Buzzit mockup: the student marketplace app on phones.' },
  { slug: 'crate', name: 'Crate', desc: 'A library for my beats', tag: 'Side project', href: 'https://kkim248.github.io/Crate/', external: true, cover: crate,
    glow: ['128, 78, 108', '206, 164, 222'],
    alt: 'Crate: a library of unfinished beats, sorted by stage.' },
];
