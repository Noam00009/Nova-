/* TutorFree lesson data. Every text field is [Hebrew, English]. */
(function (global) {
  'use strict';
  var SUBJECTS = [
    { id: 'math', color: '#e4572e', icon: 'M12 5v14M5 12h14',
      name: ['מתמטיקה', 'Maths'], desc: ['שברים, אחוזים ומשוואות', 'Fractions, percentages and equations'] },
    { id: 'english', color: '#7c4dff', icon: 'M5 20L12 4l7 16M8 14h8',
      name: ['אנגלית', 'English'], desc: ['זמנים ואוצר מילים', 'Tenses and vocabulary'] },
    { id: 'science', color: '#0e9f6e', icon: 'M5 19C5 10 12 4 20 4c0 8-6 15-15 15zM5 19c3-6 7-10 12-12',
      name: ['מדעים', 'Science'], desc: ['צמחים, כבידה ומים', 'Plants, gravity and water'] },
    { id: 'java', color: '#2563eb', icon: 'M8 6l-5 6 5 6M16 6l5 6-5 6',
      name: ['Java ומחשבים', 'Java and computing'], desc: ['משתנים, תנאים ולולאות', 'Variables, conditions and loops'] }
  ];

  function Q(he, en, choices, answer, hintHe, hintEn) {
    return { q: [he, en], choices: choices, answer: answer, hint: [hintHe, hintEn] };
  }

  var LESSONS = [
    { id: 'math-fractions', subject: 'math',
      title: ['שברים', 'Fractions'],
      explain: ['שבר הוא חלק משלם. המספר למעלה נקרא מונה ואומר כמה חלקים לקחנו. המספר למטה נקרא מכנה ואומר לכמה חלקים שווים חילקנו את השלם. בשבר 3/4 חילקנו פיצה ל-4 חלקים שווים ולקחנו 3.',
        'A fraction is part of a whole. The top number, the numerator, says how many parts we took. The bottom number, the denominator, says into how many equal parts we cut the whole. In 3/4 we cut a pizza into 4 equal parts and took 3.'],
      another: ['דמיינו עוגה. המכנה הוא כמה פרוסות חתכנו. המונה הוא כמה פרוסות שמנו בצלחת. חצי עוגה זה 1/2, רבע עוגה זה 1/4. ככל שהמכנה גדול יותר, כל פרוסה קטנה יותר.',
        'Picture a cake. The denominator is how many slices we cut. The numerator is how many slices are on the plate. Half a cake is 1/2, a quarter is 1/4. The bigger the denominator, the smaller each slice.'],
      example: ['דוגמה: 1/2 + 1/4. מוצאים מכנה משותף 4. הופכים את 1/2 ל-2/4. אז 2/4 + 1/4 = 3/4.',
        'Example: 1/2 + 1/4. Find the common denominator 4. Turn 1/2 into 2/4. Then 2/4 + 1/4 = 3/4.'],
      questions: [
        Q('מה המונה בשבר 5/8?', 'What is the numerator in 5/8?', ['8', '5', '13', '3'], 1, 'המונה הוא המספר למעלה.', 'The numerator is the top number.'),
        Q('כמה זה 1/2 + 1/2?', 'What is 1/2 + 1/2?', ['1/4', '2/4', '1', '1/2'], 2, 'שני חצאים הם שלם אחד.', 'Two halves make one whole.'),
        Q('איזה שבר גדול יותר?', 'Which fraction is bigger?', ['1/4', '1/8', 'שווה', 'אי אפשר לדעת'], 0, 'פרוסה מתוך 4 גדולה מפרוסה מתוך 8.', 'A slice out of 4 is bigger than a slice out of 8.')
      ] },
    { id: 'math-percentages', subject: 'math',
      title: ['אחוזים', 'Percentages'],
      explain: ['אחוז הוא חלק מתוך 100. 50% זה חצי, 25% זה רבע, 10% זה עשירית. כדי למצוא אחוז ממספר, הופכים את האחוז לשבר ומכפילים.',
        'A percent is a part out of 100. 50% is a half, 25% is a quarter, 10% is a tenth. To find a percent of a number, turn the percent into a fraction and multiply.'],
      another: ['חשבו על מבחן עם 100 נקודות. קיבלתם 80 נקודות? זה 80%. הנחה של 20% בחנות אומרת שמשלמים 80% מהמחיר.',
        'Think of a test with 100 points. You scored 80 points? That is 80%. A 20% discount in a shop means you pay 80% of the price.'],
      example: ['דוגמה: כמה זה 20% מ-50? 20/100 מצטמצם ל-1/5. 50 חלקי 5 שווה 10. אז התשובה 10.',
        'Example: what is 20% of 50? 20/100 simplifies to 1/5. 50 divided by 5 is 10. So the answer is 10.'],
      questions: [
        Q('כמה זה 10% מ-200?', 'What is 10% of 200?', ['2', '20', '200', '10'], 1, '10% זה לחלק ב-10.', '10% means divide by 10.'),
        Q('כמה זה 50% מ-80?', 'What is 50% of 80?', ['40', '50', '30', '160'], 0, '50% זה חצי.', '50% is a half.'),
        Q('חולצה עולה 100 שקלים ויש 25% הנחה. כמה משלמים?', 'A shirt costs 100 shekels with 25% off. How much do you pay?', ['25', '75', '125', '50'], 1, 'מורידים רבע מ-100.', 'Take a quarter off 100.')
      ] },
    { id: 'math-equations', subject: 'math',
      title: ['משוואות', 'Equations'],
      explain: ['משוואה היא שוויון עם נעלם, בדרך כלל x. המטרה: להשאיר את x לבד בצד אחד. הכלל הזהב: מה שעושים לצד אחד, עושים גם לצד השני.',
        'An equation is an equality with an unknown, usually x. The goal: leave x alone on one side. The golden rule: whatever you do to one side, do to the other side too.'],
      another: ['דמיינו מאזניים. שני הצדדים שווים. אם מורידים 5 מצד אחד, חייבים להוריד 5 גם מהצד השני, אחרת המאזניים נופלים.',
        'Picture a balance scale. Both sides are equal. If you take 5 off one side, you must take 5 off the other side too, or the scale tips.'],
      example: ['דוגמה: x + 5 = 12. מחסרים 5 משני הצדדים: x = 7. בדיקה: 7 + 5 = 12. נכון.',
        'Example: x + 5 = 12. Subtract 5 from both sides: x = 7. Check: 7 + 5 = 12. Correct.'],
      questions: [
        Q('אם x + 3 = 10, כמה x?', 'If x + 3 = 10, what is x?', ['13', '7', '3', '30'], 1, 'מחסרים 3 משני הצדדים.', 'Subtract 3 from both sides.'),
        Q('אם 2x = 14, כמה x?', 'If 2x = 14, what is x?', ['28', '12', '7', '2'], 2, 'מחלקים את שני הצדדים ב-2.', 'Divide both sides by 2.'),
        Q('אם x - 4 = 6, כמה x?', 'If x - 4 = 6, what is x?', ['2', '10', '24', '6'], 1, 'מוסיפים 4 לשני הצדדים.', 'Add 4 to both sides.')
      ] },
    { id: 'english-present', subject: 'english',
      title: ['Present Simple - הווה פשוט', 'Present Simple'],
      explain: ['משתמשים ב-Present Simple להרגלים ועובדות: I play football every day. עם he, she, it מוסיפים s לפועל: She plays, He reads.',
        'Use Present Simple for habits and facts: I play football every day. With he, she, it add s to the verb: She plays, He reads.'],
      another: ['חשבו על לוח זמנים קבוע: השמש זורחת, אני הולך לבית הספר. מילות רמז: always, usually, every day.',
        'Think of a fixed timetable: the sun rises, I go to school. Clue words: always, usually, every day.'],
      example: ['דוגמה: He ___ to school by bus. התשובה: goes. כי עם he מוסיפים s, ו-go הופך ל-goes.',
        'Example: He ___ to school by bus. Answer: goes. With he we add s, and go becomes goes.'],
      questions: [
        Q('She ___ tennis every week.', 'She ___ tennis every week.', ['play', 'plays', 'playing', 'played'], 1, 'עם she מוסיפים s.', 'With she, add s.'),
        Q('They ___ in Israel.', 'They ___ in Israel.', ['lives', 'live', 'living', 'lived'], 1, 'עם they לא מוסיפים s.', 'With they, no s.'),
        Q('איזו מילה מתאימה ל-Present Simple?', 'Which word fits Present Simple?', ['yesterday', 'now', 'always', 'tomorrow'], 2, 'always = תמיד, הרגל.', 'Always means a habit.')
      ] },
    { id: 'english-past', subject: 'english',
      title: ['Past Simple - עבר פשוט', 'Past Simple'],
      explain: ['Past Simple מספר על משהו שנגמר בעבר: Yesterday I played football. לרוב הפעלים מוסיפים ed. פעלים חריגים: go → went, see → saw, have → had, eat → ate.',
        'Past Simple talks about finished past actions: Yesterday I played football. Most verbs add ed. Irregular verbs: go → went, see → saw, have → had, eat → ate.'],
      another: ['מילת הרמז הכי חזקה היא yesterday. ראיתם yesterday? הפועל בעבר. גם last night ו-last week.',
        'The strongest clue word is yesterday. See yesterday? The verb is past. Also last night and last week.'],
      example: ['דוגמה: Yesterday we ___ a film. התשובה: watched. כי yesterday זה עבר, ו-watch + ed = watched.',
        'Example: Yesterday we ___ a film. Answer: watched. Yesterday is past, and watch + ed = watched.'],
      questions: [
        Q('Yesterday I ___ to school.', 'Yesterday I ___ to school.', ['go', 'goes', 'went', 'going'], 2, 'go בעבר הוא went.', 'The past of go is went.'),
        Q('She ___ TV last night.', 'She ___ TV last night.', ['watch', 'watched', 'watches', 'watching'], 1, 'last night = עבר, מוסיפים ed.', 'Last night is past, add ed.'),
        Q('מה העבר של eat?', 'What is the past of eat?', ['eated', 'eats', 'ate', 'eating'], 2, 'eat הוא פועל חריג.', 'Eat is irregular.')
      ] },
    { id: 'english-vocab', subject: 'english',
      title: ['אוצר מילים - בית ספר', 'Vocabulary - school'],
      explain: ['מילים חשובות: library = ספרייה, homework = שיעורי בית, teacher = מורה, exam = מבחן, notebook = מחברת, question = שאלה, answer = תשובה.',
        'Key words: library, homework, teacher, exam, notebook, question, answer. Learn each word inside a sentence, not alone.'],
      another: ['טריק זיכרון: חברו מילה לתמונה. library נשמע כמו "לייבררי" - דמיינו ספרים עפים. ככל שהתמונה מצחיקה יותר, זוכרים טוב יותר.',
        'Memory trick: connect a word to a picture. For library, picture flying books. The funnier the picture, the better you remember.'],
      example: ['דוגמה: I do my homework in the library. = אני עושה שיעורי בית בספרייה. שתי מילים חדשות במשפט אחד.',
        'Example: I do my homework in the library. Two new words in one sentence.'],
      questions: [
        Q('מה זה library?', 'What does library mean?', ['ספרייה', 'מחברת', 'מבחן', 'מורה'], 0, 'מקום עם הרבה ספרים.', 'A place with many books.'),
        Q('איך אומרים שיעורי בית באנגלית?', 'How do you say שיעורי בית in English?', ['housework', 'homework', 'exam', 'notebook'], 1, 'home + work.', 'Home + work.'),
        Q('מה זה exam?', 'What does exam mean?', ['שאלה', 'תשובה', 'מבחן', 'שיעור'], 2, 'בודקים בו מה למדתם.', 'It tests what you learned.')
      ] },
    { id: 'science-photosynthesis', subject: 'science',
      title: ['פוטוסינתזה', 'Photosynthesis'],
      explain: ['צמח מייצר לעצמו אוכל בתהליך שנקרא פוטוסינתזה. הוא לוקח מים מהאדמה, פחמן דו-חמצני מהאוויר ואור מהשמש. התוצאה: סוכר לצמח וחמצן לאוויר, שאנחנו נושמים.',
        'A plant makes its own food by photosynthesis. It takes water from the soil, carbon dioxide from the air and light from the sun. The result: sugar for the plant and oxygen in the air, which we breathe.'],
      another: ['העלה הוא מטבח קטן. השמש היא האש, המים והאוויר הם המצרכים, הסוכר הוא האוכל המוכן, והחמצן הוא הריח שיוצא החוצה.',
        'The leaf is a small kitchen. The sun is the fire, water and air are the ingredients, sugar is the cooked food, and oxygen is what comes out.'],
      example: ['דוגמה: שמים צמח בחושך שבוע. הוא נהיה חלש וצהוב, כי בלי אור אין פוטוסינתזה ואין אוכל.',
        'Example: put a plant in darkness for a week. It becomes weak and yellow, because without light there is no photosynthesis and no food.'],
      questions: [
        Q('מה הצמח צריך לפוטוסינתזה?', 'What does a plant need for photosynthesis?', ['רק מים', 'אור, מים ופחמן דו-חמצני', 'רק אור', 'חמצן'], 1, 'שלושה דברים: אור, מים, אוויר.', 'Three things: light, water, air.'),
        Q('מה הצמח משחרר לאוויר?', 'What does the plant release into the air?', ['פחמן דו-חמצני', 'חמצן', 'עשן', 'מים'], 1, 'את זה אנחנו נושמים.', 'We breathe it.'),
        Q('איפה קורית הפוטוסינתזה בעיקר?', 'Where does photosynthesis mainly happen?', ['בשורשים', 'בגזע', 'בעלים', 'בפרחים'], 2, 'החלק הירוק של הצמח.', 'The green part of the plant.')
      ] },
    { id: 'science-gravity', subject: 'science',
      title: ['כבידה', 'Gravity'],
      explain: ['כבידה היא כוח שמושך דברים זה לזה. כדור הארץ ענק, אז הוא מושך אותנו ואת כל הדברים למטה. לכן כדור שנזרק למעלה תמיד נופל חזרה.',
        'Gravity is a force that pulls things towards each other. Earth is huge, so it pulls us and everything down. That is why a ball thrown up always falls back.'],
      another: ['דמיינו מגנט ענק מתחת לרגליים. הוא מושך הכול למטה כל הזמן, גם כשלא מרגישים. על הירח המגנט חלש יותר, אז קופצים גבוה.',
        'Imagine a giant magnet under your feet. It pulls everything down all the time, even when you do not feel it. On the Moon the magnet is weaker, so you jump higher.'],
      example: ['דוגמה: מפילים כדור ואבן מאותו גובה. שניהם נופלים למטה בגלל הכבידה. בחלל, בלי כבידה חזקה, אסטרונאוטים מרחפים.',
        'Example: drop a ball and a stone from the same height. Both fall down because of gravity. In space, without strong gravity, astronauts float.'],
      questions: [
        Q('למה דברים נופלים למטה?', 'Why do things fall down?', ['הרוח', 'הכבידה', 'השמש', 'המגנטיות של הרצפה'], 1, 'כוח שמושך למרכז כדור הארץ.', 'A force pulling towards Earth.'),
        Q('איפה קופצים גבוה יותר?', 'Where can you jump higher?', ['על כדור הארץ', 'על הירח', 'אותו דבר', 'מתחת למים'], 1, 'הכבידה שם חלשה יותר.', 'Gravity is weaker there.'),
        Q('מה קורה לכדור שזורקים למעלה?', 'What happens to a ball thrown up?', ['עף לחלל', 'נשאר באוויר', 'נופל חזרה', 'נעלם'], 2, 'הכבידה מושכת אותו למטה.', 'Gravity pulls it down.')
      ] },
    { id: 'science-water', subject: 'science',
      title: ['מחזור המים', 'The water cycle'],
      explain: ['השמש מחממת מים בים, באגמים ובנהרות. המים מתאדים, עולים למעלה כגז שקוף, מתקררים והופכים לטיפות קטנות בעננים. כשהטיפות כבדות, הן יורדות כגשם.',
        'The sun heats water in seas, lakes and rivers. The water evaporates, rises as an invisible gas, cools and becomes tiny drops in clouds. When the drops get heavy, they fall as rain.'],
      another: ['המים עושים סיבוב בלי סוף: ים, שמיים, ענן, גשם, נהר, ושוב ים. המים שאתם שותים היום אולי היו פעם באוקיינוס.',
        'Water goes round forever: sea, sky, cloud, rain, river, and sea again. The water you drink today may once have been in the ocean.'],
      example: ['דוגמה: כוס מים קרים ביום חם מתכסה בטיפות מבחוץ. אדי מים באוויר התקררו על הכוס והפכו למים. זה נקרא עיבוי.',
        'Example: a glass of cold water on a hot day gets drops on the outside. Water vapour in the air cooled on the glass and became water. That is condensation.'],
      questions: [
        Q('איך נקרא המעבר ממים לגז?', 'What is it called when water becomes gas?', ['עיבוי', 'אידוי', 'הקפאה', 'המסה'], 1, 'השמש מחממת והמים עולים.', 'The sun heats and water rises.'),
        Q('ממה עשויים עננים?', 'What are clouds made of?', ['עשן', 'טיפות מים קטנות', 'צמר גפן', 'אבק'], 1, 'טיפות קטנטנות באוויר.', 'Tiny drops in the air.'),
        Q('מה מחמם את המים ומתחיל את המחזור?', 'What heats the water and starts the cycle?', ['הירח', 'הרוח', 'השמש', 'הגשם'], 2, 'המקור לחום.', 'The source of heat.')
      ] },
    { id: 'java-variables', subject: 'java',
      title: ['משתנים ב-Java', 'Java variables'],
      explain: ['משתנה הוא קופסה עם שם ששומרת ערך. ב-Java כותבים קודם את הסוג, אחר כך את השם, ואז את הערך: int age = 15; למספר שלם, double price = 9.5; למספר עם נקודה, String name = "Noam"; לטקסט.',
        'A variable is a named box that stores a value. In Java write the type, then the name, then the value: int age = 15; for a whole number, double price = 9.5; for a decimal, String name = "Noam"; for text.'],
      another: ['חשבו על מגירות עם מדבקות. המדבקה היא שם המשתנה, הסוג אומר מה מותר לשים במגירה: רק מספרים שלמים, או רק טקסט.',
        'Think of drawers with labels. The label is the variable name, and the type says what may go in the drawer: only whole numbers, or only text.'],
      example: ['דוגמה: int score = 90; ואז score = score + 10; עכשיו score שווה 100. המשתנה שמר את הערך החדש.',
        'Example: int score = 90; then score = score + 10; now score equals 100. The variable stored the new value.'],
      questions: [
        Q('איזה סוג מתאים לגיל?', 'Which type fits an age?', ['String', 'int', 'double', 'boolean'], 1, 'גיל הוא מספר שלם.', 'Age is a whole number.'),
        Q('איך שומרים שם ב-Java?', 'How do you store a name in Java?', ['int name = "Noam";', 'String name = "Noam";', 'name = Noam;', 'double name = "Noam";'], 1, 'טקסט שומרים ב-String עם מרכאות.', 'Text goes in a String with quotes.'),
        Q('אם int x = 5; ואז x = x + 2; כמה x?', 'If int x = 5; then x = x + 2; what is x?', ['5', '2', '7', '52'], 2, '5 ועוד 2.', '5 plus 2.')
      ] },
    { id: 'java-conditions', subject: 'java',
      title: ['תנאים ב-Java', 'Java conditions'],
      explain: ['תנאי if בודק אם משהו נכון. רק אם נכון, הקוד שבתוך הסוגריים המסולסלים רץ. אפשר להוסיף else למקרה ההפוך. להשוואה משתמשים ב-==, לא ב-= אחד, כי = אחד זה השמה.',
        'An if condition checks whether something is true. Only if true does the code in the curly braces run. Add else for the opposite case. Comparison uses ==, not a single =, because a single = is assignment.'],
      another: ['if הוא כמו שומר בשער. הוא שואל שאלה: הגיל מעל 18? אם כן, נכנסים. אם לא, ה-else שולח למקום אחר.',
        'An if is like a guard at a gate. He asks a question: is the age over 18? If yes, you enter. If not, the else sends you somewhere else.'],
      example: ['דוגמה: if (grade >= 55) { System.out.println("Pass"); } else { System.out.println("Try again"); }',
        'Example: if (grade >= 55) { System.out.println("Pass"); } else { System.out.println("Try again"); }'],
      questions: [
        Q('איך בודקים אם x שווה ל-5?', 'How do you check if x equals 5?', ['if (x = 5)', 'if (x == 5)', 'if (x === 5)', 'if x == 5'], 1, 'השוואה היא ==.', 'Comparison is ==.'),
        Q('מתי רץ הקוד של else?', 'When does the else code run?', ['תמיד', 'כשהתנאי נכון', 'כשהתנאי לא נכון', 'אף פעם'], 2, 'else הוא המקרה ההפוך.', 'Else is the opposite case.'),
        Q('מה המשמעות של >= ?', 'What does >= mean?', ['קטן מ', 'גדול או שווה', 'שווה בדיוק', 'לא שווה'], 1, 'גדול, או בדיוק שווה.', 'Greater, or exactly equal.')
      ] },
    { id: 'java-loops', subject: 'java',
      title: ['לולאות ב-Java', 'Java loops'],
      explain: ['לולאה חוזרת על קוד. לולאת for מתאימה כשידוע כמה פעמים חוזרים: for (int i = 0; i < 5; i++) רצה 5 פעמים, עם i מ-0 עד 4. לולאת while חוזרת עד שתנאי משתנה, למשל עד שהמשתמש מכניס -1.',
        'A loop repeats code. A for loop fits when you know the number of repeats: for (int i = 0; i < 5; i++) runs 5 times, with i from 0 to 4. A while loop repeats until a condition changes, for example until the user enters -1.'],
      another: ['for הוא כמו לספור מדרגות: ידוע שיש 10 מדרגות. while הוא כמו ללכת עד שמגיעים הביתה: לא ידוע כמה צעדים, אבל ידוע מתי עוצרים.',
        'A for loop is like counting stairs: you know there are 10. A while loop is like walking until you get home: you do not know the steps, but you know when to stop.'],
      example: ['דוגמה: for (int i = 1; i <= 3; i++) { System.out.println(i); } מדפיס 1, אחר כך 2, אחר כך 3.',
        'Example: for (int i = 1; i <= 3; i++) { System.out.println(i); } prints 1, then 2, then 3.'],
      questions: [
        Q('כמה פעמים רצה for (int i = 0; i < 5; i++)?', 'How many times does for (int i = 0; i < 5; i++) run?', ['4', '5', '6', '0'], 1, 'i עובר על 0,1,2,3,4.', 'i goes 0,1,2,3,4.'),
        Q('מתי משתמשים ב-while?', 'When do you use while?', ['כשידוע מספר החזרות', 'כשחוזרים עד שתנאי משתנה', 'אף פעם', 'רק להדפסה'], 1, 'למשל עד שמכניסים -1.', 'For example until -1 is entered.'),
        Q('מה עושה i++?', 'What does i++ do?', ['מוסיף 1 ל-i', 'מחסר 1 מ-i', 'מכפיל את i', 'מאפס את i'], 0, 'קיצור ל-i = i + 1.', 'Short for i = i + 1.')
      ] }
  ];

  LESSONS.forEach(function (lesson) {
    lesson.questions.forEach(function (q) { q.topic = lesson.id; q.subject = lesson.subject; });
  });

  var api = { SUBJECTS: SUBJECTS, LESSONS: LESSONS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.TutorData = api;
})(typeof window !== 'undefined' ? window : globalThis);
