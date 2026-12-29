/* All lesson content lives here. g1/g2 = who is in picture 1 / picture 2 (she = Ruby, he = Max). */
const WORDS = [
  { w: "happy",     c: "#C97F00", bg: "#FFF1C2", g1: "she", g2: "he",  he: "שמח / שמחה",      act: "חיוך ענק וידיים למעלה!" },
  { w: "sad",       c: "#3E7CC2", bg: "#DCEBFA", g1: "he",  g2: "she", he: "עצוב / עצובה",    act: "פה למטה, ומנגבים דמעה." },
  { w: "tired",     c: "#5B5BB5", bg: "#E4E3F8", g1: "she", g2: "he",  he: "עייף / עייפה",    act: "מפהקים ומשפשפים עיניים." },
  { w: "scared",    c: "#7A4FA8", bg: "#EADFF6", g1: "he",  g2: "she", he: "מפוחד / מפוחדת",  act: "עיניים גדולות וידיים ליד הפה." },
  { w: "angry",     c: "#D23F3F", bg: "#FBDEDB", g1: "she", g2: "he",  he: "כועס / כועסת",    act: "גבות כועסות ואגרופים קפוצים." },
  { w: "hungry",    c: "#D9731A", bg: "#FDE6CF", g1: "he",  g2: "she", he: "רעב / רעבה",      act: "מלטפים את הבטן ומלקקים שפתיים." },
  { w: "thirsty",   c: "#0F8FA8", bg: "#D3F0F4", g1: "she", g2: "he",  he: "צמא / צמאה",      act: "מוציאים לשון, ושותים מכוס דמיונית." },
  { w: "hot",       c: "#E4572E", bg: "#FFE0D3", g1: "he",  g2: "she", he: "חם לי",           act: "מנפנפים עם היד ומנגבים זיעה." },
  { w: "cold",      c: "#2F86C9", bg: "#DDF1FC", g1: "she", g2: "he",  he: "קר לי",           act: "מחבקים את עצמנו ורועדים. בררר!" },
  { w: "surprised", c: "#D1448A", bg: "#FCDDEC", g1: "he",  g2: "she", he: "מופתע / מופתעת",  act: "פה עגול וידיים על הלחיים!" }
];

/* Pairs that look alike are never offered together as answer choices. */
const CLOSE = {
  happy: ["surprised"], sad: ["tired", "scared", "hungry", "thirsty", "hot", "cold"], tired: ["sad"],
  scared: ["surprised", "sad", "cold", "thirsty", "hot"], angry: ["hot"], hungry: ["thirsty", "sad"],
  thirsty: ["hot", "hungry", "tired", "sad", "scared"], hot: ["thirsty", "angry", "sad", "scared"],
  cold: ["scared", "sad"], surprised: ["happy", "scared"]
};

/* Feeling Detectives. Hebrew line = question the teacher can ask. */
const CASES = [
  { img: "d1",  w: "happy",     g: "he",  he: "מה מקס מחזיק? איזה יום היום?" },
  { img: "d2",  w: "sad",       g: "she", he: "מה חסר בסלסלה של רובי?" },
  { img: "d3",  w: "cold",      g: "he",  he: "מה מזג האוויר? מה מקס שכח ללבוש?" },
  { img: "d4",  w: "thirsty",   g: "she", he: "רובי סיימה לרוץ. על מה היא מסתכלת?" },
  { img: "d5",  w: "tired",     g: "he",  he: "מקס מנסה להישאר ער. מה קורה לעיניים שלו?" },
  { img: "d6",  w: "scared",    g: "she", he: "מה רובי שומעת מחוץ לאוהל?" },
  { img: "d7",  w: "angry",     g: "he",  he: "מה הכלבלב עשה למגדל?" },
  { img: "d8",  w: "surprised", g: "she", he: "רובי פתחה את הדלת. למי היא לא ציפתה?" },
  { img: "d9",  w: "hungry",    g: "she", he: "מה יש בקופסת האוכל של רובי?" },
  { img: "d10", w: "hot",       g: "he",  he: "מה השמש עושה למקס?" }
];

/* Exit ticket pictures: new pictures the class has not seen before. */
const EXIT = [
  { img: "e1", w: "happy", g: "she" },
  { img: "e2", w: "tired", g: "he" }
];

