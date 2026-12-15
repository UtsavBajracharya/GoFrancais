// Common French words → English. Used for instant click-to-translate before
// falling back to the external translation API. Format: "french|english|pos".
const RAW = `
le|the (m)|article
la|the (f)|article
les|the (pl)|article
l'|the|article
un|a / one (m)|article
une|a / one (f)|article
des|some / of the|article
du|some / of the (m)|article
de|of / from|preposition
d'|of / from|preposition
à|to / at / in|preposition
au|to the / at the (m)|preposition
aux|to the / at the (pl)|preposition
en|in / some of it|preposition
dans|in / inside|preposition
sur|on|preposition
sous|under|preposition
avec|with|preposition
sans|without|preposition
pour|for / in order to|preposition
par|by / through|preposition
chez|at the home of|preposition
vers|towards / around|preposition
pendant|during|preposition
depuis|since / for|preposition
avant|before|preposition
après|after|preposition
entre|between|preposition
selon|according to|preposition
malgré|despite|preposition
et|and|conjunction
ou|or|conjunction
où|where|adverb
mais|but|conjunction
donc|so / therefore|conjunction
car|because|conjunction
parce|because (parce que)|conjunction
que|that / than / what|conjunction
qu'|that / than|conjunction
qui|who / which|pronoun
quand|when|adverb
comment|how|adverb
pourquoi|why|adverb
combien|how much / how many|adverb
quel|which / what (m)|adjective
quelle|which / what (f)|adjective
si|if / so / yes (to a negative question)|conjunction
comme|like / as|conjunction
puis|then|adverb
ensuite|then / next|adverb
enfin|finally|adverb
aussi|also / too|adverb
très|very|adverb
trop|too / too much|adverb
beaucoup|a lot / much|adverb
peu|little / few|adverb
plus|more / no longer|adverb
moins|less|adverb
bien|well / good|adverb
mal|badly|adverb
déjà|already|adverb
encore|still / again|adverb
toujours|always / still|adverb
jamais|never|adverb
souvent|often|adverb
parfois|sometimes|adverb
ici|here|adverb
là|there|adverb
maintenant|now|adverb
aujourd'hui|today|adverb
demain|tomorrow|adverb
hier|yesterday|adverb
tôt|early|adverb
tard|late|adverb
vite|quickly|adverb
ne|not (ne … pas)|adverb
n'|not (n' … pas)|adverb
pas|not|adverb
oui|yes|adverb
non|no|adverb
je|I|pronoun
j'|I|pronoun
tu|you (informal)|pronoun
il|he / it|pronoun
elle|she / it|pronoun
on|one / we / people|pronoun
nous|we / us|pronoun
vous|you (formal / plural)|pronoun
ils|they (m)|pronoun
elles|they (f)|pronoun
me|me / myself|pronoun
m'|me / myself|pronoun
te|you / yourself|pronoun
t'|you / yourself|pronoun
se|himself / herself / themselves|pronoun
s'|himself / herself / themselves|pronoun
lui|him / to him / to her|pronoun
leur|their / to them|pronoun
y|there / it|pronoun
ce|this / that / it|pronoun
c'|it / this|pronoun
cette|this / that (f)|adjective
ces|these / those|adjective
cet|this / that (m, before vowel)|adjective
mon|my (m)|adjective
ma|my (f)|adjective
mes|my (pl)|adjective
ton|your (m)|adjective
ta|your (f)|adjective
tes|your (pl)|adjective
son|his / her (m)|adjective
sa|his / her (f)|adjective
ses|his / her (pl)|adjective
notre|our|adjective
votre|your|adjective
nos|our (pl)|adjective
vos|your (pl)|adjective
tout|all / everything|adjective
tous|all (pl)|adjective
toute|all (f)|adjective
chaque|each|adjective
autre|other|adjective
même|same / even|adjective
suis|am (être)|verb
es|are (être, tu)|verb
est|is (être)|verb
sommes|are (être, nous)|verb
êtes|are (être, vous)|verb
sont|are (être, ils)|verb
ai|have (avoir, je)|verb
as|have (avoir, tu)|verb
a|has (avoir)|verb
avons|have (avoir, nous)|verb
avez|have (avoir, vous)|verb
ont|have (avoir, ils)|verb
vais|go (aller, je)|verb
vas|go (aller, tu)|verb
va|goes (aller)|verb
allons|go / let's go (aller)|verb
allez|go (aller, vous)|verb
vont|go (aller, ils)|verb
fait|does / makes / done|verb
faire|to do / to make|verb
peux|can (pouvoir)|verb
peut|can (pouvoir)|verb
pouvez|can (pouvoir, vous)|verb
veux|want (vouloir)|verb
veut|wants (vouloir)|verb
voudrais|would like|verb
dois|must (devoir)|verb
doit|must (devoir)|verb
faut|it is necessary (il faut)|verb
être|to be|verb
avoir|to have|verb
aller|to go|verb
venir|to come|verb
prendre|to take|verb
mettre|to put|verb
dire|to say|verb
voir|to see|verb
savoir|to know (a fact)|verb
connaître|to know (be familiar with)|verb
pouvoir|to be able to|verb
vouloir|to want|verb
devoir|to have to|verb
parler|to speak|verb
aimer|to like / love|verb
manger|to eat|verb
boire|to drink|verb
habiter|to live (reside)|verb
travailler|to work|verb
partir|to leave|verb
arriver|to arrive|verb
rester|to stay|verb
penser|to think|verb
trouver|to find|verb
donner|to give|verb
acheter|to buy|verb
payer|to pay|verb
chercher|to look for|verb
attendre|to wait|verb
comprendre|to understand|verb
apprendre|to learn|verb
écrire|to write|verb
lire|to read|verb
écouter|to listen|verb
regarder|to watch / look at|verb
jour|day|noun (m)
journée|day (duration)|noun (f)
semaine|week|noun (f)
mois|month|noun (m)
an|year|noun (m)
année|year (duration)|noun (f)
heure|hour / time|noun (f)
minute|minute|noun (f)
matin|morning|noun (m)
soir|evening|noun (m)
nuit|night|noun (f)
temps|time / weather|noun (m)
fois|time (occurrence)|noun (f)
homme|man|noun (m)
femme|woman / wife|noun (f)
enfant|child|noun
ami|friend (m)|noun (m)
amie|friend (f)|noun (f)
famille|family|noun (f)
père|father|noun (m)
mère|mother|noun (f)
frère|brother|noun (m)
sœur|sister|noun (f)
maison|house|noun (f)
appartement|apartment|noun (m)
ville|city / town|noun (f)
pays|country|noun (m)
rue|street|noun (f)
travail|work / job|noun (m)
école|school|noun (f)
argent|money / silver|noun (m)
eau|water|noun (f)
pain|bread|noun (m)
café|coffee / café|noun (m)
thé|tea|noun (m)
vin|wine|noun (m)
repas|meal|noun (m)
restaurant|restaurant|noun (m)
voiture|car|noun (f)
train|train|noun (m)
gare|train station|noun (f)
billet|ticket|noun (m)
livre|book|noun (m)
chose|thing|noun (f)
question|question|noun (f)
réponse|answer|noun (f)
problème|problem|noun (m)
idée|idea|noun (f)
exemple|example|noun (m)
monde|world / people|noun (m)
vie|life|noun (f)
bon|good|adjective
bonne|good (f)|adjective
mauvais|bad|adjective
grand|big / tall|adjective
grande|big / tall (f)|adjective
petit|small|adjective
petite|small (f)|adjective
nouveau|new|adjective
nouvelle|new (f) / news|adjective
vieux|old|adjective
jeune|young|adjective
beau|beautiful / handsome|adjective
belle|beautiful (f)|adjective
facile|easy|adjective
difficile|difficult|adjective
important|important|adjective
premier|first|adjective
dernier|last|adjective
prochain|next|adjective
libre|free|adjective
heureux|happy|adjective
content|pleased|adjective
fatigué|tired|adjective
merci|thank you|interjection
bonjour|hello|interjection
bonsoir|good evening|interjection
salut|hi / bye|interjection
pardon|sorry / excuse me|interjection
d'accord|OK / agreed|expression
voilà|there it is / here you go|expression
il y a|there is / there are / ago|expression
`;

export const glossary = RAW.trim()
  .split("\n")
  .map((line) => line.split("|"))
  .filter((parts) => parts.length >= 2)
  .map(([word, translation, pos = ""]) => ({
    word: word.trim().toLowerCase(),
    translation: translation.trim(),
    pos: pos.trim(),
  }));
