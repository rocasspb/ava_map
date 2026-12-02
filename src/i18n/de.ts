import type { TranslationKey } from './en';

/** German dictionary. Typing it as a full Record makes a missing key a compile error. */
export const de: Record<TranslationKey, string> = {
    'language.label': 'Sprache',
    'language.system': 'System',
    'language.en': 'English',
    'language.de': 'Deutsch',

    'mode.bulletin': 'Lagebericht',
    'mode.risk': 'Risiko',
    'mode.custom': 'Eigene',
    'mode.clean': 'Ohne',

    'risk.description':
        'Gefährliches Gelände wird anhand der untenstehenden Matrix hervorgehoben. Die Gefahrenstufe stammt aus den Lawinenproblemen im regionalen Lagebericht, unter Berücksichtigung von Höhenlage und Exposition (günstige Expositionen verringern das Risiko um 1 Punkt).',
    'risk.matrixAlt': 'Risikomatrix',

    'help.label': 'Hilfe',
    'disclaimer.title': 'Haftungsausschluss',
    'disclaimer.body':
        'Dieses Tool dient nur zur Information. Es ersetzt weder offizielle Lawinenlageberichte noch professionelle Gefahrenbeurteilungen. Du bist allein für deine Sicherheit verantwortlich; Touren im freien Gelände sind mit erheblichen Risiken verbunden.',
    'disclaimer.accept': 'Verstanden',

    'aspect.title': 'Expositionen',
    'aspect.none': 'Keine',
    'aspect.all': 'Alle',
    'aspect.N': 'N',
    'aspect.NE': 'NO',
    'aspect.E': 'O',
    'aspect.SE': 'SO',
    'aspect.S': 'S',
    'aspect.SW': 'SW',
    'aspect.W': 'W',
    'aspect.NW': 'NW',

    'elevation.band': 'Höhenbereich',
    'slope.minSteepness': 'Min. Hangneigung',
    'slope.steep': 'Steil',
    'slope.very': 'Sehr',
    'slope.extreme': 'Extrem',

    'popup.region': 'Region',
    'popup.elev': 'Höhe',
    'popup.slope': 'Neigung',
    'popup.aspect': 'Exposition',
    'popup.dangerRatings': 'Gefahrenstufen',
    'popup.level': 'Stufe',
    'popup.dangerLevel': 'Gefahrenstufe',
    'popup.elevation': 'Höhenlage',
    'popup.problems': 'Lawinenprobleme',
    'popup.frequency': 'Häufigkeit',
    'popup.size': 'Größe',
    'elevation.treeline': 'Waldgrenze',

    'danger.low': 'Gering',
    'danger.moderate': 'Mäßig',
    'danger.considerable': 'Erheblich',
    'danger.high': 'Groß',
    'danger.very_high': 'Sehr groß',
    'danger.no_rating': 'Keine Bewertung',

    'problem.new_snow': 'Neuschnee',
    'problem.wind_slab': 'Triebschnee',
    'problem.persistent_weak_layers': 'Altschnee',
    'problem.gliding_snow': 'Gleitschnee',
    'problem.wet_snow': 'Nassschnee',
    'problem.cornices': 'Wechten',
    'problem.no_distinct_avalanche_problem': 'Kein ausgeprägtes Lawinenproblem',

    'frequency.none': 'Keine',
    'frequency.few': 'Wenige',
    'frequency.some': 'Einige',
    'frequency.many': 'Viele',

    'search.placeholder': 'Orte suchen',
    'search.label': 'Orte nach Namen suchen',
    'search.clear': 'Suche löschen',
    'search.loading': 'Suche läuft…',
    'search.empty': 'Keine Orte gefunden',
    'search.error': 'Suche fehlgeschlagen. Bitte erneut versuchen.',
};
