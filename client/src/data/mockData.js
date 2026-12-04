export const APTITUDE_DURATION_SECONDS = 15 * 60; // 15 minutes
export const TECHNICAL_DURATION_SECONDS = 15 * 60; // 15 minutes

export const APTITUDE_QUESTIONS = [
  {
    id: 'apt-1',
    category: 'Quantitative',
    question:
      'A train 150 meters long passes a pole in 15 seconds. How long will it take to pass a platform 250 meters long at the same speed?',
    options: ['25 seconds', '30 seconds', '40 seconds', '45 seconds'],
    correctIndex: 2,
  },
  {
    id: 'apt-2',
    category: 'Quantitative',
    question:
      'If the price of a laptop is increased by 20% and then decreased by 20%, what is the net percentage change in its price?',
    options: ['No change', '4% increase', '4% decrease', '2% decrease'],
    correctIndex: 2,
  },
  {
    id: 'apt-3',
    category: 'Quantitative',
    question:
      'A and B together can complete a project in 12 days. A alone can complete it in 20 days. In how many days can B alone complete the project?',
    options: ['24 days', '28 days', '30 days', '32 days'],
    correctIndex: 2,
  },
  {
    id: 'apt-4',
    category: 'Quantitative',
    question:
      'The average age of 5 members of a team is 26 years. When a new member joins, the average becomes 27 years. What is the age of the new member?',
    options: ['30 years', '31 years', '32 years', '34 years'],
    correctIndex: 2,
  },
  {
    id: 'apt-5',
    category: 'Logical',
    question: 'Find the next number in the series: 3, 8, 15, 24, 35, ?',
    options: ['46', '48', '49', '51'],
    correctIndex: 1,
  },
  {
    id: 'apt-6',
    category: 'Logical',
    question:
      'Pointing to a photograph, Rohan said, "She is the daughter of my grandfather\'s only son." How is the girl in the photograph related to Rohan?',
    options: ['Cousin', 'Sister', 'Aunt', 'Niece'],
    correctIndex: 1,
  },
  {
    id: 'apt-7',
    category: 'Logical',
    question:
      'In a certain code language, PLACE is written as QMBDF. How is DRIVE written in that code?',
    options: ['ESJWF', 'ESJVF', 'ETJWF', 'DRJWF'],
    correctIndex: 0,
  },
  {
    id: 'apt-8',
    category: 'Logical',
    question:
      'Statements: All developers are analysts. Some analysts are architects. Conclusions: I. Some developers are architects. II. Some architects are analysts.',
    options: [
      'Only conclusion I follows',
      'Only conclusion II follows',
      'Both I and II follow',
      'Neither I nor II follows',
    ],
    correctIndex: 1,
  },
  {
    id: 'apt-9',
    category: 'Verbal',
    question: 'Choose the word closest in meaning to "PRAGMATIC":',
    options: ['Idealistic', 'Practical', 'Hesitant', 'Elaborate'],
    correctIndex: 1,
  },
  {
    id: 'apt-10',
    category: 'Verbal',
    question:
      'Identify the part of the sentence that has an error: "Neither the manager nor the engineers (A) / was informed (B) / about the server migration (C) / No error (D)."',
    options: ['Part (A)', 'Part (B)', 'Part (C)', 'No error (D)'],
    correctIndex: 1,
  },
  {
    id: 'apt-11',
    category: 'Verbal',
    question:
      'Choose the best option to fill in the blank: "Despite tight deadlines, the intern showed remarkable _______ under pressure."',
    options: ['composure', 'complacency', 'ambiguity', 'reluctance'],
    correctIndex: 0,
  },
  {
    id: 'apt-12',
    category: 'Verbal',
    question: 'Select the correct antonym for "MITIGATE":',
    options: ['Alleviate', 'Aggravate', 'Stabilize', 'Clarify'],
    correctIndex: 1,
  },
];

