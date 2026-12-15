import type { SeedCourse } from "../../types.js";
import { bis, fill, mcq, tf } from "./helpers.js";

export const generalCourses: SeedCourse[] = [
  // ───────────────────────────── A1 ─────────────────────────────
  {
    slug: "french-foundations",
    title: "French Foundations",
    title_fr: "Les bases du français",
    description:
      "Start from zero: greetings, the essential verbs être and avoir, articles and gender, numbers, dates and the present tense of -er verbs.",
    level: "A1",
    category: "general",
    color: "blue",
    lessons: [
      {
        slug: "greetings-introductions",
        title: "Greetings & Introductions",
        title_fr: "Saluer et se présenter",
        summary: "Say hello, introduce yourself and ask simple personal questions.",
        duration_min: 12,
        content: {
          intro_en:
            "French has formal (vous) and informal (tu) ways of speaking. Use vous with strangers, officials and anyone older than you; use tu with friends, family and children.",
          sections: [
            {
              type: "text",
              heading: "Saying hello and goodbye",
              body_en:
                "Bonjour works all day until the evening, when you switch to bonsoir. Salut is informal and means both hi and bye.",
              examples: bis([
                ["Bonjour, madame !", "Hello, madam!"],
                ["Bonsoir, monsieur.", "Good evening, sir."],
                ["Salut, ça va ?", "Hi, how's it going?"],
                ["Au revoir, à demain !", "Goodbye, see you tomorrow!"],
              ]),
            },
            {
              type: "text",
              heading: "Introducing yourself",
              body_en:
                "Use je m'appelle (literally 'I call myself') to give your name, j'ai … ans for your age, and je suis / j'habite for nationality and city.",
              examples: bis([
                ["Je m'appelle Sophie.", "My name is Sophie."],
                ["J'ai vingt-cinq ans.", "I am twenty-five years old."],
                ["Je suis canadienne.", "I am Canadian (female)."],
                ["J'habite à Montréal.", "I live in Montreal."],
              ]),
            },
            {
              type: "dialogue",
              heading: "Dialogue: meeting someone new",
              lines: [
                { speaker: "Lucas", fr: "Bonjour ! Je m'appelle Lucas. Et vous ?", en: "Hello! My name is Lucas. And you?" },
                { speaker: "Amina", fr: "Enchantée, je m'appelle Amina.", en: "Nice to meet you, my name is Amina." },
                { speaker: "Lucas", fr: "Vous êtes d'où ?", en: "Where are you from?" },
                { speaker: "Amina", fr: "Je suis marocaine, mais j'habite à Paris.", en: "I'm Moroccan, but I live in Paris." },
                { speaker: "Lucas", fr: "Très bien ! Bonne journée !", en: "Great! Have a nice day!" },
              ],
            },
            {
              type: "tip",
              body_en:
                "Enchanté is written enchantée when a woman says it — many adjectives add an -e in the feminine form.",
            },
          ],
          vocabulary: [
            { fr: "bonjour", en: "hello / good morning", pos: "interjection" },
            { fr: "bonsoir", en: "good evening", pos: "interjection" },
            { fr: "salut", en: "hi / bye (informal)", pos: "interjection" },
            { fr: "au revoir", en: "goodbye", pos: "expression" },
            { fr: "merci", en: "thank you", pos: "interjection" },
            { fr: "s'il vous plaît", en: "please (formal)", pos: "expression" },
            { fr: "enchanté(e)", en: "nice to meet you", pos: "adjective" },
            { fr: "comment ça va ?", en: "how are you?", pos: "expression", example_fr: "Bonjour Marc, comment ça va ?", example_en: "Hello Marc, how are you?" },
          ],
          practice: [
            mcq("q1", "Quelle salutation utilise-t-on le soir ?", "Which greeting do you use in the evening?", [["Bonjour", "Hello"], ["Bonsoir", "Good evening"], ["Salut", "Hi"]], 1, "Bonsoir is used from the evening onwards."),
            fill("q2", "Je ___ Pierre. (my name is)", "My name is Pierre.", ["m'appelle", "m’appelle"], "S'appeler: je m'appelle = my name is."),
            tf("q3", "On utilise « tu » avec un policier.", "You use 'tu' with a police officer.", false, "Use the formal vous with officials and strangers."),
          ],
        },
      },
      {
        slug: "etre-avoir",
        title: "The Verbs être and avoir",
        title_fr: "Les verbes être et avoir",
        summary: "Conjugate the two most important French verbs and use them in everyday sentences.",
        duration_min: 15,
        content: {
          intro_en:
            "Être (to be) and avoir (to have) are irregular, extremely frequent, and also serve as helpers to build past tenses. Learn them by heart.",
          sections: [
            {
              type: "table",
              heading: "Present tense",
              columns: ["Pronoun", "être (to be)", "avoir (to have)"],
              rows: [
                ["je / j'", "je suis", "j'ai"],
                ["tu", "tu es", "tu as"],
                ["il / elle / on", "il est", "il a"],
                ["nous", "nous sommes", "nous avons"],
                ["vous", "vous êtes", "vous avez"],
                ["ils / elles", "ils sont", "ils ont"],
              ],
              note_en: "Je becomes j' before a vowel: j'ai, not je ai.",
            },
            {
              type: "text",
              heading: "Where English uses 'to be', French often uses avoir",
              body_en: "Age, hunger, thirst, feeling hot or cold, and fear use avoir in French.",
              examples: bis([
                ["J'ai trente ans.", "I am thirty years old."],
                ["Nous avons faim.", "We are hungry."],
                ["Tu as froid ?", "Are you cold?"],
                ["Elle a peur des chiens.", "She is afraid of dogs."],
              ]),
            },
            {
              type: "text",
              heading: "Using être",
              body_en: "Être describes identity, nationality, profession, location and characteristics.",
              examples: bis([
                ["Je suis étudiant.", "I am a student."],
                ["Vous êtes très gentil.", "You are very kind."],
                ["Ils sont à la maison.", "They are at home."],
              ]),
            },
            { type: "tip", body_en: "With professions, French drops the article: je suis infirmière (I am a nurse), not je suis une infirmière." },
          ],
          vocabulary: [
            { fr: "avoir faim", en: "to be hungry", pos: "expression" },
            { fr: "avoir soif", en: "to be thirsty", pos: "expression" },
            { fr: "avoir chaud", en: "to be hot", pos: "expression" },
            { fr: "avoir froid", en: "to be cold", pos: "expression" },
            { fr: "avoir peur", en: "to be afraid", pos: "expression" },
            { fr: "étudiant(e)", en: "student", pos: "noun" },
            { fr: "fatigué(e)", en: "tired", pos: "adjective", example_fr: "Je suis fatigué ce soir.", example_en: "I'm tired tonight." },
          ],
          practice: [
            fill("q1", "Nous ___ canadiens. (être)", "We are Canadian.", ["sommes"], "Nous sommes — first person plural of être."),
            fill("q2", "Elles ___ deux enfants. (avoir)", "They have two children.", ["ont"], "Ils/elles ont."),
            mcq("q3", "Comment dit-on « I am 20 years old » ?", "How do you say 'I am 20 years old'?", [["Je suis vingt ans.", "—"], ["J'ai vingt ans.", "—"], ["Je fais vingt ans.", "—"]], 1, "Age uses avoir: j'ai vingt ans."),
            fill("q4", "Vous ___ fatigués ? (être)", "Are you tired?", ["êtes", "etes"], "Vous êtes."),
          ],
        },
      },
      {
        slug: "articles-gender",
        title: "Articles & Gender",
        title_fr: "Les articles et le genre",
        summary: "Every French noun is masculine or feminine. Learn definite, indefinite and partitive articles.",
        duration_min: 14,
        content: {
          intro_en:
            "Always learn a noun together with its article — the article tells you the gender. There are few reliable rules, but some endings help.",
          sections: [
            {
              type: "table",
              heading: "The articles",
              columns: ["", "Masculine", "Feminine", "Plural"],
              rows: [
                ["Definite (the)", "le / l'", "la / l'", "les"],
                ["Indefinite (a, some)", "un", "une", "des"],
                ["Partitive (some)", "du / de l'", "de la / de l'", "des"],
              ],
              note_en: "Le and la become l' before a vowel or silent h: l'ami, l'école, l'hôtel.",
            },
            {
              type: "text",
              heading: "Partitive articles for uncountable things",
              body_en: "Use du / de la / de l' for an unspecified quantity of food, drink or abstract things. After a negation, they all become de (d').",
              examples: bis([
                ["Je bois du café.", "I drink (some) coffee."],
                ["Elle mange de la soupe.", "She eats (some) soup."],
                ["Je ne bois pas de café.", "I don't drink coffee."],
              ]),
            },
            {
              type: "text",
              heading: "Helpful gender endings",
              body_en: "Usually feminine: -tion, -sion, -té, -ette, -ure, -ence. Usually masculine: -ment, -age, -eau, -isme, -oir.",
              examples: bis([
                ["la nation, la liberté, la voiture", "the nation, freedom, the car"],
                ["le moment, le fromage, le bureau", "the moment, the cheese, the office"],
              ]),
            },
          ],
          vocabulary: [
            { fr: "le livre", en: "the book", pos: "noun (m)" },
            { fr: "la maison", en: "the house", pos: "noun (f)" },
            { fr: "l'eau", en: "the water", pos: "noun (f)" },
            { fr: "le pain", en: "the bread", pos: "noun (m)" },
            { fr: "la voiture", en: "the car", pos: "noun (f)" },
            { fr: "le fromage", en: "the cheese", pos: "noun (m)" },
          ],
          practice: [
            mcq("q1", "___ voiture est rouge.", "The car is red.", [["Le", "masc."], ["La", "fem."], ["L'", "elided"]], 1, "Voiture ends in -ure → feminine: la voiture."),
            fill("q2", "Je voudrais ___ pain. (some)", "I would like some bread.", ["du"], "Pain is masculine → du pain."),
            fill("q3", "Je n'ai pas ___ voiture.", "I don't have a car.", ["de"], "After a negation, un/une/des become de."),
            mcq("q4", "Quel mot est masculin ?", "Which word is masculine?", [["liberté", "freedom"], ["fromage", "cheese"], ["nation", "nation"]], 1, "-age words are usually masculine: le fromage."),
          ],
        },
      },
      {
        slug: "numbers-dates-time",
        title: "Numbers, Dates & Time",
        title_fr: "Nombres, dates et heure",
        summary: "Count to 100, say the date and tell the time.",
        duration_min: 15,
        content: {
          intro_en:
            "French numbers are logical up to 69, then use a base-20 system: 70 is soixante-dix (sixty-ten) and 80 is quatre-vingts (four twenties).",
          sections: [
            {
              type: "table",
              heading: "Key numbers",
              columns: ["Number", "French", "Literally"],
              rows: [
                ["1 / 2 / 3", "un / deux / trois", ""],
                ["10 / 11 / 16", "dix / onze / seize", ""],
                ["20 / 21 / 22", "vingt / vingt et un / vingt-deux", ""],
                ["70", "soixante-dix", "sixty-ten"],
                ["71", "soixante et onze", "sixty and eleven"],
                ["80", "quatre-vingts", "four twenties"],
                ["90", "quatre-vingt-dix", "four twenties ten"],
                ["100", "cent", ""],
              ],
              note_en: "In Belgium and Switzerland you will also hear septante (70) and nonante (90).",
            },
            {
              type: "text",
              heading: "Dates",
              body_en: "Use le + number + month. Only the first day of the month uses an ordinal: le premier. Days and months are not capitalised.",
              examples: bis([
                ["Nous sommes le 14 juillet.", "It is July 14th."],
                ["Mon anniversaire, c'est le premier mars.", "My birthday is March 1st."],
                ["Lundi, je travaille.", "On Monday, I work."],
              ]),
            },
            {
              type: "text",
              heading: "Telling the time",
              body_en: "Il est … heure(s). The 24-hour clock is common for schedules. Use et quart (quarter past), et demie (half past) and moins le quart (quarter to).",
              examples: bis([
                ["Il est huit heures.", "It is eight o'clock."],
                ["Il est dix heures et demie.", "It is half past ten."],
                ["Le train part à 18 h 45.", "The train leaves at 6:45 pm."],
                ["Il est midi moins le quart.", "It is a quarter to noon."],
              ]),
            },
          ],
          vocabulary: [
            { fr: "lundi", en: "Monday", pos: "noun" },
            { fr: "mardi", en: "Tuesday", pos: "noun" },
            { fr: "mercredi", en: "Wednesday", pos: "noun" },
            { fr: "jeudi", en: "Thursday", pos: "noun" },
            { fr: "vendredi", en: "Friday", pos: "noun" },
            { fr: "samedi", en: "Saturday", pos: "noun" },
            { fr: "dimanche", en: "Sunday", pos: "noun" },
            { fr: "l'heure", en: "the hour / time", pos: "noun (f)", example_fr: "Quelle heure est-il ?", example_en: "What time is it?" },
          ],
          practice: [
            mcq("q1", "Comment dit-on 80 ?", "How do you say 80?", [["huitante", "—"], ["quatre-vingts", "—"], ["soixante-vingt", "—"]], 1, "In France, 80 = quatre-vingts."),
            fill("q2", "Il est neuf heures et ___. (9:30)", "It is half past nine.", ["demie"], "Et demie = half past."),
            tf("q3", "En français, les mois prennent une majuscule.", "In French, months are capitalised.", false, "Months and days are written in lowercase."),
            fill("q4", "Aujourd'hui, c'est le ___ mai. (1st)", "Today is May 1st.", ["premier", "1er"], "Only the first of the month uses an ordinal: le premier."),
          ],
        },
      },
      {
        slug: "regular-er-verbs",
        title: "Regular -er Verbs (Present)",
        title_fr: "Les verbes en -er au présent",
        summary: "About 90% of French verbs end in -er. Learn the pattern once and use it everywhere.",
        duration_min: 12,
        content: {
          intro_en: "Remove -er from the infinitive and add the endings -e, -es, -e, -ons, -ez, -ent. The endings -e, -es and -ent are silent!",
          sections: [
            {
              type: "table",
              heading: "parler (to speak)",
              columns: ["Pronoun", "Form", "Pronunciation hint"],
              rows: [
                ["je", "parle", "parl"],
                ["tu", "parles", "parl"],
                ["il / elle / on", "parle", "parl"],
                ["nous", "parlons", "parl-ON"],
                ["vous", "parlez", "parl-AY"],
                ["ils / elles", "parlent", "parl"],
              ],
            },
            {
              type: "text",
              heading: "Common -er verbs",
              body_en: "These verbs all follow the same pattern.",
              examples: bis([
                ["J'aime la musique.", "I like music."],
                ["Nous habitons à Lyon.", "We live in Lyon."],
                ["Vous travaillez le samedi ?", "Do you work on Saturdays?"],
                ["Ils regardent un film.", "They are watching a film."],
              ]),
            },
            {
              type: "tip",
              body_en: "The French present tense covers both 'I speak' and 'I am speaking'. There is no separate continuous form.",
            },
            { type: "text", heading: "Negation", body_en: "Wrap the verb with ne … pas. Ne becomes n' before a vowel.", examples: bis([["Je ne parle pas allemand.", "I don't speak German."], ["Elle n'aime pas le café.", "She doesn't like coffee."]]) },
          ],
          vocabulary: [
            { fr: "parler", en: "to speak", pos: "verb" },
            { fr: "aimer", en: "to like / love", pos: "verb" },
            { fr: "habiter", en: "to live (reside)", pos: "verb" },
            { fr: "travailler", en: "to work", pos: "verb" },
            { fr: "regarder", en: "to watch / look at", pos: "verb" },
            { fr: "écouter", en: "to listen to", pos: "verb" },
            { fr: "manger", en: "to eat", pos: "verb", example_fr: "Nous mangeons à midi.", example_en: "We eat at noon." },
          ],
          practice: [
            fill("q1", "Tu ___ français ? (parler)", "Do you speak French?", ["parles"], "Tu → -es: tu parles."),
            fill("q2", "Nous ___ la radio. (écouter)", "We listen to the radio.", ["écoutons", "ecoutons"], "Nous → -ons."),
            mcq("q3", "Quelle forme est correcte ?", "Which form is correct?", [["Ils travaillons", "—"], ["Ils travaillent", "—"], ["Ils travaillez", "—"]], 1, "Ils/elles → -ent (silent)."),
            fill("q4", "Je ___ aime pas le thé.", "I don't like tea.", ["n'", "n’"], "Ne becomes n' before a vowel: je n'aime pas."),
          ],
        },
      },
    ],
  },

  // ───────────────────────────── A2 ─────────────────────────────
  {
    slug: "everyday-french",
    title: "Everyday French",
    title_fr: "Le français au quotidien",
    description: "Talk about the past, order at a restaurant, find your way around town and describe your daily routine.",
    level: "A2",
    category: "general",
    color: "emerald",
    lessons: [
      {
        slug: "passe-compose",
        title: "The Passé Composé",
        title_fr: "Le passé composé",
        summary: "Talk about completed actions in the past with avoir or être + past participle.",
        duration_min: 18,
        content: {
          intro_en: "The passé composé = auxiliary (avoir or être) in the present + past participle. It describes completed actions: 'I ate', 'I have eaten'.",
          sections: [
            {
              type: "table",
              heading: "Forming past participles",
              columns: ["Infinitive ending", "Participle", "Example"],
              rows: [
                ["-er", "-é", "manger → mangé"],
                ["-ir", "-i", "finir → fini"],
                ["-re", "-u", "vendre → vendu"],
                ["irregular", "—", "faire → fait, prendre → pris, voir → vu, avoir → eu, être → été"],
              ],
            },
            {
              type: "text",
              heading: "Verbs that use être",
              body_en: "Movement verbs (aller, venir, partir, arriver, entrer, sortir, monter, descendre, naître, mourir, rester, tomber, retourner…) and all reflexive verbs use être. The participle then agrees with the subject.",
              examples: bis([
                ["Elle est partie à huit heures.", "She left at eight o'clock."],
                ["Nous sommes allés au cinéma.", "We went to the cinema."],
                ["Je me suis levé tôt.", "I got up early."],
              ]),
            },
            {
              type: "text",
              heading: "Most verbs use avoir",
              body_en: "With avoir, the participle normally does not agree with the subject.",
              examples: bis([
                ["J'ai mangé une pizza.", "I ate a pizza."],
                ["Ils ont fini leurs devoirs.", "They finished their homework."],
                ["Tu as vu ce film ?", "Have you seen this film?"],
              ]),
            },
            { type: "tip", body_en: "Negation wraps the auxiliary: je n'ai pas mangé, elle n'est pas venue." },
          ],
          vocabulary: [
            { fr: "hier", en: "yesterday", pos: "adverb" },
            { fr: "la semaine dernière", en: "last week", pos: "expression" },
            { fr: "déjà", en: "already", pos: "adverb" },
            { fr: "pas encore", en: "not yet", pos: "expression" },
            { fr: "il y a deux jours", en: "two days ago", pos: "expression" },
            { fr: "le week-end dernier", en: "last weekend", pos: "expression" },
          ],
          practice: [
            fill("q1", "Hier, j'___ regardé un film. (avoir)", "Yesterday I watched a film.", ["ai"], "J'ai regardé."),
            mcq("q2", "Elle ___ allée au marché.", "She went to the market.", [["a", "has"], ["est", "is"], ["était", "was"]], 1, "Aller uses être: elle est allée."),
            fill("q3", "Nous avons ___ le travail. (finir)", "We finished the work.", ["fini"], "-ir verbs → -i."),
            tf("q4", "« Ils sont arrivés » est correct.", "'Ils sont arrivés' is correct.", true, "Arriver uses être, and the participle agrees: arrivés."),
          ],
        },
      },
      {
        slug: "restaurant-cafe",
        title: "At the Restaurant & Café",
        title_fr: "Au restaurant et au café",
        summary: "Order food and drinks politely, ask for the bill and handle common situations.",
        duration_min: 12,
        content: {
          intro_en: "Politeness matters in French restaurants. Use je voudrais (I would like) rather than je veux (I want), and always greet the staff with bonjour.",
          sections: [
            {
              type: "dialogue",
              heading: "Ordering a meal",
              lines: [
                { speaker: "Serveur", fr: "Bonsoir ! Vous avez choisi ?", en: "Good evening! Have you decided?" },
                { speaker: "Cliente", fr: "Oui, je voudrais le menu du jour, s'il vous plaît.", en: "Yes, I'd like the set menu of the day, please." },
                { speaker: "Serveur", fr: "Très bien. Et comme boisson ?", en: "Very good. And to drink?" },
                { speaker: "Cliente", fr: "Une carafe d'eau et un verre de vin rouge.", en: "A jug of tap water and a glass of red wine." },
                { speaker: "Serveur", fr: "La cuisson de la viande ?", en: "How would you like the meat cooked?" },
                { speaker: "Cliente", fr: "À point, s'il vous plaît.", en: "Medium, please." },
              ],
            },
            {
              type: "text",
              heading: "Useful requests",
              body_en: "These phrases cover most restaurant situations.",
              examples: bis([
                ["Une table pour deux, s'il vous plaît.", "A table for two, please."],
                ["Qu'est-ce que vous me conseillez ?", "What do you recommend?"],
                ["Je suis allergique aux noix.", "I am allergic to nuts."],
                ["L'addition, s'il vous plaît.", "The bill, please."],
                ["Est-ce que je peux payer par carte ?", "Can I pay by card?"],
              ]),
            },
            { type: "tip", body_en: "In France, service is included in the price (service compris). Leaving a little extra is appreciated but optional." },
          ],
          vocabulary: [
            { fr: "l'entrée", en: "the starter", pos: "noun (f)" },
            { fr: "le plat principal", en: "the main course", pos: "noun (m)" },
            { fr: "le dessert", en: "the dessert", pos: "noun (m)" },
            { fr: "l'addition", en: "the bill", pos: "noun (f)" },
            { fr: "le serveur / la serveuse", en: "the waiter / waitress", pos: "noun" },
            { fr: "saignant / à point / bien cuit", en: "rare / medium / well done", pos: "adjective" },
          ],
          practice: [
            mcq("q1", "Quelle phrase est la plus polie ?", "Which sentence is the most polite?", [["Je veux un café.", "I want a coffee."], ["Je voudrais un café, s'il vous plaît.", "I'd like a coffee, please."], ["Un café !", "A coffee!"]], 1, "Je voudrais + s'il vous plaît is polite."),
            fill("q2", "L'___, s'il vous plaît. (the bill)", "The bill, please.", ["addition"], "L'addition = the bill."),
            tf("q3", "« Bien cuit » signifie que la viande est très cuite.", "'Bien cuit' means the meat is well done.", true, "Bien cuit = well done."),
          ],
        },
      },
      {
        slug: "directions-transport",
        title: "Getting Around Town",
        title_fr: "Se déplacer en ville",
        summary: "Ask for and give directions, and use public transport.",
        duration_min: 13,
        content: {
          intro_en: "Use excusez-moi to get someone's attention, then ask où est … ? (where is …?) or pour aller à … ? (how do I get to …?).",
          sections: [
            {
              type: "text",
              heading: "Asking the way",
              body_en: "Directions in French are usually given in the imperative (tournez, allez, prenez).",
              examples: bis([
                ["Excusez-moi, où est la gare ?", "Excuse me, where is the train station?"],
                ["Allez tout droit, puis tournez à gauche.", "Go straight ahead, then turn left."],
                ["Prenez la deuxième rue à droite.", "Take the second street on the right."],
                ["C'est à cinq minutes à pied.", "It's a five-minute walk."],
              ]),
            },
            {
              type: "text",
              heading: "Public transport",
              body_en: "Use en for vehicles you sit inside (en bus, en train, en métro) and à for those you ride on (à vélo, à pied).",
              examples: bis([
                ["Je vais au travail en métro.", "I go to work by metro."],
                ["Un aller-retour pour Lyon, s'il vous plaît.", "A return ticket to Lyon, please."],
                ["Le prochain bus passe dans dix minutes.", "The next bus comes in ten minutes."],
              ]),
            },
          ],
          vocabulary: [
            { fr: "à gauche", en: "to the left", pos: "expression" },
            { fr: "à droite", en: "to the right", pos: "expression" },
            { fr: "tout droit", en: "straight ahead", pos: "expression" },
            { fr: "le carrefour", en: "the intersection", pos: "noun (m)" },
            { fr: "en face de", en: "opposite", pos: "preposition" },
            { fr: "à côté de", en: "next to", pos: "preposition" },
            { fr: "un billet", en: "a ticket", pos: "noun (m)" },
          ],
          practice: [
            mcq("q1", "« Turn right » se dit :", "'Turn right' is:", [["Tournez à gauche", "Turn left"], ["Tournez à droite", "Turn right"], ["Allez tout droit", "Go straight"]], 1, "À droite = right."),
            fill("q2", "Je vais à l'école ___ pied.", "I walk to school.", ["à", "a"], "À pied = on foot."),
            fill("q3", "La pharmacie est en ___ de la banque. (opposite)", "The pharmacy is opposite the bank.", ["face"], "En face de = opposite."),
          ],
        },
      },
      {
        slug: "routine-futur-proche",
        title: "Daily Routine & the Near Future",
        title_fr: "La routine et le futur proche",
        summary: "Use reflexive verbs to describe your day and aller + infinitive for plans.",
        duration_min: 14,
        content: {
          intro_en: "Reflexive verbs (se lever, se coucher…) describe actions done to oneself. The futur proche (aller + infinitive) expresses near-future plans, like 'going to' in English.",
          sections: [
            {
              type: "table",
              heading: "se lever (to get up)",
              columns: ["Pronoun", "Form"],
              rows: [["je", "me lève"], ["tu", "te lèves"], ["il / elle", "se lève"], ["nous", "nous levons"], ["vous", "vous levez"], ["ils / elles", "se lèvent"]],
            },
            {
              type: "text",
              heading: "Describing your day",
              body_en: "Link your actions with d'abord (first), ensuite (then), puis (next), enfin (finally).",
              examples: bis([
                ["D'abord, je me réveille à sept heures.", "First, I wake up at seven."],
                ["Ensuite, je me douche et je m'habille.", "Then I shower and get dressed."],
                ["Le soir, je me couche vers vingt-trois heures.", "In the evening, I go to bed around 11 pm."],
              ]),
            },
            {
              type: "text",
              heading: "The near future: aller + infinitive",
              body_en: "Conjugate aller (vais, vas, va, allons, allez, vont) and add an infinitive.",
              examples: bis([
                ["Je vais étudier ce soir.", "I'm going to study tonight."],
                ["Nous allons partir en vacances.", "We're going to go on holiday."],
                ["Il va pleuvoir demain.", "It's going to rain tomorrow."],
              ]),
            },
          ],
          vocabulary: [
            { fr: "se réveiller", en: "to wake up", pos: "verb" },
            { fr: "se lever", en: "to get up", pos: "verb" },
            { fr: "se doucher", en: "to shower", pos: "verb" },
            { fr: "s'habiller", en: "to get dressed", pos: "verb" },
            { fr: "se coucher", en: "to go to bed", pos: "verb" },
            { fr: "d'abord / ensuite / enfin", en: "first / then / finally", pos: "adverbs" },
          ],
          practice: [
            fill("q1", "Nous ___ levons à six heures.", "We get up at six.", ["nous"], "Nous nous levons — the reflexive pronoun matches the subject."),
            fill("q2", "Demain, je ___ visiter le musée. (aller)", "Tomorrow I'm going to visit the museum.", ["vais"], "Je vais + infinitive."),
            mcq("q3", "Ils ___ partir ce soir.", "They are going to leave tonight.", [["vont", "—"], ["allons", "—"], ["va", "—"]], 0, "Ils vont."),
          ],
        },
      },
    ],
  },

  // ───────────────────────────── B1 ─────────────────────────────
  {
    slug: "intermediate-grammar",
    title: "Intermediate Grammar",
    title_fr: "Grammaire intermédiaire",
    description: "Master the imparfait, the future and conditional, object pronouns and an introduction to the subjunctive — the core of B1.",
    level: "B1",
    category: "general",
    color: "violet",
    lessons: [
      {
        slug: "imparfait-vs-passe-compose",
        title: "Imparfait vs Passé Composé",
        title_fr: "L'imparfait ou le passé composé ?",
        summary: "Choose correctly between the two main past tenses when telling a story.",
        duration_min: 18,
        content: {
          intro_en: "The imparfait sets the scene (background, habits, descriptions); the passé composé moves the story forward (specific, completed events).",
          sections: [
            {
              type: "text",
              heading: "Forming the imparfait",
              body_en: "Take the nous form of the present, remove -ons, add -ais, -ais, -ait, -ions, -iez, -aient. Only être is irregular: j'étais.",
              examples: bis([
                ["nous finissons → je finissais", "we finish → I was finishing"],
                ["nous prenons → il prenait", "we take → he was taking"],
                ["être → nous étions", "to be → we were"],
              ]),
            },
            {
              type: "table",
              heading: "When to use which",
              columns: ["Imparfait", "Passé composé"],
              rows: [
                ["Description, background", "Specific event"],
                ["Habit in the past (used to)", "Action that happened once"],
                ["Ongoing action interrupted…", "…by a sudden event"],
                ["Feelings, states, weather, age", "Change of state at a precise moment"],
              ],
            },
            {
              type: "text",
              heading: "In a story",
              body_en: "Notice how the two tenses work together.",
              examples: bis([
                ["Il faisait beau et je me promenais dans le parc.", "The weather was nice and I was walking in the park."],
                ["Soudain, j'ai entendu un cri.", "Suddenly, I heard a scream."],
                ["Quand j'étais petit, je jouais au foot tous les samedis.", "When I was little, I used to play football every Saturday."],
              ]),
            },
            { type: "tip", body_en: "Signal words: tous les jours, souvent, d'habitude → imparfait. Soudain, tout à coup, un jour, hier → passé composé." },
          ],
          vocabulary: [
            { fr: "soudain", en: "suddenly", pos: "adverb" },
            { fr: "tout à coup", en: "all of a sudden", pos: "expression" },
            { fr: "d'habitude", en: "usually", pos: "expression" },
            { fr: "autrefois", en: "in the past / formerly", pos: "adverb" },
            { fr: "pendant que", en: "while", pos: "conjunction" },
          ],
          practice: [
            mcq("q1", "Quand j'étais enfant, je ___ à la campagne.", "When I was a child, I lived in the countryside.", [["ai habité", "PC"], ["habitais", "imparfait"]], 1, "A long-lasting state/habit in the past → imparfait."),
            mcq("q2", "Je lisais quand le téléphone ___ .", "I was reading when the phone rang.", [["sonnait", "imparfait"], ["a sonné", "PC"]], 1, "A sudden event interrupting a background action → passé composé."),
            fill("q3", "Il ___ beau hier matin. (faire, imparfait)", "The weather was nice yesterday morning.", ["faisait"], "Weather description → imparfait: il faisait."),
          ],
        },
      },
      {
        slug: "futur-conditionnel",
        title: "Future Tense & Conditional",
        title_fr: "Le futur simple et le conditionnel",
        summary: "Make predictions and promises, express wishes, give polite advice and form hypotheses.",
        duration_min: 16,
        content: {
          intro_en: "Both tenses use the same stem (usually the infinitive). The future adds -ai, -as, -a, -ons, -ez, -ont; the conditional adds the imparfait endings -ais, -ais, -ait, -ions, -iez, -aient.",
          sections: [
            {
              type: "table",
              heading: "Irregular stems (shared by both tenses)",
              columns: ["Verb", "Stem", "Future", "Conditional"],
              rows: [
                ["être", "ser-", "je serai", "je serais"],
                ["avoir", "aur-", "j'aurai", "j'aurais"],
                ["aller", "ir-", "j'irai", "j'irais"],
                ["faire", "fer-", "je ferai", "je ferais"],
                ["pouvoir", "pourr-", "je pourrai", "je pourrais"],
                ["vouloir", "voudr-", "je voudrai", "je voudrais"],
                ["venir", "viendr-", "je viendrai", "je viendrais"],
              ],
            },
            {
              type: "text",
              heading: "Hypotheses with si",
              body_en: "Si + present → future (real possibility). Si + imparfait → conditional (imaginary situation). Never put the future or conditional directly after si.",
              examples: bis([
                ["S'il fait beau, nous irons à la plage.", "If the weather is nice, we will go to the beach."],
                ["Si j'avais de l'argent, je voyagerais.", "If I had money, I would travel."],
                ["Vous devriez vous reposer.", "You should rest."],
              ]),
            },
          ],
          vocabulary: [
            { fr: "l'année prochaine", en: "next year", pos: "expression" },
            { fr: "dans dix ans", en: "in ten years", pos: "expression" },
            { fr: "à l'avenir", en: "in the future", pos: "expression" },
            { fr: "devoir (je devrais)", en: "should", pos: "verb" },
            { fr: "à ta place", en: "if I were you", pos: "expression" },
          ],
          practice: [
            fill("q1", "L'année prochaine, je ___ au Canada. (aller, futur)", "Next year I will go to Canada.", ["irai"], "Aller → ir- : j'irai."),
            mcq("q2", "Si j'étais riche, j'___ une maison.", "If I were rich, I would buy a house.", [["achète", "present"], ["achèterai", "future"], ["achèterais", "conditional"]], 2, "Si + imparfait → conditional."),
            fill("q3", "Tu ___ venir avec nous ? (pouvoir, conditionnel)", "Could you come with us?", ["pourrais"], "Pouvoir → pourr- + -ais."),
          ],
        },
      },
      {
        slug: "object-pronouns",
        title: "Object Pronouns, y and en",
        title_fr: "Les pronoms COD, COI, y et en",
        summary: "Avoid repetition by replacing nouns with pronouns placed before the verb.",
        duration_min: 18,
        content: {
          intro_en: "French object pronouns go before the conjugated verb (or before the infinitive when there is one).",
          sections: [
            {
              type: "table",
              heading: "The pronouns",
              columns: ["Type", "Replaces", "Pronouns"],
              rows: [
                ["COD (direct)", "verb + noun (no preposition)", "me, te, le, la, nous, vous, les"],
                ["COI (indirect)", "verb + à + person", "me, te, lui, nous, vous, leur"],
                ["y", "à + place / thing", "y"],
                ["en", "de + noun / quantity", "en"],
              ],
            },
            {
              type: "text",
              heading: "Examples",
              body_en: "Compare the full sentence with the pronoun version.",
              examples: bis([
                ["Je vois Marie. → Je la vois.", "I see Marie. → I see her."],
                ["Je parle à mes parents. → Je leur parle.", "I talk to my parents. → I talk to them."],
                ["Je vais à Paris. → J'y vais.", "I'm going to Paris. → I'm going there."],
                ["Tu veux du thé ? → Oui, j'en veux.", "Do you want some tea? → Yes, I want some."],
                ["Je vais le faire demain.", "I'm going to do it tomorrow."],
              ]),
            },
            { type: "tip", body_en: "In the passé composé, a COD placed before avoir makes the participle agree: Les lettres ? Je les ai écrites." },
          ],
          vocabulary: [
            { fr: "téléphoner à quelqu'un", en: "to phone someone", pos: "verb" },
            { fr: "penser à", en: "to think about", pos: "verb" },
            { fr: "avoir besoin de", en: "to need", pos: "expression" },
            { fr: "s'occuper de", en: "to take care of", pos: "verb" },
          ],
          practice: [
            mcq("q1", "Tu téléphones à ta sœur ? — Oui, je ___ téléphone.", "Are you calling your sister? — Yes, I'm calling her.", [["la", "her (direct)"], ["lui", "to her"], ["leur", "to them"]], 1, "Téléphoner à → COI: lui."),
            fill("q2", "Tu as des frères ? — Oui, j'___ ai deux.", "Do you have brothers? — Yes, I have two (of them).", ["en"], "En replaces a quantity."),
            fill("q3", "Vous allez au bureau ? — Oui, nous ___ allons.", "Are you going to the office? — Yes, we're going there.", ["y"], "Y replaces à + place."),
          ],
        },
      },
      {
        slug: "subjonctif-intro",
        title: "Introduction to the Subjunctive",
        title_fr: "Introduction au subjonctif",
        summary: "Use the subjunctive after expressions of necessity, wish, emotion and doubt.",
        duration_min: 18,
        content: {
          intro_en: "The subjunctive appears after que when the main clause expresses necessity, will, emotion or doubt — and the two clauses have different subjects.",
          sections: [
            {
              type: "text",
              heading: "Formation",
              body_en: "Take the ils form of the present, remove -ent, add -e, -es, -e, -ions, -iez, -ent.",
              examples: bis([
                ["ils parlent → que je parle", "they speak → that I speak"],
                ["ils finissent → que tu finisses", "they finish → that you finish"],
                ["ils prennent → qu'il prenne", "they take → that he take"],
              ]),
            },
            {
              type: "table",
              heading: "Key irregulars",
              columns: ["Verb", "que je…", "que nous…"],
              rows: [
                ["être", "sois", "soyons"],
                ["avoir", "aie", "ayons"],
                ["faire", "fasse", "fassions"],
                ["aller", "aille", "allions"],
                ["pouvoir", "puisse", "puissions"],
                ["savoir", "sache", "sachions"],
              ],
            },
            {
              type: "text",
              heading: "Triggers",
              body_en: "Il faut que, je veux que, je suis content(e) que, bien que, avant que, pour que…",
              examples: bis([
                ["Il faut que tu fasses tes devoirs.", "You have to do your homework."],
                ["Je veux que vous veniez.", "I want you to come."],
                ["Bien qu'il soit fatigué, il travaille.", "Although he is tired, he is working."],
              ]),
            },
            { type: "tip", body_en: "Je pense que and je crois que take the indicative; je ne pense pas que takes the subjunctive." },
          ],
          vocabulary: [
            { fr: "il faut que", en: "it is necessary that", pos: "expression" },
            { fr: "bien que", en: "although", pos: "conjunction" },
            { fr: "pour que", en: "so that", pos: "conjunction" },
            { fr: "avant que", en: "before", pos: "conjunction" },
            { fr: "il est important que", en: "it is important that", pos: "expression" },
          ],
          practice: [
            fill("q1", "Il faut que tu ___ patient. (être)", "You have to be patient.", ["sois"], "Être → que tu sois."),
            mcq("q2", "Je pense qu'il ___ raison.", "I think he is right.", [["a", "indicative"], ["ait", "subjunctive"]], 0, "Je pense que (affirmative) → indicative."),
            fill("q3", "Je veux que nous ___ ensemble. (partir)", "I want us to leave together.", ["partions"], "Que nous partions."),
          ],
        },
      },
    ],
  },
];
