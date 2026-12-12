// Fixed interview questions for the mock interview (no AI, no cost). No logic here, so it is safe to edit.
// points = what a good answer usually mentions. A point counts as covered when the answer contains any of its words
// (a word also matches longer forms: "learn" matches "learned"). tip = how a strong answer is built.
// Skill questions are keyed by the same skill keys as roles.js / suggestions/taxonomy.js. A job with no question for a skill gets general ones.
const P = (label, ...any) => ({ label, any });
const Q = (topic, q, points, tip) => ({ topic, q, points, tip });

export const INTRO = Q('Introduction', 'Tell me about yourself.', [
    P('your education or background', 'student', 'study', 'studying', 'degree', 'graduate', 'college', 'diploma', 'btech', 'bca', 'mba', 'school'),
    P('a skill, project or internship', 'skill', 'project', 'built', 'learned', 'internship', 'experience', 'worked'),
    P('what you want next', 'looking', 'goal', 'want', 'role', 'opportunity', 'aim', 'interested', 'hope')
], 'Use three parts: who you are (your education), what you can do (a skill or project), and what you want next. Keep it to about a minute.');

// Asked for any job.
export const GENERAL = [
    Q('Motivation', 'Why do you want this job?', [
        P('what interests you about the work', 'interest', 'enjoy', 'love', 'passion', 'curious', 'like', 'excited'),
        P('a skill or project that links to it', 'skill', 'project', 'built', 'learned', 'course', 'practice', 'practiced'),
        P('how you will contribute', 'contribute', 'help', 'value', 'team', 'company', 'grow', 'improve')
    ], 'Link the job to something you have already done, then say how you would help the team.'),
    Q('Strengths', 'What is your biggest strength? Give an example.', [
        P('one clear strength', 'strength', 'good at', 'quick', 'disciplined', 'consistent', 'patient', 'creative', 'analytical', 'organised', 'organized'),
        P('an example', 'example', 'when', 'once', 'project', 'during', 'for instance'),
        P('a result', 'result', 'completed', 'finished', 'improved', 'won', 'selected', 'learned', 'delivered')
    ], 'Name one strength, prove it with one short real example, and say what came out of it.'),
    Q('Weakness', 'What is one weakness you are working on?', [
        P('a real weakness', 'weakness', 'struggle', 'difficult', 'shy', 'nervous', 'slow', 'afraid', 'not good'),
        P('what you are doing about it', 'working', 'practice', 'practising', 'practicing', 'improve', 'improving', 'course', 'learning', 'trying'),
        P('progress so far', 'now', 'better', 'since', 'already', 'progress', 'improved')
    ], 'Pick a real, small weakness (not "I work too hard"), then show the steps you take and what has already improved.'),
    Q('Teamwork', 'Tell me about a time you worked in a team and faced a disagreement.', [
        P('the situation', 'team', 'group', 'project', 'college', 'classmates', 'friends', 'colleagues'),
        P('what you did', 'listened', 'discussed', 'suggested', 'talked', 'explained', 'agreed', 'decided', 'divided', 'helped'),
        P('how it ended', 'result', 'finished', 'completed', 'solved', 'resolved', 'submitted', 'learned', 'succeeded')
    ], 'Use the STAR shape: the Situation, your Task, the Action you took, and the Result. Stay calm and fair about the other person.'),
    Q('Pressure', 'Tell me about a time you had a tight deadline. What did you do?', [
        P('the deadline', 'deadline', 'submission', 'exam', 'time', 'days', 'hours', 'urgent', 'due'),
        P('how you planned', 'plan', 'planned', 'prioritis', 'prioritiz', 'list', 'schedule', 'divided', 'steps', 'first'),
        P('the outcome', 'completed', 'finished', 'submitted', 'delivered', 'result', 'on time', 'learned')
    ], 'Say how much time you had, how you split the work and what you dropped or did first, and that you finished.'),
    Q('Your best work', 'Describe a project or piece of work you are proud of.', [
        P('what it was', 'project', 'built', 'made', 'created', 'designed', 'wrote', 'developed', 'organised', 'organized'),
        P('your own part', 'i built', 'i made', 'i designed', 'i wrote', 'i created', 'my part', 'i was responsible', 'i did', 'i used', 'i led', 'i handled'),
        P('tools or skills you used', 'using', 'used', 'tool', 'language', 'software', 'method'),
        P('the result', 'result', 'users', 'marks', 'prize', 'won', 'saved', 'improved', 'completed', 'selected', 'feedback')
    ], 'Say what it was, what YOU did (not "we"), which tools you used, and what happened because of it. Numbers help.'),
    Q('Why you', 'Why should we hire you for this role?', [
        P('your skills for the role', 'skill', 'skills', 'learned', 'trained', 'practised', 'practiced', 'experience'),
        P('proof', 'project', 'internship', 'certificate', 'course', 'built', 'portfolio', 'example'),
        P('your attitude', 'learn', 'quickly', 'hardworking', 'dedicated', 'committed', 'responsible', 'sincere', 'eager', 'contribute')
    ], 'Match two or three skills to the job, give one proof, and show that you learn quickly. Do not compare yourself with others.'),
    Q('Goals', 'Where do you see yourself in five years?', [
        P('what you want to learn or become', 'learn', 'become', 'grow', 'senior', 'lead', 'expert', 'skills', 'role'),
        P('how it links to this job', 'company', 'this role', 'this job', 'team', 'field', 'industry', 'career'),
        P('a realistic step', 'first', 'next', 'year', 'years', 'step', 'plan', 'certification', 'experience')
    ], 'Be honest and realistic: grow skills in this field, take on more responsibility, and show you plan to stay and learn.')
];

