import type { SeedCourse } from "../../types.js";
import { bis, fill, mcq, tf } from "./helpers.js";

export const examCourses: SeedCourse[] = [
  // ───────────────────────────── TCF ─────────────────────────────
  {
    slug: "tcf-canada-prep",
    title: "TCF Canada Preparation",
    title_fr: "Préparation au TCF Canada",
    description:
      "Understand every section of the TCF Canada, learn proven strategies for the comprehension tests and practise the three writing and three speaking tasks.",
    level: "B1–C1",
    category: "tcf",
    color: "rose",
    lessons: [
      {
        slug: "tcf-overview",
        title: "Inside the TCF Canada",
        title_fr: "Découvrir le TCF Canada",
        summary: "Format, timing, scoring and how scores map to NCLC levels for immigration.",
        duration_min: 10,
        content: {
          intro_en:
            "The TCF Canada (Test de connaissance du français) is run by France Éducation international and accepted by IRCC for Canadian immigration and citizenship. It has four compulsory tests. Always confirm the latest format on the official website before your exam.",
          sections: [
            {
              type: "table",
              heading: "The four tests",
              columns: ["Test", "Duration", "Format", "Score"],
              rows: [
                ["Compréhension orale (listening)", "35 min", "39 multiple-choice questions", "100–699"],
                ["Compréhension écrite (reading)", "60 min", "39 multiple-choice questions", "100–699"],
                ["Expression écrite (writing)", "60 min", "3 tasks", "0–20"],
                ["Expression orale (speaking)", "12 min", "3 tasks with an examiner", "0–20"],
              ],
              note_en: "Questions get progressively harder (A1 → C2). There is no penalty for wrong answers in the comprehension tests — never leave a question blank.",
            },
            {
              type: "text",
              heading: "Targeting NCLC 7",
              body_en:
                "Many Express Entry candidates aim for NCLC 7 in all four skills. As a guide, this has corresponded to roughly 458+ in listening, 453+ in reading and 10/20 in writing and speaking. Check IRCC's current equivalency table, as these bands can change.",
            },
            {
              type: "text",
              heading: "Words you will see on exam day",
              body_en: "Instructions are in French — recognise them instantly.",
              examples: bis([
                ["Écoutez le document et répondez à la question.", "Listen to the recording and answer the question."],
                ["Lisez le texte suivant.", "Read the following text."],
                ["Vous avez deux minutes pour vous préparer.", "You have two minutes to prepare."],
                ["Rédigez un message de 60 à 120 mots.", "Write a message of 60 to 120 words."],
              ]),
            },
            { type: "tip", body_en: "Practise under timed conditions — the GoFrançais exam mocks use the same pacing." },
          ],
          vocabulary: [
            { fr: "la compréhension orale", en: "listening comprehension", pos: "noun (f)" },
            { fr: "la compréhension écrite", en: "reading comprehension", pos: "noun (f)" },
            { fr: "l'expression écrite", en: "written expression", pos: "noun (f)" },
            { fr: "l'expression orale", en: "oral expression", pos: "noun (f)" },
            { fr: "la consigne", en: "the instructions", pos: "noun (f)" },
            { fr: "rédiger", en: "to write / draft", pos: "verb" },
          ],
          practice: [
            mcq("q1", "Combien de tâches y a-t-il en expression écrite ?", "How many tasks are there in written expression?", [["2", "2"], ["3", "3"], ["4", "4"]], 1, "TCF Canada writing has 3 tasks in 60 minutes."),
            tf("q2", "Une mauvaise réponse fait perdre des points.", "A wrong answer loses points.", false, "There is no penalty — always answer."),
            fill("q3", "La ___ explique ce qu'il faut faire. (the instructions)", "The instructions explain what to do.", ["consigne"], "La consigne = the instructions."),
          ],
        },
      },
      {
        slug: "tcf-comprehension-strategies",
        title: "Listening & Reading Strategies",
        title_fr: "Stratégies pour la compréhension",
        summary: "Read the question first, predict, spot distractors and manage your time.",
        duration_min: 14,
        content: {
          intro_en:
            "In the listening test each recording is played once. In the reading test you have about 90 seconds per question. Strategy matters as much as vocabulary.",
          sections: [
            {
              type: "text",
              heading: "Before you listen or read",
              body_en: "Read the question and options first. Underline key words and predict what kind of information you need (a time, a reason, an opinion).",
              examples: bis([
                ["Pourquoi la femme appelle-t-elle ?", "Why is the woman calling? → listen for a reason (parce que, car, pour…)."],
                ["Quel est l'objectif du texte ?", "What is the purpose of the text? → inform, persuade, warn…?"],
              ]),
            },
            {
              type: "text",
              heading: "Beware of distractors",
              body_en: "Wrong options often reuse exact words from the recording. The right answer is usually a paraphrase.",
              examples: bis([
                ["Audio : « Le magasin ferme exceptionnellement à midi. »", "Audio: 'The shop is closing at noon as an exception.'"],
                ["Bonne réponse : « Les horaires sont modifiés aujourd'hui. »", "Correct answer: 'Opening hours are changed today.'"],
              ]),
            },
            {
              type: "table",
              heading: "Time plan for the reading test",
              columns: ["Questions", "Level", "Suggested time"],
              rows: [
                ["1–10", "A1–A2 (short notices)", "~8 min"],
                ["11–25", "B1–B2 (articles, emails)", "~25 min"],
                ["26–39", "C1–C2 (opinion, abstract texts)", "~27 min"],
              ],
            },
            { type: "tip", body_en: "Listen for connectors: mais, pourtant and cependant often introduce the key idea." },
          ],
          vocabulary: [
            { fr: "cependant", en: "however", pos: "adverb" },
            { fr: "pourtant", en: "yet / nevertheless", pos: "adverb" },
            { fr: "en revanche", en: "on the other hand", pos: "expression" },
            { fr: "l'objectif", en: "the aim / purpose", pos: "noun (m)" },
            { fr: "un horaire", en: "a timetable / opening hours", pos: "noun (m)" },
          ],
          practice: [
            tf("q1", "La bonne réponse reprend souvent les mêmes mots que l'audio.", "The correct answer often repeats the same words as the audio.", false, "Correct answers tend to paraphrase; identical words are often distractors."),
            mcq("q2", "« Cependant » signifie :", "'Cependant' means:", [["therefore", "—"], ["however", "—"], ["because", "—"]], 1, "Cependant = however."),
          ],
        },
      },
      {
        slug: "tcf-expression-ecrite",
        title: "TCF Writing: Tasks 1–3",
        title_fr: "Expression écrite : tâches 1 à 3",
        summary: "What examiners expect in each writing task, with structures you can reuse.",
        duration_min: 18,
        content: {
          intro_en: "You have 60 minutes for three tasks. Respect the word counts — writing too little or too much costs points.",
          sections: [
            {
              type: "table",
              heading: "The three tasks",
              columns: ["Task", "Type", "Length"],
              rows: [
                ["Tâche 1", "Short message (email, invitation, note) describing or informing", "60–120 words"],
                ["Tâche 2", "Article, blog post or letter recounting an experience and giving opinions", "120–150 words"],
                ["Tâche 3", "Compare two documents with opposing views, then give your own opinion", "120–180 words"],
              ],
            },
            {
              type: "text",
              heading: "Task 1 template",
              body_en: "Greeting → purpose → details (what, when, where) → closing.",
              examples: bis([
                ["Salut Julie,", "Hi Julie,"],
                ["Je t'écris pour t'inviter à mon anniversaire samedi prochain.", "I'm writing to invite you to my birthday next Saturday."],
                ["La fête aura lieu chez moi à partir de 19 heures.", "The party will be at my place from 7 pm."],
                ["Réponds-moi vite ! Bises, Marc", "Let me know soon! Love, Marc"],
              ]),
            },
            {
              type: "text",
              heading: "Task 3 structure",
              body_en: "Paragraph 1: summarise both viewpoints (≈40 words). Paragraph 2: your opinion with arguments and an example.",
              examples: bis([
                ["Le premier document affirme que… tandis que le second soutient que…", "The first document states that… whereas the second argues that…"],
                ["Pour ma part, je pense que…", "As for me, I think that…"],
                ["En conclusion, …", "In conclusion, …"],
              ]),
            },
          ],
          vocabulary: [
            { fr: "avoir lieu", en: "to take place", pos: "expression" },
            { fr: "tandis que", en: "whereas", pos: "conjunction" },
            { fr: "soutenir que", en: "to argue that", pos: "verb" },
            { fr: "pour ma part", en: "as for me", pos: "expression" },
            { fr: "en conclusion", en: "in conclusion", pos: "expression" },
          ],
          practice: [
            mcq("q1", "Combien de mots pour la tâche 3 ?", "How many words for task 3?", [["60–120", "—"], ["120–150", "—"], ["120–180", "—"]], 2, "Task 3: 120–180 words."),
            fill("q2", "La fête aura ___ samedi. (take place)", "The party will take place on Saturday.", ["lieu"], "Avoir lieu = to take place."),
          ],
        },
      },
      {
        slug: "tcf-expression-orale",
        title: "TCF Speaking: Tasks 1–3",
        title_fr: "Expression orale : tâches 1 à 3",
        summary: "Prepare for the guided interview, the role-play and the opinion task.",
        duration_min: 16,
        content: {
          intro_en: "The 12-minute speaking test is a face-to-face conversation with an examiner. Practise each task with the GoFrançais voice partner.",
          sections: [
            {
              type: "table",
              heading: "The three tasks",
              columns: ["Task", "Duration", "What you do"],
              rows: [
                ["Tâche 1 — Entretien dirigé", "2 min, no preparation", "Talk about yourself: work, family, hobbies, plans"],
                ["Tâche 2 — Exercice en interaction", "5 min 30 (with 2 min preparation)", "Ask the examiner questions to get information in an everyday situation"],
                ["Tâche 3 — Expression d'un point de vue", "4 min 30, no preparation", "Give and defend your opinion on a topic"],
              ],
            },
            {
              type: "text",
              heading: "Task 2: asking good questions",
              body_en: "Vary your question forms and use polite structures.",
              examples: bis([
                ["Est-ce que vous pourriez me dire combien coûte l'abonnement ?", "Could you tell me how much the subscription costs?"],
                ["Quels sont les horaires d'ouverture ?", "What are the opening hours?"],
                ["Est-il possible de payer en plusieurs fois ?", "Is it possible to pay in instalments?"],
              ]),
            },
            {
              type: "text",
              heading: "Task 3: structure your opinion",
              body_en: "State your position, give two arguments with examples, acknowledge the other side, conclude.",
              examples: bis([
                ["À mon avis, le télétravail présente plus d'avantages que d'inconvénients.", "In my opinion, remote work has more advantages than disadvantages."],
                ["D'une part… d'autre part…", "On the one hand… on the other hand…"],
                ["Certes, … mais…", "Admittedly, … but…"],
              ]),
            },
          ],
          vocabulary: [
            { fr: "à mon avis", en: "in my opinion", pos: "expression" },
            { fr: "d'une part… d'autre part", en: "on the one hand… on the other hand", pos: "expression" },
            { fr: "certes", en: "admittedly", pos: "adverb" },
            { fr: "un abonnement", en: "a subscription", pos: "noun (m)" },
            { fr: "payer en plusieurs fois", en: "to pay in instalments", pos: "expression" },
          ],
          practice: [
            mcq("q1", "Dans quelle tâche posez-vous des questions à l'examinateur ?", "In which task do you ask the examiner questions?", [["Tâche 1", "Task 1"], ["Tâche 2", "Task 2"], ["Tâche 3", "Task 3"]], 1, "Task 2 is the interaction exercise."),
            fill("q2", "À mon ___, c'est une bonne idée.", "In my opinion, it's a good idea.", ["avis"], "À mon avis = in my opinion."),
          ],
        },
      },
    ],
  },

  // ───────────────────────────── TEF ─────────────────────────────
  {
    slug: "tef-canada-prep",
    title: "TEF Canada Preparation",
    title_fr: "Préparation au TEF Canada",
    description: "Understand the TEF Canada format and master its distinctive writing (news story + opinion letter) and speaking (information call + persuasion) sections.",
    level: "B1–C1",
    category: "tef",
    color: "amber",
    lessons: [
      {
        slug: "tef-overview",
        title: "Inside the TEF Canada",
        title_fr: "Découvrir le TEF Canada",
        summary: "The four tests, their timing and how the TEF differs from the TCF.",
        duration_min: 10,
        content: {
          intro_en:
            "The TEF Canada (Test d'évaluation de français) is run by Le français des affaires (CCI Paris Île-de-France) and is accepted by IRCC. Formats are updated periodically — always check the official site before booking.",
          sections: [
            {
              type: "table",
              heading: "The four tests (current format)",
              columns: ["Test", "Duration", "Format"],
              rows: [
                ["Compréhension écrite", "60 min", "40 multiple-choice questions"],
                ["Compréhension orale", "40 min", "40 multiple-choice questions"],
                ["Expression écrite", "60 min", "Section A: continue a news story (min. 80 words); Section B: opinion letter (min. 200 words)"],
                ["Expression orale", "15 min", "Section A: phone call to get information (5 min); Section B: convince a friend (10 min)"],
              ],
              note_en: "Results are converted to CLB/NCLC levels for immigration — use IRCC's official conversion table.",
            },
            {
              type: "text",
              heading: "TEF vs TCF in one minute",
              body_en: "The TEF writing test asks you to write a news story and a formal argumentative letter, and the speaking test is two role-plays rather than an interview. Choose the test whose tasks suit your strengths.",
            },
          ],
          vocabulary: [
            { fr: "un fait divers", en: "a news item (local incident)", pos: "noun (m)" },
            { fr: "le courrier des lecteurs", en: "letters to the editor", pos: "noun (m)" },
            { fr: "convaincre", en: "to convince", pos: "verb" },
            { fr: "une annonce", en: "an advertisement / announcement", pos: "noun (f)" },
          ],
          practice: [
            mcq("q1", "Combien de mots minimum pour la section B de l'expression écrite ?", "Minimum words for writing section B?", [["80", "—"], ["150", "—"], ["200", "—"]], 2, "Section B: at least 200 words."),
            tf("q2", "Au TEF, la section A de l'expression orale est un appel pour obtenir des informations.", "In the TEF, speaking section A is a call to get information.", true, "Section A: you call to ask about an advertisement."),
          ],
        },
      },
      {
        slug: "tef-expression-ecrite",
        title: "TEF Writing: News Story & Opinion Letter",
        title_fr: "Expression écrite : fait divers et lettre",
        summary: "Continue a news article in the right style and write a structured argumentative letter.",
        duration_min: 18,
        content: {
          intro_en: "Section A tests narration in a journalistic style. Section B tests argumentation in a formal register.",
          sections: [
            {
              type: "text",
              heading: "Section A — continue the news story",
              body_en: "Keep the same tense system as the beginning (usually passé composé + imparfait), stay in the third person, answer who / what / where / when / why, and end with consequences.",
              examples: bis([
                ["Les pompiers sont intervenus rapidement.", "Firefighters intervened quickly."],
                ["Selon un témoin, l'incendie aurait commencé vers 22 heures.", "According to a witness, the fire reportedly started around 10 pm."],
                ["Une enquête a été ouverte pour déterminer les causes.", "An investigation has been opened to determine the causes."],
              ]),
            },
            {
              type: "text",
              heading: "Section B — the argumentative letter",
              body_en: "Formal opening, state your position, three arguments with examples, a concession, conclusion, formal closing.",
              examples: bis([
                ["Madame, Monsieur,", "Dear Sir or Madam,"],
                ["Je me permets de vous écrire au sujet de…", "I am writing to you regarding…"],
                ["Tout d'abord… De plus… Enfin…", "First of all… Furthermore… Finally…"],
                ["Veuillez agréer, Madame, Monsieur, l'expression de mes salutations distinguées.", "Yours faithfully."],
              ]),
            },
            { type: "tip", body_en: "The conditional (aurait commencé) is used in news writing for information that has not been confirmed." },
          ],
          vocabulary: [
            { fr: "selon", en: "according to", pos: "preposition" },
            { fr: "un témoin", en: "a witness", pos: "noun (m)" },
            { fr: "une enquête", en: "an investigation / survey", pos: "noun (f)" },
            { fr: "de plus", en: "furthermore", pos: "expression" },
            { fr: "je me permets de", en: "I take the liberty of", pos: "expression" },
          ],
          practice: [
            mcq("q1", "Quel temps utilise-t-on pour une information non confirmée ?", "Which tense is used for unconfirmed information?", [["le futur", "future"], ["le conditionnel", "conditional"], ["le subjonctif", "subjunctive"]], 1, "Journalistic conditional: l'incendie aurait commencé…"),
            fill("q2", "___ un témoin, le voleur portait une casquette. (according to)", "According to a witness, the thief was wearing a cap.", ["selon"], "Selon = according to."),
          ],
        },
      },
      {
        slug: "tef-expression-orale",
        title: "TEF Speaking: Information & Persuasion",
        title_fr: "Expression orale : s'informer et convaincre",
        summary: "Ask around ten relevant questions in Section A and persuade a reluctant friend in Section B.",
        duration_min: 15,
        content: {
          intro_en: "Both sections are role-plays based on a short document (an advertisement or announcement). Practise them with the GoFrançais voice partner.",
          sections: [
            {
              type: "text",
              heading: "Section A — obtaining information",
              body_en: "You phone about an ad. Introduce yourself, ask about price, dates, conditions and practical details, then thank the person.",
              examples: bis([
                ["Bonjour, je vous appelle au sujet de votre annonce.", "Hello, I'm calling about your advertisement."],
                ["Le prix comprend-il le matériel ?", "Does the price include the equipment?"],
                ["Faut-il réserver à l'avance ?", "Do I need to book in advance?"],
              ]),
            },
            {
              type: "text",
              heading: "Section B — convincing a friend",
              body_en: "Present the offer, give several arguments, respond to objections with counter-arguments and stay friendly.",
              examples: bis([
                ["Tu sais, ça te ferait vraiment du bien.", "You know, it would really do you good."],
                ["Je comprends ton hésitation, mais pense à…", "I understand your hesitation, but think about…"],
                ["En plus, ce n'est pas cher du tout !", "Plus, it's not expensive at all!"],
              ]),
            },
          ],
          vocabulary: [
            { fr: "au sujet de", en: "about / regarding", pos: "expression" },
            { fr: "réserver à l'avance", en: "to book in advance", pos: "expression" },
            { fr: "l'hésitation", en: "hesitation", pos: "noun (f)" },
            { fr: "ça vaut le coup", en: "it's worth it", pos: "expression" },
          ],
          practice: [
            tf("q1", "En section B, il faut répondre aux objections de son ami.", "In section B, you must respond to your friend's objections.", true, "Counter-arguments are key in section B."),
            fill("q2", "Ça vaut le ___ ! (it's worth it)", "It's worth it!", ["coup"], "Ça vaut le coup = it's worth it."),
          ],
        },
      },
    ],
  },

  // ───────────────────────────── B2–C1 ─────────────────────────────
  {
    slug: "advanced-expression",
    title: "Advanced Expression",
    title_fr: "Expression avancée",
    description: "Write and speak like a B2–C1 user: logical connectors, nuanced argumentation and the formal register.",
    level: "B2–C1",
    category: "general",
    color: "slate",
    lessons: [
      {
        slug: "logical-connectors",
        title: "Logical Connectors",
        title_fr: "Les connecteurs logiques",
        summary: "Link ideas to express cause, consequence, contrast, concession and addition.",
        duration_min: 14,
        content: {
          intro_en: "Examiners reward coherence. Varied connectors are one of the fastest ways to raise your writing and speaking scores.",
          sections: [
            {
              type: "table",
              heading: "Connectors by function",
              columns: ["Function", "Connectors"],
              rows: [
                ["Addition", "de plus, en outre, par ailleurs"],
                ["Cause", "car, puisque, étant donné que, en raison de"],
                ["Consequence", "donc, par conséquent, c'est pourquoi, si bien que"],
                ["Contrast", "mais, cependant, en revanche, alors que"],
                ["Concession", "bien que (+ subj.), même si, malgré (+ noun), certes… mais"],
                ["Conclusion", "en somme, pour conclure, en définitive"],
              ],
            },
            {
              type: "text",
              heading: "In context",
              body_en: "Notice the grammar each connector requires.",
              examples: bis([
                ["Étant donné que les loyers augmentent, beaucoup de jeunes restent chez leurs parents.", "Given that rents are rising, many young people stay with their parents."],
                ["Malgré la pluie, le festival a attiré des milliers de visiteurs.", "Despite the rain, the festival attracted thousands of visitors."],
                ["Le projet est coûteux ; par conséquent, il a été reporté.", "The project is expensive; consequently, it has been postponed."],
              ]),
            },
          ],
          vocabulary: [
            { fr: "en outre", en: "moreover", pos: "expression" },
            { fr: "étant donné que", en: "given that", pos: "conjunction" },
            { fr: "par conséquent", en: "consequently", pos: "expression" },
            { fr: "malgré", en: "despite", pos: "preposition" },
            { fr: "en somme", en: "in short", pos: "expression" },
          ],
          practice: [
            mcq("q1", "___ la grève, les trains circulent normalement.", "Despite the strike, trains are running normally.", [["Bien que", "although"], ["Malgré", "despite"], ["Car", "because"]], 1, "Malgré + noun."),
            fill("q2", "Il pleuvait ; ___ conséquent, le match a été annulé.", "It was raining; consequently, the match was cancelled.", ["par"], "Par conséquent = consequently."),
          ],
        },
      },
      {
        slug: "argue-nuance",
        title: "Arguing with Nuance",
        title_fr: "Argumenter et nuancer",
        summary: "Express degrees of certainty, concede points and build balanced arguments.",
        duration_min: 15,
        content: {
          intro_en: "At B2 and above, strong opinions are not enough — you need to qualify them, acknowledge counter-arguments and support claims with examples.",
          sections: [
            {
              type: "text",
              heading: "Degrees of certainty",
              body_en: "From certain to doubtful. Note that doubt triggers the subjunctive.",
              examples: bis([
                ["Il est évident que la technologie a transformé le travail.", "It is obvious that technology has transformed work."],
                ["Il semble que les habitudes changent.", "It seems that habits are changing."],
                ["Il est possible que cette mesure soit efficace.", "It is possible that this measure is effective."],
                ["Je doute que ce soit la meilleure solution.", "I doubt that it is the best solution."],
              ]),
            },
            {
              type: "text",
              heading: "Conceding and refuting",
              body_en: "Show that you understand the other side before rejecting it.",
              examples: bis([
                ["Il est vrai que… ; néanmoins, …", "It is true that…; nevertheless, …"],
                ["On pourrait objecter que…", "One could object that…"],
                ["Cet argument ne tient pas, car…", "This argument doesn't hold, because…"],
              ]),
            },
          ],
          vocabulary: [
            { fr: "néanmoins", en: "nevertheless", pos: "adverb" },
            { fr: "objecter", en: "to object", pos: "verb" },
            { fr: "il semble que", en: "it seems that", pos: "expression" },
            { fr: "douter que", en: "to doubt that", pos: "verb" },
            { fr: "un enjeu", en: "an issue / what is at stake", pos: "noun (m)" },
          ],
          practice: [
            mcq("q1", "Je doute que cette solution ___ efficace.", "I doubt that this solution is effective.", [["est", "indicative"], ["soit", "subjunctive"], ["sera", "future"]], 1, "Douter que → subjunctive."),
            fill("q2", "Il est vrai que c'est cher ; ___, c'est de qualité. (nevertheless)", "It's true that it's expensive; nevertheless, it's good quality.", ["néanmoins", "neanmoins"], "Néanmoins = nevertheless."),
          ],
        },
      },
      {
        slug: "formal-register",
        title: "The Formal Register",
        title_fr: "Le registre soutenu",
        summary: "Write formal emails and letters with the right openings, requests and closings.",
        duration_min: 14,
        content: {
          intro_en: "Formal French letters follow fixed conventions. Using them correctly signals a high level immediately.",
          sections: [
            {
              type: "table",
              heading: "Register shifts",
              columns: ["Familiar", "Standard", "Formal"],
              rows: [
                ["Salut !", "Bonjour,", "Madame, Monsieur,"],
                ["Tu peux… ?", "Pouvez-vous… ?", "Je vous serais reconnaissant(e) de bien vouloir…"],
                ["Je veux…", "Je voudrais…", "Je souhaiterais…"],
                ["À plus !", "Cordialement,", "Je vous prie d'agréer l'expression de mes salutations distinguées."],
              ],
            },
            {
              type: "text",
              heading: "Useful formal sentences",
              body_en: "Reuse these in TCF/TEF formal writing tasks.",
              examples: bis([
                ["Suite à notre conversation téléphonique, je vous confirme ma participation.", "Following our phone conversation, I confirm my participation."],
                ["Je vous saurais gré de me faire parvenir ces documents.", "I would be grateful if you could send me these documents."],
                ["Dans l'attente de votre réponse, je reste à votre disposition.", "Awaiting your reply, I remain at your disposal."],
              ]),
            },
          ],
          vocabulary: [
            { fr: "suite à", en: "following", pos: "expression" },
            { fr: "être reconnaissant(e)", en: "to be grateful", pos: "expression" },
            { fr: "faire parvenir", en: "to send / forward", pos: "verb" },
            { fr: "à votre disposition", en: "at your disposal", pos: "expression" },
            { fr: "cordialement", en: "kind regards", pos: "adverb" },
          ],
          practice: [
            mcq("q1", "Quelle formule est la plus formelle ?", "Which phrase is the most formal?", [["Je veux un rendez-vous.", "I want an appointment."], ["Je souhaiterais obtenir un rendez-vous.", "I would like to obtain an appointment."], ["Tu me donnes un rendez-vous ?", "Will you give me an appointment?"]], 1, "Je souhaiterais + obtenir is formal."),
            fill("q2", "Je reste à votre ___ pour tout renseignement.", "I remain at your disposal for any information.", ["disposition"], "À votre disposition."),
          ],
        },
      },
    ],
  },
];