export const TECHNICAL_QUESTIONS = [
  {
    id: 'tech-1',
    type: 'mcq',
    topic: 'DSA',
    question:
      'What is the worst-case time complexity of searching for an element in a balanced Binary Search Tree (such as an AVL tree) with n nodes?',
    options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
    correctIndex: 1,
  },
  {
    id: 'tech-2',
    type: 'mcq',
    topic: 'DSA',
    question:
      'Which data structure is primarily used to implement Breadth-First Search (BFS) on a graph?',
    options: ['Stack', 'Queue', 'Priority Heap', 'Disjoint Set'],
    correctIndex: 1,
  },
  {
    id: 'tech-3',
    type: 'mcq',
    topic: 'DBMS',
    question:
      'Which normal form eliminates transitive functional dependencies of non-prime attributes on the candidate key?',
    options: ['1NF', '2NF', '3NF', '4NF'],
    correctIndex: 2,
  },
  {
    id: 'tech-4',
    type: 'mcq',
    topic: 'DBMS',
    question:
      'In ACID properties of database transactions, what does "Isolation" guarantee?',
    options: [
      'Committed changes survive power failure',
      'Concurrent transactions do not interfere with each other',
      'All constraints remain valid after commit',
      'A transaction executes either completely or not at all',
    ],
    correctIndex: 1,
  },
  {
    id: 'tech-5',
    type: 'mcq',
    topic: 'OS',
    question:
      'Which of the following is NOT one of the four Coffman conditions required for a deadlock to occur?',
    options: [
      'Mutual Exclusion',
      'Hold and Wait',
      'Preemption',
      'Circular Wait',
    ],
    correctIndex: 2,
  },
  {
    id: 'tech-6',
    type: 'mcq',
    topic: 'OS',
    question:
      'What happens during thrashing in an operating system?',
    options: [
      'CPU spends more time paging/swapping than executing instructions',
      'Disk cache hits exceed 99%',
      'All threads enter the running state simultaneously',
      'The scheduler switches to FIFO automatically',
    ],
    correctIndex: 0,
  },
  {
    id: 'tech-7',
    type: 'mcq',
    topic: 'OOP',
    question:
      'Which OOP principle allows a subclass to provide a specific implementation of a method already defined in its superclass?',
    options: [
      'Method Overloading',
      'Encapsulation',
      'Runtime Polymorphism (Method Overriding)',
      'Data Hiding',
    ],
    correctIndex: 2,
  },
  {
    id: 'tech-8',
    type: 'mcq',
    topic: 'OOP',
    question:
      'What is the key difference between an abstract class and an interface in modern OOP languages like Java/C#?',
    options: [
      'An interface can store mutable instance state while an abstract class cannot',
      'A class can implement multiple interfaces, whereas single inheritance usually limits extending multiple abstract classes',
      'Abstract classes cannot have constructors',
      'Interfaces are instantiated directly using the new keyword',
    ],
    correctIndex: 1,
  },
  {
    id: 'tech-9',
    type: 'short',
    topic: 'DBMS',
    question:
      'Short Answer: Explain the difference between WHERE and HAVING clauses in SQL with a brief example.',
    placeholder:
      'Describe when each filters rows vs groups, aggregate functions, and give a concise SQL example...',
    expectedKeywords: ['row', 'group', 'aggregate', 'before', 'after', 'group by', 'count', 'sum', 'filter'],
    sampleAnswer:
      'WHERE filters individual rows before grouping takes place and cannot use aggregate functions directly, whereas HAVING filters grouped records created by GROUP BY and works with aggregates like COUNT() or SUM().',
  },
  {
    id: 'tech-10',
    type: 'short',
    topic: 'OS',
    question:
      'Short Answer: Differentiate between a Process and a Thread in terms of memory space and context-switching overhead.',
    placeholder:
      'Explain memory isolation vs shared address space, and why thread context switches are faster...',
    expectedKeywords: ['memory', 'address', 'share', 'isolated', 'context', 'overhead', 'fast', 'pcb', 'stack', 'heap'],
    sampleAnswer:
      'A process is an independent execution unit with its own isolated virtual address space, making context switches heavier. Threads belong to the same process, share heap/code memory while keeping separate stacks/registers, resulting in faster, lightweight context switching.',
  },
];

export const HR_TIPS = [
  {
    id: 'education',
    title: 'Education',
    description:
      'Mention your degree, college, specialization, and relevant coursework or academic highlights.',
    keywords: ['degree', 'btech', 'b.tech', 'be', 'b.e', 'bca', 'mca', 'computer', 'engineering', 'college', 'university', 'graduate', 'student', 'cgpa', 'study', 'studying'],
    example: 'I am a final-year B.Tech Computer Science student at...',
  },
  {
    id: 'skills',
    title: 'Core Skills',
    description:
      'Highlight 3–4 technical skills and tools you are confident in (e.g., React, Java, SQL, DSA).',
    keywords: ['skill', 'skills', 'react', 'javascript', 'python', 'java', 'c++', 'sql', 'node', 'dsa', 'frontend', 'backend', 'fullstack', 'full-stack', 'cloud', 'git', 'tailwind'],
    example: 'My core strengths include JavaScript, React, SQL, and problem-solving in DSA.',
  },
  {
    id: 'projects',
    title: 'Key Projects / Experience',
    description:
      'Share 1–2 impactful projects or internships with measurable outcomes or tech stack used.',
    keywords: ['project', 'projects', 'built', 'developed', 'created', 'intern', 'internship', 'app', 'application', 'system', 'platform', 'designed', 'implemented'],
    example: 'Recently, I built a full-stack task platform that improved team workflow speed by 30%.',
  },
  {
    id: 'goal',
    title: 'Career Goal',
    description:
      'Connect your strengths to why you want this role and how you aim to contribute to the team.',
    keywords: ['goal', 'aim', 'looking', 'aspire', 'contribute', 'role', 'opportunity', 'grow', 'company', 'team', 'engineer', 'developer', 'career', 'passion', 'excited'],
    example: 'I am eager to join a product-driven engineering team where I can contribute and grow.',
  },
];