// One scenario question per area (the domain key used by roles.js). Areas with no entry here use the general questions.
export const AREA = {
    tech: Q('Problem solving', 'Tell me about a bug or problem you had to fix in a program. How did you find the cause?', [
        P('the problem', 'bug', 'error', 'problem', 'issue', 'crash', 'wrong output', 'not working'),
        P('how you found the cause', 'debug', 'debugging', 'print', 'log', 'logs', 'tested', 'test', 'checked', 'step by step', 'searched', 'google', 'documentation'),
        P('the fix and what you learned', 'fixed', 'solved', 'fix', 'solution', 'learned', 'changed', 'resolved')
    ], 'Describe the symptom, the steps you used to narrow it down (logs, tests, reading docs) and the fix.'),
    data: Q('Data thinking', 'Imagine sales dropped last month. How would you use data to find out why?', [
        P('the data you would look at', 'data', 'sales', 'region', 'product', 'customer', 'month', 'trend', 'compare'),
        P('how you would break it down', 'segment', 'filter', 'group', 'breakdown', 'break down', 'by region', 'by product', 'pivot', 'chart', 'query'),
        P('what you would report', 'report', 'dashboard', 'recommend', 'suggest', 'insight', 'finding', 'present', 'share')
    ], 'Start by checking the data is right, split it by region, product and time, find where the drop is, then report a clear finding and a suggestion.'),
    design: Q('Design thinking', 'Walk me through how you approach a new design or edit from start to finish.', [
        P('understanding the brief or user', 'brief', 'user', 'audience', 'client', 'goal', 'research', 'requirement'),
        P('your process', 'sketch', 'wireframe', 'draft', 'prototype', 'layout', 'storyboard', 'mockup', 'idea'),
        P('feedback and improving', 'feedback', 'review', 'revise', 'revision', 'improve', 'test', 'iterate', 'final')
    ], 'Brief, ideas, draft, feedback, final. Mention who the work is for and how you used feedback.'),
    marketing: Q('Marketing thinking', 'How would you promote a new product with a small budget?', [
        P('who the audience is', 'audience', 'target', 'students', 'customers', 'segment', 'people'),
        P('the channels you would use', 'instagram', 'youtube', 'social', 'seo', 'email', 'whatsapp', 'content', 'influencer', 'google', 'ads'),
        P('how you would measure it', 'measure', 'track', 'metrics', 'clicks', 'conversion', 'reach', 'analytics', 'results', 'leads')
    ], 'Audience first, then two or three low-cost channels, then how you will measure what worked.'),
    writing: Q('Writing process', 'How do you go from a topic to a finished article?', [
        P('research', 'research', 'read', 'sources', 'facts', 'interview', 'notes'),
        P('structure and writing', 'outline', 'structure', 'draft', 'headline', 'write', 'audience', 'tone'),
        P('editing and checking', 'edit', 'proofread', 'revise', 'review', 'check', 'grammar', 'fact-check', 'plagiarism')
    ], 'Research, outline, draft, edit, check facts. Mention the reader you are writing for.'),
    business: Q('Customer and sales', 'A customer is unhappy with your service. What do you do?', [
        P('listening first', 'listen', 'listened', 'understand', 'calm', 'apologise', 'apologize', 'empathy', 'patient'),
        P('finding a solution', 'solution', 'solve', 'fix', 'offer', 'option', 'refund', 'replace', 'escalate', 'help'),
        P('following up', 'follow up', 'follow-up', 'feedback', 'confirm', 'check', 'again', 'satisfied', 'record')
    ], 'Listen, stay calm, solve or escalate, then follow up to confirm they are satisfied.'),
    finance: Q('Accuracy', 'How do you make sure your numbers and records are correct?', [
        P('double-checking', 'check', 'verify', 'recheck', 'double', 'review', 'cross', 'tally', 'reconcile', 'reconciliation'),
        P('the tools or method', 'excel', 'tally', 'formula', 'checklist', 'software', 'sap', 'voucher', 'ledger', 'statement'),
        P('what you do about a mistake', 'mistake', 'error', 'correct', 'difference', 'trace', 'report', 'fix', 'adjust')
    ], 'Describe a repeatable method (checklist, reconciliation, a second look) and what you do when numbers do not match.'),
    engineering: Q('Engineering approach', 'Describe a technical project or lab work you did. What was the problem and how did you solve it?', [
        P('the problem', 'problem', 'design', 'requirement', 'specification', 'goal', 'project', 'objective'),
        P('your method or tools', 'cad', 'matlab', 'simulation', 'circuit', 'plc', 'calculation', 'tested', 'measured', 'software', 'tool'),
        P('the result', 'result', 'works', 'working', 'tested', 'efficiency', 'improved', 'output', 'accuracy', 'prototype')
    ], 'State the problem, the method and tools, what you measured or tested, and the result.'),
    education: Q('Classroom', 'How would you explain a difficult idea to a student who does not understand it?', [
        P('knowing the student', 'level', 'student', 'background', 'ask', 'check', 'understand', 'what they know'),
        P('simple explanation', 'example', 'simple', 'story', 'diagram', 'activity', 'step by step', 'analogy', 'real life', 'demonstrate'),
        P('checking understanding', 'question', 'quiz', 'practice', 'feedback', 'repeat', 'homework', 'test')
    ], 'Start from what the student knows, explain with a real-life example, then check understanding with a question or activity.')
};