const SITE = "https://pirchy-english.sites.tab.bot/";
const LINKS = {
  topic: SITE + "#/feelings",
  video: SITE + "media/feelings-pixar-preA1.mp4",
  game: "https://feelings-game.sites.tab.bot/",
  cards: SITE + "media/feelings-flashcards-preA1.pdf",
  sheet: SITE + "media/feelings-worksheet-preA1.pdf",
  color: SITE + "media/feelings-coloring-preA1.pdf"
};

const STEPS = [
  { id: "hello",  t: "How Are You Today?", min: 4,  c: "#C97F00",
    note: ["אומרים יחד: <q>How are you today?</q>", "ילד או ילדה ניגשים ללוח ובוחרים תמונה. האתר משמיע משפט, והכיתה חוזרת בקול.", "מומלץ 5–6 ילדים. לכל השאר: <q>Show me!</q>, וכולם מראים בפנים איך הם מרגישים."] },
  { id: "watch",  t: "Let’s Watch!",       min: 4,  c: "#E4572E",
    note: ["לפני הצפייה מחלקים משימה: מרימים יד כשרואים או שומעים רגש.", "בזמן הסרטון לוחצים על התמונה של הרגש שהתגלה. המטרה: למצוא את כל העשרה.", "אורך הסרטון כ־2:30 דקות. אפשר לעצור בכל רגע. אם הוא לא נטען, לוחצים <q>Open the video</q>."] },
  { id: "learn",  t: "Let’s Learn!",       min: 10, c: "#0F8FA8",
    note: ["דקה אחת לכל מילה: מקשיבים, חוזרים פעמיים, מחקים.", "לחיצה על התמונה מחליפה לדוגמה נוספת של אותו רגש.", "<q>Show me!</q> משמיע הנחיה באנגלית. ההסבר בעברית מופיע מתחת.", "לגיוון: חוזרים בלחש, בקול ענק, צד ימין של הכיתה, צד שמאל."] },
  { id: "listen", t: "Listen and Choose",  min: 5,  c: "#5B5BB5",
    note: ["מקשיבים פעמיים לפני שבוחרים. הכיתה מצביעה באצבעות: 1, 2 או 3.", "טעות? התמונה מתעמעמת ואפשר לנסות שוב. הכוכב ניתן גם בניסיון שני.", "עשר שאלות. אם הזמן קצר, אפשר לעצור אחרי שמונה."] },
  { id: "detect", t: "Feeling Detectives", min: 5,  c: "#7A4FA8",
    note: ["קודם מתבוננים בשקט חמש שניות. מה קרה כאן?", "שאלת עזר בעברית מופיעה מתחת לתמונה.", "אחרי התשובה חוזרים כולם על המשפט המלא.", "הרמקול הקטן שעל כל תשובה מקריא אותה, למי שעדיין לא קורא."] },
  { id: "memory", t: "Memory Challenge",   min: 5,  c: "#D1448A",
    note: ["הכיתה מתחלקת לקבוצת רובי ולקבוצת מקס. התור מתחלף אוטומטית.", "בכל הפיכת קלף הכיתה אומרת את המילה בקול.", "רמה 1: תמונה לתמונה. רמה 2: תמונה למילה.", "בכל משחק נבחרות שש מילים באקראי."] },
  { id: "practice", t: "Independent Practice", min: 10, c: "#3E8E5A",
    note: ["<b>דף 1 – בסיס</b>: לתלמידים שעדיין מתקשים בקריאה. כמעט הכול בתמונות.", "<b>דף 2 – אתגר</b>: למי שמתחילים לזהות מילים. רק שש מילים קצרות, תמיד עם תמונה.", "את משימת <q>Listen and Circle</q> מקריאים מתוך דף המורה.", "לפני כל משימה אומרים את ההוראה באנגלית ומדגימים על הלוח: <q>Show on the board</q>."] },
  { id: "exit",   t: "Exit Ticket",        min: 2,  c: "#D9731A",
    note: ["מציגים תמונה ומבקשים משפט: <q>She is happy.</q>", "אחרי שהילדים אמרו, לוחצים <q>Check</q> ושומעים את המשפט.", "מסיימים בשאלה שפתחה את השיעור: <q>How are you today?</q>"] }
];
