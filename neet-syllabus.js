/* NEET (UG) syllabus for the Study page, by class: 11th Biology, 11th Chemistry, 11th Physics, 12th Biology, 12th Chemistry,
   12th Physics.
   Source: National Medical Commission (UGMEB), "Updated syllabus for NEET(UG)-2026", U-14023/19/NEET (UG Exam)/UGMEB,
   22 Dec 2025, published by NTA as Annexure-I of its public notice of 8 Jan 2026.
   Chapters are the NCERT chapters the syllabus covers, numbered as in the current NCERT textbooks (session 2026-27); each
   carries the official unit it belongs to (Physics 20 units, Chemistry 20 units, Biology 10 units).
   The p-Block chapters are in NEET but no longer in those textbooks: they are numbered after the textbook's own, so every
   other number still matches the book. The practical units (EXTRA) come last, without a number. Ids go by the place in ROWS and are
   kept in saved progress, so a chapter never changes its place there.
   NCERT chapters the syllabus leaves out (States of Matter, Hydrogen, s-Block, Environmental Chemistry, Solid State,
   Surface Chemistry, Isolation of Elements, Polymers, Chemistry in Everyday Life, Transport in Plants, Mineral Nutrition,
   Digestion and Absorption, Strategies for Enhancement in Food Production, Environmental Issues) have no chapter here;
   questions tagged with them log under their subject only. */