// Concept questions by skill key.
export const SKILL = {
    sql: Q('SQL', 'What is the difference between WHERE and GROUP BY, and when would you use a JOIN?', [
        P('WHERE filters rows', 'where', 'filter', 'filters', 'condition'),
        P('GROUP BY groups rows to total them', 'group by', 'group', 'aggregate', 'count', 'sum', 'total'),
        P('JOIN combines tables', 'join', 'combine', 'tables', 'foreign key', 'relationship', 'match')
    ], 'WHERE filters rows before grouping; GROUP BY groups rows so you can COUNT or SUM; JOIN brings columns from two tables together using a common key. Give a small example.'),
    python: Q('Python', 'What is the difference between a list and a dictionary in Python? Give an example of when you would use each.', [
        P('a list is ordered items', 'list', 'ordered', 'order', 'index', 'sequence', 'items'),
        P('a dictionary stores key and value pairs', 'dictionary', 'dict', 'key', 'value', 'pairs', 'lookup'),
        P('an example', 'example', 'for instance', 'such as', 'e.g', 'store', 'names', 'marks', 'scores')
    ], 'A list keeps items in order and you read them by position; a dictionary maps a key to a value, so you look things up by name. Give one small example of each.'),
    excel: Q('Excel', 'How would you find the total sales for one region in a big Excel sheet? Which formulas or tools would you use?', [
        P('SUMIF or a filter', 'sumif', 'sumifs', 'filter', 'sum'),
        P('a pivot table or lookup', 'pivot', 'vlookup', 'xlookup', 'lookup', 'index', 'match'),
        P('checking the result', 'check', 'verify', 'compare', 'total', 'chart', 'clean')
    ], 'SUMIFS for one condition, a pivot table to see every region at once, then check the total against the raw data.'),
    javascript: Q('JavaScript', 'What is the difference between let, const and var in JavaScript?', [
        P('const cannot be reassigned', 'const', 'constant', 'reassign', 'cannot change'),
        P('let and var scope', 'let', 'block', 'scope', 'function scope'),
        P('var is older or hoisted', 'var', 'hoist', 'hoisting', 'older', 'avoid')
    ], 'const cannot be reassigned, let is block-scoped, var is function-scoped and hoisted, so modern code prefers const and let.'),
    html: Q('HTML', 'What is semantic HTML and why does it matter?', [
        P('meaningful tags', 'semantic', 'header', 'nav', 'main', 'article', 'section', 'footer', 'meaning'),
        P('accessibility', 'accessib', 'screen reader', 'disabled', 'blind', 'keyboard'),
        P('search engines or maintenance', 'seo', 'search', 'readable', 'maintain', 'structure', 'clean')
    ], 'Tags that describe meaning (header, nav, main) help screen readers and search engines and keep code easy to read.'),
    css: Q('CSS', 'How do you make a web page work on both a phone and a laptop?', [
        P('responsive design', 'responsive', 'mobile first', 'mobile-first', 'viewport'),
        P('media queries', 'media quer', 'breakpoint', '@media'),
        P('flexible layout', 'flex', 'grid', 'percent', 'rem', 'relative', 'fluid')
    ], 'Use the viewport meta tag, flexible layouts (flexbox or grid), relative units, and media queries for breakpoints; test on a real phone.'),
    react: Q('React', 'What is the difference between props and state in React?', [
        P('props are passed in from a parent', 'props', 'parent', 'passed', 'read-only', 'read only'),
        P('state is owned and changes inside the component', 'state', 'usestate', 'changes', 'inside', 'own'),
        P('a change in state re-renders', 'render', 're-render', 'update', 'ui')
    ], 'Props come from the parent and are read-only; state belongs to the component and, when it changes, the component re-renders.'),
    java: Q('Java', 'Explain the four pillars of object-oriented programming with a simple example.', [
        P('encapsulation', 'encapsulation', 'private', 'hide', 'getter'),
        P('inheritance or polymorphism', 'inheritance', 'polymorphism', 'override', 'extends', 'parent class'),
        P('abstraction and an example', 'abstraction', 'interface', 'abstract', 'example', 'car', 'animal', 'class')
    ], 'Name encapsulation, inheritance, polymorphism and abstraction in one line each, then use one example such as Animal and Dog.'),
    oop: Q('OOP', 'What is the difference between a class and an object?', [
        P('a class is a blueprint', 'class', 'blueprint', 'template'),
        P('an object is an instance', 'object', 'instance', 'created from'),
        P('an example', 'example', 'car', 'student', 'animal', 'for instance')
    ], 'A class is the blueprint; an object is one real thing made from it. Example: Car is the class, my red Swift is an object.'),
    dsa: Q('Data structures', 'When would you use a stack and when a queue? Give a real example.', [
        P('stack is last in, first out', 'stack', 'lifo', 'last in'),
        P('queue is first in, first out', 'queue', 'fifo', 'first in'),
        P('real examples', 'undo', 'browser', 'back button', 'line', 'printer', 'tickets', 'example', 'recursion')
    ], 'Stack: last in, first out (undo, back button). Queue: first in, first out (ticket line, print jobs).'),
    git: Q('Git', 'What is the difference between git commit, push and pull? How do you handle a merge conflict?', [
        P('commit saves changes locally', 'commit', 'locally', 'save'),
        P('push and pull sync with the remote', 'push', 'pull', 'remote', 'github', 'sync'),
        P('resolving a conflict', 'conflict', 'resolve', 'merge', 'edit', 'markers', 'branch')
    ], 'Commit saves locally, push sends to the remote, pull brings others\' changes. For a conflict, open the file, choose the right lines, then commit.'),
    'rest api': Q('REST APIs', 'What is a REST API and what do GET and POST do?', [
        P('an API lets programs talk over HTTP', 'api', 'http', 'request', 'response', 'client', 'server', 'endpoint'),
        P('GET reads data', 'get', 'read', 'fetch', 'retrieve'),
        P('POST sends or creates data', 'post', 'create', 'send', 'submit', 'json', 'status code')
    ], 'A REST API lets a client and server exchange JSON over HTTP: GET reads data, POST creates it, and status codes say what happened.'),
    'software testing': Q('Testing', 'What is the difference between a test case and a bug report? How would you test a login page?', [
        P('test cases', 'test case', 'steps', 'expected', 'input', 'scenario'),
        P('login checks', 'valid', 'invalid', 'wrong password', 'empty', 'blank', 'locked', 'password'),
        P('reporting a bug', 'bug', 'report', 'severity', 'reproduce', 'screenshot', 'steps to reproduce')
    ], 'Test valid and invalid logins, empty fields and locked accounts; report a bug with steps to reproduce, expected and actual result.'),
    linux: Q('Linux', 'Name some Linux commands you use and what they do.', [
        P('navigating files', 'ls', 'cd', 'pwd', 'mkdir', 'cp', 'mv', 'rm'),
        P('reading or searching', 'cat', 'grep', 'tail', 'less', 'find', 'head'),
        P('permissions or processes', 'chmod', 'sudo', 'ps', 'top', 'kill', 'permission', 'chown')
    ], 'Mention a few real ones and what each does: ls and cd to move around, grep to search, chmod for permissions, ps or top for processes.'),
    docker: Q('Docker', 'What is Docker and why do teams use it?', [
        P('containers', 'container', 'containers', 'image', 'dockerfile'),
        P('same behaviour everywhere', 'same', 'everywhere', 'works on my machine', 'consistent', 'environment', 'portable'),
        P('deploying or isolating', 'deploy', 'isolate', 'isolation', 'lightweight', 'compose', 'scale')
    ], 'Docker packages an app with what it needs into a container, so it runs the same on every machine and is easy to deploy.'),
    aws: Q('Cloud', 'What is cloud computing and what is one AWS (or Azure / Google Cloud) service you know?', [
        P('renting computing over the internet', 'cloud', 'internet', 'on demand', 'pay as you go', 'rent', 'remote', 'servers'),
        P('a named service', 'ec2', 's3', 'lambda', 'rds', 'azure', 'gcp', 'compute engine', 'blob', 'iam'),
        P('why it helps', 'scale', 'scalable', 'cost', 'cheaper', 'flexible', 'maintenance', 'availability')
    ], 'Cloud means renting servers, storage and services over the internet. Name one real service (for example S3 for storage) and say why it helps.'),
    statistics: Q('Statistics', 'What is the difference between mean, median and mode? When is the median better?', [
        P('mean is the average', 'mean', 'average', 'sum divided'),
        P('median is the middle value', 'median', 'middle', 'centre', 'center'),
        P('median handles outliers', 'outlier', 'skew', 'extreme', 'salary', 'income', 'mode', 'most common')
    ], 'Mean is the average, median the middle value, mode the most common. The median is better when extreme values (like a few huge salaries) pull the mean up.'),
    pandas: Q('Pandas', 'How do you clean a messy dataset using pandas?', [
        P('looking at the data first', 'head', 'info', 'describe', 'shape', 'inspect', 'explore'),
        P('missing values and duplicates', 'missing', 'null', 'nan', 'fillna', 'dropna', 'duplicate', 'drop_duplicates'),
        P('fixing types or text', 'type', 'astype', 'datetime', 'strip', 'lower', 'rename', 'format')
    ], 'Inspect with head and info, handle missing values and duplicates, fix data types and text formats, then check the result.'),
    'data analysis': Q('Data analysis', 'Walk me through how you would analyse a dataset to answer a business question.', [
        P('understanding the question', 'question', 'goal', 'objective', 'business', 'problem'),
        P('cleaning and exploring', 'clean', 'explore', 'missing', 'trend', 'compare', 'summary', 'pivot'),
        P('sharing the finding', 'chart', 'dashboard', 'report', 'insight', 'recommend', 'present', 'story')
    ], 'Question first, then clean and explore the data, find the pattern, and present one clear finding with a chart and a recommendation.'),
    'data visualization': Q('Dashboards', 'How do you decide which chart to use? Give examples.', [
        P('line chart for time', 'line', 'trend', 'time', 'over time'),
        P('bar chart for comparing', 'bar', 'compare', 'comparison', 'categories'),
        P('keeping it clear', 'clear', 'simple', 'audience', 'label', 'colour', 'color', 'pie', 'scatter')
    ], 'Line for trends over time, bar for comparing categories, scatter for relationships, and keep labels and colours simple for your audience.'),
    'power bi': Q('Power BI', 'What are the steps to build a dashboard in Power BI from a raw Excel file?', [
        P('loading and cleaning data', 'import', 'load', 'power query', 'transform', 'clean'),
        P('modelling or measures', 'relationship', 'model', 'dax', 'measure', 'column'),
        P('visuals and sharing', 'visual', 'chart', 'slicer', 'filter', 'publish', 'dashboard', 'report')
    ], 'Load and clean with Power Query, connect tables with relationships, write measures in DAX, add visuals and slicers, then publish.'),
    'machine learning': Q('Machine learning', 'What is overfitting and how can you reduce it?', [
        P('model learns training data too well', 'overfit', 'memoris', 'memoriz', 'training data', 'too well', 'noise'),
        P('checking on unseen data', 'test', 'validation', 'unseen', 'cross-validation', 'cross validation', 'split'),
        P('ways to reduce it', 'regulari', 'more data', 'simpler', 'dropout', 'early stopping', 'prune', 'feature')
    ], 'Overfitting is when a model memorises training data and fails on new data. Check with a test set and reduce it with more data, a simpler model or regularisation.'),
    'deep learning': Q('Deep learning', 'What is a neural network, in simple words?', [
        P('layers of connected neurons', 'layer', 'layers', 'neuron', 'neurons', 'nodes', 'connected'),
        P('learning from examples', 'learn', 'train', 'training', 'examples', 'data', 'weights'),
        P('an application', 'image', 'speech', 'text', 'recognition', 'classification', 'prediction', 'example')
    ], 'Layers of connected neurons that adjust their weights while training on examples, for tasks like image or speech recognition.'),
    seo: Q('SEO', 'What would you do to help a website rank higher on Google?', [
        P('keywords and content', 'keyword', 'keywords', 'content', 'title', 'meta', 'heading'),
        P('technical basics', 'speed', 'mobile', 'sitemap', 'crawl', 'index', 'structure', 'url', 'technical'),
        P('links and measuring', 'backlink', 'links', 'analytics', 'search console', 'ranking', 'traffic', 'measure')
    ], 'Research keywords, write helpful content with good titles, fix speed and mobile issues, earn links and track results in Search Console.'),
    'google analytics': Q('Analytics', 'Which metrics would you look at to see if a campaign worked?', [
        P('traffic or reach', 'traffic', 'sessions', 'users', 'reach', 'impressions', 'clicks'),
        P('engagement or conversion', 'conversion', 'bounce', 'engagement', 'ctr', 'sign up', 'sales', 'leads'),
        P('comparing to a goal', 'goal', 'target', 'compare', 'before', 'baseline', 'cost', 'roi')
    ], 'Pick metrics tied to the goal (clicks and reach, then conversions), compare with a baseline, and look at cost per result.'),
    'social media': Q('Social media', 'How would you plan a month of content for a brand\'s Instagram page?', [
        P('audience and goal', 'audience', 'goal', 'brand', 'target', 'followers'),
        P('content plan', 'calendar', 'schedule', 'reels', 'posts', 'stories', 'mix', 'theme', 'plan'),
        P('measuring', 'engagement', 'insights', 'reach', 'likes', 'measure', 'analytics', 'track')
    ], 'Define the audience and goal, plan a calendar mixing reels, posts and stories, then review engagement and adjust.'),
    copywriting: Q('Copywriting', 'How do you write a headline or ad that makes people click?', [
        P('knowing the audience', 'audience', 'reader', 'customer', 'problem', 'need', 'benefit'),
        P('a clear hook and call to action', 'hook', 'headline', 'cta', 'call to action', 'clear', 'short', 'benefit'),
        P('testing', 'test', 'a/b', 'variation', 'versions', 'measure', 'result')
    ], 'Know the reader\'s need, lead with the benefit, keep it short and add a clear call to action, then A/B test versions.'),
    'content writing': Q('Content writing', 'How do you make your writing clear and interesting for the reader?', [
        P('knowing the reader', 'reader', 'audience', 'purpose', 'tone'),
        P('structure and short sentences', 'short', 'structure', 'headings', 'simple', 'paragraph', 'outline'),
        P('editing', 'edit', 'proofread', 'revise', 'read aloud', 'check')
    ], 'Know who is reading and why, use simple structure and short sentences, then edit and read it aloud.'),
    'ui/ux': Q('UX', 'How would you find out what users find confusing in an app?', [
        P('talking to or watching users', 'user', 'interview', 'survey', 'usability', 'observe', 'feedback'),
        P('finding the problems', 'problem', 'pain point', 'confus', 'analytics', 'heatmap', 'drop', 'journey'),
        P('testing a fix', 'prototype', 'test', 'wireframe', 'iterate', 'improve', 'a/b')
    ], 'Watch or interview real users, list the pain points, design a fix as a prototype and test it again.'),
    figma: Q('Figma', 'How do you keep a design consistent across many screens in Figma?', [
        P('components', 'component', 'components', 'reuse', 'variants', 'auto layout'),
        P('styles or a design system', 'style', 'styles', 'design system', 'colour', 'color', 'typography', 'tokens', 'library'),
        P('spacing and grids', 'grid', 'spacing', 'alignment', '8px', 'layout')
    ], 'Use components and shared styles (a small design system), with a grid and consistent spacing.'),
    'graphic design': Q('Graphic design', 'What makes a poster or social post look good and clear?', [
        P('hierarchy', 'hierarchy', 'size', 'focus', 'headline', 'important'),
        P('colour and type', 'colour', 'color', 'font', 'typography', 'contrast', 'palette'),
        P('space and alignment', 'space', 'whitespace', 'alignment', 'align', 'balance', 'grid', 'layout')
    ], 'A clear focal point, limited colours and fonts with good contrast, and plenty of space and alignment.'),
    'video editing': Q('Video editing', 'Walk me through how you edit a short video from raw clips to the final export.', [
        P('organising and cutting', 'import', 'organise', 'organize', 'cut', 'trim', 'timeline', 'rough cut'),
        P('audio, colour or graphics', 'audio', 'music', 'colour', 'color', 'grade', 'text', 'transition', 'captions', 'subtitles'),
        P('export', 'export', 'render', 'format', 'resolution', 'platform', 'review')
    ], 'Organise clips, make a rough cut on the timeline, fix audio and colour, add text, then export in the right format.'),
    accounting: Q('Accounting', 'Explain debit and credit with an example.', [
        P('debit and credit are the two sides of an entry', 'debit', 'credit', 'two sides', 'double entry', 'double-entry'),
        P('an account type or rule', 'asset', 'expense', 'liability', 'income', 'revenue', 'capital', 'receiver', 'giver'),
        P('an example', 'example', 'cash', 'purchase', 'sale', 'sold', 'bought', 'paid', 'received')
    ], 'Every entry has a debit and an equal credit. Example: buying goods for cash debits Purchases and credits Cash.'),
    tally: Q('Tally', 'How do you record a sale and a purchase in Tally?', [
        P('vouchers', 'voucher', 'sales voucher', 'purchase voucher', 'f8', 'f9'),
        P('ledgers or stock items', 'ledger', 'stock', 'party', 'item', 'master'),
        P('GST or reports', 'gst', 'tax', 'report', 'balance sheet', 'profit', 'day book')
    ], 'Create ledgers or stock masters, record the sale or purchase with the right voucher, include GST, then check reports.'),
    gst: Q('GST', 'What is GST and what are the types of GST in India?', [
        P('a single indirect tax on goods and services', 'indirect', 'tax', 'goods', 'services', 'one nation'),
        P('CGST and SGST', 'cgst', 'sgst', 'state', 'central'),
        P('IGST or returns', 'igst', 'interstate', 'inter-state', 'return', 'gstr', 'input tax credit', 'itc')
    ], 'GST is an indirect tax on goods and services: CGST and SGST for sales within a state, IGST between states, with input tax credit and returns.'),
    'financial analysis': Q('Financial analysis', 'How would you check if a company is financially healthy?', [
        P('statements', 'balance sheet', 'profit', 'loss', 'cash flow', 'statement', 'revenue'),
        P('ratios', 'ratio', 'ratios', 'margin', 'debt', 'liquidity', 'current ratio', 'roe', 'eps'),
        P('trend or comparison', 'trend', 'compare', 'industry', 'years', 'peers', 'growth')
    ], 'Read the three statements, calculate ratios for margin, debt and liquidity, and compare over years and with similar companies.'),
    sales: Q('Sales', 'How would you approach a customer who says your product is too expensive?', [
        P('understanding their need', 'understand', 'need', 'ask', 'listen', 'requirement', 'budget'),
        P('showing value', 'value', 'benefit', 'quality', 'save', 'saving', 'roi', 'compare', 'features'),
        P('options or closing', 'option', 'offer', 'discount', 'plan', 'follow up', 'follow-up', 'close', 'trial')
    ], 'Ask what matters to them, show the value against the price, offer options, and follow up politely.'),
    communication: Q('Communication', 'Tell me about a time you had to explain something to someone who did not understand.', [
        P('the situation', 'explain', 'explained', 'friend', 'student', 'customer', 'classmate', 'colleague', 'junior'),
        P('how you made it simple', 'simple', 'example', 'diagram', 'step', 'analogy', 'slowly', 'asked'),
        P('checking they understood', 'understood', 'question', 'check', 'feedback', 'repeat', 'result')
    ], 'Describe who and what, how you simplified it, and how you checked they understood.'),
    'project management': Q('Project management', 'How do you plan a project and keep it on time?', [
        P('breaking work into tasks', 'task', 'tasks', 'milestone', 'break down', 'scope', 'wbs', 'plan'),
        P('tracking', 'track', 'tracker', 'gantt', 'trello', 'jira', 'status', 'meeting', 'update'),
        P('handling risks or delays', 'risk', 'delay', 'priorit', 'deadline', 'buffer', 'escalate', 'adjust')
    ], 'Break the scope into tasks and milestones, track progress with a tool and regular updates, and plan for risks.'),
    'market research': Q('Market research', 'How would you research whether people will buy a new product?', [
        P('who to ask', 'survey', 'interview', 'customers', 'target', 'sample', 'audience'),
        P('existing information', 'competitor', 'competitors', 'report', 'trend', 'data', 'online', 'secondary'),
        P('what you do with the findings', 'analyse', 'analyze', 'summary', 'insight', 'report', 'recommend', 'decision')
    ], 'Survey or interview the target customers, study competitors and existing data, then summarise insights and a recommendation.'),
    'customer support': Q('Customer support', 'How do you handle several urgent customer queries at once?', [
        P('prioritising', 'priorit', 'urgent', 'important', 'first', 'queue', 'severity'),
        P('communicating', 'update', 'tell', 'inform', 'acknowledge', 'reply', 'polite', 'empathy'),
        P('resolving or escalating', 'resolve', 'solve', 'escalate', 'ticket', 'follow up', 'follow-up', 'close')
    ], 'Prioritise by urgency and impact, acknowledge everyone quickly, resolve or escalate, and follow up.'),
    cad: Q('CAD', 'Which CAD software have you used, and how do you go from an idea to a drawing?', [
        P('a named tool', 'autocad', 'solidworks', 'catia', 'fusion', 'creo', 'revit', 'inventor', 'nx'),
        P('the process', 'sketch', '2d', '3d', 'model', 'dimension', 'assembly', 'drawing', 'constraint'),
        P('checking the design', 'check', 'tolerance', 'review', 'simulation', 'standard', 'print', 'export')
    ], 'Name the tool, describe sketch, 3D model, dimensions and drawing, then how you check tolerances and standards.'),
    plc: Q('PLC', 'What is a PLC and where is it used? Name a programming language for it.', [
        P('a controller for machines', 'controller', 'automation', 'machine', 'factory', 'industrial', 'control', 'plant'),
        P('inputs and outputs', 'input', 'output', 'sensor', 'relay', 'motor', 'scan'),
        P('ladder logic', 'ladder', 'function block', 'structured text', 'scada', 'siemens', 'allen')
    ], 'A PLC is an industrial computer that reads sensors and controls machines; ladder logic is the most common language.'),
    matlab: Q('MATLAB', 'What have you used MATLAB for?', [
        P('a task', 'simulation', 'simulink', 'plot', 'signal', 'matrix', 'model', 'project'),
        P('how you used it', 'script', 'function', 'toolbox', 'code', 'plotted', 'analysed', 'analyzed'),
        P('the result', 'result', 'output', 'graph', 'verified', 'compared', 'found')
    ], 'Name one real task (a plot, simulation or signal analysis), how you coded it, and what result you got.'),
    'circuit design': Q('Circuits', 'Explain Ohm\'s law and how you would design a simple LED circuit.', [
        P('Ohm\'s law', 'ohm', 'v = ir', 'v=ir', 'voltage', 'current', 'resistance'),
        P('choosing a resistor', 'resistor', 'calculate', 'limit', 'series'),
        P('testing', 'breadboard', 'simulate', 'multimeter', 'test', 'measure', 'proteus', 'tinkercad')
    ], 'V = I x R. Pick a series resistor to limit current, then build on a breadboard or simulator and measure with a multimeter.'),
    teaching: Q('Teaching', 'How would you plan a one-hour lesson?', [
        P('a clear objective', 'objective', 'outcome', 'goal', 'learn', 'topic'),
        P('activities', 'activity', 'example', 'discussion', 'practice', 'demonstration', 'group', 'game'),
        P('checking learning', 'quiz', 'question', 'assess', 'feedback', 'homework', 'revision', 'recap')
    ], 'Start with a clear learning goal, use a mix of explanation and activity, and check learning with questions or a short quiz.'),
    'business analysis': Q('Business analysis', 'How do you gather requirements from a stakeholder who is not sure what they want?', [
        P('asking questions', 'ask', 'question', 'interview', 'workshop', 'understand', 'listen'),
        P('writing it down', 'document', 'user story', 'requirement', 'brd', 'use case', 'notes', 'flow'),
        P('confirming', 'confirm', 'review', 'sign off', 'sign-off', 'validate', 'prototype', 'feedback')
    ], 'Ask open questions, write requirements as user stories or a short document, and get the stakeholder to confirm.'),
    cybersecurity: Q('Security', 'What is the difference between a virus, phishing and a brute-force attack? How do you protect against them?', [
        P('naming the attacks', 'virus', 'malware', 'phishing', 'brute', 'password'),
        P('protection', 'antivirus', 'update', 'patch', 'two-factor', '2fa', 'mfa', 'firewall', 'strong password', 'training'),
        P('detecting or responding', 'monitor', 'log', 'logs', 'incident', 'report', 'detect', 'backup')
    ], 'Explain each in a line, then protections: updates, strong passwords with 2FA, awareness of phishing, backups and monitoring.'),
    networking: Q('Networking', 'What happens when you type a website address in your browser?', [
        P('DNS', 'dns', 'domain', 'ip address', 'lookup'),
        P('connection and request', 'tcp', 'http', 'https', 'request', 'server', 'connect'),
        P('response and display', 'response', 'html', 'render', 'browser', 'page', 'load')
    ], 'DNS turns the name into an IP address, the browser connects to the server and sends an HTTP request, and the response is shown as a page.'),
    embedded: Q('Embedded', 'What is a microcontroller and what small project have you done with one?', [
        P('what it is', 'microcontroller', 'arduino', 'esp32', 'stm32', 'chip', 'board', 'embedded'),
        P('inputs and outputs', 'sensor', 'led', 'motor', 'input', 'output', 'gpio', 'display'),
        P('the project result', 'project', 'built', 'works', 'result', 'code', 'programmed', 'c language')
    ], 'Say what a microcontroller is, name the board and sensors you used, and what your project did.')
};
