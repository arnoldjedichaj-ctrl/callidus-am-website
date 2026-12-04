// Redaktion von callidus A&M. Nur belegte Angaben eintragen: keine Titel,
// Abschlüsse oder Fachreviews, die es nicht gibt (siehe /quellen-methodik/).
// Wird für die Seite /redaktion/, die Autorenbox unter Artikeln und das
// Person-JSON-LD (E-E-A-T-Signal für Google und KI-Suchsysteme) genutzt.

const site = 'https://www.callidus-am.de';

export const authors = {
  'arnold-jedich': {
    id: 'arnold-jedich',
    name: 'Arnold Jedich',
    role: 'Mitgründer, Redaktion & Entwicklung',
    image: '/assets/media/about/arnold-margarita-callidus-v3.png',
    short:
      'Arnold verantwortet die Ratgeber-Redaktion von callidus A&M und entwickelt die Callidus-Apps NEXUS, MOMUS und KAIROS.',
    bio: [
      'Arnold hat callidus A&M gemeinsam mit Margarita gegründet. Er verantwortet die Ratgeber-Redaktion, die Quellenarbeit und die technische Entwicklung der Website und der Apps NEXUS, MOMUS und KAIROS.',
      'Sein Wissen zu Gesundheit, Naturheilkunde und Ernährung hat er sich autodidaktisch erarbeitet. Er ist kein Arzt. Deshalb nennt jeder Beitrag seine Quellen, sagt dazu, wie sicher die Studienlage ist, und behauptet keinen ärztlichen Fachreview, wo es keinen gibt.',
    ],
    knowsAbout: ['Ernährung', 'Mikronährstoffe', 'Stressregulation', 'Schlaf', 'Krafttraining', 'Digitale Gesundheit', 'Blockchain'],
  },
  'margarita-jedich': {
    id: 'margarita-jedich',
    name: 'Margarita Jedich',
    role: 'Mitgründerin, Naturheilkunde & ganzheitliche Ernährung',
    image: '/assets/media/about/arnold-margarita-callidus-v3.png',
    short:
      'Margarita beschäftigt sich seit über fünf Jahren intensiv mit Naturheilkunde und ganzheitlicher Ernährung.',
    bio: [
      'Margarita hat callidus A&M gemeinsam mit Arnold gegründet. Seit über fünf Jahren beschäftigt sie sich intensiv mit Naturheilkunde, ganzheitlicher Ernährung und den Werkzeugen, die uns die Natur zur Verfügung stellt.',
      'Angefangen hat alles als private Suche nach verlässlichen Antworten für die eigene Familie. Ihre Praxiserfahrung fließt in die Themenauswahl, die Produktempfehlungen und die Alltagstauglichkeit unserer Ratgeber ein.',
    ],
    knowsAbout: ['Naturheilkunde', 'Ganzheitliche Ernährung', 'Darmgesundheit', 'Familiengesundheit'],
  },
};

export const defaultArticleAuthor = authors['arnold-jedich'];

export const authorUrl = (author) => `${site}/redaktion/#${author.id}`;

export const authorJsonLd = (author) => ({
  '@type': 'Person',
  '@id': `${site}/redaktion/#${author.id}`,
  name: author.name,
  url: authorUrl(author),
  jobTitle: author.role,
  description: author.short,
  knowsAbout: author.knowsAbout,
  worksFor: { '@id': `${site}/#organization` },
});
