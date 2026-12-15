// ═══════════════════════════════════════════════════════════════
//  VERSION – bei jedem Release hier und in CHANGELOG.md anpassen
//  Schema: MAJOR.MINOR.PATCH (https://semver.org/lang/de/)
// ═══════════════════════════════════════════════════════════════
export const VERSION = '2.0.0-beta.1';
export const STAND = '2026-12-15';

// Läuft die App unter /beta/? Dann wird ein Hinweis eingeblendet.
export const IST_BETA = /\/beta(\/|$)/.test(location.pathname);
