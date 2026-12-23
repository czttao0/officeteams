// Offline stylized illustrated portrait generator for all 50 characters + player
// Produces consistent Microsoft Teams-style illustrated SVG portraits (zero external requests)
(() => {
  const SKIN_TONES = [
    "#f9d5be", "#f2c2a2", "#e5ab83", "#cf9169", "#b0744e", "#8a5636", "#f6d0b1"
  ];
  const HAIR_COLORS = [
    "#201b1a", "#3b2820", "#5c3c28", "#8d6338", "#b98a4a", "#6e6e72", "#d8d8de", "#9a3b2a"
  ];
  const SHIRT_COLORS = [
    "#4f52b2", "#0078d4", "#038387", "#2b7a0b", "#a4262c", "#744da9",
    "#c239b3", "#ca5010", "#3a405a", "#1f6f8b", "#5c4d7d", "#2c5f2d"
  ];

  // Tailored visual traits for recognizable personas across all 50 names
  const TRAITS = {
    "Leonardo da Vinci":       { skin: 0, hair: 6, hairStyle: "long",    beard: "full",    glasses: false, acc: "beret" },
    "Marie Curie":             { skin: 0, hair: 2, hairStyle: "bun",     beard: "none",    glasses: false, acc: "none" },
    "Albert Einstein":         { skin: 0, hair: 6, hairStyle: "wild",    beard: "stache",  glasses: false, acc: "none" },
    "Nikola Tesla":            { skin: 0, hair: 0, hairStyle: "parted",  beard: "stache",  glasses: false, acc: "bow" },
    "Ada Lovelace":            { skin: 0, hair: 1, hairStyle: "updo",    beard: "none",    glasses: false, acc: "pearl" },
    "Rosalind Franklin":       { skin: 0, hair: 1, hairStyle: "bob",     beard: "none",    glasses: false, acc: "none" },
    "Galileo Galilei":         { skin: 1, hair: 6, hairStyle: "short",   beard: "full",    glasses: false, acc: "none" },
    "Isaac Newton":            { skin: 0, hair: 6, hairStyle: "curls",   beard: "none",    glasses: false, acc: "cravat" },
    "Alan Turing":             { skin: 0, hair: 2, hairStyle: "parted",  beard: "none",    glasses: false, acc: "tie" },
    "Stephen Hawking":         { skin: 0, hair: 3, hairStyle: "parted",  beard: "none",    glasses: true,  acc: "tie" },
    "Abraham Lincoln":         { skin: 1, hair: 0, hairStyle: "short",   beard: "chin",    glasses: false, acc: "tophat" },
    "Nelson Mandela":          { skin: 5, hair: 6, hairStyle: "buzz",    beard: "none",    glasses: false, acc: "none" },
    "Mahatma Gandhi":          { skin: 4, hair: 6, hairStyle: "bald",    beard: "stache",  glasses: true,  acc: "none" },
    "Cleopatra":               { skin: 2, hair: 0, hairStyle: "cleopatra", beard: "none",  glasses: false, acc: "crown" },
    "Julius Caesar":           { skin: 1, hair: 2, hairStyle: "short",   beard: "none",    glasses: false, acc: "laurel" },
    "Joan of Arc":             { skin: 0, hair: 3, hairStyle: "bob",     beard: "none",    glasses: false, acc: "armor" },
    "Alexander the Great":     { skin: 1, hair: 4, hairStyle: "curls",   beard: "none",    glasses: false, acc: "laurel" },
    "Napoleon Bonaparte":      { skin: 0, hair: 1, hairStyle: "short",   beard: "none",    glasses: false, acc: "bicorne" },
    "Queen Elizabeth I":       { skin: 0, hair: 7, hairStyle: "updo",    beard: "none",    glasses: false, acc: "crown" },
    "Marcus Aurelius":         { skin: 1, hair: 5, hairStyle: "curls",   beard: "full",    glasses: false, acc: "laurel" },
    "Bill Gates":              { skin: 0, hair: 3, hairStyle: "parted",  beard: "none",    glasses: true,  acc: "tie" },
    "Satya Nadella":           { skin: 4, hair: 0, hairStyle: "bald",    beard: "none",    glasses: true,  acc: "none" },
    "Tim Cook":                { skin: 0, hair: 6, hairStyle: "short",   beard: "none",    glasses: true,  acc: "none" },
    "Lisa Su":                 { skin: 1, hair: 0, hairStyle: "bob",     beard: "none",    glasses: false, acc: "pearl" },
    "Elon Musk":               { skin: 0, hair: 1, hairStyle: "short",   beard: "none",    glasses: false, acc: "none" },
    "Warren Buffett":          { skin: 0, hair: 6, hairStyle: "parted",  beard: "none",    glasses: true,  acc: "tie" },
    "Coco Chanel":             { skin: 0, hair: 0, hairStyle: "bob",     beard: "none",    glasses: false, acc: "pearl" },
    "Walt Disney":             { skin: 0, hair: 1, hairStyle: "parted",  beard: "stache",  glasses: false, acc: "tie" },
    "Akio Morita":             { skin: 1, hair: 6, hairStyle: "short",   beard: "none",    glasses: true,  acc: "tie" },
    "Grace Hopper":            { skin: 0, hair: 6, hairStyle: "bob",     beard: "none",    glasses: true,  acc: "none" },
    "William Shakespeare":     { skin: 0, hair: 2, hairStyle: "balding", beard: "goatee",  glasses: false, acc: "cravat" },
    "Ludwig van Beethoven":    { skin: 0, hair: 5, hairStyle: "wild",    beard: "none",    glasses: false, acc: "cravat" },
    "Wolfgang Amadeus Mozart": { skin: 0, hair: 6, hairStyle: "curls",   beard: "none",    glasses: false, acc: "cravat" },
    "Frida Kahlo":             { skin: 2, hair: 0, hairStyle: "bun",     beard: "none",    glasses: false, acc: "flowers" },
    "Vincent van Gogh":        { skin: 0, hair: 7, hairStyle: "short",   beard: "full",    glasses: false, acc: "none" },
    "Hayao Miyazaki":          { skin: 1, hair: 6, hairStyle: "parted",  beard: "full",    glasses: true,  acc: "apron" },
    "Bruce Lee":               { skin: 1, hair: 0, hairStyle: "short",   beard: "none",    glasses: false, acc: "collar" },
    "Freddie Mercury":         { skin: 2, hair: 0, hairStyle: "short",   beard: "stache",  glasses: false, acc: "none" },
    "Audrey Hepburn":          { skin: 0, hair: 1, hairStyle: "updo",    beard: "none",    glasses: false, acc: "pearl" },
    "Charlie Chaplin":         { skin: 0, hair: 0, hairStyle: "curls",   beard: "chaplin", glasses: false, acc: "bowler" },
    "Michael Jordan":          { skin: 5, hair: 0, hairStyle: "bald",    beard: "none",    glasses: false, acc: "none" },
    "Muhammad Ali":            { skin: 4, hair: 0, hairStyle: "buzz",    beard: "none",    glasses: false, acc: "none" },
    "Serena Williams":         { skin: 5, hair: 0, hairStyle: "long",    beard: "none",    glasses: false, acc: "headband" },
    "Lionel Messi":            { skin: 1, hair: 1, hairStyle: "short",   beard: "stubble", glasses: false, acc: "none" },
    "Ayrton Senna":            { skin: 2, hair: 1, hairStyle: "short",   beard: "none",    glasses: false, acc: "cap" },
    "Pelé":                    { skin: 5, hair: 0, hairStyle: "buzz",    beard: "none",    glasses: false, acc: "none" },
    "Usain Bolt":              { skin: 5, hair: 0, hairStyle: "buzz",    beard: "stubble", glasses: false, acc: "none" },
    "Roger Federer":           { skin: 1, hair: 2, hairStyle: "short",   beard: "none",    glasses: false, acc: "headband" },
    "Kobe Bryant":             { skin: 5, hair: 0, hairStyle: "bald",    beard: "stubble", glasses: false, acc: "none" },
    "Tyler Chan":              { skin: 1, hair: 0, hairStyle: "fringe",  beard: "none",    glasses: false, acc: "jacket", bigSmile: true }
  };

  function hashStr(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return Math.abs(h);
  }

  function renderBackHair(style, color) {
    switch (style) {
      case "long":
        return `<path d="M26 42 C24 68 25 84 32 94 L68 94 C75 84 76 68 74 42 Z" fill="${color}"/>`;
      case "bob":
        return `<path d="M26 42 C24 60 28 74 34 78 L66 78 C72 74 76 60 74 42 Z" fill="${color}"/>`;
      case "cleopatra":
        return `<path d="M24 38 L24 84 L38 84 L38 56 L62 56 L62 84 L76 84 L76 38 Z" fill="${color}"/>`;
      case "curls":
        return `
          <circle cx="29" cy="48" r="10" fill="${color}"/>
          <circle cx="71" cy="48" r="10" fill="${color}"/>
          <circle cx="28" cy="60" r="9" fill="${color}"/>
          <circle cx="72" cy="60" r="9" fill="${color}"/>`;
      case "wild":
        return `
          <circle cx="27" cy="42" r="12" fill="${color}"/>
          <circle cx="73" cy="42" r="12" fill="${color}"/>
          <circle cx="24" cy="54" r="10" fill="${color}"/>
          <circle cx="76" cy="54" r="10" fill="${color}"/>
          <circle cx="33" cy="30" r="11" fill="${color}"/>
          <circle cx="67" cy="30" r="11" fill="${color}"/>
          <circle cx="50" cy="24" r="12" fill="${color}"/>`;
      case "bun":
      case "updo":
        return `<circle cx="50" cy="22" r="13" fill="${color}"/>`;
      default:
        return "";
    }
  }

  function renderFrontHair(style, color) {
    switch (style) {
      case "bald":
        return "";
      case "balding":
        return `
          <path d="M28 48 C28 36 33 34 35 44 C31 44 29 48 28 52 Z" fill="${color}"/>
          <path d="M72 48 C72 36 67 34 65 44 C69 44 71 48 72 52 Z" fill="${color}"/>`;
      case "buzz":
        return `<path d="M30 44 C30 25 70 25 70 44 C66 36 34 36 30 44 Z" fill="${color}" opacity="0.72"/>`;
      case "parted":
        return `<path d="M28 45 C27 23 73 21 72 45 C68 35 55 30 44 33 C36 35 31 40 28 45 Z" fill="${color}"/>`;
      case "short":
        return `<path d="M28 45 C26 24 74 24 72 45 C66 34 34 34 28 45 Z" fill="${color}"/>`;
      case "fringe":
        return `<path d="M27 46 C26 21 74 21 73 46 L70 43 C68 38 64 38 61 40 C58 37 54 39 51 37 C48 39 44 37 40 40 C36 37 32 39 30 43 Z" fill="${color}"/>`;
      case "long":
      case "bob":
        return `<path d="M27 46 C26 22 74 22 73 46 C66 33 44 31 27 46 Z" fill="${color}"/>`;
      case "cleopatra":
        return `<path d="M27 44 C27 22 73 22 73 44 Z" fill="${color}"/>`;
      case "bun":
      case "updo":
        return `<path d="M28 45 C28 24 72 24 72 45 C64 34 36 34 28 45 Z" fill="${color}"/>`;
      case "curls":
        return `
          <circle cx="38" cy="29" r="9" fill="${color}"/>
          <circle cx="50" cy="26" r="10" fill="${color}"/>
          <circle cx="62" cy="29" r="9" fill="${color}"/>`;
      case "wild":
        return `
          <path d="M27 44 C25 22 75 22 73 44 C67 34 59 31 50 32 C41 31 33 34 27 44 Z" fill="${color}"/>`;
      default:
        return `<path d="M28 45 C26 24 74 24 72 45 C66 34 34 34 28 45 Z" fill="${color}"/>`;
    }
  }

  function renderBeard(type, color) {
    switch (type) {
      case "full":
        return `<path d="M31 56 C31 76 41 84 50 84 C59 84 69 76 69 56 C66 64 59 68 50 68 C41 68 34 64 31 56 Z" fill="${color}"/>
                <path d="M40 60 Q50 56 60 60 Q56 65 50 63 Q44 65 40 60 Z" fill="${color}"/>`;
      case "chin":
        return `<path d="M31 56 C31 74 41 80 50 80 C59 80 69 74 69 56 C65 65 59 71 50 71 C41 71 35 65 31 56 Z" fill="${color}"/>`;
      case "stache":
        return `<path d="M39 60 Q50 54 61 60 Q56 64 50 61 Q44 64 39 60 Z" fill="${color}"/>`;
      case "chaplin":
        return `<rect x="46" y="57" width="8" height="4.5" rx="1.5" fill="${color}"/>`;
      case "goatee":
        return `<path d="M43 66 Q50 79 57 66 Q50 69 43 66 Z" fill="${color}"/>
                <path d="M41 59 Q50 56 59 59" stroke="${color}" stroke-width="2.5" stroke-linecap="round" fill="none"/>`;
      case "stubble":
        return `<path d="M34 57 C35 70 42 75 50 75 C58 75 65 70 66 57 C62 66 57 69 50 69 C43 69 38 66 34 57 Z" fill="${color}" opacity="0.28"/>`;
      default:
        return "";
    }
  }

  function renderAccessory(acc) {
    switch (acc) {
      case "tophat":
        return `<rect x="24" y="25" width="52" height="5" rx="2" fill="#232329"/>
                <rect x="33" y="4" width="34" height="22" rx="3" fill="#2c2c34"/>
                <rect x="33" y="20" width="34" height="4" fill="#4f52b2"/>`;
      case "bowler":
        return `<rect x="24" y="26" width="52" height="5" rx="2.5" fill="#222228"/>
                <path d="M31 27 C31 11 69 11 69 27 Z" fill="#2b2b33"/>`;
      case "beret":
        return `<path d="M24 34 C22 18 68 12 76 28 C62 28 36 30 24 34 Z" fill="#4d3b32"/>`;
      case "bicorne":
        return `<path d="M18 32 Q50 8 82 32 L74 36 Q50 24 26 36 Z" fill="#232533"/>
                <circle cx="50" cy="24" r="4" fill="#c50f1f"/>`;
      case "cap":
        return `<path d="M27 38 C27 18 73 18 73 38 Z" fill="#d83b01"/>
                <path d="M26 37 L74 37 L78 42 L26 42 Z" fill="#b33000"/>`;
      case "crown":
        return `<path d="M31 29 L33 14 L42 22 L50 12 L58 22 L67 14 L69 29 Z" fill="#f2c94c" stroke="#c99a1e" stroke-width="1.5"/>
                <circle cx="50" cy="22" r="2.2" fill="#c50f1f"/>`;
      case "laurel":
        return `<path d="M29 36 Q50 24 71 36" fill="none" stroke="#5c9e31" stroke-width="3.5" stroke-linecap="round"/>
                <circle cx="38" cy="30" r="2.3" fill="#77b83f"/>
                <circle cx="50" cy="27" r="2.3" fill="#77b83f"/>
                <circle cx="62" cy="30" r="2.3" fill="#77b83f"/>`;
      case "flowers":
        return `<circle cx="35" cy="26" r="5.5" fill="#e3008c"/>
                <circle cx="45" cy="22" r="5.5" fill="#f7b731"/>
                <circle cx="55" cy="22" r="5.5" fill="#eb3b5a"/>
                <circle cx="65" cy="26" r="5.5" fill="#20bf6b"/>`;
      case "headband":
        return `<path d="M28 34 Q50 27 72 34 L72 39 Q50 32 28 39 Z" fill="#ffffff" opacity="0.92"/>`;
      case "tie":
        return `<polygon points="50,77 45,86 50,99 55,86" fill="#e8ebfa" opacity="0.9"/>
                <polygon points="50,77 47,82 53,82" fill="#c7cce8"/>`;
      case "bow":
        return `<polygon points="50,82 41,77 41,87" fill="#222"/>
                <polygon points="50,82 59,77 59,87" fill="#222"/>
                <circle cx="50" cy="82" r="2.6" fill="#444"/>`;
      case "cravat":
        return `<path d="M39 76 L61 76 L57 93 L50 88 L43 93 Z" fill="#f8f8fc"/>`;
      case "pearl":
        return `<circle cx="38" cy="79" r="2.3" fill="#fff"/>
                <circle cx="44" cy="82" r="2.3" fill="#fff"/>
                <circle cx="50" cy="83.5" r="2.3" fill="#fff"/>
                <circle cx="56" cy="82" r="2.3" fill="#fff"/>
                <circle cx="62" cy="79" r="2.3" fill="#fff"/>`;
      case "collar":
        return `<path d="M36 76 L50 86 L64 76" fill="none" stroke="#f2c94c" stroke-width="3.5" stroke-linejoin="round"/>`;
      case "armor":
        return `<path d="M24 98 L36 76 L50 82 L64 76 L76 98 Z" fill="#9ea7b8"/>`;
      case "apron":
        return `<path d="M36 78 L64 78 L68 100 L32 100 Z" fill="#f4f6fb"/>`;
      case "jacket":
        return `<path d="M16 104 C18 82 32 75 50 75 C68 75 82 82 84 104 Z" fill="#46484c"/>
                <path d="M36 76 L50 102 L64 76 Z" fill="#18191c"/>
                <path d="M34 75 L46 92 L41 96 L29 80 Z" fill="#595c61"/>
                <path d="M66 75 L54 92 L59 96 L71 80 Z" fill="#595c61"/>`;
      default:
        return "";
    }
  }

  function renderGlasses() {
    return `
      <g fill="rgba(255,255,255,0.2)" stroke="#2b2b34" stroke-width="2.2">
        <circle cx="41" cy="49" r="6.8"/>
        <circle cx="59" cy="49" r="6.8"/>
        <line x1="47.8" y1="49" x2="52.2" y2="49"/>
      </g>`;
  }

  function getSvgDataUri(name, bgColor) {
    const h = hashStr(name || "Player");
    const trait = TRAITS[name] || {
      skin: h % SKIN_TONES.length,
      hair: (h >> 3) % HAIR_COLORS.length,
      hairStyle: ["short", "parted", "bob", "curls"][(h >> 6) % 4],
      beard: "none",
      glasses: ((h >> 9) % 3) === 0,
      acc: ((h >> 11) % 3) === 0 ? "tie" : "none"
    };

    const skin = SKIN_TONES[trait.skin];
    const hair = HAIR_COLORS[trait.hair];
    const shirt = SHIRT_COLORS[(h >> 4) % SHIRT_COLORS.length];
    const bg = bgColor || SHIRT_COLORS[(h >> 2) % SHIRT_COLORS.length];

    // Subtle light radial backdrop circle inside the avatar
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <defs>
        <clipPath id="clipC"><circle cx="50" cy="50" r="50"/></clipPath>
      </defs>
      <g clip-path="url(#clipC)">
        <rect width="100" height="100" fill="${bg}"/>
        <circle cx="50" cy="44" r="36" fill="rgba(255,255,255,0.14)"/>
        ${renderBackHair(trait.hairStyle, hair)}
        <!-- Shoulders & Shirt -->
        <path d="M16 104 C18 82 32 75 50 75 C68 75 82 82 84 104 Z" fill="${shirt}"/>
        <!-- Neck -->
        <rect x="43" y="64" width="14" height="16" rx="6" fill="${skin}"/>
        <rect x="43" y="66" width="14" height="6" fill="rgba(0,0,0,0.08)"/>
        <!-- Ears -->
        <circle cx="29" cy="51" r="5.5" fill="${skin}"/>
        <circle cx="71" cy="51" r="5.5" fill="${skin}"/>
        <!-- Face -->
        <path d="M30 43 C30 27 70 27 70 43 L70 52 C70 66 61 73 50 73 C39 73 30 66 30 52 Z" fill="${skin}"/>
        <!-- Cheeks -->
        <ellipse cx="37" cy="56" rx="4" ry="2.2" fill="#e57373" opacity="0.22"/>
        <ellipse cx="63" cy="56" rx="4" ry="2.2" fill="#e57373" opacity="0.22"/>
        <!-- Eyebrows -->
        <path d="M36 42 Q41 40 46 42" stroke="${hair}" stroke-width="2.1" stroke-linecap="round" fill="none"/>
        <path d="M54 42 Q59 40 64 42" stroke="${hair}" stroke-width="2.1" stroke-linecap="round" fill="none"/>
        <!-- Eyes -->
        <circle cx="41" cy="49" r="2.6" fill="#1f1f24"/>
        <circle cx="59" cy="49" r="2.6" fill="#1f1f24"/>
        <circle cx="42" cy="48" r="0.9" fill="#ffffff"/>
        <circle cx="60" cy="48" r="0.9" fill="#ffffff"/>
        <!-- Nose -->
        <path d="M50 49 L48.5 55.5 Q50 57 52 55.5" fill="none" stroke="rgba(0,0,0,0.22)" stroke-width="1.6" stroke-linecap="round"/>
        <!-- Smile -->
        ${trait.bigSmile
          ? `<path d="M40.5 60.5 Q50 70.5 59.5 60.5 Q50 62.5 40.5 60.5 Z" fill="#6b3e33"/>
             <path d="M42 61.5 Q50 67.5 58 61.5 Q50 62.8 42 61.5 Z" fill="#ffffff"/>`
          : `<path d="M43 62 Q50 67.5 57 62" fill="none" stroke="#6b3e33" stroke-width="2.1" stroke-linecap="round"/>`
        }
        ${renderBeard(trait.beard, hair)}
        ${renderFrontHair(trait.hairStyle, hair)}
        ${trait.glasses ? renderGlasses() : ""}
        ${renderAccessory(trait.acc)}
      </g>
    </svg>`;

    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }

  window.getAvatarUri = getSvgDataUri;
})();
