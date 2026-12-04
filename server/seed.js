import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { pathToFileURL } from 'node:url';
import connectDB from './config/db.js';
import Question, { computeQuestionHash } from './models/Question.js';

dotenv.config();

export const APTITUDE_QUESTIONS = [
  // Quantitative (10)
  {
    round: 'aptitude',
    topic: 'Quantitative',
    question:
      'A train 150 m long passes a pole in 15 seconds. How long will it take to pass a 250 m platform at the same speed?',
    options: ['25 seconds', '30 seconds', '40 seconds', '45 seconds'],
    answer: '40 seconds',
    explanation: 'Speed = 150 / 15 = 10 m/s. Total distance = 150 + 250 = 400 m. Time = 400 / 10 = 40 s.',
  },
  {
    round: 'aptitude',
    topic: 'Quantitative',
    question:
      'If the price of a laptop is increased by 20% and then decreased by 20%, what is the net percentage change?',
    options: ['No change', '4% increase', '4% decrease', '2% decrease'],
    answer: '4% decrease',
    explanation: 'Net change = +20 - 20 + (20 * -20)/100 = -4%, i.e., 4% decrease.',
  },
  {
    round: 'aptitude',
    topic: 'Quantitative',
    question:
      'A and B together can finish a task in 12 days. A alone takes 20 days. In how many days can B alone finish it?',
    options: ['24 days', '28 days', '30 days', '32 days'],
    answer: '30 days',
    explanation: 'B rate = 1/12 - 1/20 = (5 - 3)/60 = 2/60 = 1/30, so B takes 30 days.',
  },
  {
    round: 'aptitude',
    topic: 'Quantitative',
    question:
      'The average age of 5 team members is 26 years. When a new member joins, the average becomes 27 years. What is the new member’s age?',
    options: ['30 years', '31 years', '32 years', '34 years'],
    answer: '32 years',
    explanation: 'Total of 6 = 6 * 27 = 162. Total of 5 = 5 * 26 = 130. Difference = 32 years.',
  },
  {
    round: 'aptitude',
    topic: 'Quantitative',
    question:
      'A shopkeeper buys an item for Rs. 800 and sells it for Rs. 960. What is the profit percentage?',
    options: ['15%', '18%', '20%', '25%'],
    answer: '20%',
    explanation: 'Profit = 160. Profit % = (160 / 800) * 100 = 20%.',
  },
  {
    round: 'aptitude',
    topic: 'Quantitative',
    question:
      'What is the simple interest on Rs. 5,000 at 8% per annum for 3 years?',
    options: ['Rs. 1,000', 'Rs. 1,100', 'Rs. 1,200', 'Rs. 1,400'],
    answer: 'Rs. 1,200',
    explanation: 'SI = (5000 * 8 * 3) / 100 = Rs. 1,200.',
  },
  {
    round: 'aptitude',
    topic: 'Quantitative',
    question:
      'Two numbers are in the ratio 3 : 5. If their sum is 96, what is the larger number?',
    options: ['36', '48', '54', '60'],
    answer: '60',
    explanation: '8 parts = 96 -> 1 part = 12. Larger number = 5 * 12 = 60.',
  },
  {
    round: 'aptitude',
    topic: 'Quantitative',
    question:
      'A car travels 180 km in 3 hours and then 120 km in 2 hours. What is its average speed?',
    options: ['55 km/h', '60 km/h', '62 km/h', '65 km/h'],
    answer: '60 km/h',
    explanation: 'Total distance = 300 km, total time = 5 hours. Average speed = 300 / 5 = 60 km/h.',
  },
  {
    round: 'aptitude',
    topic: 'Quantitative',
    question:
      'Two dice are thrown simultaneously. What is the probability of getting a sum of 7?',
    options: ['1/12', '1/9', '1/6', '5/36'],
    answer: '1/6',
    explanation: 'Favorable pairs: (1,6),(2,5),(3,4),(4,3),(5,2),(6,1) = 6 out of 36 = 1/6.',
  },
  {
    round: 'aptitude',
    topic: 'Quantitative',
    question:
      'In how many ways can the letters of the word "CODE" be arranged?',
    options: ['12', '16', '24', '32'],
    answer: '24',
    explanation: '4 distinct letters can be arranged in 4! = 24 ways.',
  },

  // Logical (10)
  {
    round: 'aptitude',
    topic: 'Logical',
    question: 'Find the next number in the series: 3, 8, 15, 24, 35, ?',
    options: ['46', '48', '49', '51'],
    answer: '48',
    explanation: 'Differences are +5, +7, +9, +11, so next is +13: 35 + 13 = 48.',
  },
  {
    round: 'aptitude',
    topic: 'Logical',
    question:
      'Pointing to a photograph, Rohan said, "She is the daughter of my grandfather’s only son." How is she related to Rohan?',
    options: ['Cousin', 'Sister', 'Aunt', 'Niece'],
    answer: 'Sister',
    explanation: 'Grandfather’s only son is Rohan’s father; his daughter is Rohan’s sister.',
  },
  {
    round: 'aptitude',
    topic: 'Logical',
    question:
      'In a code language, PLACE is written as QMBDF. How is DRIVE written in that code?',
    options: ['ESJWF', 'ESJVF', 'ETJWF', 'DRJWF'],
    answer: 'ESJWF',
    explanation: 'Each letter shifts forward by +1: D->E, R->S, I->J, V->W, E->F.',
  },
  {
    round: 'aptitude',
    topic: 'Logical',
    question:
      'Statements: All developers are analysts. Some analysts are architects. Conclusions: I. Some developers are architects. II. Some architects are analysts.',
    options: [
      'Only conclusion I follows',
      'Only conclusion II follows',
      'Both I and II follow',
      'Neither I nor II follows',
    ],
    answer: 'Only conclusion II follows',
    explanation: 'Some analysts are architects directly implies some architects are analysts; I is not guaranteed.',
  },
  {
    round: 'aptitude',
    topic: 'Logical',
    question: 'Find the odd one out: 16, 25, 36, 48, 64',
    options: ['16', '25', '48', '64'],
    answer: '48',
    explanation: 'All other numbers are perfect squares (4^2, 5^2, 6^2, 8^2).',
  },
  {
    round: 'aptitude',
    topic: 'Logical',
    question:
      'A person walks 5 km North, turns right and walks 3 km, then turns right and walks 5 km. In which direction is he from the starting point?',
    options: ['North', 'South', 'East', 'West'],
    answer: 'East',
    explanation: '5 km North and 5 km South cancel vertically, leaving 3 km East of start.',
  },
  {
    round: 'aptitude',
    topic: 'Logical',
    question: 'Complete the series: AZ, BY, CX, DW, ?',
    options: ['EV', 'EU', 'FV', 'EX'],
    answer: 'EV',
    explanation: 'First letter advances A->E, second letter retreats Z->V.',
  },
  {
    round: 'aptitude',
    topic: 'Logical',
    question:
      'If Monday falls on the 3rd of a month, which day will fall on the 24th of the same month?',
    options: ['Sunday', 'Monday', 'Tuesday', 'Wednesday'],
    answer: 'Monday',
    explanation: '24 - 3 = 21 days = 3 exact weeks, so it is Monday again.',
  },
  {
    round: 'aptitude',
    topic: 'Logical',
    question:
      'Five friends P, Q, R, S, T sit in a row facing North. R is in the middle. P is to the immediate left of R, and T is at the right end. Q sits between R and T. Who is at the left end?',
    options: ['P', 'Q', 'S', 'T'],
    answer: 'S',
    explanation: 'Order from left to right is S, P, R, Q, T. S is at the left end.',
  },
  {
    round: 'aptitude',
    topic: 'Logical',
    question:
      'Choose the missing number: 2, 6, 12, 20, 30, ?',
    options: ['38', '40', '42', '44'],
    answer: '42',
    explanation: 'Pattern is n*(n+1): 1*2, 2*3, 3*4, 4*5, 5*6, 6*7 = 42.',
  },

  // Verbal (10)
  {
    round: 'aptitude',
    topic: 'Verbal',
    question: 'Choose the word closest in meaning to "PRAGMATIC":',
    options: ['Idealistic', 'Practical', 'Hesitant', 'Elaborate'],
    answer: 'Practical',
    explanation: 'Pragmatic means dealing with things sensibly and realistically (practical).',
  },
  {
    round: 'aptitude',
    topic: 'Verbal',
    question:
      'Identify the error: "Neither the manager nor the engineers (A) / was informed (B) / about the server migration (C) / No error (D)."',
    options: ['Part (A)', 'Part (B)', 'Part (C)', 'No error (D)'],
    answer: 'Part (B)',
    explanation: 'With neither/nor, the verb agrees with the nearer plural subject "engineers" -> "were informed".',
  },
  {
    round: 'aptitude',
    topic: 'Verbal',
    question:
      'Fill in the blank: "Despite tight deadlines, the intern showed remarkable _______ under pressure."',
    options: ['composure', 'complacency', 'ambiguity', 'reluctance'],
    answer: 'composure',
    explanation: 'Composure means calmness and self-control under stress.',
  },
  {
    round: 'aptitude',
    topic: 'Verbal',
    question: 'Select the correct antonym for "MITIGATE":',
    options: ['Alleviate', 'Aggravate', 'Stabilize', 'Clarify'],
    answer: 'Aggravate',
    explanation: 'Mitigate means to lessen severity; aggravate means to make worse.',
  },
  {
    round: 'aptitude',
    topic: 'Verbal',
    question: 'Choose the correctly spelled word:',
    options: ['Accomodate', 'Acommodate', 'Accommodate', 'Acomodate'],
    answer: 'Accommodate',
    explanation: 'Accommodate has double "c" and double "m".',
  },
  {
    round: 'aptitude',
    topic: 'Verbal',
    question:
      'What does the idiom "hit the nail on the head" mean?',
    options: [
      'Make a costly mistake',
      'Describe something accurately',
      'Delay an urgent task',
      'Argue without reason',
    ],
    answer: 'Describe something accurately',
    explanation: 'It means identifying the exact point or root cause accurately.',
  },
  {
    round: 'aptitude',
    topic: 'Verbal',
    question:
      'Fill in the blank: "The new caching layer _______ API response latency by nearly 45%."',
    options: ['reduced', 'reduces', 'reducing', 'reduction'],
    answer: 'reduced',
    explanation: 'A past-tense finite verb "reduced" fits the completed action.',
  },
  {
    round: 'aptitude',
    topic: 'Verbal',
    question: 'Select the synonym of "UBIQUITOUS":',
    options: ['Rare', 'Omnipresent', 'Obsolete', 'Fragile'],
    answer: 'Omnipresent',
    explanation: 'Ubiquitous means present or found everywhere.',
  },
  {
    round: 'aptitude',
    topic: 'Verbal',
    question:
      'Choose the grammatically correct sentence:',
    options: [
      'Each of the candidates have submitted their resume.',
      'Each of the candidates has submitted their resume.',
      'Each of the candidate have submitted his resume.',
      'Each of the candidates are submitting resumes.',
    ],
    answer: 'Each of the candidates has submitted their resume.',
    explanation: '"Each" is singular and takes the singular verb "has".',
  },
  {
    round: 'aptitude',
    topic: 'Verbal',
    question: 'Select the antonym for "TRANSPARENT":',
    options: ['Lucid', 'Opaque', 'Candid', 'Clear'],
    answer: 'Opaque',
    explanation: 'Opaque means not transparent or hard to understand.',
  },
];

