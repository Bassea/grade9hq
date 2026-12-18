/* ============================================================
   Paul's Grade 9 HQ — seed data
   Built from: Autumn Term 2026 report, mock timetable
   (7–25 January 2027), Summer 2027 exam entries, and the
   RAG list supplied by Paul's family.
   ============================================================ */

window.GRADE9HQ_SEED = (function () {
  "use strict";

  let topicId = 0;
  const subjects = [];
  const topics = [];

  function subject(id, name, meta, reportGrade, note, focus, priority) {
    const level = priority || (focus ? "high" : "medium");
    subjects.push({
      id,
      name,
      meta,
      reportGrade,
      note: note || "",
      focus: level === "high",
      priority: level
    });
    return id;
  }

  function add(subjectId, rag, scope, names, extra) {
    const opts = extra || {};
    for (const name of names) {
      topics.push({
        id: "t" + (++topicId),
        subjectId,
        name,
        rag,
        mockScope: scope,
        unit: opts.unit || "",
        focus: Boolean(opts.focus),
        lastStudied: null
      });
    }
  }

  /* ---------------- subjects ---------------- */

  const bio = subject(
    "sub-biology",
    "Biology",
    "Pearson Edexcel International GCSE · 4BI1",
    7,
    "Mock boundary: up to DNA molecules. DNA is TBC; later genetics is excluded until after the mocks.",
    true,
    "high"
  );

  const lit = subject(
    "sub-english-lit",
    "English Literature",
    "Edexcel International GCSE · 4ET1",
    9,
    "RAG postponed. Anthology poetry is awaiting confirmation and is not scheduled for the mocks.",
    true,
    "high"
  );

  const his = subject(
    "sub-history",
    "History",
    "Edexcel GCSE · 1HI0",
    6,
    "Mocks exclude the Cold War. Weimar and Nazi Germany gets slightly more time.",
    true,
    "high"
  );

  const spa = subject(
    "sub-spanish",
    "Spanish",
    "AQA GCSE · 8692",
    8,
    "Mock covers everything. Speaking exam date TBC.",
    false,
    "medium"
  );

  const geo = subject(
    "sub-geography",
    "Geography",
    "Eduqas GCSE Geography A · C111QS",
    9,
    "Protect past papers: topic questions first; reserve full papers for final timed practice.",
    false,
    "low"
  );

  const dra = subject(
    "sub-drama",
    "Drama",
    "AQA GCSE · 8261",
    8,
    "Live theatre: All My Sons and War Horse. Practical exam date TBC.",
    false,
    "low"
  );

  const dt = subject(
    "sub-dt",
    "Design & Technology",
    "AQA GCSE · 8552",
    8,
    "",
    false,
    "low"
  );

  const eng = subject(
    "sub-english-lang",
    "English Language",
    "Edexcel International GCSE · 4EB1, Specification B",
    9,
    "Mock content to confirm with your teacher. Priorities below.",
    false,
    "low"
  );

  const maths = subject(
    "sub-maths",
    "Mathematics",
    "Edexcel International GCSE · 4MA1 Higher",
    6,
    "No RAG yet. Report grade 6; self-estimate around grade 5. Build up from fundamentals. Question practice in every session.",
    true,
    "high"
  );

  /* ---------------- Biology ---------------- */

  add(bio, "green", "in", [
    "Characteristics of living organisms (MRS GREN)",
    "Plant and animal groups",
    "Cell structure and organisation",
    "Diffusion, osmosis and active transport",
    "Aerobic and anaerobic respiration",
    "Gas exchange",
    "Sexual and asexual reproduction",
    "Human reproductive systems",
    "Ecosystems and populations",
    "Food chains and food webs",
    "Human effects on ecosystems",
    "Food production and farming",
    "Selective breeding"
  ]);

  add(bio, "amber", "in", [
    "Classification of organisms",
    "Viruses, bacteria and fungi",
    "Specialised cells and differentiation",
    "Biological molecules",
    "Photosynthesis",
    "Human nutrition and digestion",
    "Human circulation and blood",
    "Excretion and the kidneys",
    "Nervous and hormonal coordination",
    "Homeostasis and blood glucose",
    "Menstrual cycle, fertilisation and pregnancy",
    "Plant reproduction and pollination",
    "Variation and mutation",
    "Energy transfer",
    "Carbon and nitrogen cycles",
    "Decomposition and nutrient recycling",
    "Ecological sampling",
    "Conservation and biodiversity",
    "Biotechnology and microorganisms"
  ]);

  add(bio, "red", "in", ["Transport in plants: xylem and phloem"]);
  add(bio, "red", "tbc", ["DNA, genes and chromosomes"]);
  add(bio, "red", "out", [
    "Mitosis and meiosis",
    "Inheritance and genetic diagrams",
    "Natural selection and evolution",
    "Genetic modification",
    "Cloning",
    "Fermentation"
  ]);

  /* ---------------- Spanish ---------------- */

  add(spa, "green", "in", [
    "Identity and personal descriptions",
    "Family and relationships",
    "Friends and social life",
    "School and education",
    "Free-time activities and hobbies",
    "Sport and exercise",
    "Places of interest",
    "Social media and the internet",
    "Conditional tense",
    "Present continuous",
    "Opinions, justifications and connectives",
    "Comparisons",
    "Spanish-to-English translation",
    "Listening comprehension",
    "Reading comprehension",
    "Reading aloud",
    "Speaking conversation"
  ]);

  add(spa, "amber", "in", [
    "Healthy living and lifestyle",
    "Food, diet and exercise",
    "Physical and mental wellbeing",
    "Future studies and career choices",
    "Jobs and employment",
    "Music and entertainment",
    "Television, cinema and reading",
    "Customs and traditions",
    "Festivals and celebrations",
    "Travel and tourism",
    "Holidays and accommodation",
    "Transport and travel problems",
    "Media and technology",
    "Environmental issues",
    "Protecting the environment",
    "Home, town and region",
    "Present tense and irregular verbs",
    "Future and near future",
    "Adjectives and agreements",
    "Pronouns and possessives",
    "Negatives and questions",
    "English-to-Spanish translation",
    "Speaking role-play",
    "Photo/task discussion"
  ]);

  add(spa, "red", "in", [
    "Celebrity culture and famous people",
    "Preterite tense",
    "Imperfect tense",
    "Perfect tense",
    "Subjunctive forms",
    "Infinitive and verb constructions",
    "Structured writing",
    "Extended writing",
    "Spelling, accents and pronunciation"
  ]);

  /* ---------------- Design & Technology ---------------- */

  add(dt, "green", "in", [
    "Sustainability and environmental impact",
    "Material categories",
    "Material properties",
    "Ecological and social footprint",
    "Sources and origins of materials",
    "Stock forms, types and sizes",
    "Quality control and tolerances",
    "Identifying design opportunities",
    "Primary and secondary research",
    "Analysing existing products",
    "Environmental, social and economic considerations",
    "Health and safety"
  ]);

  add(dt, "amber", "in", [
    "CAD and CAM",
    "Energy generation",
    "Energy storage and batteries",
    "Modern materials",
    "Levers and linkages",
    "Gears, pulleys, cams and followers",
    "Selecting materials and components",
    "Forces and stresses",
    "Working with materials",
    "Scales of production",
    "Manufacturing techniques",
    "Surface treatments and finishes",
    "Iterative design",
    "Sketching and technical drawings",
    "Modelling and prototyping",
    "Material selection",
    "Manufacturing processes",
    "Production planning",
    "Testing and evaluation",
    "Commercial viability and costs",
    "Measurement and dimensional accuracy",
    "Material properties and scientific explanations",
    "Technical data interpretation"
  ]);

  add(dt, "red", "in", [
    "New and emerging technologies",
    "Automation and robotics",
    "Smart materials",
    "Composite materials",
    "Technical textiles",
    "Electronic systems",
    "Sensors and microcontrollers",
    "Mechanical devices and movement",
    "Ratios and percentages",
    "Forces and moments",
    "Mechanical advantage",
    "Electrical calculations"
  ]);

  /* ---------------- History ---------------- */

  // Early Elizabethan England, 1558–1588
  add(his, "green", "in", [
    "Elizabeth's accession and problems facing her",
    "Religious opposition and Catholic threat",
    "Ridolfi Plot",
    "Relations with Spain",
    "Francis Drake and overseas exploration",
    "Elizabethan poverty and its causes"
  ], { unit: "elizabeth" });
  add(his, "amber", "in", [
    "Religious Settlement of 1559",
    "Mary, Queen of Scots",
    "Northern Rebellion (1569)",
    "Throckmorton Plot",
    "Babington Plot",
    "Execution of Mary, Queen of Scots",
    "Dutch Revolt",
    "Spanish Armada (1588)",
    "Raleigh and Virginia"
  ], { unit: "elizabeth" });
  add(his, "red", "in", [
    "Puritan challenges",
    "Poor Laws and poverty relief",
    "Education and leisure",
    "Elizabethan theatre"
  ], { unit: "elizabeth" });

  // Weimar and Nazi Germany, 1918–1939 — slight extra emphasis
  add(his, "green", "in", [
    "Weimar Constitution",
    "Political instability",
    "Golden Years",
    "Growth of Nazi support",
    "Nazi propaganda and elections",
    "Nazi dictatorship and control",
    "Propaganda, censorship and terror",
    "Persecution and antisemitism"
  ], { focus: true, unit: "weimar" });
  add(his, "amber", "in", [
    "End of First World War and November Revolution",
    "Treaty of Versailles",
    "Munich Putsch (1923)",
    "Great Depression",
    "Hitler's appointment as Chancellor",
    "Night of the Long Knives",
    "Hitler becomes Führer",
    "Women and family policies",
    "Youth and education policies",
    "Employment and economy",
    "Opposition and resistance"
  ], { focus: true, unit: "weimar" });
  add(his, "red", "in", [
    "Spartacist Uprising",
    "Kapp Putsch",
    "Hyperinflation (1923)",
    "Stresemann and recovery",
    "Reichstag Fire and Enabling Act"
  ], { focus: true, unit: "weimar" });

  // Medicine in Britain, c1250–present
  add(his, "green", "in", [
    "Four Humours and miasma",
    "Public health developments",
    "Pasteur and germ theory",
    "Industrial Revolution public health",
    "Public Health Acts",
    "Modern diagnosis and treatment",
    "NHS and healthcare",
    "Role of individuals, government, science and technology"
  ], { unit: "medicine" });
  add(his, "amber", "in", [
    "Medieval causes of disease",
    "Medieval treatments and prevention",
    "Medieval surgery and hospitals",
    "Renaissance anatomy",
    "Vesalius, Pare and Harvey",
    "Changing ideas about disease",
    "Jenner and vaccination",
    "Koch and pathogens",
    "Anaesthetics and antiseptics",
    "Lister and surgery",
    "Chadwick and reform",
    "Penicillin and antibiotics",
    "Modern surgery and technology",
    "Preventative medicine"
  ], { unit: "medicine" });
  add(his, "red", "in", [
    "Black Death",
    "Great Plague"
  ], { unit: "medicine" });

  // British sector of the Western Front
  add(his, "green", "in", ["Trench conditions", "Thomas Splint"], { unit: "western" });
  add(his, "amber", "in", [
    "Weapons and injuries",
    "Wounds and infection",
    "Trench fever and dysentery",
    "Casualty clearing stations and field hospitals",
    "Surgery and blood transfusions",
    "X-rays and diagnosis",
    "Medical evacuation and treatment"
  ], { unit: "western" });
  add(his, "red", "in", ["RAMC and FANY"], { unit: "western" });

  // Cold War is excluded from this mock window, but needed for the summer Paper 2.
  add(his, "unrated", "out", [
    "Cold War — whole unit (summer exam; RAG not supplied)"
  ], { unit: "coldwar" });

  /* ---------------- Geography ---------------- */

  add(geo, "green", "in", [
    "River processes and landforms",
    "River flooding and flood management"
  ]);
  add(geo, "amber", "in", [
    "Physical processes and landscape formation",
    "Coastal processes and landforms",
    "Coastal erosion and management"
  ]);
  add(geo, "green", "in", [
    "Urbanisation and urban growth",
    "Changes in rural environments",
    "Challenges facing settlements"
  ]);
  add(geo, "amber", "in", [
    "Urban and rural settlements",
    "Rural-urban links and migration",
    "Changes in urban environments"
  ]);
  add(geo, "amber", "in", [
    "Tectonic landscapes and hazards",
    "Coastal hazards and their management"
  ]);
  add(geo, "green", "in", [
    "Weather and climate",
    "Climate change and its impacts",
    "Development and global inequalities"
  ]);
  add(geo, "amber", "in", [
    "Ecosystems and biodiversity",
    "Ecosystem processes and interrelationships",
    "Development strategies",
    "Resource issues and sustainability"
  ]);
  add(geo, "red", "in", ["Measuring development"]);
  add(geo, "green", "in", [
    "Social development issues",
    "Environmental challenges"
  ]);
  add(geo, "green", "in", [
    "Primary and secondary data collection",
    "Data presentation: graphs, maps and diagrams"
  ]);
  add(geo, "amber", "in", [
    "Geographical enquiry questions",
    "Choosing sampling techniques",
    "Quantitative and qualitative data",
    "Analysing patterns and trends",
    "Interpreting results",
    "Drawing conclusions",
    "Evaluating fieldwork methods and limitations",
    "Applying fieldwork to unfamiliar situations",
    "Geographical decision-making"
  ]);

  /* ---------------- English Language ---------------- */

  add(eng, "green", "in", [
    "Identifying explicit and implicit information",
    "Selecting relevant quotations and evidence",
    "Making inferences and analysing meaning",
    "Analysing language and writers' methods",
    "Analysing structure and its effects",
    "Understanding tone, mood and atmosphere",
    "Descriptive writing",
    "Narrative writing",
    "Writing for a specific audience and purpose",
    "Writing in different forms",
    "Creating an effective opening and ending",
    "Adapting register and tone",
    "Understanding question wording and assessment objectives"
  ]);
  add(eng, "amber", "in", [
    "Comparing writers' ideas and perspectives",
    "Evaluating a writer's choices and effectiveness",
    "Developing ideas and structuring paragraphs",
    "Using varied sentence structures and vocabulary",
    "Using punctuation accurately and deliberately",
    "Spelling and proofreading",
    "Grammar and sentence control",
    "Paragraphing and cohesion",
    "Using language devices effectively",
    "Selecting and integrating textual evidence",
    "Writing developed analytical responses",
    "Managing time across the examination"
  ]);
  add(eng, "red", "in", [
    "Planning answers within time limits",
    "Checking and improving answers"
  ]);

  /* ---------------- English Literature ---------------- */

  add(lit, "unrated", "in", [
    "Macbeth: characters and themes",
    "Macbeth: key quotations and memorisation",
    "Macbeth: writer's methods, structure and form",
    "Macbeth: context",
    "Macbeth: essay planning",
    "Macbeth: timed essay practice",
    "An Inspector Calls: characters and themes",
    "An Inspector Calls: key quotations and memorisation",
    "An Inspector Calls: writer's methods, structure and form",
    "An Inspector Calls: context",
    "An Inspector Calls: essay planning",
    "An Inspector Calls: timed essay practice",
    "Unseen poetry: analysing an unseen poem",
    "Unseen poetry: comparing poems",
    "Unseen poetry: planning and timed responses"
  ]);
  add(lit, "unrated", "tbc", [
    "Anthology poetry — inclusion awaiting confirmation"
  ]);

  /* ---------------- Mathematics (Higher) ---------------- */

  add(maths, "unrated", "in", [
    "Integers, decimals and place value",
    "Fractions, decimals and percentages",
    "Ratio and proportion",
    "Standard form",
    "Indices and roots",
    "Surds",
    "Bounds and limits of accuracy",
    "Recurring decimals",
    "Percentage change and reverse percentages",
    "Compound interest and depreciation",
    "Simplifying and expanding expressions",
    "Factorising expressions",
    "Linear equations",
    "Simultaneous equations",
    "Rearranging formulae",
    "Inequalities",
    "Sequences and nth term",
    "Quadratic equations",
    "Completing the square",
    "Algebraic fractions",
    "Functions and composite functions",
    "Linear and quadratic graphs",
    "Cubic, reciprocal and exponential graphs",
    "Angles and parallel lines",
    "Properties of polygons",
    "Perimeter, area and volume",
    "Circle theorems",
    "Congruence and similarity",
    "Pythagoras' theorem",
    "Trigonometry",
    "Sine rule and cosine rule",
    "Area of a triangle using trigonometry",
    "Bearings and 3D trigonometry",
    "Vectors",
    "Transformations",
    "Loci and constructions",
    "Averages and range",
    "Grouped frequency tables",
    "Cumulative frequency and box plots",
    "Histograms",
    "Scatter graphs and correlation",
    "Probability and relative frequency",
    "Tree diagrams",
    "Conditional probability",
    "Venn diagrams and set notation",
    "Direct and inverse proportion",
    "Algebraic proof",
    "Geometric proof",
    "Exponential growth and decay",
    "Modelling with equations and graphs",
    "Multi-step problem solving",
    "Unfamiliar exam questions"
  ]);

  /* ---------------- Drama ---------------- */

  add(dra, "green", "in", [
    "Roles and responsibilities of theatre makers",
    "Stage configurations and their effects",
    "Set design and staging",
    "Vocal skills and characterisation",
    "Physical skills and movement",
    "Developing a role from a script",
    "Responding to direction and feedback",
    "Explaining performance intentions",
    "Explaining design intentions",
    "Analysing design elements",
    "Developing a devised performance",
    "Stimulus interpretation",
    "Creating character relationships",
    "Using theatrical conventions",
    "Working collaboratively",
    "Reflecting on the devising process"
  ]);
  add(dra, "amber", "in", [
    "Theatre terminology",
    "Lighting design and effects",
    "Sound design and effects",
    "Costume, hair and make-up",
    "Props and stage furniture",
    "Communicating character and intention",
    "Using space and proxemics",
    "Analysing a set text",
    "Using subject-specific terminology",
    "Evaluating live theatre",
    "Analysing acting and directing choices",
    "Structuring extended written responses",
    "Structuring and refining scenes",
    "Explaining artistic intentions"
  ]);
  add(dra, "unrated", "in", [
    "Around the World in 80 Days: plot, characters and themes",
    "Around the World in 80 Days: design and staging",
    "Around the World in 80 Days: acting and key moments"
  ]);

  /* ---------------- mock timetable ---------------- */

  let mockId = 0;
  function mock(date, time, subjectId, paper, duration, note) {
    return {
      id: "mock-" + (++mockId),
      date,
      time,
      subjectId,
      paper,
      duration,
      note: note || ""
    };
  }

  const mocks = [
    mock("2027-01-07", "09:00", lit, "Set texts and unseen poetry (ENG1/ENG2 slot)", 120,
      "The mock sheet lists ENG1 English and ENG2 English Literature in this slot. Confirm which paper this is."),
    mock("2027-01-07", "13:30", bio, "Biology 1 (BIO1)", 80,
      "Mock boundary: up to DNA molecules."),
    mock("2027-01-08", "13:30", his, "Paper 1: Medicine in Britain & the Western Front (HIS1)", 105,
      "Cold War is not assessed in this mock window."),
    mock("2027-01-12", "09:00", spa, "Listening (SPA1)", 45, ""),
    mock("2027-01-12", "09:50", spa, "Reading (SPA1H)", 60, ""),
    mock("2027-01-12", "13:30", geo, "Geography 1 (GEO1)", 90, ""),
    mock("2027-01-14", "09:00", dra, "Understanding Drama (DRA1)", 105, ""),
    mock("2027-01-14", "13:30", dt, "Principles of Design and Technology (DBT1)", 120, ""),
    mock("2027-01-15", "09:00", eng, "English Language 1 (ENG1)", 180, ""),
    mock("2027-01-15", "13:30", spa, "Writing (SPA1H)", 75, ""),
    mock("2027-01-18", "13:30", his, "Paper 2: Early Elizabethan England & Weimar and Nazi Germany (HIS2)", 110,
      "Cold War is not assessed in this mock window."),
    mock("2027-01-20", "09:00", maths, "Mathematics 1 (MAT1)", 120, ""),
    mock("2027-01-25", "09:17", spa, "Speaking (SPA1H)", 15, "")
  ];

  /* ---------------- summer 2027 exams ---------------- */

  let examId = 0;
  function exam(date, time, subjectId, paper, duration) {
    return {
      id: "exam-" + (++examId),
      date,
      time,
      subjectId,
      paper,
      duration,
      note: ""
    };
  }

  const exams = [
    exam("2027-05-11", "09:00", bio, "4BI1/1B Written Paper 1B", 120),
    exam("2027-05-12", "09:00", lit, "4ET1/01 Poetry and Modern Prose", 120),
    exam("2027-05-14", "09:00", maths, "4MA1/1H Written Paper 1H", 120),
    exam("2027-05-14", "13:30", dra, "8261/W Drama Written Paper", 105),
    exam("2027-05-18", "09:00", geo, "C111U10-1 Component 1: Landscapes", 90),
    exam("2027-05-19", "09:00", lit, "4ET1/02 Modern Drama and Literary Heritage", 90),
    exam("2027-05-20", "09:00", his, "1HI0/11 Medicine in Britain", 80),
    exam("2027-05-24", "09:00", eng, "4EB1/01 Written Paper", 180),
    exam("2027-05-26", "13:30", geo, "C111U20-1 Component 2: Environmental", 90),
    exam("2027-05-27", "09:00", maths, "4MA1/2H Written Paper 2H", 120),
    exam("2027-05-28", "09:00", his, "1HI0/2R Superpower and Elizabethan", 110),
    exam("2027-06-09", "09:00", spa, "8692/LH Spanish Listening Test H", 45),
    exam("2027-06-09", "09:00", spa, "8692/RH Spanish Reading Test H", 60),
    exam("2027-06-09", "13:30", his, "1HI0/31 Weimar and Nazi Germany", 90),
    exam("2027-06-10", "09:00", bio, "4BI1/2B Written Paper 2B", 75),
    exam("2027-06-10", "13:30", geo, "C111U30-1 Component 3: Applied Fieldwork", 90),
    exam("2027-06-15", "13:30", dt, "J310/01 Principles of Design and Technology", 120),
    exam("2027-06-16", "13:30", spa, "8692/WH Spanish Writing Test H", 75)
  ];

  /* ---------------- live theatre ---------------- */

  const theatre = {
    allMySons: {
      title: "All My Sons",
      meta: "Live theatre evaluation",
      production: "",
      acting: "",
      direction: "",
      design: "",
      moments: "",
      evaluation: "",
      notes: ""
    },
    warHorse: {
      title: "War Horse",
      meta: "National Theatre · live theatre evaluation",
      production: "",
      acting: "",
      direction: "",
      design: "",
      moments: "",
      evaluation: "",
      notes: ""
    }
  };

  /* ---------------- report ---------------- */

  const report = {
    term: "Autumn Term 2026",
    headline: "Geography is a strength. History and Mathematics are the focus.",
    points: [
      { label: "Maths", text: "Priority. Grade 6. Consolidate foundations, then move to Grade 6–7 questions. Practice every session." },
      { label: "History", text: "Grade 6. Explain consequences and weigh factors in 16-mark answers. Weimar gets extra time." },
      { label: "Biology", text: "Grade 7. Your understanding is ahead of your exam technique. Add more past-paper questions." },
      { label: "Spanish", text: "Grade 8. Sharp writing: verb endings, agreements and richer phrases." },
      { label: "English", text: "Grade 9. Strong writing. Check spelling and analyse language, form and structure together." },
      { label: "Geography", text: "Grade 9. Use sources consistently and prepare model 6-mark fieldwork answers." },
      { label: "Drama", text: "Grade 8. Add precise detail on design and performance, not just description." },
      { label: "D&T", text: "Grade 8. Break down the question and use technical terminology precisely." }
    ]
  };

  return {
    version: 2,
    settings: {
      scheduleModel: 2,
      start: "2026-12-19",
      restDates: ["2026-12-25", "2026-12-26", "2027-01-01"],
      reducedDates: { "2026-12-23": 120, "2026-12-24": 120, "2026-12-27": 120 },
      weekday: 300,
      weekend: 300,
      session: 20,
      days: 21,
      daysMode: "real",
      restDay: null,
      style: "priority"
    },
    subjects,
    topics,
    mocks,
    exams,
    papers: [],
    theatre,
    report,
    plan: null
  };
})();
