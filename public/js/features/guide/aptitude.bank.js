// Fixed aptitude practice questions (numbers, logic, verbal): no AI, no cost. No logic here, so it is safe to edit.
// answer = the index (0-3) of the right option. why = the explanation shown after the student answers.
const Q = (id, q, options, answer, why) => ({ id, q, options, answer, why });

export const KINDS = [['numbers', 'Numbers'], ['logic', 'Logic'], ['verbal', 'Verbal']];

export const BANK = {
    numbers: [
        Q('n1', 'A shirt costs \u20B9800 after a 20% discount. What was the original price?', ['\u20B9960', '\u20B91,000', '\u20B91,040', '\u20B91,200'], 1, 'After a 20% discount you pay 80% of the price. So the price is 800 \u00F7 0.8 = \u20B91,000.'),
        Q('n2', 'A train covers 120 km in 2 hours. How long will it take to cover 300 km at the same speed?', ['4 hours', '5 hours', '6 hours', '7.5 hours'], 1, 'Speed = 120 \u00F7 2 = 60 km/h. Time = 300 \u00F7 60 = 5 hours.'),
        Q('n3', 'Two numbers are in the ratio 3 : 5 and their sum is 64. What is the larger number?', ['24', '32', '40', '48'], 2, '3x + 5x = 64, so x = 8. The larger number is 5 \u00D7 8 = 40.'),
        Q('n4', 'What is the simple interest on \u20B95,000 at 8% per year for 3 years?', ['\u20B91,000', '\u20B91,200', '\u20B91,500', '\u20B91,600'], 1, 'Simple interest = P \u00D7 R \u00D7 T \u00F7 100 = 5000 \u00D7 8 \u00D7 3 \u00F7 100 = \u20B91,200.'),
        Q('n5', 'The average of 5 numbers is 20. If one of them, 30, is removed, what is the average of the remaining 4?', ['15', '17.5', '18', '20'], 1, 'The total is 5 \u00D7 20 = 100. Without 30 it is 70, and 70 \u00F7 4 = 17.5.'),
        Q('n6', 'A can finish a job in 10 days and B in 15 days. Working together, how many days will they take?', ['5', '6', '7.5', '12.5'], 1, 'In one day they do 1/10 + 1/15 = 5/30 = 1/6 of the job, so they take 6 days.'),
        Q('n7', 'What is 15% of 240?', ['24', '30', '36', '40'], 2, '15% of 240 = 240 \u00D7 15 \u00F7 100 = 36.'),
        Q('n8', 'An item is bought for \u20B9400 and sold for \u20B9500. What is the profit percentage?', ['20%', '25%', '30%', '10%'], 1, 'Profit = 500 \u2212 400 = 100. Profit % = 100 \u00F7 400 \u00D7 100 = 25%.')
    ],
    logic: [
        Q('l1', 'Find the next number: 2, 6, 12, 20, 30, ?', ['38', '40', '42', '44'], 2, 'The gaps are 4, 6, 8, 10, so the next gap is 12 and the next number is 30 + 12 = 42.'),
        Q('l2', 'All roses are flowers. Some flowers fade quickly. Which statement MUST be true?', ['All roses fade quickly', 'Some roses fade quickly', 'Roses are flowers', 'No flowers are roses'], 2, 'Only the first sentence is certain: every rose is a flower. We are not told which flowers fade quickly.'),
        Q('l3', 'Which one is the odd one out? Apple, Banana, Carrot, Mango', ['Apple', 'Banana', 'Carrot', 'Mango'], 2, 'Apple, banana and mango are fruits. Carrot is a vegetable.'),
        Q('l4', 'If CAT is written as 3-1-20 (letters by their place in the alphabet), how is DOG written?', ['4-15-7', '4-14-7', '3-15-7', '4-15-8'], 0, 'D is the 4th letter, O is the 15th and G is the 7th, so DOG = 4-15-7.'),
        Q('l5', 'Ravi walks 5 km north, then 3 km east, then 5 km south. How far is he from where he started?', ['3 km', '5 km', '8 km', '13 km'], 0, 'The 5 km north and 5 km south cancel each other. He is only 3 km east of the start.'),
        Q('l6', 'Pointing to a man, Asha said, "He is my mother\'s only brother." How is the man related to Asha?', ['Father', 'Maternal uncle', 'Cousin', 'Grandfather'], 1, 'Her mother\'s brother is her maternal uncle (mama).'),
        Q('l7', 'Find the next number: 3, 6, 11, 18, 27, ?', ['36', '38', '40', '42'], 1, 'The gaps are 3, 5, 7, 9, so the next gap is 11 and the next number is 27 + 11 = 38.'),
        Q('l8', 'Today is Monday. What day will it be after 10 days?', ['Wednesday', 'Thursday', 'Friday', 'Saturday'], 1, 'A week has 7 days. 10 = 7 + 3, so the day is 3 days after Monday: Thursday.')
    ],
    verbal: [
        Q('v1', 'Choose the word closest in meaning to "rapid".', ['Slow', 'Quick', 'Late', 'Weak'], 1, 'Rapid means very fast, so "quick" is closest.'),
        Q('v2', 'Choose the word opposite in meaning to "scarce".', ['Rare', 'Plentiful', 'Costly', 'Little'], 1, 'Scarce means in short supply. The opposite is plentiful.'),
        Q('v3', 'Fill in the blank: She ___ to the office by bus every day.', ['go', 'goes', 'going', 'gone'], 1, 'With "she" in the simple present tense the verb takes -s: she goes.'),
        Q('v4', 'Choose the correct spelling.', ['Accomodate', 'Accommodate', 'Acommodate', 'Acomodate'], 1, 'Accommodate has a double c and a double m.'),
        Q('v5', 'What does the idiom "break the ice" mean?', ['Break something cold', 'Start a friendly conversation', 'End an argument', 'Feel very cold'], 1, 'To break the ice is to make people feel comfortable at the start of a meeting or conversation.'),
        Q('v6', 'Choose the correct sentence.', ['Neither of the boys are ready.', 'Neither of the boys is ready.', 'Neither of the boys were ready.', 'Neither of the boys be ready.'], 1, '"Neither" is singular, so it takes "is".'),
        Q('v7', 'Doctor : Hospital :: Teacher : ?', ['Book', 'School', 'Student', 'Exam'], 1, 'A doctor works in a hospital; a teacher works in a school.'),
        Q('v8', 'Riya saves \u20B9500 every month. After a year she buys a bicycle for \u20B95,000 and spends the rest of her savings on books. How much does she spend on books?', ['\u20B9500', '\u20B91,000', '\u20B91,500', '\u20B96,000'], 1, 'In 12 months she saves 12 \u00D7 500 = \u20B96,000. After the \u20B95,000 bicycle, \u20B91,000 is left for books.')
    ]
};