(function (root) {
  'use strict';
  const BIO = ['Diversity in Living World', 'Structural Organisation in Animals and Plants', 'Cell Structure and Function', 'Plant Physiology',
    'Human Physiology', 'Reproduction', 'Genetics and Evolution', 'Biology and Human Welfare', 'Biotechnology and Its Applications', 'Ecology and Environment']
    .map((n, i) => `Unit ${i + 1} · ${n}`);
  const PHY = ['Physics and Measurement', 'Kinematics', 'Laws of Motion', 'Work, Energy and Power', 'Rotational Motion', 'Gravitation',
    'Properties of Solids and Liquids', 'Thermodynamics', 'Kinetic Theory of Gases', 'Oscillations and Waves', 'Electrostatics', 'Current Electricity',
    'Magnetic Effects of Current and Magnetism', 'Electromagnetic Induction and Alternating Currents', 'Electromagnetic Waves', 'Optics',
    'Dual Nature of Matter and Radiation', 'Atoms and Nuclei', 'Electronic Devices', 'Experimental Skills'].map((n, i) => `Unit ${i + 1} · ${n}`);
  const CHEM = ['Some Basic Concepts in Chemistry', 'Atomic Structure', 'Chemical Bonding and Molecular Structure', 'Chemical Thermodynamics', 'Solutions',
    'Equilibrium', 'Redox Reactions and Electrochemistry', 'Chemical Kinetics', 'Classification of Elements and Periodicity in Properties', 'p-Block Elements',
    'd- and f-Block Elements', 'Co-ordination Compounds', 'Purification and Characterisation of Organic Compounds', 'Some Basic Principles of Organic Chemistry',
    'Hydrocarbons', 'Organic Compounds Containing Halogens', 'Organic Compounds Containing Oxygen', 'Organic Compounds Containing Nitrogen', 'Biomolecules',
    'Principles Related to Practical Chemistry'].map((n, i) => `Unit ${i + 1} · ${n}`);
  // [chapter title as the question bank names it, official unit number(s), shown title if different]
  const ROWS = {
    bio11: [['The Living World', [1]], ['Biological Classification', [1]], ['Plant Kingdom', [1]], ['Animal Kingdom', [1]],
      ['Morphology of Flowering Plants', [2]], ['Anatomy of Flowering Plants', [2]], ['Structural Organisation in Animals', [2]],
      ['Cell: The Unit of Life', [3]], ['Biomolecules', [3]], ['Cell Cycle and Cell Division', [3]],
      ['Photosynthesis in Higher Plants', [4]], ['Respiration in Plants', [4]], ['Plant Growth and Development', [4]],
      ['Breathing and Exchange of Gases', [5]], ['Body Fluids and Circulation', [5]], ['Excretory Products and their Elimination', [5]],
      ['Locomotion and Movement', [5]], ['Neural Control and Coordination', [5]], ['Chemical Coordination and Integration', [5]]],
    chem11: [['Some Basic Concepts of Chemistry', [1]], ['Structure of Atom', [2]], ['Classification of Elements and Periodicity in Properties', [9]],
      ['Chemical Bonding and Molecular Structure', [3]], ['Thermodynamics', [4]], ['Equilibrium', [6]], ['Redox Reactions', [7]],
      ['The p-Block Elements', [10], 'The p-Block Elements (Groups 13 and 14)'],
      ['Organic Chemistry – Some Basic Principles and Techniques', [13, 14]], ['Hydrocarbons', [15]]],
    phy11: [['Units and Measurements', [1]], ['Motion in a Straight Line', [2]], ['Motion in a Plane', [2]], ['Laws of Motion', [3]],
      ['Work, Energy and Power', [4]], ['System of Particles and Rotational Motion', [5]], ['Gravitation', [6]],
      ['Mechanical Properties of Solids', [7]], ['Mechanical Properties of Fluids', [7]], ['Thermal Properties of Matter', [7]],
      ['Thermodynamics', [8]], ['Kinetic Theory', [9]], ['Oscillations', [10]], ['Waves', [10]]],
    bio12: [['Sexual Reproduction in Flowering Plants', [6]], ['Human Reproduction', [6]], ['Reproductive Health', [6]],
      ['Principles of Inheritance and Variation', [7]], ['Molecular Basis of Inheritance', [7]], ['Evolution', [7]],
      ['Human Health and Disease', [8]], ['Microbes in Human Welfare', [8]],
      ['Biotechnology: Principles and Processes', [9]], ['Biotechnology and its Applications', [9]],
      ['Organisms and Populations', [10]], ['Ecosystem', [10]], ['Biodiversity and Conservation', [10]]],
    chem12: [['Solutions', [5]], ['Electrochemistry', [7]], ['Chemical Kinetics', [8]], ['The p-Block Elements', [10], 'The p-Block Elements (Groups 15 to 18)'],
      ['The d- and f-Block Elements', [11]], ['Coordination Compounds', [12]], ['Haloalkanes and Haloarenes', [16]],
      ['Alcohols, Phenols and Ethers', [17]], ['Aldehydes, Ketones and Carboxylic Acids', [17]], ['Amines', [18]], ['Biomolecules', [19]],
      ['Principles Related to Practical Chemistry', [20]]],
    phy12: [['Electric Charges and Fields', [11]], ['Electrostatic Potential and Capacitance', [11]], ['Current Electricity', [12]],
      ['Moving Charges and Magnetism', [13]], ['Magnetism and Matter', [13]], ['Electromagnetic Induction', [14]], ['Alternating Current', [14]],
      ['Electromagnetic Waves', [15]], ['Ray Optics and Optical Instruments', [16]], ['Wave Optics', [16]], ['Dual Nature of Radiation and Matter', [17]],
      ['Atoms', [18]], ['Nuclei', [18]], ['Semiconductor Electronics', [19]], ['Experimental Skills', [20]]]
  };
  const PBLOCK = new Set(['chem11-08', 'chem12-04']), EXTRA = new Set(['chem12-12', 'phy12-15']);   // Practical Chemistry, Experimental Skills
  const META = {   // id: [name, discipline, letter in the question bank, class, short, hue, official units]
    bio11: ['11th Biology', 'Biology', 'B', 11, 'Bio', 'var(--st-bio)', BIO], chem11: ['11th Chemistry', 'Chemistry', 'C', 11, 'Chem', 'var(--st-chem)', CHEM],
    phy11: ['11th Physics', 'Physics', 'P', 11, 'Phy', 'var(--st-phy)', PHY], bio12: ['12th Biology', 'Biology', 'B', 12, 'Bio', 'var(--st-bio)', BIO],
    chem12: ['12th Chemistry', 'Chemistry', 'C', 12, 'Chem', 'var(--st-chem)', CHEM], phy12: ['12th Physics', 'Physics', 'P', 12, 'Phy', 'var(--st-phy)', PHY]
  };
  const SUBJECTS = Object.keys(META).map(id => {
    const [name, disc, letter, cls, short, hue, units] = META[id];
    const all = ROWS[id].map((r, i) => ({ id: id + '-' + String(i + 1).padStart(2, '0'), n: null, title: r[2] || r[0], tag: r[0], unit: r[1].map(u => units[u - 1]).join(' and ') }));
    const book = [...all.filter(c => !EXTRA.has(c.id) && !PBLOCK.has(c.id)), ...all.filter(c => PBLOCK.has(c.id))];
    book.forEach((c, i) => { c.n = i + 1; });
    return { id, name, disc, letter, cls, short, hue, chapters: [...book, ...all.filter(c => EXTRA.has(c.id))] };
  });

  const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
  const BY_ID = {}, TAG = {};
  SUBJECTS.forEach(s => s.chapters.forEach(c => {
    BY_ID[c.id] = { subject: s, ch: c };
    TAG[s.letter + s.cls + '|' + norm(c.tag)] = c.id;
    TAG[s.letter + s.cls + '|' + norm(c.title)] = c.id;
  }));
  const DISC = { B: 'Biology', C: 'Chemistry', P: 'Physics' };
  const subjectOf = (letter, cls) => SUBJECTS.find(s => s.letter === letter && s.cls === +cls) || null;
  const N = {
    source: 'NMC syllabus for NEET (UG) 2026, 22 Dec 2025 (NTA public notice, 8 Jan 2026)',
    subjects: SUBJECTS,
    disciplines: DISC,
    chapter: id => BY_ID[id] || null,
    // a question-bank question {s:'B'|'C'|'P', cls:11|12, ch:'NCERT chapter name'} -> {subj, ch}
    forQuestion: q => {
      if (!q) return { subj: null, ch: null };
      const id = q.ch && q.cls ? TAG[q.s + q.cls + '|' + norm(q.ch)] : null;
      if (id) return { subj: BY_ID[id].subject.name, ch: id };
      const s = q.cls ? subjectOf(q.s, q.cls) : null;
      return { subj: s ? s.name : DISC[q.s] || null, ch: null };
    }
  };
  root.NEET_SYLLABUS = N;
  if (typeof module !== 'undefined' && module.exports) module.exports = N;
})(typeof window !== 'undefined' ? window : globalThis);
