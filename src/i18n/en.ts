/**
 * English dictionary: the source of truth for translation keys.
 * Keys for data-driven labels (danger.*, problem.*, aspect.*, frequency.*) are built from the
 * language-neutral codes in the bulletin data. Those codes are never displayed directly.
 */
export const en = {
    'language.label': 'Language',
    'language.system': 'System',
    'language.en': 'English',
    'language.de': 'Deutsch',

    'mode.bulletin': 'Bulletin',
    'mode.risk': 'Risk',
    'mode.custom': 'Custom',
    'mode.clean': 'Clean',

    'risk.description':
        'Risky terrain is highlighted based on the matrix below. Danger level is taken from the avalanche problems, listed in the regional bulletin, factoring the elevation and aspect (favorable aspects reduce the risk by 1 point).',
    'risk.matrixAlt': 'Risk Matrix',

    'help.label': 'Help',
    'disclaimer.title': 'Disclaimer',
    'disclaimer.body':
        'This tool is for informational purposes only. It does not replace official avalanche bulletins or professional danger assessments. You are solely responsible for your safety; entering the backcountry involves significant risk.',
    'disclaimer.accept': 'I Understand',

    'aspect.title': 'Aspects',
    'aspect.none': 'None',
    'aspect.all': 'All',
    'aspect.N': 'N',
    'aspect.NE': 'NE',
    'aspect.E': 'E',
    'aspect.SE': 'SE',
    'aspect.S': 'S',
    'aspect.SW': 'SW',
    'aspect.W': 'W',
    'aspect.NW': 'NW',

    'elevation.band': 'Elevation Band',
    'slope.minSteepness': 'Min Slope Steepness',
    'slope.steep': 'Steep',
    'slope.very': 'Very',
    'slope.extreme': 'Extr.',

    'popup.region': 'Region',
    'popup.elev': 'Elev',
    'popup.slope': 'Slope',
    'popup.aspect': 'Aspect',
    'popup.dangerRatings': 'Danger Ratings',
    'popup.level': 'Level',
    'popup.dangerLevel': 'Danger Level',
    'popup.elevation': 'Elevation',
    'popup.problems': 'Avalanche Problems',
    'popup.frequency': 'Frequency',
    'popup.size': 'Size',
    'elevation.treeline': 'Treeline',

    'danger.low': 'Low',
    'danger.moderate': 'Moderate',
    'danger.considerable': 'Considerable',
    'danger.high': 'High',
    'danger.very_high': 'Very High',
    'danger.no_rating': 'No Rating',

    'problem.new_snow': 'New Snow',
    'problem.wind_slab': 'Wind Slab',
    'problem.persistent_weak_layers': 'Persistent Weak Layers',
    'problem.gliding_snow': 'Gliding Snow',
    'problem.wet_snow': 'Wet Snow',
    'problem.cornices': 'Cornices',
    'problem.no_distinct_avalanche_problem': 'No Distinct Avalanche Problem',

    'frequency.none': 'None',
    'frequency.few': 'Few',
    'frequency.some': 'Some',
    'frequency.many': 'Many',

    'search.placeholder': 'Search places',
    'search.label': 'Search places by name',
    'search.clear': 'Clear search',
    'search.loading': 'Searching…',
    'search.empty': 'No places found',
    'search.error': 'Search failed. Please try again.',
} as const;

export type TranslationKey = keyof typeof en;
