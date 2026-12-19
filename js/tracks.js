window.AetherTracks = (function () {
  function generateCoverSvg(track) {
    const [c1, c2, c3] = track.colors;
    const uid = String(track.id).replace(/[^a-zA-Z0-9_-]/g, '');
    const style = track.artStyle || 'orbital';

    let shapeMarkup = '';
    if (style === 'horizon') {
      shapeMarkup = `
        <circle cx="100" cy="92" r="46" fill="url(#g2-${uid})"/>
        <rect x="0" y="96" width="200" height="6" fill="#08090f" opacity="0.7"/>
        <rect x="0" y="108" width="200" height="5" fill="#08090f" opacity="0.75"/>
        <rect x="0" y="120" width="200" height="6" fill="#08090f" opacity="0.85"/>
        <path d="M0 140 L200 140 L200 200 L0 200 Z" fill="#090a12"/>
        <path d="M0 140 L200 140 M-20 165 L220 165 M-40 190 L240 190 M100 140 L40 200 M100 140 L160 200 M100 140 L100 200" stroke="${c3}" stroke-width="1.5" opacity="0.7"/>
      `;
    } else if (style === 'prism') {
      shapeMarkup = `
        <polygon points="100,28 168,154 32,154" fill="none" stroke="url(#g2-${uid})" stroke-width="4"/>
        <polygon points="100,52 148,142 52,142" fill="url(#g2-${uid})" opacity="0.32"/>
        <line x1="15" y1="115" x2="100" y2="85" stroke="#ffffff" stroke-width="2" opacity="0.8"/>
        <line x1="100" y1="85" x2="185" y2="66" stroke="${c1}" stroke-width="3" opacity="0.85"/>
        <line x1="100" y1="85" x2="185" y2="95" stroke="${c3}" stroke-width="3" opacity="0.85"/>
        <line x1="100" y1="85" x2="185" y2="124" stroke="${c2}" stroke-width="3" opacity="0.85"/>
      `;
    } else if (style === 'waves') {
      shapeMarkup = `
        <path d="M0 110 Q 50 65, 100 110 T 200 110 L 200 200 L 0 200 Z" fill="${c2}" opacity="0.35"/>
        <path d="M0 130 Q 50 85, 100 130 T 200 130 L 200 200 L 0 200 Z" fill="${c1}" opacity="0.45"/>
        <path d="M0 150 Q 50 115, 100 150 T 200 150 L 200 200 L 0 200 Z" fill="${c3}" opacity="0.45"/>
        <circle cx="144" cy="54" r="20" fill="#fff" opacity="0.85"/>
      `;
    } else if (style === 'monolith') {
      shapeMarkup = `
        <rect x="68" y="34" width="64" height="132" rx="6" fill="url(#g2-${uid})" opacity="0.9"/>
        <rect x="76" y="42" width="48" height="116" rx="4" fill="#080910" opacity="0.55"/>
        <circle cx="100" cy="100" r="22" fill="none" stroke="${c3}" stroke-width="2.5"/>
        <circle cx="100" cy="100" r="6" fill="#fff"/>
      `;
    } else if (style === 'eclipse') {
      shapeMarkup = `
        <circle cx="100" cy="100" r="56" fill="url(#g2-${uid})" opacity="0.85"/>
        <circle cx="114" cy="92" r="46" fill="#07080d"/>
        <circle cx="100" cy="100" r="68" fill="none" stroke="${c3}" stroke-width="1.2" stroke-dasharray="5 6" opacity="0.7"/>
      `;
    } else {
      shapeMarkup = `
        <circle cx="100" cy="100" r="62" fill="none" stroke="${c1}" stroke-width="2" opacity="0.75"/>
        <circle cx="100" cy="100" r="44" fill="none" stroke="${c3}" stroke-width="2.5" stroke-dasharray="14 6"/>
        <circle cx="100" cy="100" r="24" fill="url(#g2-${uid})"/>
        <circle cx="144" cy="56" r="8" fill="#fff" opacity="0.9"/>
      `;
    }

    return `
      <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="g1-${uid}" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#0b0d17"/>
            <stop offset="55%" stop-color="${c2}" stop-opacity="0.45"/>
            <stop offset="100%" stop-color="#07080d"/>
          </linearGradient>
          <linearGradient id="g2-${uid}" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${c1}"/>
            <stop offset="100%" stop-color="${c3}"/>
          </linearGradient>
        </defs>
        <rect width="200" height="200" fill="url(#g1-${uid})"/>
        <circle cx="38" cy="42" r="70" fill="${c1}" opacity="0.2"/>
        <circle cx="164" cy="160" r="75" fill="${c3}" opacity="0.18"/>
        ${shapeMarkup}
      </svg>
    `;
  }

  const BUILTIN_TRACKS = [
    {
      id: 'neon-horizon',
      title: 'Неоновий Горизонт',
      artist: 'KAIRO VEX',
      album: 'Нічне Сяйво',
      genre: 'Synthwave',
      mood: ['night', 'energy'],
      bpm: 118,
      key: 'A Minor',
      duration: 168,
      colors: ['#ff2a85', '#7928ca', '#00d2ff'],
      artStyle: 'horizon',
      description: 'Аналогові арпеджіо, теплий суб-бас та ретро-футуристичні синтезатори для нічних поїздок.',
      synth: {
        drumStyle: 'synthwave',
        padType: 'sawtooth',
        leadType: 'sawtooth',
        bassType: 'sawtooth',
        cutoff: 1950,
        chords: [
          [57, 60, 64, 67], // Am7
          [53, 57, 60, 64], // Fmaj7
          [48, 52, 55, 60], // C
          [55, 59, 62, 67]  // G
        ],
        bassRootOffset: -24,
        arpPattern: [0, 1, 2, 3, 2, 1, 2, 3, 0, 2, 1, 3, 2, 0, 1, 2],
        bassPattern: [1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 1, 0, 1]
      }
    },
    {
      id: 'midnight-espresso',
      title: 'Опівнічний Еспресо',
      artist: 'SOLA & MIST',
      album: 'Теплий Вініл',
      genre: 'Lo-Fi',
      mood: ['chill', 'focus'],
      bpm: 84,
      key: 'D Minor 9',
      duration: 154,
      colors: ['#f59e0b', '#be185d', '#fb7185'],
      artStyle: 'waves',
      description: 'Оксамитові джазові септакорди, приглушений біт та затишна атмосфера дощової студії.',
      synth: {
        drumStyle: 'lofi',
        padType: 'triangle',
        leadType: 'sine',
        bassType: 'triangle',
        cutoff: 1150,
        chords: [
          [50, 53, 57, 60, 64], // Dm9
          [55, 59, 62, 65, 69], // G13
          [48, 52, 55, 59, 62], // Cmaj9
          [45, 49, 52, 55, 60]  // A7#9
        ],
        bassRootOffset: -12,
        arpPattern: [0, -1, 2, 3, -1, 4, 2, -1, 1, -1, 3, 2, -1, 4, 1, -1],
        bassPattern: [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 0, 1, 0, 1, 0]
      }
    },
    {
      id: 'orbital-silence',
      title: 'Орбітальна Тиша',
      artist: 'ASTRALIS',
      album: 'За Межами Хмар',
      genre: 'Ambient',
      mood: ['focus', 'chill'],
      bpm: 74,
      key: 'F# Minor',
      duration: 192,
      colors: ['#06b6d4', '#3b82f6', '#818cf8'],
      artStyle: 'eclipse',
      description: 'Невагомі космічні пади, кришталеві дзвіночки та глибоке дихання простору для максимального фокусу.',
      synth: {
        drumStyle: 'ambient',
        padType: 'sine',
        leadType: 'triangle',
        bassType: 'sine',
        cutoff: 1400,
        chords: [
          [54, 57, 61, 66], // F#m
          [50, 54, 57, 61], // Dmaj7
          [57, 61, 64, 68], // Amaj7
          [52, 56, 59, 64]  // E
        ],
        bassRootOffset: -12,
        arpPattern: [0, -1, -1, 2, -1, 3, -1, 1, 0, -1, 3, -1, 2, -1, 1, -1],
        bassPattern: [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0]
      }
    },
    {
      id: 'cyber-pulse',
      title: 'Кібернетичний Імпульс',
      artist: 'NEXUS-9',
      album: 'Протокол Світла',
      genre: 'Techno',
      mood: ['energy', 'night'],
      bpm: 128,
      key: 'E Minor',
      duration: 160,
      colors: ['#10b981', '#0ea5e9', '#22d3ee'],
      artStyle: 'monolith',
      description: 'Гіпнотичний 4/4 грув, пружний кислотний бас та індустріальна точність кожного удару.',
      synth: {
        drumStyle: 'techno',
        padType: 'sawtooth',
        leadType: 'square',
        bassType: 'sawtooth',
        cutoff: 2400,
        chords: [
          [52, 55, 59, 64], // Em
          [52, 55, 59, 62], // Em7
          [48, 52, 55, 59], // Cmaj7
          [50, 54, 57, 62]  // D
        ],
        bassRootOffset: -12,
        arpPattern: [0, 0, 2, 0, 3, 0, 1, 2, 0, 0, 3, 0, 2, 1, 3, 2],
        bassPattern: [1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 1, 0, 1]
      }
    },
    {
      id: 'velvet-aurora',
      title: 'Оксамитове Сяйво',
      artist: 'ELENA KRYM',
      album: 'Північний Вітер',
      genre: 'Melodic House',
      mood: ['night', 'energy'],
      bpm: 122,
      key: 'C Minor',
      duration: 176,
      colors: ['#a855f7', '#ec4899', '#38bdf8'],
      artStyle: 'prism',
      description: 'Мелодійний прогресив-хаус із чистими фортепіанними тембрами та оксамитовим грувом.',
      synth: {
        drumStyle: 'house',
        padType: 'triangle',
        leadType: 'sawtooth',
        bassType: 'triangle',
        cutoff: 1850,
        chords: [
          [48, 51, 55, 60], // Cm
          [56, 60, 63, 67], // Abmaj7
          [51, 55, 58, 63], // Eb
          [55, 58, 62, 67]  // Gm
        ],
        bassRootOffset: -12,
        arpPattern: [0, 2, 1, 3, 0, 2, 3, 1, 0, 2, 1, 3, 2, 3, 1, 0],
        bassPattern: [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 0, 1, 0, 1]
      }
    },
    {
      id: 'solar-drift',
      title: 'Сонячний Дрейф',
      artist: 'VELA',
      album: 'Золота Година',
      genre: 'Melodic House',
      mood: ['chill', 'energy'],
      bpm: 116,
      key: 'G Major',
      duration: 162,
      colors: ['#fb923c', '#f43f5e', '#facc15'],
      artStyle: 'orbital',
      description: 'Теплі західні акорди та легкий танцювальний пульс, що заряджає світлою енергією.',
      synth: {
        drumStyle: 'house',
        padType: 'sawtooth',
        leadType: 'triangle',
        bassType: 'sine',
        cutoff: 2100,
        chords: [
          [55, 59, 62, 66], // Gmaj7
          [52, 55, 59, 62], // Em7
          [48, 52, 55, 59], // Cmaj7
          [50, 54, 57, 62]  // D
        ],
        bassRootOffset: -12,
        arpPattern: [0, 1, 3, 2, 0, 2, 3, 1, 1, 2, 3, 0, 2, 1, 3, 2],
        bassPattern: [1, 0, 1, 0, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0]
      }
    },
    {
      id: 'hyperdrive-84',
      title: 'Гіпердрайв 84',
      artist: 'CHROMATIK',
      album: 'Турбо-Траса',
      genre: 'Synthwave',
      mood: ['night', 'energy'],
      bpm: 124,
      key: 'F Minor',
      duration: 150,
      colors: ['#f43f5e', '#8b5cf6', '#06b6d4'],
      artStyle: 'prism',
      description: 'Швидкий аркадний синтвейв із драйвовим басом та іскристими лід-синтезаторами.',
      synth: {
        drumStyle: 'synthwave',
        padType: 'sawtooth',
        leadType: 'square',
        bassType: 'sawtooth',
        cutoff: 2600,
        chords: [
          [53, 56, 60, 65], // Fm
          [49, 53, 56, 61], // Db
          [56, 60, 63, 68], // Ab
          [51, 55, 58, 63]  // Eb
        ],
        bassRootOffset: -12,
        arpPattern: [0, 2, 3, 2, 0, 2, 3, 1, 0, 3, 2, 1, 3, 2, 1, 0],
        bassPattern: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
      }
    },
    {
      id: 'rain-in-kyiv',
      title: 'Дощ на Подолі',
      artist: 'MIRA SOUND',
      album: 'Міські Ескізи',
      genre: 'Lo-Fi',
      mood: ['chill', 'focus'],
      bpm: 78,
      key: 'C Major 7',
      duration: 165,
      colors: ['#38bdf8', '#6366f1', '#c084fc'],
      artStyle: 'waves',
      description: 'Ніжне електричне піаніно, лінивий грув та вечірні вогні міста за склом.',
      synth: {
        drumStyle: 'lofi',
        padType: 'sine',
        leadType: 'triangle',
        bassType: 'sine',
        cutoff: 1250,
        chords: [
          [48, 52, 55, 59], // Cmaj7
          [57, 60, 64, 67], // Am7
          [53, 57, 60, 64], // Fmaj7
          [55, 59, 62, 65]  // G7
        ],
        bassRootOffset: -12,
        arpPattern: [0, -1, 1, 3, -1, 2, -1, 1, 0, -1, 2, 3, -1, 1, 2, -1],
        bassPattern: [1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0]
      }
    }
  ];

  return {
    BUILTIN_TRACKS,
    generateCoverSvg
  };
})();
