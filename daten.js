// Gerichte: [Name, Zutaten für 1 Portion, Zubereitung, Motiv]
// Reihenfolge nicht ändern und neue Gerichte nur hinten anfügen: Gespeicherte Pläne merken sich die Position.
export const F = [ // Frühstück
["Haferbrei mit Beeren und Walnüssen","80 g Haferflocken|250 ml Milch (1,5 %)|150 g Beeren (TK)|20 g Walnüsse","Flocken mit Milch kurz köcheln, Beeren und Nüsse darüber.","beeren"],
["Vollkornbrot mit Kräuterquark","3 Scheiben Vollkornbrot|200 g Magerquark|100 g Gurke|1 Bund Schnittlauch","Quark mit Kräutern und Pfeffer anrühren, Brot belegen.","brot"],
["Skyr mit Apfel und Leinsamen","250 g Skyr|1 Stück Apfel|50 g Haferflocken|10 g Leinsamen (geschrotet)","Apfel würfeln, alles mischen.","apfel"],
["Overnight-Oats mit Birne","70 g Haferflocken|250 g Naturjoghurt|1 Stück Birne|10 g Mandeln","Abends Flocken und Joghurt mischen, morgens Obst und Mandeln dazu.","birne"]];
export const H = [ // Hauptgerichte
["Linsen-Gemüse-Suppe","100 g rote Linsen|200 g Möhren|100 g Lauch|1 EL Rapsöl|2 Scheiben Vollkornbrot","Gemüse in Öl anschwitzen, Linsen und Wasser dazu, 20 Min. köcheln. Mit Kreuzkümmel und Zitrone würzen.","suppe"],
["Ofenlachs mit Kartoffeln und Brokkoli","170 g Lachsfilet|250 g Kartoffeln|250 g Brokkoli|1 EL Olivenöl|1 Stück Zitrone","Kartoffeln 15 Min. bei 200 °C vorbacken, Lachs dazu, weitere 15 Min. Brokkoli dämpfen.","lachs"],
["Hähnchen-Gemüse-Pfanne mit Vollkornreis","170 g Hähnchenbrust|70 g Vollkornreis|1 Stück Paprika|200 g Zucchini|1 EL Rapsöl","Reis garen. Fleisch anbraten, Gemüse dazu, mit Paprika, Ingwer, Knoblauch würzen.","pfanne"],
["Vollkornpasta mit Tomaten und weißen Bohnen","90 g Vollkornnudeln|200 g passierte Tomaten|180 g weiße Bohnen (salzarm)|1 EL Olivenöl|100 g Blattspinat","Tomaten mit Bohnen und Spinat köcheln, mit Basilikum unter die Nudeln heben.","tomate"],
["Kichererbsen-Salat mit Feta","200 g Kichererbsen (abgespült)|200 g Tomaten|150 g Gurke|50 g Feta|1 EL Olivenöl|1 Scheibe Vollkornbrot","Alles würfeln und mit Öl und Zitronensaft anmachen.","salat"],
["Ofengemüse mit Kräuterquark","300 g Kartoffeln|200 g Möhren|200 g Zucchini|1 EL Rapsöl|300 g Magerquark","Gemüse 30 Min. bei 200 °C backen, Quark mit Kräutern dazu.","moehre"],
["Forelle mit Ofengemüse und Gerste","170 g Forellenfilet|60 g Perlgraupen|300 g Wurzelgemüse|1 EL Rapsöl","Graupen garen, Gemüse backen, Fisch kurz braten.","forelle"],
["Gemüsecurry mit Tofu","200 g Tofu natur|70 g Vollkornreis|300 g Gemüse (TK, ungewürzt)|100 ml fettreduzierte Kokosmilch|1 EL Currypulver (ohne Salz)","Tofu anbraten, Gemüse, Curry und Kokosmilch dazu, 10 Min. köcheln.","paprika"],
["Bohnen-Chili mit Putenhack","150 g Putenhack|150 g Kidneybohnen (abgespült)|200 g passierte Tomaten|1 Stück Paprika|1 Scheibe Vollkornbrot","Hack anbraten, Rest dazu, 20 Min. köcheln.","chili"],
["Gemüse-Omelett","2 Stück Eier|100 g körniger Frischkäse|150 g Champignons|100 g Tomaten|1 TL Rapsöl|2 Scheiben Vollkornbrot","Gemüse anbraten, Eier darüber stocken lassen.","ei"]];
export const S = [ // Snacks
["Skyr mit Obst","200 g Skyr|1 Stück Obst","Obst klein schneiden und unterrühren.","apfel"],
["Nüsse und Obst","30 g Nüsse (ungesalzen)|1 Stück Obst","Eine kleine Handvoll Nüsse.","nuss"],
["Vollkornbrot mit Quark","1 Scheibe Vollkornbrot|100 g Magerquark|100 g Radieschen","Brot bestreichen und belegen.","brot"],
["Rohkost mit Hummus","250 g Gemüsesticks|60 g Hummus (salzarm)","Gemüse in Sticks schneiden und dippen.","moehre"]];
export const SSTD = [[0,1],[2,0],[3,0],[0,1],[2,0],[3,1],[0,2]];
export const STD = [[0,0,4],[1,2,5],[2,3,0],[3,8,9],[0,1,3],[1,7,2],[2,6,5]];
export const TAGE = ["Montag","Dienstag","Mittwoch","Donnerstag","Freitag","Samstag","Sonntag"];
export const MZ = ["Frühstück","Mittag","Abend"];
export const CHK = ["Gemüse zu mindestens zwei Mahlzeiten","Vollkorn oder Hülsenfrüchte gegessen","Eiweiß zu jeder Mahlzeit","Nichts nachgesalzen, wenig Fertiges","Kein Alkohol","30 Min. bewegt","Krafttraining"];
