// Word pack 5: Friends, family and school. Best friends, new kids,
// classmates and teams, big sisters and little brothers, aunts, uncles and
// babysitters, the principal who only says AHEM, the substitute teacher who
// gets every name wrong, the lunch lady with the mystery meat; lunchboxes,
// gold stars, notes passed in class, the school bus; classrooms, the gym,
// the library, treehouses and sleepovers; and the doing words of getting
// along: making friends, taking turns, saying sorry, cheering up, lining up
// and raising a hand. Loaded on top of the core (which already has mom, dad,
// sister, brother, friend, teacher, baby, grandma, grandpa, doctor, nurse,
// kid, school, playground, park, backpack, sandwich, pencil, book, cake,
// present, balloon, bell, chair, letter, flag, share, help, hug, high five,
// fist bump, wave, whisper, tease, fight, cry, thank, read, draw); see
// docs/09_vocabulary_packs.md.
(function () {
  var SM = globalThis.SM = globalThis.SM || {};
  SM.data.definePack("friends", "Friends, family and school", function (h) {
    var person = h.person, dressed = h.dressed, critter = h.critter, prop = h.prop;
    var scene = h.scene, building = h.building, act = h.act, phrase = h.phrase;
    var join = h.join, TOGETHER = h.TOGETHER, OBJECT = h.OBJECT, BOTH = h.BOTH, AIMED = h.AIMED;

    // ---------- friends and classmates ----------
    person("best friend", "n", "K", "skin3", "brown", "pink", "blue", { child: true, heightMul: 0.95, sound: "BEST FRIENDS", synonyms: ["bff", "best buddy", "best mate"] });
    person("new kid", "n", "K", "skin2", "black", "green", "navy", { child: true, heightMul: 0.9, shy: true, sound: "UM, HI", synonyms: ["new girl", "new boy", "new student"] });
    person("classmate", "n", "1", "skin4", "black", "yellow", "blue", { child: true, heightMul: 0.9, sound: "PRESENT", synonyms: ["student", "pupil", "school friend"] });
    person("teammate", "n", "2", "skin1", "ginger", "red", "white", { child: true, features: ["cap"], heightMul: 0.95, wear: { hat: "red" }, sound: "GO TEAM" });
    person("team captain", "n", "2", "skin3", "brown", "red", "white", { features: ["cap"], wear: { hat: "red" }, sound: "HUDDLE UP", synonyms: ["captain of the team"] });
    person("pen pal", "n", "2", "skin2", "auburn", "purple", "tan", { child: true, heightMul: 0.9, sound: "DEAR FRIEND", synonyms: ["penpal", "pen friend"] });
    person("bully", "n", "2", "skin1", "brown", "black", "grey", { child: true, bully: true, heightMul: 1.05, sound: "GIVE ME THAT", synonyms: ["meanie", "mean kid"], plural: "bullies" });
    person("toddler", "n", "K", "skin3", "blonde", "orange", "white", { child: true, toddler: true, heightMul: 0.65, sound: "MINE", wear: { shoes: "white" } });
    // a team, a class and a family come as a little group: the one named
    // and the others who walk with it (world.js spawnParty)
    person("team", "n", "1", "skin2", "black", "blue", "white", { features: ["cap"], wear: { hat: "blue" }, party: { kind: "teammate", count: 2 }, sound: "GO TEAM", synonyms: ["squad", "soccer team", "football team"] });
    person("class", "n", "1", "skin4", "brown", "teal", "navy", { heightMul: 0.9, party: { kind: "classmate", count: 3 }, plural: "classes", sound: "GOOD MORNING", synonyms: ["whole class", "class of kids"] });
    dressed("family", "f", "K", "skin3", "black", "purple", { party: { kind: "kid", count: 2 }, sound: "FAMILY HUG", synonyms: ["my family", "whole family"] });

    // ---------- family ----------
    person("twin", "n", "1", "skin2", "brown", "teal", "navy", { child: true, twin: true, heightMul: 0.9, sound: "JINX", synonyms: ["twin brother", "twin sister"] });
    person("twins", "n", "1", "skin2", "brown", "teal", "navy", { child: true, twin: true, heightMul: 0.9, party: { kind: "twin", count: 1, same: true }, plural: "twins", sound: "JINX", synonyms: ["two twins", "twin pair"] });
    dressed("big sister", "f", "K", "skin3", "black", "pink", { child: true, features: ["longHair"], heightMul: 1.0, sound: "FOLLOW ME", synonyms: ["older sister", "big sis"] });
    person("little brother", "m", "K", "skin3", "black", "green", "blue", { child: true, heightMul: 0.75, sound: "WAIT FOR ME", synonyms: ["baby brother", "younger brother", "little bro"] });
    person("cousin", "n", "1", "skin2", "auburn", "yellow", "brown", { child: true, heightMul: 0.95, sound: "HI COUSIN" });
    dressed("aunt", "f", "1", "skin4", "black", "orange", { features: ["bun"], heightMul: 1.05, sound: "LOOK HOW BIG YOU ARE", synonyms: ["auntie", "aunty"] });
    person("uncle", "m", "1", "skin2", "brown", "navy", "tan", { features: ["moustache"], heightMul: 1.1, sound: "PULL MY FINGER", synonyms: ["funny uncle"] });
    person("neighbour", "n", "2", "skin1", "grey", "green", "brown", { heightMul: 1.05, sound: "HOWDY NEIGHBOUR", synonyms: ["neighbor", "next door neighbour", "next door neighbor", "lady next door", "man next door"] });
    dressed("babysitter", "f", "1", "skin2", "brown", "teal", { features: ["ponytail"], heightMul: 1.05, sound: "BEDTIME", synonyms: ["baby sitter", "sitter"] });

    // ---------- grown-ups at school ----------
    person("coach", "m", "1", "skin4", "black", "red", "navy", { features: ["cap"], heightMul: 1.1, wear: { hat: "red" }, coach: true, sound: "HUSTLE", synonyms: ["gym teacher", "sports coach", "pe teacher"], plural: "coaches" });
    person("principal", "m", "2", "skin2", "grey", "navy", "black", { features: ["glasses", "bald"], heightMul: 1.1, onlySays: "Ahem.", sound: "AHEM", wear: { shoes: "black" }, synonyms: ["head teacher", "headmaster", "headmistress", "school principal"] });
    dressed("librarian", "f", "2", "skin3", "auburn", "purple", { features: ["glasses", "bun"], heightMul: 1.05, sound: "SHH", synonyms: ["library lady", "library man"] });
    person("bus driver", "m", "1", "skin4", "black", "yellow", "navy", { features: ["cap"], heightMul: 1.05, wear: { hat: "navy" }, sound: "ALL ABOARD", synonyms: ["school bus driver"] });
    dressed("lunch lady", "f", "1", "skin1", "ginger", "white", { features: ["bun"], heightMul: 1.05, lunchLady: true, sound: "NEXT", synonyms: ["lunch man", "cafeteria lady", "dinner lady"], plural: "lunch ladies" });
    person("crossing guard", "n", "1", "skin3", "black", "orange", "navy", { features: ["cap"], heightMul: 1.05, wear: { hat: "orange" }, sound: "STOP", synonyms: ["lollipop lady", "lollipop man", "crossing lady"] });
    person("janitor", "m", "2", "skin2", "grey", "grey", "navy", { features: ["cap", "moustache"], heightMul: 1.05, wear: { hat: "grey" }, sound: "WET FLOOR", synonyms: ["caretaker", "custodian", "cleaner"] });
    dressed("substitute teacher", "f", "2", "skin1", "blonde", "green", { features: ["glasses", "ponytail"], heightMul: 1.05, sub: true, sound: "GOOD MORNING CLASS", synonyms: ["substitute", "supply teacher", "sub teacher"] });

    // ---------- the class pet nobody can find ----------
    critter("stick insect", "crawler", "2", 0.5, "green", "...", { hardToFind: true, synonyms: ["class pet", "walking stick bug", "stick bug"] });

    // ---------- school things ----------
    prop("lunchbox", "K", 0.6, "red", { container: true, states: ["open"], plural: "lunchboxes", synonyms: ["lunch box", "lunch bag"] });
    prop("lunch", "K", 0.5, "tan", { edible: true, plural: "lunches", synonyms: ["school lunch", "packed lunch"] });
    prop("juice box", "K", 0.4, "purple", { drinkable: true, states: ["full"], plural: "juice boxes", synonyms: ["juice carton", "box of juice"] });
    prop("pencil case", "1", 0.6, "blue", { container: true, states: ["open"], synonyms: ["pencil box", "pencil pouch"] });
    prop("crayons", "K", 0.5, "yellow", { plural: "crayons", synonyms: ["box of crayons", "crayon box"] });
    prop("glue", "1", 0.4, "white", { plural: "glue", sticky: true, synonyms: ["glue stick", "glue bottle"] });
    prop("scissors", "1", 0.5, "red", { plural: "scissors", synonyms: ["pair of scissors", "safety scissors"] });
    prop("ruler", "1", 0.6, "yellow", { synonyms: ["wooden ruler"] });
    prop("notebook", "1", 0.6, "blue", { states: ["open"], synonyms: ["exercise book", "workbook", "binder"] });
    prop("homework", "1", 0.6, "white", { plural: "homework", synonyms: ["homework sheet", "worksheet", "assignment"] });
    prop("report card", "2", 0.6, "cream", { states: ["open"], synonyms: ["school report", "report"] });
    prop("gold star", "K", 0.5, "gold", { glows: true, synonyms: ["golden star", "star sticker", "sticker"] });
    prop("friendship bracelet", "1", 0.4, "pink", { synonyms: ["bracelet", "bff bracelet", "beaded bracelet"] });
    prop("invitation", "2", 0.5, "pink", { card: true, states: ["open"], synonyms: ["party invitation", "birthday invitation"] });
    prop("card", "1", 0.5, "red", { card: true, states: ["open"], synonyms: ["birthday card", "greeting card", "thank you card", "get well card", "valentine"] });
    prop("board game", "1", 0.8, "green", { states: ["open"], synonyms: ["boardgame", "game board"] });
    prop("dice", "1", 0.3, "white", { plural: "dice", synonyms: ["die", "pair of dice"] });
    prop("jump rope", "K", 0.7, "pink", { synonyms: ["skipping rope", "jumprope", "skip rope"] });
    prop("chalk", "K", 0.3, "white", { plural: "chalk", synonyms: ["piece of chalk", "chalk stick", "sidewalk chalk"] });
    h.add("school bus", { family: "vehicle", gender: "n", grade: "K", size: 1.8, rideable: true, bus: true, sound: "BEEP BEEP",
      defaults: { body: "yellow" }, plural: "school buses", synonyms: ["yellow bus", "big yellow bus"] });
    prop("desk", "1", 1.0, "brown", { synonyms: ["school desk", "my desk"] });
    prop("whiteboard", "1", 1.4, "white", { board: true, synonyms: ["white board", "smartboard", "smart board", "bulletin board", "notice board"] });
    prop("blackboard", "1", 1.4, "black", { board: true, synonyms: ["chalkboard", "chalk board", "black board"] });
    prop("locker", "2", 1.2, "blue", { container: true, states: ["open"], synonyms: ["school locker", "my locker"] });
    prop("globe", "2", 0.7, "blue", { synonyms: ["world globe", "spinning globe"] });
    prop("bookshelf", "2", 1.4, "brown", { container: true, plural: "bookshelves", synonyms: ["bookcase", "book shelf", "shelf"] });
    prop("photo", "1", 0.5, "white", { synonyms: ["photograph", "class photo", "selfie", "family photo"] });
    prop("note", "1", 0.4, "cream", { note: true, states: ["open"], synonyms: ["secret note", "little note", "sticky note", "folded note"] });
    prop("secret", "2", 0.5, "purple", { synonyms: ["big secret", "little secret"] });
    prop("team flag", "1", 1.0, "red", { synonyms: ["team banner", "pennant", "school flag"] });
    prop("medal", "1", 0.4, "gold", { synonyms: ["gold medal", "silver medal", "bronze medal", "winner's medal"] });
    prop("mystery meat", "2", 0.5, "grey", { mystery: true, plural: "mystery meat", synonyms: ["mystery stew", "grey glop", "school dinner"] });

    // ---------- places ----------
    building("classroom", "K", 3.0, "cream", "red", "brown", { synonyms: ["class room", "our classroom"] });
    building("gym", "1", 3.2, "tan", "grey", "blue", { synonyms: ["gymnasium", "sports hall", "school gym", "assembly", "assembly hall"] });
    building("library", "1", 3.0, "brown", "green", "brown", { synonyms: ["school library", "town library"], plural: "libraries" });
    building("cafeteria", "2", 3.2, "white", "blue", "grey", { synonyms: ["lunchroom", "lunch room", "dining hall", "school cafeteria"] });
    scene("hallway", "2", 3.0, { body: "cream" }, { container: true, synonyms: ["hall", "corridor", "school hallway", "school hall"] });
    building("office", "2", 2.6, "cream", "navy", "brown", { synonyms: ["principals office", "principal's office", "head office", "school office"] });
    scene("bus stop", "K", 1.6, { body: "blue" }, { sittable: true, synonyms: ["bus shelter", "bus sign"] });
    building("bedroom", "K", 2.8, "skyblue", "navy", "brown", { synonyms: ["bed room", "my room", "kids room"] });
    building("living room", "1", 3.0, "cream", "brown", "brown", { synonyms: ["lounge", "front room", "family room", "sitting room"] });
    building("kitchen", "K", 2.8, "white", "grey", "brown", { synonyms: ["school kitchen", "our kitchen"] });
    building("treehouse", "1", 3.0, "brown", "green", "brown", { climbable: true, synonyms: ["tree house", "tree fort", "treehouse club"] });
    scene("front porch", "2", 2.4, { body: "cream" }, { sittable: true, synonyms: ["porch", "front step", "front steps", "doorstep", "stoop"] });
    scene("neighbourhood", "2", 3.4, { body: "tan" }, { container: true, synonyms: ["neighborhood", "our street", "my street", "cul de sac"] });
    building("clubhouse", "2", 2.6, "brown", "red", "brown", { synonyms: ["club house", "secret clubhouse", "secret club", "hideaway"] });
    scene("bake sale", "2", 2.6, { body: "pink" }, { synonyms: ["cake stall", "cake sale", "bake stall"] });
    scene("sleepover", "1", 2.6, { body: "purple" }, { sittable: true, synonyms: ["sleep over", "pyjama party", "pajama party", "slumber party"] });
    scene("birthday party", "K", 3.0, { body: "pink" }, { container: true, plural: "birthday parties", synonyms: ["party", "birthday", "tea party", "class party", "pizza party"] });

    // ---------- getting along ----------
    phrase("make friends", "K", "befriend", BOTH);
    h.forms("make friends", ["made friends", "make friends with", "makes friends with", "made friends with", "making friends with",
      "become friends", "becomes friends", "became friends", "becoming friends", "become friends with", "becomes friends with", "became friends with",
      "be friends", "is friends with", "are friends with", "was friends with", "were friends with"]);
    phrase("team up", "1", "befriend", BOTH);
    h.forms("team up", ["team up with", "teams up with", "teamed up with", "teaming up with", "join forces", "joins forces", "joined forces", "joining forces"]);
    phrase("work together", "1", "befriend", BOTH);
    h.forms("work together", ["work together with", "works together with", "worked together with", "working together with",
      "play together", "plays together", "played together", "playing together", "cooperate", "cooperates", "cooperated", "cooperating"]);
    phrase("take turns", "K", "turns", BOTH);
    h.forms("take turns", ["took turns", "taken turns", "take turns with", "takes turns with", "took turns with", "taking turns with",
      "take a turn", "takes a turn", "took a turn", "taking a turn"]);
    phrase("be kind", "K", "kind", AIMED);
    h.forms("be kind", ["is kind", "was kind", "are kind", "were kind", "being kind", "be kind to", "is kind to", "was kind to", "are kind to", "were kind to", "being kind to",
      "be nice", "is nice", "was nice", "are nice", "were nice", "being nice", "be nice to", "is nice to", "was nice to", "are nice to", "were nice to", "being nice to",
      "show kindness", "shows kindness", "showed kindness", "showing kindness", "show kindness to", "shows kindness to", "showed kindness to"]);
    phrase("say sorry", "K", "sorry", h.SOCIAL);
    h.forms("say sorry", ["said sorry", "say sorry to", "says sorry to", "said sorry to", "saying sorry to",
      "apologize", "apologizes", "apologized", "apologizing", "apologise", "apologises", "apologised", "apologising",
      "apologize to", "apologizes to", "apologized to", "apologizing to", "apologise to", "apologises to", "apologised to", "apologising to"]);
    phrase("make up", "1", "makeup", BOTH);
    h.forms("make up", ["made up", "make up with", "makes up with", "made up with", "making up with",
      "forgive", "forgives", "forgave", "forgiven", "forgiving", "compromise", "compromises", "compromised", "compromising",
      "shake and make up", "shakes and makes up", "shook and made up"]);
    phrase("cheer up", "K", "cheerup", AIMED);
    h.forms("cheer up", ["comfort", "comforts", "comforted", "comforting", "console", "consoles", "consoled", "consoling"]);
    phrase("cheer for", "1", "cheerfor", AIMED);
    h.forms("cheer for", ["cheer on", "cheers on", "cheered on", "cheering on", "root for", "roots for", "rooted for", "rooting for"]);
    act("include", "2", "include", AIMED);
    h.forms("include", ["let in", "lets in", "letting in", "ask to play", "asks to play", "asked to play", "asking to play"]);
    act("invite", "1", "invite", AIMED);
    h.forms("invite", ["invite over", "invites over", "invited over", "inviting over", "ask over", "asks over", "asked over"]);
    phrase("tell a secret", "1", "secret", BOTH);
    h.forms("tell a secret", ["told a secret", "tell a secret to", "tells a secret to", "told a secret to", "telling a secret to",
      "tell the secret", "tells the secret", "told the secret", "telling the secret", "tell the secret to", "tells the secret to", "told the secret to",
      "share a secret", "shares a secret", "shared a secret", "sharing a secret", "share a secret with", "shares a secret with", "shared a secret with"]);
    phrase("keep a secret", "1", "keepsecret", TOGETHER);
    h.forms("keep a secret", ["kept a secret", "keep the secret", "keeps the secret", "kept the secret", "keeping the secret",
      "zip it", "zips it", "zipped it", "zipping it", "zip his lips", "zips his lips", "zipped his lips", "zip her lips", "zips her lips", "zipped her lips"]);
    act("promise", "1", "promise", h.SOCIAL);
    h.forms("promise", ["make a promise", "makes a promise", "made a promise", "making a promise", "make a promise to", "makes a promise to", "made a promise to",
      "pinky promise", "pinky promises", "pinky promised", "pinky promising", "pinky swear", "pinky swears", "pinky swore", "pinky swearing", "cross my heart", "crosses my heart", "crossed my heart"]);
    phrase("keep a promise", "2", "keeppromise", TOGETHER);
    h.forms("keep a promise", ["kept a promise", "keep the promise", "keeps the promise", "kept the promise", "keeping the promise",
      "keep his promise", "keeps his promise", "kept his promise", "keep her promise", "keeps her promise", "kept her promise", "keep their promise", "keeps their promise", "kept their promise",
      "keep my promise", "keeps my promise", "kept my promise"]);
    phrase("break a promise", "2", "breakpromise", TOGETHER);
    h.forms("break a promise", ["broke a promise", "broken a promise", "break the promise", "breaks the promise", "broke the promise", "breaking the promise",
      "break his promise", "breaks his promise", "broke his promise", "break her promise", "breaks her promise", "broke her promise", "break their promise", "breaks their promise", "broke their promise",
      "break my promise", "breaks my promise", "broke my promise"]);
    act("argue", "1", "argue", BOTH);
    h.forms("argue", ["argue with", "argues with", "argued with", "arguing with", "have a fight", "has a fight", "had a fight", "having a fight", "have a fight with", "has a fight with", "had a fight with",
      "fall out", "falls out", "fell out", "fallen out", "falling out", "fall out with", "falls out with", "fell out with",
      "disagree", "disagrees", "disagreed", "disagreeing", "disagree with", "disagrees with", "disagreed with", "squabble", "squabbles", "squabbled", "squabbling",
      "bicker", "bickers", "bickered", "bickering", "quarrel", "quarrels", "quarrelled", "quarreled", "quarrelling", "quarreling"]);
    phrase("leave out", "1", "leaveout", AIMED);
    h.forms("leave out", ["left out", "exclude", "excludes", "excluded", "excluding", "ignore", "ignores", "ignored", "ignoring"]);
    phrase("feel left out", "1", "leftout", TOGETHER);
    h.forms("feel left out", ["felt left out", "is left out", "was left out", "are left out", "were left out", "gets left out", "get left out", "got left out", "getting left out",
      "feel lonely", "feels lonely", "felt lonely", "feeling lonely", "is lonely", "was lonely", "are lonely", "were lonely", "has no friends", "have no friends", "had no friends"]);
    act("vote", "2", "vote", TOGETHER);
    h.forms("vote", ["take a vote", "takes a vote", "took a vote", "taking a vote", "have a vote", "has a vote", "had a vote", "having a vote",
      "vote yes", "votes yes", "voted yes", "voting yes", "vote no", "votes no", "voted no", "voting no", "vote for", "votes for", "voted for", "voting for"]);
    act("agree", "2", "agree", BOTH);
    h.forms("agree", ["agree with", "agrees with", "agreed with", "agreeing with", "say yes", "says yes", "said yes", "saying yes", "say yes to", "says yes to", "said yes to"]);
    phrase("line up", "K", "lineup", TOGETHER);
    h.forms("line up", ["lined up", "lining up", "get in line", "gets in line", "got in line", "getting in line", "make a line", "makes a line", "made a line", "making a line",
      "stand in line", "stands in line", "stood in line", "standing in line", "queue up", "queues up", "queued up", "queuing up"]);
    phrase("raise a hand", "K", "raisehand", TOGETHER);
    h.forms("raise a hand", ["raise his hand", "raises his hand", "raised his hand", "raising his hand", "raise her hand", "raises her hand", "raised her hand", "raising her hand",
      "raise their hand", "raises their hand", "raised their hand", "raising their hand", "raise my hand", "raises my hand", "raised my hand", "raise your hand", "raises your hand", "raised your hand",
      "put up a hand", "puts up a hand", "putting up a hand", "put up his hand", "puts up his hand", "put up her hand", "puts up her hand", "put up their hand", "puts up their hand",
      "put up my hand", "puts up my hand", "put up your hand", "puts up your hand", "put a hand up", "puts a hand up", "put his hand up", "puts his hand up", "put her hand up", "puts her hand up"]);
    phrase("ring the bell", "K", "ringbell", TOGETHER);
    h.forms("ring the bell", ["rang the bell", "rung the bell", "ring the school bell", "rings the school bell", "rang the school bell", "ringing the school bell", "ring the bell for class", "rings the bell for class"]);
    phrase("ride the bus", "K", "ridebus", TOGETHER);
    h.forms("ride the bus", ["rode the bus", "ridden the bus", "ride the school bus", "rides the school bus", "rode the school bus", "riding the school bus",
      "take the bus", "takes the bus", "took the bus", "taking the bus", "get on the bus", "gets on the bus", "got on the bus", "getting on the bus",
      "get on the school bus", "gets on the school bus", "got on the school bus", "take the school bus", "takes the school bus", "took the school bus",
      "catch the bus", "catches the bus", "caught the bus", "catching the bus", "go to school on the bus", "goes to school on the bus", "went to school on the bus"]);
    phrase("pass a note", "1", "passnote", AIMED);
    h.forms("pass a note", ["pass the note", "passes the note", "passed the note", "passing the note", "pass a note to", "passes a note to", "passed a note to", "passing a note to",
      "pass the note to", "passes the note to", "passed the note to", "pass notes", "passes notes", "passed notes", "passing notes", "pass notes with", "passes notes with", "passed notes with",
      "send a note", "sends a note", "sent a note", "send a note to", "sends a note to", "sent a note to"]);
    phrase("do homework", "1", "homework", TOGETHER);
    h.forms("do homework", ["does homework", "did homework", "done homework", "do the homework", "does the homework", "did the homework", "doing the homework",
      "do his homework", "does his homework", "did his homework", "doing his homework", "do her homework", "does her homework", "did her homework", "doing her homework",
      "do their homework", "does their homework", "did their homework", "do my homework", "does my homework", "did my homework", "doing my homework",
      "do some homework", "does some homework", "did some homework", "study", "studies", "studied", "studying"]);
    phrase("get a gold star", "K", "goldstar", TOGETHER);
    h.forms("get a gold star", ["got a gold star", "gotten a gold star", "earn a gold star", "earns a gold star", "earned a gold star", "earning a gold star",
      "win a gold star", "wins a gold star", "won a gold star", "winning a gold star", "get a star", "gets a star", "got a star", "getting a star",
      "get a sticker", "gets a sticker", "got a sticker", "getting a sticker", "get a medal", "gets a medal", "got a medal", "getting a medal"]);
    phrase("play fair", "1", "playfair", TOGETHER);
    h.forms("play fair", ["play fairly", "plays fairly", "played fairly", "playing fairly", "play by the rules", "plays by the rules", "played by the rules", "playing by the rules"]);
    act("cheat", "1", "cheat", TOGETHER);
    h.forms("cheat", ["cheated", "cheating", "cheat at the game", "cheats at the game", "cheated at the game", "cheating at the game", "play unfair", "plays unfair", "played unfair"]);
    act("clap", "K", "word", join(TOGETHER, { sound: "CLAP CLAP", pose: "wave" }));
    h.forms("clap", ["clapped", "clapping", "clap hands", "claps hands", "clapped hands", "clapping hands", "applaud", "applauds", "applauded", "applauding", "give a round of applause", "gives a round of applause", "gave a round of applause"]);
    act("yay", "K", "word", join(TOGETHER, { sound: "YAY", pose: "jump" }));
    h.forms("yay", ["yays", "yippee", "woohoo", "woo hoo", "yahoo", "yes yes yes", "whoop", "whoops", "whooped", "whooping", "say yay", "says yay", "said yay"]);
    act("hooray", "K", "word", join(TOGETHER, { sound: "HOORAY", pose: "dance" }));
    h.forms("hooray", ["hoorays", "hurray", "hurrah", "hip hip hooray", "hip hip hurray", "three cheers", "say hooray", "says hooray", "said hooray", "give three cheers", "gives three cheers", "gave three cheers"]);
    act("boo", "1", "word", join(h.SOCIAL, { sound: "BOO", pose: "point" }));
    h.forms("boo", ["boos", "booed", "booing", "boo at", "boos at", "booed at", "booing at"]);
    act("shh", "K", "word", join(h.SOCIAL, { sound: "SHH", pose: "point", small: true }));
    h.forms("shh", ["shhh", "shush", "shushes", "shushed", "shushing", "hush", "hushes", "hushed", "hushing", "say shh", "says shh", "said shh"]);

    // ---------- more words for core and pack words ----------
    h.synonym("big brother", "brother");
    h.synonym("older brother", "brother");
    h.synonym("little sister", "sister");
    h.synonym("baby sister", "sister");
    h.synonym("younger sister", "sister");
    h.synonym("stepmom", "mom");
    h.synonym("stepmother", "mom");
    h.synonym("step mom", "mom");
    h.synonym("foster mom", "mom");
    h.synonym("foster parent", "mom");
    h.synonym("stepdad", "dad");
    h.synonym("stepfather", "dad");
    h.synonym("step dad", "dad");
    h.synonym("foster dad", "dad");
    h.synonym("grandparent", "grandma");
    h.synonym("teenager", "kid");
    h.synonym("teen", "kid");
    h.synonym("crowd", "class");
    h.synonym("audience", "class");
    h.synonym("school teacher", "teacher");
    h.synonym("class teacher", "teacher");
    h.synonym("school nurse", "nurse");
    h.synonym("school bell", "bell");
    h.synonym("book bag", "backpack");
    h.synonym("school bag", "backpack");
    h.synonym("library book", "book");
    h.synonym("birthday present", "present");
    h.synonym("party balloon", "balloon");
    h.synonym("school playground", "playground");
    h.synonym("recess", "playground");
    h.synonym("field trip", "school bus");
    h.synonym("school trip", "school bus");
    h.synonym("class trip", "school bus");
    h.synonym("welcome", "greet");
    h.synonym("introduce", "meet");
    h.synonym("say thank you", "thank");
    h.synonym("says thank you", "thank");
    h.synonym("said thank you", "thank");
    h.synonym("say thanks", "thank");
    h.synonym("says thanks", "thank");
    h.synonym("said thanks", "thank");
    h.synonym("psst", "whisper");
    h.synonym("tell on", "tease");
    h.synonym("make fun of", "tease");
    h.synonym("makes fun of", "tease");
    h.synonym("made fun of", "tease");

    // how each creature and thing is drawn: a core kind to borrow where one
    // fits; the rest have their own drawing in stage/draw_packs.js
    h.look("stick insect", "worm");
    h.look("lunch", "sandwich");
    h.look("invitation", "letter");
  });
})();
