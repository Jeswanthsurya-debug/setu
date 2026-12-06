/** Single mutable app state plus the translation lookup. */
export const state = { lang: 'en', image: null, plan: null, history: [], rec: null };
export const t = key => window.I18N[state.lang][key] ?? window.I18N.en[key];
