import proben from './proben.js'
// The missions after the last one: maps that were built for the game and not used in it, told as scenes that were cut out. They
// stand outside the story, nothing in them counts there. The maps are those of proben.js, so flights are sent under their old names.
// What Vera says: z0 before it, zs0 after it, zp0a and zp0b are the hints.
// How many of them are open, the first ones: the others are meant to come one by one, about one a month, after the game is finished.
export const OUT=1
// [trial level, its name here, the number under which a success is kept: never use one twice, also not for a map that was changed]
const list=[[17,'Verweht',6],[2,'Die Falsche kommt',1],[12,'Drei Ziffern',2],[13,'Zweimal rufen',3],[14,'Eine liest, eine tippt',4],[18,'Zu schwer',7]]
export default list.map(([n,name,key])=>({level:proben[n].level,name,key:'zug'+key}))
