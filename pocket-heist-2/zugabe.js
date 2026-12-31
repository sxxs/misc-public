import proben from './proben.js'
// The missions after the last one: maps that were built for the game and not used in it, told as scenes that were cut out. They
// stand outside the story, nothing in them counts there. The maps are those of proben.js, so flights are sent under their old names.
// What Vera says: z0 before it, zs0 after it, zp0a and zp0b are the hints, zp5v the one for the small room before the fifth.
const names=['Zu leicht','Die Falsche kommt','Drei Ziffern','Zweimal rufen','Eine liest, eine tippt','Die Vierunddreißig']
export default [16,2,12,13,14,4].map((n,i)=>({level:proben[n].level,name:names[i]}))
