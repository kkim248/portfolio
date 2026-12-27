// The homepage reel (hero D). Covers (2026-12-04): Ian's screens exactly where his mockups placed them, on a ground like an
// out-of-focus photograph (muted beige, pale pink, the project's grey-blue, sage or mauve, a dark corner), with film grain. Rendered from
// exports/covers-set/cover.html at 4800 x 3412; the earlier covers (moober.jpg, buzzit.jpg, crate.jpg) are kept beside them.
import moober from '../assets/reel/moober-pastel.jpg';
import buzzit from '../assets/reel/buzzit-pastel.jpg';
import crate from '../assets/reel/crate-pastel.jpg';

export const reel = [
  { slug: 'moober', name: 'Moober', desc: 'Rides for Davis students', tag: 'Live, 2,000+ students', href: '/work/moober', cover: moober,
    glow: ['62, 74, 98', '118, 138, 160'],   // the hover glow: the cover's deep tone on the left, its pastel on the right
    atmos: ['70, 100, 150', '148, 176, 214'],   // the homepage atmosphere (atmos.js): deep vein, soft field; the cover's grey-blue, sage or mauve
    matched: ['91, 105, 130', '144, 164, 183', '230, 223, 225'],   // the silk's colours on the homepage (Ian chose 'Matched', 2026-12-27): the cover's own dark corner, accent and warm undertone, cleaned up
    alt: 'Moober mockup: the rideshare app on phone and laptop.' },
  { slug: 'buzzit', name: 'Buzzit', desc: 'Student marketplace redesign', tag: 'Relaunched Oct 1', href: '/work/buzzit', cover: buzzit,
    glow: ['62, 76, 80', '128, 144, 118'],
    atmos: ['84, 118, 82', '166, 196, 148'],
    matched: ['78, 98, 92', '159, 173, 147', '232, 224, 222'],
    alt: 'Buzzit mockup: the student marketplace app on phones.' },
  { slug: 'crate', name: 'Crate', desc: 'A library for my beats', tag: 'Side project', href: 'https://kkim248.github.io/Crate/', external: true, cover: crate,
    glow: ['90, 66, 86', '170, 160, 188'],
    atmos: ['118, 80, 128', '198, 168, 216'],
    matched: ['122, 95, 116', '190, 180, 204', '234, 226, 227'],
    alt: 'Crate: a library of unfinished beats, sorted by stage.' },
];
