import proben from './proben.js'
// The missions after the last one: maps that were built for the game and not used in it, told as scenes that were cut out. They
// stand outside the story, nothing in them counts there. The maps are those of proben.js, so flights are sent under their old names.
// What Vera says: z0 before it, zs0 after it, zp0a and zp0b are the hints.
// How many of them are open, the first ones: the others are meant to come one by one, about one a month, after the game is finished.
export const OUT=1
const names=['Zu leicht','Die Falsche kommt','Drei Ziffern','Zweimal rufen','Eine liest, eine tippt','Verweht']
export default [16,2,12,13,14,17].map((n,i)=>({level:proben[n].level,name:names[i]}))