export const TECHNICAL_QUESTIONS = [
  // DBMS (8)
  {
    round: 'technical',
    topic: 'DBMS',
    question:
      'Which normal form eliminates transitive functional dependencies of non-prime attributes on the candidate key?',
    options: ['1NF', '2NF', '3NF', '4NF'],
    answer: '3NF',
    explanation: 'Third Normal Form (3NF) removes transitive dependencies on candidate keys.',
  },
  {
    round: 'technical',
    topic: 'DBMS',
    question:
      'In ACID properties of transactions, what does "Isolation" guarantee?',
    options: [
      'Committed changes survive crashes',
      'Concurrent transactions do not interfere with each other',
      'All integrity constraints hold after commit',
      'A transaction executes completely or not at all',
    ],
    answer: 'Concurrent transactions do not interfere with each other',
    explanation: 'Isolation ensures concurrent execution leaves the database as if run serially.',
  },
  {
    round: 'technical',
    topic: 'DBMS',
    question:
      'Which SQL clause is used to filter grouped records after a GROUP BY operation?',
    options: ['WHERE', 'HAVING', 'ORDER BY', 'DISTINCT'],
    answer: 'HAVING',
    explanation: 'WHERE filters rows before grouping; HAVING filters groups after aggregation.',
  },
  {
    round: 'technical',
    topic: 'DBMS',
    question:
      'Which data structure is most commonly used by relational databases for primary indexes?',
    options: ['Stack', 'B+ Tree', 'Circular Queue', 'Adjacency List'],
    answer: 'B+ Tree',
    explanation: 'B+ Trees keep data balanced with high fanout for fast range and point lookups.',
  },
  {
    round: 'technical',
    topic: 'DBMS',
    question:
      'Which SQL JOIN returns all rows from the left table and matching rows from the right table (or NULL if no match)?',
    options: ['INNER JOIN', 'LEFT OUTER JOIN', 'RIGHT OUTER JOIN', 'CROSS JOIN'],
    answer: 'LEFT OUTER JOIN',
    explanation: 'LEFT OUTER JOIN preserves every row from the left table.',
  },
  {
    round: 'technical',
    topic: 'DBMS',
    question:
      'What is a foreign key in a relational database?',
    options: [
      'A key that uniquely identifies each row in its own table',
      'An attribute referencing the primary key of another table',
      'An encrypted column used for passwords',
      'An index created automatically on text fields',
    ],
    answer: 'An attribute referencing the primary key of another table',
    explanation: 'A foreign key enforces referential integrity between two tables.',
  },
  {
    round: 'technical',
    topic: 'DBMS',
    question:
      'Which command removes all rows from a table quickly without logging individual row deletions in most SQL engines?',
    options: ['DELETE', 'DROP', 'TRUNCATE', 'ALTER'],
    answer: 'TRUNCATE',
    explanation: 'TRUNCATE deallocates table data pages while preserving the table schema.',
  },
  {
    round: 'technical',
    topic: 'DBMS',
    question:
      'What problem occurs when two transactions read the same data and both update it, causing one update to overwrite the other?',
    options: ['Deadlock', 'Lost Update', 'Phantom Read', 'Cascading Rollback'],
    answer: 'Lost Update',
    explanation: 'A lost update happens when concurrent writes overwrite each other without locking.',
  },

  // OS (8)
  {
    round: 'technical',
    topic: 'OS',
    question:
      'Which of the following is NOT one of the four Coffman conditions for deadlock?',
    options: ['Mutual Exclusion', 'Hold and Wait', 'Preemption', 'Circular Wait'],
    answer: 'Preemption',
    explanation: 'The four conditions are Mutual Exclusion, Hold and Wait, No Preemption, and Circular Wait.',
  },
  {
    round: 'technical',
    topic: 'OS',
    question: 'What happens during thrashing in an operating system?',
    options: [
      'CPU spends more time paging than executing instructions',
      'Page cache hit rate reaches 100%',
      'All threads execute in kernel mode simultaneously',
      'Scheduler disables interrupts permanently',
    ],
    answer: 'CPU spends more time paging than executing instructions',
    explanation: 'Thrashing occurs when working sets exceed physical RAM, causing constant page faults.',
  },
  {
    round: 'technical',
    topic: 'OS',
    question:
      'Which component do threads within the same process share?',
    options: ['Call stack', 'CPU registers', 'Heap and code memory', 'Program counter'],
    answer: 'Heap and code memory',
    explanation: 'Threads share address space (code, data, heap) while keeping private stacks and registers.',
  },
  {
    round: 'technical',
    topic: 'OS',
    question:
      'Which CPU scheduling algorithm gives each ready process a fixed time quantum in cyclic order?',
    options: ['FCFS', 'SJF', 'Round Robin', 'Priority Scheduling'],
    answer: 'Round Robin',
    explanation: 'Round Robin cycles through ready processes using a fixed time slice (quantum).',
  },
  {
    round: 'technical',
    topic: 'OS',
    question:
      'What is the purpose of the Translation Lookaside Buffer (TLB)?',
    options: [
      'Cache recent virtual-to-physical page translations',
      'Store disk sectors during boot',
      'Schedule I/O interrupts',
      'Manage mutex locks across cores',
    ],
    answer: 'Cache recent virtual-to-physical page translations',
    explanation: 'The TLB speeds up virtual memory address translation inside the MMU.',
  },
  {
    round: 'technical',
    topic: 'OS',
    question:
      'What is a "race condition" in concurrent programming?',
    options: [
      'Two threads competing for network bandwidth',
      'Outcome depends on the unpredictable interleaving of shared-state access',
      'A process waiting indefinitely for disk I/O',
      'Memory fragmentation after free()',
    ],
    answer: 'Outcome depends on the unpredictable interleaving of shared-state access',
    explanation: 'Unsynchronized concurrent writes/reads to shared data produce race conditions.',
  },
  {
    round: 'technical',
    topic: 'OS',
    question:
      'Which system call creates a new child process in Unix/Linux?',
    options: ['exec()', 'fork()', 'wait()', 'kill()'],
    answer: 'fork()',
    explanation: 'fork() duplicates the calling process to create a child process.',
  },
  {
    round: 'technical',
    topic: 'OS',
    question:
      'Belady’s Anomaly (more page faults when allocating more frames) can occur in which page replacement policy?',
    options: ['LRU', 'Optimal', 'FIFO', 'LFU'],
    answer: 'FIFO',
    explanation: 'FIFO is not a stack algorithm and can exhibit Belady’s Anomaly.',
  },

  // DSA (7)
  {
    round: 'technical',
    topic: 'DSA',
    question:
      'What is the worst-case time complexity of searching in a balanced Binary Search Tree (AVL) with n nodes?',
    options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
    answer: 'O(log n)',
    explanation: 'Balanced BSTs keep height O(log n), bounding search time to O(log n).',
  },
  {
    round: 'technical',
    topic: 'DSA',
    question:
      'Which data structure is primarily used to implement Breadth-First Search (BFS)?',
    options: ['Stack', 'Queue', 'Binary Heap', 'Trie'],
    answer: 'Queue',
    explanation: 'BFS explores nodes level by level using a FIFO Queue.',
  },
  {
    round: 'technical',
    topic: 'DSA',
    question:
      'What is the average-case time complexity for lookup in a well-sized hash table?',
    options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
    answer: 'O(1)',
    explanation: 'With a good hash function and low load factor, hash lookups take O(1) expected time.',
  },
  {
    round: 'technical',
    topic: 'DSA',
    question:
      'Which sorting algorithm has O(n log n) worst-case time complexity and is stable?',
    options: ['Quick Sort', 'Merge Sort', 'Heap Sort', 'Selection Sort'],
    answer: 'Merge Sort',
    explanation: 'Merge Sort guarantees O(n log n) in all cases and preserves relative order of equal keys.',
  },
  {
    round: 'technical',
    topic: 'DSA',
    question:
      'Which traversal of a Binary Search Tree produces elements in ascending sorted order?',
    options: ['Preorder', 'Inorder', 'Postorder', 'Level order'],
    answer: 'Inorder',
    explanation: 'Inorder (Left -> Root -> Right) visits BST keys in non-decreasing order.',
  },
  {
    round: 'technical',
    topic: 'DSA',
    question:
      'Which data structure is best suited for finding the kth largest element in a stream of numbers?',
    options: ['Min-Heap of size k', 'Singly Linked List', 'Stack', 'Adjacency Matrix'],
    answer: 'Min-Heap of size k',
    explanation: 'Maintaining a min-heap of size k keeps the kth largest element at the root in O(log k) per insert.',
  },
  {
    round: 'technical',
    topic: 'DSA',
    question:
      'What is the space complexity of recursive Depth-First Search (DFS) on a tree of height h?',
    options: ['O(1)', 'O(h)', 'O(n^2)', 'O(log log n)'],
    answer: 'O(h)',
    explanation: 'The call stack grows up to the maximum recursion depth, which is the tree height h.',
  },

  // OOP (7)
  {
    round: 'technical',
    topic: 'OOP',
    question:
      'Which OOP concept allows a subclass to provide its own implementation of a method declared in its superclass?',
    options: [
      'Method Overloading',
      'Encapsulation',
      'Method Overriding (Runtime Polymorphism)',
      'Composition',
    ],
    answer: 'Method Overriding (Runtime Polymorphism)',
    explanation: 'Method overriding resolves the subclass method at runtime via dynamic dispatch.',
  },
  {
    round: 'technical',
    topic: 'OOP',
    question:
      'Bundling data and the methods that operate on that data while restricting direct external access is called:',
    options: ['Inheritance', 'Encapsulation', 'Overloading', 'Coupling'],
    answer: 'Encapsulation',
    explanation: 'Encapsulation hides internal state behind controlled public methods.',
  },
  {
    round: 'technical',
    topic: 'OOP',
    question:
      'What is the key difference between an abstract class and an interface in Java/C#?',
    options: [
      'Interfaces can hold mutable instance fields while abstract classes cannot',
      'A class can implement multiple interfaces, whereas single inheritance limits extending multiple abstract classes',
      'Abstract classes cannot have constructors',
      'Interfaces can be instantiated directly with new',
    ],
    answer:
      'A class can implement multiple interfaces, whereas single inheritance limits extending multiple abstract classes',
    explanation: 'Multiple interface implementation avoids the diamond state ambiguity of multiple class inheritance.',
  },
  {
    round: 'technical',
    topic: 'OOP',
    question:
      'What does the "S" in SOLID design principles stand for?',
    options: [
      'Static Binding Principle',
      'Single Responsibility Principle',
      'Structured Inheritance Principle',
      'Shared State Principle',
    ],
    answer: 'Single Responsibility Principle',
    explanation: 'SRP states that a class should have only one reason to change.',
  },
  {
    round: 'technical',
    topic: 'OOP',
    question:
      'Compile-time polymorphism is commonly achieved through:',
    options: ['Method Overloading', 'Method Overriding', 'Garbage Collection', 'Reflection'],
    answer: 'Method Overloading',
    explanation: 'Overloaded methods share a name with different parameter lists resolved at compile time.',
  },
  {
    round: 'technical',
    topic: 'OOP',
    question:
      'Which relationship best models "Car has an Engine"?',
    options: ['Inheritance (IS-A)', 'Composition (HAS-A)', 'Polymorphism', 'Recursion'],
    answer: 'Composition (HAS-A)',
    explanation: 'Composition expresses a HAS-A ownership relationship between objects.',
  },
  {
    round: 'technical',
    topic: 'OOP',
    question:
      'What does the Liskov Substitution Principle (LSP) require?',
    options: [
      'Subtypes must be substitutable for their base types without breaking correctness',
      'All classes must be declared final',
      'Interfaces must have at least two methods',
      'Constructors must be private',
    ],
    answer: 'Subtypes must be substitutable for their base types without breaking correctness',
    explanation: 'Any code expecting a base type should work reliably when given a subtype.',
  },
];

const seedQuestions = async () => {
  try {
    await connectDB();

    await Question.deleteMany({});
    const allQuestions = [...APTITUDE_QUESTIONS, ...TECHNICAL_QUESTIONS].map((q) => ({
      ...q,
      difficulty: q.difficulty || 'medium',
      source: 'seed',
      questionHash: computeQuestionHash(q.round, q.question),
    }));
    const inserted = await Question.insertMany(allQuestions);

    console.log(
      `Seeded ${inserted.length} questions (${APTITUDE_QUESTIONS.length} aptitude, ${TECHNICAL_QUESTIONS.length} technical).`
    );
    await mongoose.connection.close();
    process.exit(0);
  } catch (err) {
    console.error('Seeding failed:', err.message);
    process.exit(1);
  }
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  seedQuestions();
}
