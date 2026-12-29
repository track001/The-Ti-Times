// Only embed publisher print endpoints whose framing policy has been checked.
// Other recognized print URLs still open directly in a new tab.
export function recipeSourceMode(value) {
 let url
 try { url = new URL(value) } catch { return 'none' }
 if (url.protocol !== 'https:' || url.username || url.password) return 'none'
 const path = url.pathname
 const createPrint = /^\/wp-json\/mv-create\/v1\/creations\/\d+\/print\/?$/i.test(path)
 const isPrint = createPrint || /(?:^|\/)wprm_print(?:\/|$)/i.test(path) || /(?:^|\/)print(?:\/|$)/i.test(path) || /\.pdf$/i.test(path)
 if (!isPrint) return 'original'
 if (url.origin === 'https://www.scrambledchefs.com' && createPrint) return 'embed'
 return 'tab'
}
