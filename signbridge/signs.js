/* SignBridge signs: Israeli Sign Language (ISL / שפת הסימנים הישראלית).
   Source: ISL-LEX, University of Haifa (961 ISL signs with videos and
   phonological descriptions), CC BY-NC 4.0. Landing page:
   https://sites.google.com/view/isl-lex  Interface:
   https://asl-lex.github.io/isl-lex/index.html
   Each card links to the ISL-LEX reference video on Vimeo; no video or
   image is copied into this app. The short how-to text summarises the
   ISL-LEX phonology fields (hands, handshape, location, movement) in
   simple words. It is a summary, not a replacement for watching the
   video or learning from deaf signers. */
(function (root) {
  "use strict";
  var SIGN_CATEGORIES = [
  {
    "id": "greetings",
    "he": "ברכות",
    "en": "Greetings"
  },
  {
    "id": "needs",
    "he": "צרכים",
    "en": "Needs"
  },
  {
    "id": "people",
    "he": "אנשים",
    "en": "People"
  },
  {
    "id": "school",
    "he": "בית ספר",
    "en": "School"
  },
  {
    "id": "feelings",
    "he": "רגשות",
    "en": "Feelings"
  },
  {
    "id": "time",
    "he": "זמן ומקום",
    "en": "Time & place"
  }
];
  var SIGNS = [
  {
    "id": "sign1",
    "cat": "greetings",
    "he": "שלום",
    "en": "Hello",
    "lang": "ISL",
    "descHe": "יד אחת, כף יד פתוחה, אצבעות פתוחות, לפני הגוף, במרחב, נע לצד השני, חוזר על התנועה.",
    "descEn": "One hand, open hand, fingers spread, in front of the body, moves across to the other side, repeat the movement.",
    "video": "https://vimeo.com/398629045",
    "gloss": "Hi / Hello / Hi There"
  },
  {
    "id": "sign2",
    "cat": "greetings",
    "he": "תודה",
    "en": "Thank you",
    "lang": "ISL",
    "descHe": "יד אחת, כף יד פתוחה, אצבעות צמודות, ליד הסנטר, נע קדימה, הרחק מהגוף.",
    "descEn": "One hand, open hand, fingers together, near the chin, moves forward, away from the body.",
    "video": "https://vimeo.com/398629798",
    "gloss": "Thanks"
  },
  {
    "id": "sign3",
    "cat": "greetings",
    "he": "בבקשה",
    "en": "Please",
    "lang": "ISL",
    "descHe": "שתי ידיים, כף יד פתוחה, אצבעות צמודות, לפני הגוף, במרחב.",
    "descEn": "Two hands, open hand, fingers together, in front of the body.",
    "video": "https://vimeo.com/398628868",
    "gloss": "Please"
  },
  {
    "id": "sign4",
    "cat": "greetings",
    "he": "סליחה",
    "en": "Sorry / excuse me",
    "lang": "ISL",
    "descHe": "שתי ידיים, כף יד פתוחה, אצבעות צמודות, על גב היד השנייה, נע קדימה, הרחק מהגוף, חוזר על התנועה.",
    "descEn": "Two hands, open hand, fingers together, on the back of the other hand, moves forward, away from the body, repeat the movement.",
    "video": "https://vimeo.com/400886373",
    "gloss": "Sorry / Excuse Me"
  },
  {
    "id": "sign5",
    "cat": "greetings",
    "he": "לא",
    "en": "No",
    "lang": "ISL",
    "descHe": "יד אחת, אצבע מורה מושטת, לפני הגוף, במרחב, נע לצד.",
    "descEn": "One hand, index finger pointing, in front of the body, moves to the side.",
    "video": "https://vimeo.com/398629267",
    "gloss": "No"
  },
  {
    "id": "sign6",
    "cat": "greetings",
    "he": "נכון",
    "en": "True / right",
    "lang": "ISL",
    "descHe": "יד אחת, אגודל וזרת פתוחים, לפני הגוף, במרחב.",
    "descEn": "One hand, thumb and pinky out, in front of the body.",
    "video": "https://vimeo.com/497646849",
    "gloss": "True (Indeed)"
  },
  {
    "id": "sign7",
    "cat": "greetings",
    "he": "מצוין",
    "en": "Excellent",
    "lang": "ISL",
    "descHe": "יד אחת, אגודל ומורה נוגעים, שאר האצבעות פתוחות, לפני הגוף, במרחב, נע לצד.",
    "descEn": "One hand, thumb and index touching, other fingers up, in front of the body, moves to the side.",
    "video": "https://vimeo.com/398751875",
    "gloss": "Excellent"
  },
  {
    "id": "sign8",
    "cat": "needs",
    "he": "לעזור",
    "en": "Help",
    "lang": "ISL",
    "descHe": "שתי ידיים, כף יד פתוחה, אצבעות צמודות, לפני הגוף, במרחב, תנועה בקשת.",
    "descEn": "Two hands, open hand, fingers together, in front of the body, arc movement.",
    "video": "https://vimeo.com/497642057",
    "gloss": "Help"
  },
  {
    "id": "sign9",
    "cat": "needs",
    "he": "מים",
    "en": "Water",
    "lang": "ISL",
    "descHe": "יד אחת, אגרוף, אגודל בחוץ, ליד הפה, נע למעלה.",
    "descEn": "One hand, fist with thumb out, near the mouth, moves upwards.",
    "video": "https://vimeo.com/398552059",
    "gloss": "Water"
  },
  {
    "id": "sign10",
    "cat": "needs",
    "he": "לאכול",
    "en": "Eat",
    "lang": "ISL",
    "descHe": "יד אחת, קצות האצבעות נוגעים זה בזה, ליד הפה, חוזר על התנועה.",
    "descEn": "One hand, fingertips touching each other, near the mouth, repeat the movement.",
    "video": "https://vimeo.com/398629921",
    "gloss": "Eat"
  },
  {
    "id": "sign11",
    "cat": "needs",
    "he": "לשתות",
    "en": "Drink",
    "lang": "ISL",
    "descHe": "יד אחת, אגרוף, אגודל בחוץ, ליד הפה, נע אל הגוף.",
    "descEn": "One hand, fist with thumb out, near the mouth, moves towards the body.",
    "video": "https://vimeo.com/398747827",
    "gloss": "Drink Up"
  },
  {
    "id": "sign12",
    "cat": "needs",
    "he": "שירותים",
    "en": "Toilet",
    "lang": "ISL",
    "descHe": "יד אחת, אגודל וזרת פתוחים, בצד הפנים, מחזיקים את הסימן.",
    "descEn": "One hand, thumb and pinky out, at the side of the face, hold the sign.",
    "video": "https://vimeo.com/496344998",
    "gloss": "Toilet"
  },
  {
    "id": "sign13",
    "cat": "needs",
    "he": "כאב",
    "en": "Pain",
    "lang": "ISL",
    "descHe": "שתי ידיים, אגרוף, אגודל בחוץ, על החזה, תנועה מעגלית, חוזר על התנועה.",
    "descEn": "Two hands, fist with thumb out, on the chest, circular movement, repeat the movement.",
    "video": "https://vimeo.com/398629101",
    "gloss": "Pain"
  },
  {
    "id": "sign14",
    "cat": "needs",
    "he": "רופא",
    "en": "Doctor",
    "lang": "ISL",
    "descHe": "יד אחת, אגודל ומורה נוגעים, שאר האצבעות פתוחות, על פרק היד, נע למטה, חוזר על התנועה.",
    "descEn": "One hand, thumb and index touching, other fingers up, on the wrist, moves downwards, repeat the movement.",
    "video": "https://vimeo.com/398626788",
    "gloss": "Doctor"
  },
  {
    "id": "sign15",
    "cat": "needs",
    "he": "רעב",
    "en": "Hungry",
    "lang": "ISL",
    "descHe": "שתי ידיים, כף יד פתוחה, אצבעות צמודות, על הבטן, נע לצד השני.",
    "descEn": "Two hands, open hand, fingers together, on the stomach, moves across to the other side.",
    "video": "https://vimeo.com/398754088",
    "gloss": "Hungry"
  },
  {
    "id": "sign16",
    "cat": "needs",
    "he": "צמא",
    "en": "Thirsty",
    "lang": "ISL",
    "descHe": "יד אחת, כף יד פתוחה, אצבעות פתוחות, ליד הצוואר, נע למטה.",
    "descEn": "One hand, open hand, fingers spread, near the neck, moves downwards.",
    "video": "https://vimeo.com/398752014",
    "gloss": "Thirsty"
  },
  {
    "id": "sign17",
    "cat": "needs",
    "he": "עוד",
    "en": "More",
    "lang": "ISL",
    "descHe": "יד אחת, אצבע מורה מושטת, לפני הגוף, במרחב, תנועה בקשת.",
    "descEn": "One hand, index finger pointing, in front of the body, arc movement.",
    "video": "https://vimeo.com/497646737",
    "gloss": "More"
  },
  {
    "id": "sign18",
    "cat": "people",
    "he": "אמא",
    "en": "Mother",
    "lang": "ISL",
    "descHe": "יד אחת, אצבע מורה מושטת, ליד הלחי, נע לצד השני, חוזר על התנועה.",
    "descEn": "One hand, index finger pointing, near the cheek, moves across to the other side, repeat the movement.",
    "video": "https://vimeo.com/398622967",
    "gloss": "Mother"
  },
  {
    "id": "sign19",
    "cat": "people",
    "he": "אבא",
    "en": "Father",
    "lang": "ISL",
    "descHe": "יד אחת, אצבע מורה מושטת, ליד הפנים, נע למטה, חוזר על התנועה.",
    "descEn": "One hand, index finger pointing, near the face, moves downwards, repeat the movement.",
    "video": "https://vimeo.com/398622717",
    "gloss": "Father"
  },
  {
    "id": "sign20",
    "cat": "people",
    "he": "חבר",
    "en": "Friend",
    "lang": "ISL",
    "descHe": "שתי ידיים, כף יד פתוחה, אצבעות פתוחות, על כף היד השנייה, נע לצד השני, הידיים אוחזות זו בזו, חוזר על התנועה.",
    "descEn": "Two hands, open hand, fingers spread, on the palm of the other hand, moves across to the other side, the hands grasp each other, repeat the movement.",
    "video": "https://vimeo.com/398625587",
    "gloss": "Friend"
  },
  {
    "id": "sign21",
    "cat": "people",
    "he": "מורה",
    "en": "Teacher",
    "lang": "ISL",
    "descHe": "שתי ידיים, קצות האצבעות נוגעים זה בזה, לפני הגוף, במרחב, נע לצד, חוזר על התנועה.",
    "descEn": "Two hands, fingertips touching each other, in front of the body, moves to the side, repeat the movement.",
    "video": "https://vimeo.com/398625100",
    "gloss": "Teacher"
  },
  {
    "id": "sign22",
    "cat": "people",
    "he": "סבתא",
    "en": "Grandmother",
    "lang": "ISL",
    "descHe": "יד אחת, אגרוף, ליד הסנטר, נע למעלה, חוזר על התנועה.",
    "descEn": "One hand, fist, near the chin, moves upwards, repeat the movement.",
    "video": "https://vimeo.com/398626749",
    "gloss": "Grandmother"
  },
  {
    "id": "sign23",
    "cat": "people",
    "he": "משפחה",
    "en": "Family",
    "lang": "ISL",
    "descHe": "שתי ידיים, קצות האצבעות נוגעים זה בזה, לפני הגוף, במרחב, תנועה מעגלית.",
    "descEn": "Two hands, fingertips touching each other, in front of the body, circular movement.",
    "video": "https://vimeo.com/398787620",
    "gloss": "Family"
  },
  {
    "id": "sign24",
    "cat": "school",
    "he": "ללמוד",
    "en": "Learn / study",
    "lang": "ISL",
    "descHe": "יד אחת, קצות האצבעות נוגעים זה בזה, ליד המצח, תנועה בקשת, חוזר על התנועה.",
    "descEn": "One hand, fingertips touching each other, near the forehead, arc movement, repeat the movement.",
    "video": "https://vimeo.com/398794300",
    "gloss": "Study / Learn"
  },
  {
    "id": "sign25",
    "cat": "school",
    "he": "לשאול",
    "en": "Ask a question",
    "lang": "ISL",
    "descHe": "יד אחת, אגודל ומורה נוגעים, שאר האצבעות פתוחות, מתחת לפה, תנועה בקשת.",
    "descEn": "One hand, thumb and index touching, other fingers up, under the mouth, arc movement.",
    "video": "https://vimeo.com/400545238",
    "gloss": "Ask (A Question)"
  },
  {
    "id": "sign26",
    "cat": "school",
    "he": "לכתוב",
    "en": "Write",
    "lang": "ISL",
    "descHe": "שתי ידיים, אגודל ומורה נוגעים, שאר האצבעות פתוחות, על כף היד השנייה, נע לצד, חוזר על התנועה.",
    "descEn": "Two hands, thumb and index touching, other fingers up, on the palm of the other hand, moves to the side, repeat the movement.",
    "video": "https://vimeo.com/398635411",
    "gloss": "Write"
  },
  {
    "id": "sign27",
    "cat": "school",
    "he": "לקרוא",
    "en": "Read",
    "lang": "ISL",
    "descHe": "שתי ידיים, שתי אצבעות פתוחות, על כף היד השנייה, נע למטה.",
    "descEn": "Two hands, two fingers up in a V, on the palm of the other hand, moves downwards.",
    "video": "https://vimeo.com/398746707",
    "gloss": "Reading (1)"
  },
  {
    "id": "sign28",
    "cat": "school",
    "he": "כיתה",
    "en": "Class",
    "lang": "ISL",
    "descHe": "שתי ידיים, יד בצורת C, לפני הגוף, במרחב, תנועה בקשת.",
    "descEn": "Two hands, C-shaped hand, in front of the body, arc movement.",
    "video": "https://vimeo.com/400913158",
    "gloss": "Class (School) (2)"
  },
  {
    "id": "sign29",
    "cat": "school",
    "he": "לסמן",
    "en": "To sign",
    "lang": "ISL",
    "descHe": "שתי ידיים, כף יד פתוחה, אצבעות פתוחות, לפני הגוף, במרחב, נע למטה, חוזר על התנועה.",
    "descEn": "Two hands, open hand, fingers spread, in front of the body, moves downwards, repeat the movement.",
    "video": "https://vimeo.com/497646584",
    "gloss": "Signing / To Sign"
  },
  {
    "id": "sign30",
    "cat": "feelings",
    "he": "שמח",
    "en": "Happy",
    "lang": "ISL",
    "descHe": "שתי ידיים, כף יד פתוחה, אצבעות צמודות, על החזה, נע למעלה, חוזר על התנועה.",
    "descEn": "Two hands, open hand, fingers together, on the chest, moves upwards, repeat the movement.",
    "video": "https://vimeo.com/398754151",
    "gloss": "Happy-1"
  },
  {
    "id": "sign31",
    "cat": "feelings",
    "he": "כועס",
    "en": "Angry",
    "lang": "ISL",
    "descHe": "יד אחת, אצבעות מכופפות כמו טופר, על החזה, נע במעגל, חוזר על התנועה.",
    "descEn": "One hand, fingers bent like a claw, on the chest, moves in a circle, repeat the movement.",
    "video": "https://vimeo.com/497646816",
    "gloss": "Angry"
  },
  {
    "id": "sign32",
    "cat": "feelings",
    "he": "לאהוב",
    "en": "Love",
    "lang": "ISL",
    "descHe": "שתי ידיים, כף יד פתוחה, אצבעות פתוחות, על החזה, נע אל הגוף.",
    "descEn": "Two hands, open hand, fingers spread, on the chest, moves towards the body.",
    "video": "https://vimeo.com/398629841",
    "gloss": "Love (A Person)"
  },
  {
    "id": "sign33",
    "cat": "feelings",
    "he": "טוב",
    "en": "Good",
    "lang": "ISL",
    "descHe": "יד אחת, קצות האצבעות נוגעים זה בזה, לפני הגוף, במרחב, נע למטה.",
    "descEn": "One hand, fingertips touching each other, in front of the body, moves downwards.",
    "video": "https://vimeo.com/398751197",
    "gloss": "Good (Positive)"
  },
  {
    "id": "sign34",
    "cat": "feelings",
    "he": "יפה",
    "en": "Beautiful",
    "lang": "ISL",
    "descHe": "יד אחת, אצבעות מכופפות, ליד הסנטר, נע למטה, היד נסגרת.",
    "descEn": "One hand, bent fingers, near the chin, moves downwards, the hand closes.",
    "video": "https://vimeo.com/398751280",
    "gloss": "Beautiful (Positive / Good)"
  },
  {
    "id": "sign35",
    "cat": "time",
    "he": "עכשיו",
    "en": "Now",
    "lang": "ISL",
    "descHe": "שתי ידיים, אגודל וזרת פתוחים, לפני הגוף, במרחב, נע למטה.",
    "descEn": "Two hands, thumb and pinky out, in front of the body, moves downwards.",
    "video": "https://vimeo.com/398754343",
    "gloss": "Now (1)"
  },
  {
    "id": "sign36",
    "cat": "time",
    "he": "היום",
    "en": "Today",
    "lang": "ISL",
    "descHe": "יד אחת, אצבע מורה מושטת, לפני הגוף, במרחב, נע למטה.",
    "descEn": "One hand, index finger pointing, in front of the body, moves downwards.",
    "video": "https://vimeo.com/398754282",
    "gloss": "Today"
  },
  {
    "id": "sign37",
    "cat": "time",
    "he": "בית",
    "en": "Home / house",
    "lang": "ISL",
    "descHe": "שתי ידיים, כף יד פתוחה, אצבעות צמודות, לפני הגוף, במרחב, נע לצד השני, חוזר על התנועה.",
    "descEn": "Two hands, open hand, fingers together, in front of the body, moves across to the other side, repeat the movement.",
    "video": "https://vimeo.com/496345424",
    "gloss": "House"
  },
  {
    "id": "sign38",
    "cat": "time",
    "he": "איפה",
    "en": "Where",
    "lang": "ISL",
    "descHe": "שתי ידיים, לפני הגוף, במרחב, נע קדימה, הרחק מהגוף, חוזר על התנועה.",
    "descEn": "Two hands, in front of the body, moves forward, away from the body, repeat the movement.",
    "video": "https://vimeo.com/398755270",
    "gloss": "Where"
  },
  {
    "id": "sign39",
    "cat": "time",
    "he": "מתי",
    "en": "When",
    "lang": "ISL",
    "descHe": "שתי ידיים, כף יד פתוחה, אצבעות פתוחות, לפני הגוף, במרחב, האצבעות מתנועעות.",
    "descEn": "Two hands, open hand, fingers spread, in front of the body, the fingers wiggle.",
    "video": "https://vimeo.com/398755495",
    "gloss": "When"
  },
  {
    "id": "sign40",
    "cat": "time",
    "he": "מה",
    "en": "What",
    "lang": "ISL",
    "descHe": "יד אחת, לפני הגוף, במרחב.",
    "descEn": "One hand, in front of the body.",
    "video": "https://vimeo.com/398755368",
    "gloss": "What"
  }
];
  var data = { SIGN_CATEGORIES: SIGN_CATEGORIES, SIGNS: SIGNS };
  root.SignBridgeSigns = data;
  if (typeof module !== "undefined" && module.exports) module.exports = data;
})(typeof window !== "undefined" ? window : globalThis);
