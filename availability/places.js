// Public venue details only. Keep IDs stable for shared plans.
// First five are featured. Keep the remaining choices alphabetical.
export const places = [
  ['cleo','Cleo','Rotisserie · West Village','621 Hudson St, New York'],
  ['una','Una Pizza Napoletana','Pizza · Lower East Side','175 Orchard St, New York'],
  ['horsemen','The Four Horsemen','Wine & small plates · Williamsburg','295 Grand St, Brooklyn'],
  ['penny','Penny','Seafood · East Village','90 E 10th St, New York'],
  ['noortwyck','The Noortwyck','New American & burgers · West Village','289 Bleecker St, New York'],
  ['anderson','Anderson Cafe & Restaurant','French bistro · East Village','41 St Marks Pl, New York'],
  ['athenee','Athenee','Mediterranean · Midtown East','16 E 48th St, New York'],
  ['atomix','Atomix','Korean tasting menu · NoMad','104 E 30th St, New York'],
  ['balera','Balera','Pizza · Williamsburg','442 Graham Ave, Brooklyn'],
  ['bar-cosme','Bar Cosme','Mexican · NoHo','11 Great Jones St, New York'],
  ['borgo','Borgo','Italian · NoMad','124 E 27th St, New York'],
  ['calabash','Calabash','Caribbean · West Village','183 Christopher St, New York'],
  ['cesar','César','Fine dining · Tribeca','333 Hudson St, New York'],
  ['danji','Danji','Korean small plates · Hell’s Kitchen','346 W 52nd St, New York'],
  ['ecce','Ecce','Pizza · East Village','77 2nd Ave, New York'],
  ['camaron','El Camarón Peludo','Mexican · West Village','20 Cornelia St, New York'],
  ['frevo','Frevo','Chef’s counter · Greenwich Village','48 W 8th St, New York'],
  ['friars','Friars Bar à Vin','Wine bar · East Village','21 E 7th St, New York'],
  ['graciela','Graciela','Argentinian · West Village','81 Greenwich Ave, New York'],
  ['hamburger','Hamburger America','Burgers · SoHo','155 W Houston St, New York'],
  ['hommali','Hommali','Thai · West Village','28 7th Ave S, New York'],
  ['humm','HUMM','American · West Village','435 Hudson St, New York'],
  ['iara','Iara','Brazilian · Lower East Side','205 Allen St, New York'],
  ['indienne','Indienne NYC','Indian · Hudson Yards','515 W 38th St, New York'],
  ['jeju','Jeju Noodle Bar Nolita','Korean · Nolita','204 Elizabeth St, New York'],
  ['kiko','Kiko','Japanese-inspired seafood · Hudson Square','307 Spring St, New York'],
  ['legion','Legion','New American · West Village','140 Charles St, New York'],
  ['muje','Mūje','Asian tasting menu · Chelsea','151 W 30th St, New York'],
  ['noury','Noury','Japanese · SoHo','137 Sullivan St, New York'],
  ['odo','Odo East Village','Japanese · East Village','536 E 5th St, New York'],
  ['oresh','Or’esh','Levantine · SoHo','450 W Broadway, New York'],
  ['piccolo','Piccolo Morini','Italian · Nolita','40 Kenmare St, New York'],
  ['tamaki','Pizza Studio Tamaki','Pizza · East Village','123 St Marks Pl, New York'],
  ['sono','SONO','Korean-Italian · East Village','176 1st Ave, New York'],
  ['stars','Stars','Wine bar · East Village','139 E 12th St, New York'],
  ['strakers','Straker’s','British · SoHo','59 Grand St, New York'],
  ['grill','The Grill','American chophouse · Midtown East','99 E 52nd St, New York']
];

const fold=s=>s.normalize('NFD').replace(/\p{M}|['’]/gu,'').toLowerCase().trim();
export function findPlaces(query){
  const terms=fold(query).split(/\s+/);
  return places.filter(([,name,detail,address])=>{
    const text=fold([name,detail,address].join(' '));
    return terms.every(term=>text.includes(term));
  });
}
