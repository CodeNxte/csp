export type InterviewQuestionCategory =
  | "Icebreakers & Self-Introduction"
  | "Career Motivation & Company Fit"
  | "Strengths, Weaknesses & Self-Awareness"
  | "Behavioral & STAR Situations"
  | "Teamwork, Conflict & Leadership"
  | "Work Ethic, Adaptability & Pressure"
  | "Casual, Closing & Practical HR Questions";

export interface CommonInterviewQuestion {
  id: string;
  category: InterviewQuestionCategory;
  question: string;
  difficulty: "Easy" | "Medium" | "Hard";
  intent: string;
  sampleAnswer: string;
  tips: [string, string, string];
}

export const INTERVIEW_QUESTION_CATEGORIES: InterviewQuestionCategory[] = [
  "Icebreakers & Self-Introduction",
  "Career Motivation & Company Fit",
  "Strengths, Weaknesses & Self-Awareness",
  "Behavioral & STAR Situations",
  "Teamwork, Conflict & Leadership",
  "Work Ethic, Adaptability & Pressure",
  "Casual, Closing & Practical HR Questions",
];

export const COMMON_INTERVIEW_QUESTIONS: CommonInterviewQuestion[] = [
  // ── 1. Icebreakers & Self-Introduction ────────────────────────────────────
  {
    id: "hr-ice-001",
    category: "Icebreakers & Self-Introduction",
    question: "Tell me about yourself.",
    difficulty: "Easy",
    intent: "Assesses communication clarity, self-awareness, and how concisely you connect your background to the target role.",
    sampleAnswer:
      "I am a focused software professional with a strong foundation in building resilient web applications and solving real customer problems. Over the past few years, I have concentrated on full-stack development, modern cloud architectures, and collaborating across multidisciplinary teams to ship production software on time. What excites me most about this opportunity is your team's commitment to scalability and developer experience, which perfectly matches where I have delivered the highest impact and where I want to continue growing.",
    tips: [
      "Use the Present-Past-Future framework: where you are today, what relevant achievements got you here, and why this role is your logical next step.",
      "Keep your response strictly under 90-120 seconds; avoid regurgitating your resume line by line.",
      "Tailor the finale of your answer directly to the problem this specific company or team is hiring you to solve.",
    ],
  },
  {
    id: "hr-ice-002",
    category: "Icebreakers & Self-Introduction",
    question: "Walk me through your resume.",
    difficulty: "Easy",
    intent: "Evaluates narrative structure, career trajectory logic, and whether your choices demonstrate intentional growth.",
    sampleAnswer:
      "My career started in software engineering where I developed core technical fundamentals in systems design and database performance. From there, I took on ownership of end-to-end features, partnering closely with product managers and UX designers to reduce API response latency and improve core checkout flows. Most recently, I led technical initiatives that improved service availability to 99.9% while mentoring junior colleagues. Walking through these chapters, each transition was driven by a desire to tackle greater technical complexity and business ownership, which leads naturally to this role.",
    tips: [
      "Frame every transition as an intentional choice toward greater responsibility rather than running away from previous employers.",
      "Highlight measurable outcomes (e.g. latency reduced by 40%, onboarding time cut in half) rather than just listing daily tasks.",
      "End decisively with how your cumulative experience directly benefits the open vacancy.",
    ],
  },
  {
    id: "hr-ice-003",
    category: "Icebreakers & Self-Introduction",
    question: "How did you hear about this position?",
    difficulty: "Easy",
    intent: "Tests genuine interest in the company, initiative, and whether you targeted them deliberately.",
    sampleAnswer:
      "I have been following your company's product releases and engineering updates over the past year, especially your recent work on unified workflow platforms. When I saw the opening on your careers page, I carefully reviewed the engineering stack and operational goals. Realizing that the team is scaling precisely in distributed architectures and real-time data pipelines-an area I specialize in-I reached out directly because this is an environment where I knew I could contribute from day one.",
    tips: [
      "Show genuine enthusiasm by citing a specific product feature, engineering blog post, or market milestone.",
      "If referred by an employee, mention their name and the positive feedback they shared about the team's culture.",
      "Never say 'I just applied to dozens of jobs online and you responded.'",
    ],
  },
  {
    id: "hr-ice-004",
    category: "Icebreakers & Self-Introduction",
    question: "What interested you most about our company or industry?",
    difficulty: "Easy",
    intent: "Determines if you researched the business model, understand their market differentiator, and care about their mission.",
    sampleAnswer:
      "What stands out to me most is how you have tackled friction in enterprise operations. While many competitors offer fragmented point solutions, your platform integrates intelligence into everyday workflows, saving users hundreds of hours. Coming from an environment where user experience and operational efficiency drive customer retention, I was deeply impressed by your customer reviews and consistent product innovation. Building technology that produces quantifiable value for users is what motivates me daily.",
    tips: [
      "Reference the company's value proposition and contrast it favorably with standard legacy alternatives.",
      "Connect your personal professional passion (e.g. clean UX, automation, data integrity) to their product ethos.",
      "Avoid shallow generalities like 'You are a market leader and I want to work for a big company.'",
    ],
  },
  {
    id: "hr-ice-005",
    category: "Icebreakers & Self-Introduction",
    question: "Describe your current or most recent role and key responsibilities.",
    difficulty: "Easy",
    intent: "Gauges scope of authority, day-to-day accountability, and how you manage individual and team responsibilities.",
    sampleAnswer:
      "In my current role, I own the lifecycle of our core services, spanning system design, backend development, automated testing, and production monitoring. On a day-to-day basis, I collaborate with cross-functional partners in sprint planning, code reviews, and architectural spikes. Beyond feature delivery, I am responsible for system stability, having recently overhauled our database indexing strategy to handle a 3x surge in concurrent queries while keeping 99th-percentile response times under 200 milliseconds.",
    tips: [
      "Balance describing day-to-day duties with tangible business impact and reliability metrics.",
      "Showcase your collaborative posture: mention code reviews, design docs, and cross-functional partnerships.",
      "Speak positively about your current team even if you are eager to transition.",
    ],
  },
  {
    id: "hr-ice-006",
    category: "Icebreakers & Self-Introduction",
    question: "How would your current colleagues or classmates describe your working style?",
    difficulty: "Easy",
    intent: "Reveals interpersonal awareness, peer reputation, and collaborative dynamics.",
    sampleAnswer:
      "My colleagues would describe me as dependable, communicative, and solutions-oriented. When deadlines are tight or ambiguous bugs surface, they know I stay calm, break down problems systematically, and communicate blockers proactively. In our last peer feedback cycle, teammates particularly noted that I am thorough in code reviews, always providing constructive suggestions with context, and quick to unblock others when they encounter tricky technical obstacles.",
    tips: [
      "Cite actual peer feedback or performance reviews whenever possible to validate your claims.",
      "Select adjectives that match the team's needs: collaborative, transparent, calm under pressure, and reliable.",
      "Avoid sounding boastful; attribute your style to mutual team respect and shared standards.",
    ],
  },
  {
    id: "hr-ice-007",
    category: "Icebreakers & Self-Introduction",
    question: "What is something not on your resume that you would like us to know about you?",
    difficulty: "Medium",
    intent: "Discovers hidden dimensions, personal character, grit, and what drives you beyond bullet points.",
    sampleAnswer:
      "One thing that doesn't fully come across on my resume is my deep enthusiasm for mentoring and knowledge sharing. Early in my journey, I benefited enormously from senior mentors who took the time to explain not just 'how' to write code, but 'why' systems are architected a certain way. To pay that forward, I regularly write internal technical documentation, run brown-bag walkthroughs, and help junior developers navigate their first complex pull requests. Seeing others gain confidence and succeed is one of the most rewarding aspects of my work.",
    tips: [
      "Share a trait that enhances your workplace value-such as resilience, mentorship, curiosity, or continuous learning.",
      "Keep the narrative professional, authentic, and grounded in real actions.",
      "Avoid reciting hobbies that have no bearing on your work ethic or teamwork.",
    ],
  },
  {
    id: "hr-ice-008",
    category: "Icebreakers & Self-Introduction",
    question: "What are three words that best define who you are as a professional?",
    difficulty: "Easy",
    intent: "Evaluates self-awareness, prioritization, and ability to distill your identity clearly.",
    sampleAnswer:
      "The three words that define me best are 'Disciplined', 'Curious', and 'Empathetic'. 'Disciplined' because I believe consistent execution, clean documentation, and reliable habits beat sporadic bursts of effort. 'Curious' because technology evolves rapidly, and I am driven to understand the first principles behind new architectures and user behaviors. And 'Empathetic' because the software we build is ultimately for human beings, and understanding both the end-user's pain points and my teammates' perspectives is vital to building great products.",
    tips: [
      "State the three words immediately, then give a 1-sentence justification for each with an example.",
      "Choose complementary words that cover execution, intellect, and interpersonal harmony.",
      "Avoid buzzwords like 'synergistic' or 'rockstar'; choose grounded, professional attributes.",
    ],
  },
  {
    id: "hr-ice-009",
    category: "Icebreakers & Self-Introduction",
    question: "What has been the most fulfilling project you have worked on recently?",
    difficulty: "Medium",
    intent: "Reveals what genuinely motivates you and whether your proudest moments align with the employer's expectations.",
    sampleAnswer:
      "The most fulfilling project was re-engineering our customer onboarding pipeline. Previously, manual data validation caused drop-offs and took up to 48 hours for account approval. I proposed and built an automated verification workflow with fallback error logging and real-time progress indicators for the user. Seeing onboarding completion rates rise by 28% and hearing direct praise from our customer success team made it deeply rewarding, because the engineering effort translated directly into happy users and measurable revenue impact.",
    tips: [
      "Select a project where you solved a real business or user problem, not just a purely theoretical exercise.",
      "Articulate both the technical execution and the business outcome.",
      "Convey authentic passion when describing how your work helped customers or your organization.",
    ],
  },
  {
    id: "hr-ice-010",
    category: "Icebreakers & Self-Introduction",
    question: "How do you stay updated with industry developments and personal growth?",
    difficulty: "Medium",
    intent: "Checks for proactive lifelong learning habits and intellectual curiosity.",
    sampleAnswer:
      "I follow a structured learning routine. Weekly, I review engineering blogs from industry leaders like Netflix, Uber, and GitHub, as well as authoritative architecture newsletters. Monthly, I build small proof-of-concept projects to test emerging libraries or patterns before bringing them up in team discussions. Additionally, I participate in technical forums and read post-mortems of major system outages, which teach invaluable real-world lessons about resiliency, failover strategies, and edge cases.",
    tips: [
      "Name specific resources (e.g. engineering blogs, podcasts, open-source repos, books) rather than vague 'online reading'.",
      "Mention hands-on application: how you prototype or experiment with new concepts.",
      "Explain how your learning directly benefits your day job and team capability.",
    ],
  },

  // ── 2. Career Motivation & Company Fit ────────────────────────────────────
  {
    id: "hr-mot-001",
    category: "Career Motivation & Company Fit",
    question: "Why do you want to work at our company specifically?",
    difficulty: "Easy",
    intent: "Assesses whether you are applying purposefully and whether your values resonate with their mission.",
    sampleAnswer:
      "I want to work here because of your intersection of high technical rigor and clear product empathy. Your engineering team openly champions maintainable architecture, automated testing, and developer velocity, which aligns with my own engineering philosophy. Furthermore, your product addresses a critical operational bottleneck in the market with measurable customer ROI. I want to invest my energy in a company where quality is prioritized and where engineering decisions directly elevate the end-user experience.",
    tips: [
      "Demonstrate concrete knowledge of their product line, culture, or engineering blog posts.",
      "Connect your personal growth trajectory to where the company is expanding.",
      "Avoid generic answers that could apply to any software firm in the world.",
    ],
  },
  {
    id: "hr-mot-002",
    category: "Career Motivation & Company Fit",
    question: "Why should we hire you over other qualified candidates?",
    difficulty: "Medium",
    intent: "Tests value proposition synthesis, self-confidence without arrogance, and alignment with their immediate pain points.",
    sampleAnswer:
      "You should hire me because I combine rigorous technical execution with a strong product mindset. While many engineers can write clean code, my track record shows that I focus relentlessly on user impact, system maintainability, and cross-functional velocity. In my previous work, this meant not only delivering complex distributed features ahead of schedule, but also proactively identifying bottlenecks that reduced query latency by 45% and reduced support tickets. I bring immediate autonomy, a collaborative spirit, and a commitment to helping the whole team succeed.",
    tips: [
      "Focus on the intersection of your technical skills, problem-solving mindset, and collaborative reliability.",
      "Cite a distinct metric or achievement that proves you deliver results, not just hours.",
      "Never disparage other candidates; focus entirely on what value you guarantee to deliver.",
    ],
  },
  {
    id: "hr-mot-003",
    category: "Career Motivation & Company Fit",
    question: "Where do you see yourself in five years?",
    difficulty: "Medium",
    intent: "Checks ambition realism, retention likelihood, and alignment between your trajectory and the company's growth.",
    sampleAnswer:
      "Over the next five years, I see myself growing into a senior technical leadership role where I am driving architectural decisions for mission-critical systems and mentoring rising engineers. In the initial years, my focus is on mastering your codebase, delivering high-impact features, and understanding our domain inside and out. As the product scales, I want to take ownership of complex cross-service initiatives and help cultivate a high-trust, high-velocity engineering culture within the organization.",
    tips: [
      "Demonstrate ambition for technical depth and mentorship rather than just job title climbing.",
      "Show that the progression can realistically happen within the company you are interviewing with.",
      "Reassure the interviewer that your immediate focus is delivering outstanding work in this exact role first.",
    ],
  },
  {
    id: "hr-mot-004",
    category: "Career Motivation & Company Fit",
    question: "What are your long-term career aspirations?",
    difficulty: "Medium",
    intent: "Discovers your ultimate professional goals and whether the role provides meaningful stepping stones.",
    sampleAnswer:
      "My long-term aspiration is to become a Principal Architect who bridges business strategy and deep engineering execution. I want to be the person who can translate ambiguous market opportunities into scalable, fault-tolerant system blueprints while fostering an environment where engineers feel empowered and motivated. Every step in my career has been about increasing the breadth of technical systems I influence and the depth of business problems I solve.",
    tips: [
      "Tie long-term aspirations to systemic impact, leadership, and customer value.",
      "Ensure your aspirations don't imply that you will leave the role after 6 months to pursue something unrelated.",
      "Express a passion for technical excellence and mentorship.",
    ],
  },
  {
    id: "hr-mot-005",
    category: "Career Motivation & Company Fit",
    question: "Why are you looking to leave your current role or company now?",
    difficulty: "Medium",
    intent: "Checks for professional maturity, attitude toward employers, and legitimate career growth motivations.",
    sampleAnswer:
      "I am proud of what I have achieved in my current role-including building our core services and establishing automated CI/CD testing standards. However, our team has recently plateaued in terms of technical scope, and I am looking for an opportunity that exposes me to larger-scale distributed architectures and faster product iteration. Having researched your product roadmap and engineering challenges, I see the exact environment where I can be pushed technically and contribute on a broader canvas.",
    tips: [
      "Always speak with gratitude and respect about your current or former employer.",
      "Frame the move as 'running toward an exciting new challenge' rather than 'escaping' a bad situation.",
      "Focus on skill growth, scale of impact, and alignment with modern engineering practices.",
    ],
  },
  {
    id: "hr-mot-006",
    category: "Career Motivation & Company Fit",
    question: "What kind of company culture enables you to perform at your best?",
    difficulty: "Easy",
    intent: "Determines cultural compatibility and whether their operational rhythm matches your work habits.",
    sampleAnswer:
      "I thrive in an open, high-trust culture that values ownership, transparency, and blameless continuous improvement. I appreciate environments where team members debate ideas rigorously based on data and architecture merits, but commit fully once a direction is chosen. When leadership provides clear context on business objectives and trusts engineers with the autonomy to design and deliver optimal technical solutions, that is where I do my most innovative and reliable work.",
    tips: [
      "Emphasize collaboration, psychological safety, ownership, and clear communication.",
      "Highlight accountability: wanting autonomy accompanied by responsibility for outcomes.",
      "Research the company's stated values beforehand and weave them naturally into your response.",
    ],
  },
  {
    id: "hr-mot-007",
    category: "Career Motivation & Company Fit",
    question: "What would make you consider this role successful within your first six months?",
    difficulty: "Medium",
    intent: "Evaluates goal orientation, onboarding proactiveness, and realistic metric consciousness.",
    sampleAnswer:
      "In the first 30 days, success means thoroughly understanding the codebase, setting up my environment, shipping my first small bug fixes or features to production, and building strong relationships across the team. By 90 days, I want to operate with high autonomy, owning end-to-end user stories and contributing meaningfully to architectural code reviews. By six months, I consider myself successful if I have independently delivered a major feature, improved documentation or testing coverage, and become someone teammates can reliably turn to for unblocking complex problems.",
    tips: [
      "Break the timeline into 30-60-90-180 day horizons showing structured ramp-up.",
      "Show balance between learning the domain first and shipping high-leverage outcomes later.",
      "Include a team-oriented milestone such as improving documentation or onboarding for the next hire.",
    ],
  },
  {
    id: "hr-mot-008",
    category: "Career Motivation & Company Fit",
    question: "How does this role align with your personal values and ambitions?",
    difficulty: "Medium",
    intent: "Checks internal drive, authenticity, and whether the mission creates intrinsic motivation.",
    sampleAnswer:
      "My core personal values are integrity, continuous mastery, and building utility that genuinely improves people's lives. This role aligns directly with those values because your product tackles complex, real-world productivity hurdles for thousands of professionals. I find genuine joy in knowing that an optimization I push to production saves a user hours of frustration or enables a business to operate more smoothly. Working alongside colleagues who hold those same standards makes the daily work purposeful.",
    tips: [
      "Connect your internal work ethics with the company's real-world product impact.",
      "Be authentic; share what gives you professional satisfaction.",
      "Keep it professional and tied to product quality, teamwork, and customer benefit.",
    ],
  },
  {
    id: "hr-mot-009",
    category: "Career Motivation & Company Fit",
    question: "What do you know about our products, mission, or recent milestones?",
    difficulty: "Easy",
    intent: "Filters out unprepared candidates who did not bother to review the company website or recent press releases.",
    sampleAnswer:
      "I know that your mission is to democratize career acceleration and intelligent workflow tooling for modern talent. Your platform stands out because it combines structured diagnostic analytics, interactive simulations, and actionable roadmap tracking under one unified experience. I also noticed your recent milestone expanding your automated evaluation capabilities and growing user engagement by over 40% this past quarter. That growth proves market validation and signals that you are entering an exciting phase of scale.",
    tips: [
      "Mention at least two specific product features or recent public announcements.",
      "Explain the problem the product solves from the perspective of the customer.",
      "Express excitement about where the company is headed in the near future.",
    ],
  },
  {
    id: "hr-mot-010",
    category: "Career Motivation & Company Fit",
    question: "If offered this role and another competing offer, what criteria will guide your decision?",
    difficulty: "Hard",
    intent: "Tests priorities, decision-making maturity, and genuine desire for this specific opportunity.",
    sampleAnswer:
      "My decision will be guided by three main criteria: technical learning velocity, team caliber, and the direct business impact of my contributions. Compensation and perks are obviously important baseline factors, but what matters most to me is being surrounded by colleagues who challenge me to grow, working on a product with strong product-market fit, and having the autonomy to solve meaningful problems. Based on everything I have learned during this interview process, your team stands out at the top of that list.",
    tips: [
      "Put culture, mentorship, technical impact, and growth ahead of purely transactional perks.",
      "Demonstrate structured decision-making: clear criteria and logical evaluation.",
      "Reaffirm your sincere interest in their specific team dynamic.",
    ],
  },

  // ── 3. Strengths, Weaknesses & Self-Awareness ─────────────────────────────
  {
    id: "hr-str-001",
    category: "Strengths, Weaknesses & Self-Awareness",
    question: "What is your greatest professional strength, and how does it manifest?",
    difficulty: "Easy",
    intent: "Identifies your core value proposition and whether you can back it up with concrete evidence.",
    sampleAnswer:
      "My greatest strength is my ability to break down ambiguous, complex problems into structured, executable steps. When faced with an unfamiliar system outage or an undefined feature requirement, I don't get paralyzed by the scope. Instead, I isolate the variables, map out the data flow, create a prioritized plan of action, and communicate clearly with stakeholders throughout. In my last position, this strength allowed me to lead the migration of a legacy monolithic service to microservices without a single minute of customer downtime.",
    tips: [
      "Select a strength directly relevant to the role: problem breakdown, architecture clarity, or resilience.",
      "Give a quick concrete story demonstrating that strength in action.",
      "Explain the positive downstream effect on your team or customers.",
    ],
  },
  {
    id: "hr-str-002",
    category: "Strengths, Weaknesses & Self-Awareness",
    question: "What is a real weakness you have, and what steps are you taking to improve it?",
    difficulty: "Medium",
    intent: "Tests honesty, self-awareness, emotional intelligence, and commitment to active self-improvement.",
    sampleAnswer:
      "Early in my career, I had a tendency to dive directly into code implementation before pausing to seek early alignment on high-level architecture documents. Because I was confident in my execution, I sometimes found that after writing hundreds of lines of code, an edge case or stakeholder preference necessitated refactoring. Recognizing this, I implemented a personal rule: whenever a feature touches multiple services or database models, I write a concise RFC design doc and solicit feedback from teammates first. This has significantly accelerated our PR reviews and improved overall system quality.",
    tips: [
      "Choose a genuine professional skill/habit, never a cliché like 'I am too much of a perfectionist' or 'I work too hard.'",
      "Dedicate 20% of your time to acknowledging the weakness and 80% to detailing the proactive countermeasure you created.",
      "Ensure the weakness is not a non-negotiable disqualifier for the role (e.g. don't say 'I hate teamwork' or 'I don't test code').",
    ],
  },
  {
    id: "hr-str-003",
    category: "Strengths, Weaknesses & Self-Awareness",
    question: "Tell me about the most constructive piece of critical feedback you ever received.",
    difficulty: "Medium",
    intent: "Evaluates coachability, humility, and ability to translate feedback into long-term behavioral growth.",
    sampleAnswer:
      "During an annual review, my engineering manager pointed out that while my individual code output was top-tier, I was under-communicating my technical progress and blockers during cross-functional syncs, which left product managers anxious about release schedules. I realized that keeping progress inside my head was a disservice to the team. I immediately began writing daily async status updates and flagging risks 48 hours before deadlines. That shift drastically built trust with product leaders, and my manager commended the turnaround in our subsequent 1-on-1s.",
    tips: [
      "Show genuine gratitude for the feedback; never be defensive or blame the person who gave it.",
      "Describe the immediate, concrete habit change you adopted as a result.",
      "Mention the positive outcome and validated feedback confirming your improvement.",
    ],
  },
  {
    id: "hr-str-004",
    category: "Strengths, Weaknesses & Self-Awareness",
    question: "Describe a situation where you realized you lacked knowledge or skills. How did you react?",
    difficulty: "Medium",
    intent: "Checks intellectual honesty, absence of ego, and resourcefulness when encountering knowledge gaps.",
    sampleAnswer:
      "When tasked with configuring our first automated Redis cache cluster for session invalidation, I had only basic theoretical knowledge of distributed caching strategies. Rather than attempting to guess and risking cache stampedes in production, I was transparent with my team lead about my gap. I dedicated two evenings to studying Redis architecture documentation and failover mechanisms, built a local proof-of-concept sandbox with simulated loads, and consulted a senior infrastructure engineer for a 20-minute architecture review before deploying. The rollout was flawless and reduced DB read loads by 60%.",
    tips: [
      "Admit the knowledge gap openly; interviewers respect honesty far more than bluffing.",
      "Detail your proactive self-learning: reading documentation, building sandboxes, and asking targeted questions.",
      "Highlight the successful, verified outcome.",
    ],
  },
  {
    id: "hr-str-005",
    category: "Strengths, Weaknesses & Self-Awareness",
    question: "How do you evaluate your own performance and know when you have done a good job?",
    difficulty: "Easy",
    intent: "Assesses personal standards of excellence, accountability, and reliance on objective outcome metrics.",
    sampleAnswer:
      "I evaluate my performance across three dimensions: delivery quality, business impact, and team enablement. First, does the code meet rigorous standards of reliability, maintainability, and test coverage? Second, did the feature move the needle on key business metrics like latency, user retention, or task completion? And third, did I make the team around me better through clear documentation, helpful reviews, and zero uncommunicated surprises? When all three are met, I know I've done a genuinely good job.",
    tips: [
      "Combine qualitative excellence (clean code, good teamwork) with quantitative metrics (latency, bugs, uptime).",
      "Mention peer and stakeholder satisfaction as a vital feedback loop.",
      "Demonstrate that your standard of work is consistently high even without constant oversight.",
    ],
  },
  {
    id: "hr-str-006",
    category: "Strengths, Weaknesses & Self-Awareness",
    question: "Have you ever made a mistake that affected others? How did you handle the aftermath?",
    difficulty: "Hard",
    intent: "Probes accountability, crisis ownership, transparency, and blameless post-mortem discipline.",
    sampleAnswer:
      "Early in my career, I deployed a database migration script that missed an index on a foreign key table during peak traffic hours, causing API latency to spike for approximately fifteen minutes. As soon as automated alerts fired, I owned up to the change immediately in our incident response channel, rolled back the migration safely, and stabilized the service. Once resolved, I wrote an honest, blameless post-mortem document explaining the root cause and implemented an automated pre-deployment schema linter in our CI pipeline to ensure that missing indexes would be flagged automatically before any merge in the future.",
    tips: [
      "Take full ownership; never shift blame to teammates, testing environments, or unexpected traffic.",
      "Highlight speed of action: communicate instantly, fix the bleeding first, analyze later.",
      "Detail the preventative systemic safeguard you put in place to ensure the mistake could never repeat.",
    ],
  },
  {
    id: "hr-str-007",
    category: "Strengths, Weaknesses & Self-Awareness",
    question: "What is one professional skill or habit you are actively working to master right now?",
    difficulty: "Easy",
    intent: "Checks current curiosity, drive for self-betterment, and ongoing growth trajectory.",
    sampleAnswer:
      "Right now, I am actively sharpening my skills in observability and distributed tracing. While I have always written thorough unit and integration tests, understanding system behavior across complex microservice boundaries under high concurrency requires deep familiarity with OpenTelemetry, trace context propagation, and structured telemetry dashboards. I have been implementing tracing in my personal side projects and studying real-world incident post-mortems to understand how top engineering teams detect subtle performance degradations before users even notice.",
    tips: [
      "Pick a forward-looking technical or leadership skill that directly benefits high-performing teams.",
      "Explain the concrete actions you are taking right now (courses, side projects, reading).",
      "Connect this skill to how it will help you add value in this target position.",
    ],
  },
  {
    id: "hr-str-008",
    category: "Strengths, Weaknesses & Self-Awareness",
    question: "What kind of tasks or environments tend to drain your energy, and how do you compensate?",
    difficulty: "Medium",
    intent: "Discovers emotional maturity, self-regulation, and how you maintain high productivity during dull tasks.",
    sampleAnswer:
      "Repetitive, manual tasks with high administrative overhead-like manually populating spreadsheets or running manual verification checklists-tend to drain my energy because I know software should automate those workflows. When faced with them, my approach is twofold: first, I stay focused by timeboxing the task with the Pomodoro technique to complete it with 100% accuracy. Second, once completed, I invest time into writing a script or CI automation rule so that neither I nor my teammates ever have to execute that manual process manually again.",
    tips: [
      "Be honest about energy drains without sounding unwilling to do necessary operational tasks.",
      "Show an automation mindset: turning repetitive frustration into software solutions.",
      "Demonstrate professionalism and discipline during non-glamorous work.",
    ],
  },
  {
    id: "hr-str-009",
    category: "Strengths, Weaknesses & Self-Awareness",
    question: "How do you balance high confidence in your abilities with intellectual humility?",
    difficulty: "Hard",
    intent: "Assesses ego management, open-mindedness, and willingness to be corrected by facts or peers.",
    sampleAnswer:
      "I view confidence as trust in my ability to learn, execute, and solve hard problems, not as an assumption that my first idea is always correct. I balance this by being 'strong in my convictions, but weakly held.' When proposing an architecture, I present my rationale with clarity and conviction based on evidence, but I actively invite teammates to poke holes in it. If a junior engineer or colleague presents a superior approach or points out an edge case I missed, I celebrate it and pivot immediately. The goal is always the best outcome for the product, not being right personally.",
    tips: [
      "Articulate the difference between arrogance (needing to be right) and confidence (trusting your ability to figure it out).",
      "Share an openness to being challenged by anyone regardless of their title or hierarchy.",
      "Emphasize placing product and team success above personal pride.",
    ],
  },
  {
    id: "hr-str-010",
    category: "Strengths, Weaknesses & Self-Awareness",
    question: "Describe a time your initial assumption was proven wrong. What was your takeaway?",
    difficulty: "Medium",
    intent: "Checks adaptability, data-driven mindset, and willingness to abandon confirmation bias.",
    sampleAnswer:
      "When designing an interactive filter for our analytics dashboard, I assumed that users would prefer extensive dropdown facets with nested multi-select options. However, after releasing the beta version, telemetry data and user session recordings showed that 85% of users were confused by the nested selectors and simply wanted a fast global search bar with preset tag chips. I discarded my initial attachment to the complex UI, redesigned the component into a clean search-first layout, and saw engagement double in two weeks. My takeaway was to always test hypotheses with real user data early rather than assuming developer preferences mirror customer needs.",
    tips: [
      "Describe the initial assumption honestly and without embarrassment.",
      "Highlight the objective data or user feedback that contradicted your belief.",
      "Emphasize how quickly you embraced the truth and pivoted to deliver customer value.",
    ],
  },

  // ── 4. Behavioral & STAR Situations ──────────────────────────────────────
  {
    id: "hr-beh-001",
    category: "Behavioral & STAR Situations",
    question: "Tell me about a time you faced an extremely tight deadline and how you delivered.",
    difficulty: "Medium",
    intent: "Evaluates prioritization, composure under pressure, and pragmatic trade-off management.",
    sampleAnswer:
      "**Situation:** Two weeks before a major client onboarding demo, our team was informed that an enterprise security compliance feature had to be implemented or the deal would fall through.\n**Task:** I was tasked with leading the implementation of role-based session token revocation across our API gateway.\n**Action:** Recognizing that building the full custom UI in time was impossible, I negotiated with product leadership to ruthlessly prioritize the core cryptographic token invalidation endpoint and audit logging first, deferring non-essential bulk admin filters. I created an hourly milestone plan, paired with another engineer on test automation, and provided daily status updates to stakeholders.\n**Result:** We deployed the verified security layer two days ahead of the demo. The client passed their security audit, and the enterprise contract was successfully signed.",
    tips: [
      "Follow the structured STAR format clearly: Situation, Task, Action, Result.",
      "Highlight negotiation and scope prioritization; delivering on tight deadlines is about smart trade-offs.",
      "Quantify the business result and client impact.",
    ],
  },
  {
    id: "hr-beh-002",
    category: "Behavioral & STAR Situations",
    question: "Describe a significant failure or setback in your career or academics and how you recovered.",
    difficulty: "Hard",
    intent: "Examines resilience, emotional maturity, accountability, and the depth of learning extracted from adversity.",
    sampleAnswer:
      "**Situation:** During my university capstone project, our team built an automated student scheduling application that failed catastrophically during live campus enrollment testing due to unhandled database connection pool exhaustion.\n**Task:** As the lead backend developer, it was my responsibility that our database connection management was inadequate for concurrent spikes.\n**Action:** Rather than deflecting, I accepted full accountability. I stayed up with my team to diagnose server logs, discovered our ORM was opening new client connections inside loops without connection pooling, and rewrote the database connector using a shared connection pool with backoff retries. I also instituted a stress-testing suite using artillery to simulate 5x peak traffic before our final re-evaluation.\n**Result:** The re-test supported 2,000 concurrent students with zero latency degradation. We received the highest department grade and the incident taught me lifelong lessons in distributed load profiling.",
    tips: [
      "Select a genuine, high-stakes setback; trivial mistakes sound disingenuous.",
      "Highlight taking immediate, unreserved ownership of your role in the failure.",
      "Focus heavily on the analytical recovery and permanent lessons learned.",
    ],
  },
  {
    id: "hr-beh-003",
    category: "Behavioral & STAR Situations",
    question: "Give an example of a time you went significantly above and beyond your core responsibilities.",
    difficulty: "Medium",
    intent: "Checks intrinsic drive, organizational citizenship, and care for company-wide success.",
    sampleAnswer:
      "**Situation:** While assigned to build user profile settings, I noticed that our customer support team was spending over 15 hours each week answering tickets from users who were confused about billing invoices and subscription renewal dates.\n**Task:** Resolving billing UX was outside my sprint tickets, but I saw an opportunity to permanently eliminate customer friction.\n**Action:** During my spare time and hackathon hours, I designed and coded an intuitive 'Billing & Invoices' self-service tab with clear renewal indicators, downloadable PDF receipts, and immediate plan status. I reviewed the implementation with our customer support lead and integrated their feedback before releasing it.\n**Result:** Within a month of deployment, billing-related support tickets plummeted by 70%, freeing our support representatives to focus on customer retention while providing users with instant transparency.",
    tips: [
      "Focus on proactive initiative that delivered real relief to customers or colleagues.",
      "Demonstrate that you did not neglect your primary responsibilities while taking on extra work.",
      "Share measurable metrics (e.g. 70% ticket reduction, 15 hours saved weekly).",
    ],
  },
  {
    id: "hr-beh-004",
    category: "Behavioral & STAR Situations",
    question: "Tell me about a time you had to make a high-stakes decision with incomplete or ambiguous data.",
    difficulty: "Hard",
    intent: "Assesses risk management, sound intuition, decisive leadership, and action bias under uncertainty.",
    sampleAnswer:
      "**Situation:** During a weekend deployment of our authentication service, an unclassified intermittent error began rejecting 3% of international user logins. Third-party auth provider logs were inconclusive, and our lead architect was unreachable.\n**Task:** As the on-call engineer, I had to decide whether to leave the new deployment active and troubleshoot live, or initiate a rollback and delay a major marketing launch.\n**Action:** I gathered the team on an emergency bridge, analyzed error patterns across geos, and realized that although the new feature worked for 97% of users, protecting user trust and login reliability was our non-negotiable principle. I decided to trigger a safe rollback to the previous stable release within eight minutes, documented the trace logs, and scheduled an emergency investigation for Monday morning.\n**Result:** The rollback restored 100% login stability instantly. On Monday, we discovered an undocumented TLS cipher mismatch in older mobile clients, patched it, and safely redeployed on Tuesday with zero customer complaints.",
    tips: [
      "Frame the decision around core business principles (e.g. customer trust, data integrity).",
      "Show how you evaluated risk vs. reward rapidly and consulted available teammates.",
      "Emphasize decisive action followed by thorough post-incident resolution.",
    ],
  },
  {
    id: "hr-beh-005",
    category: "Behavioral & STAR Situations",
    question: "Describe a project that did not go according to plan. How did you pivot?",
    difficulty: "Medium",
    intent: "Tests agility, calm problem-solving, and adaptability when roadmaps collapse.",
    sampleAnswer:
      "**Situation:** Midway through building a third-party payment integration, the vendor announced a sudden deprecation of their legacy checkout SDK, rendering our planned architecture obsolete three weeks before launch.\n**Task:** We needed to integrate their modern REST API webhook architecture without blowing past our committed marketing launch date.\n**Action:** I called an emergency technical session. We stripped away non-essential bespoke checkout customization and pivoted to the vendor's pre-built hosted checkout component, which adhered to modern security compliance out of the box. I took ownership of rewriting the asynchronous webhook handlers and idempotency logic to ensure bulletproof payment verification.\n**Result:** We launched exactly on our original launch date. The hosted component actually converted 12% higher than our custom prototype, turning an architectural crisis into a product win.",
    tips: [
      "Keep the narrative focused on constructive solutions rather than frustration with third parties.",
      "Highlight swift re-scoping and pragmatic technical compromises.",
      "Showcase the positive outcome achieved by maintaining team morale and agility.",
    ],
  },
  {
    id: "hr-beh-006",
    category: "Behavioral & STAR Situations",
    question: "Tell me about a time you identified a process inefficiency and took the initiative to fix it.",
    difficulty: "Medium",
    intent: "Looks for continuous improvement mindset, developer empathy, and organizational value creation.",
    sampleAnswer:
      "**Situation:** In my previous team, deploying a release required manual SSH verification, running sequential migration scripts, and posting updates to four different Slack channels, taking nearly 45 minutes per deployment.\n**Task:** I wanted to eliminate human error and shorten release cycles so our team could ship updates with confidence.\n**Action:** Over two consecutive sprints, I created a GitHub Actions CI/CD workflow that automated database migrations, ran smoke tests in a preview container, and posted automated deployment status summaries with git diff links directly to Slack.\n**Result:** Deployment time was slashed from 45 minutes to under four minutes. Deployment frequency increased from once a week to multiple times per day, and zero manual deployment errors occurred over the subsequent six months.",
    tips: [
      "Select an inefficiency that genuinely annoyed the team and drained engineering hours.",
      "Describe how you consulted teammates before changing existing workflows to ensure buy-in.",
      "Quantify the time saved and the elevation in team confidence.",
    ],
  },
  {
    id: "hr-beh-007",
    category: "Behavioral & STAR Situations",
    question: "Give an example of how you handled an unhappy stakeholder, customer, or project lead.",
    difficulty: "Hard",
    intent: "Evaluates diplomacy, active listening, de-escalation skills, and customer-first problem resolution.",
    sampleAnswer:
      "**Situation:** A key enterprise customer was furious after a feature release inadvertently changed the CSV export format of their reporting data, disrupting their automated internal accounting workflows.\n**Task:** I was pulled into a high-stakes emergency call with their IT director to address the escalation.\n**Action:** Instead of making excuses or explaining technical nuances, I listened actively, validated their frustration, and apologized sincerely for the operational disruption. I explained that I would personally take ownership of resolving the issue. Within two hours, I deployed a backward-compatible toggle allowing accounts to export in either the legacy format or the updated schema.\n**Result:** The client was so impressed by the rapid response and respect for their workflow that their IT director sent a personal note to our VP praising our support, and they subsequently renewed their annual contract.",
    tips: [
      "Never argue with an upset client; lead with empathy, validation, and de-escalation.",
      "Take personal responsibility for delivering the solution without finger-pointing.",
      "Demonstrate rapid execution and follow-through that turns a crisis into customer loyalty.",
    ],
  },
  {
    id: "hr-beh-008",
    category: "Behavioral & STAR Situations",
    question: "Tell me about a time you had to quickly learn a completely new domain, tool, or methodology.",
    difficulty: "Easy",
    intent: "Tests learning velocity, self-direction, and ability to become productive in unfamiliar territory.",
    sampleAnswer:
      "**Situation:** When our company decided to integrate real-time WebRTC audio practice sessions, no one on our frontend team had prior experience with media stream renegotiation or browser audio contexts.\n**Task:** I volunteered to ramp up on WebRTC fundamentals and prototype a working bidirectional voice channel within five days.\n**Action:** I immersed myself in the W3C WebRTC specifications, dissected open-source reference implementations, and built isolated test harnesses to verify mic permissions, ICE candidate handshakes, and packet loss recovery. I documented my findings in a comprehensive team wiki guide and created modular audio hooks for our React codebase.\n**Result:** We delivered the live audio practice prototype two days ahead of schedule, which became the cornerstone of our voice practice feature.",
    tips: [
      "Detail your learning methodology: specifications, sandboxes, and reverse engineering working examples.",
      "Highlight knowledge sharing: creating team guides so the whole company benefits from your research.",
      "Show how quickly you converted theoretical learning into shippable code.",
    ],
  },
  {
    id: "hr-beh-009",
    category: "Behavioral & STAR Situations",
    question: "Describe an accomplishment you are exceptionally proud of and the journey to achieve it.",
    difficulty: "Easy",
    intent: "Discovers what you find meaningful and reveals your peak performance standards.",
    sampleAnswer:
      "**Situation:** Our educational platform had a critical drop-off in user engagement during skill assessments, with users reporting that tests felt monotonous and unrewarding.\n**Task:** I was challenged to spearhead a complete gamification and progress engine rewrite, introducing streaks, dynamic tier badges, and instant performance feedback.\n**Action:** I designed the schema for lightweight XP tracking, built optimistic UI updates using Zustand, and animated progress unlocks with smooth transitions. I also ensured that calculating user ranks remained lightning fast by caching leaderboard aggregates.\n**Result:** Following release, daily active user session duration surged by 34%, test completion rates improved by 22%, and the feature received overwhelming praise in our user surveys. It proved that engineering excellence and playful UX create powerful synergy.",
    tips: [
      "Choose a project where you had significant personal ownership and measurable impact.",
      "Explain the technical challenges you solved to make the experience smooth for users.",
      "Express genuine pride in how the work improved the user's daily experience.",
    ],
  },
  {
    id: "hr-beh-010",
    category: "Behavioral & STAR Situations",
    question: "Tell me about a situation where you had to persuade someone who was skeptical of your recommendation.",
    difficulty: "Hard",
    intent: "Evaluates data-driven influence, patience, communication diplomacy, and stakeholder management.",
    sampleAnswer:
      "**Situation:** During our system redesign, our lead backend engineer advocated for keeping raw SQL strings inside API controllers, arguing it was faster to write. I believed strongly that adopting Prisma ORM with strict TypeScript typing would prevent catastrophic runtime bugs.\n**Task:** I needed to persuade him without creating friction or making him feel overruled.\n**Action:** Instead of entering an ideological debate, I built a small benchmark prototype comparing both approaches on our five heaviest queries. I demonstrated that the ORM provided full compile-time autocompletion, eliminated our top three recurring null-pointer exceptions, and achieved identical query execution latency when configured with proper index projections. I walked him through the benchmark over a friendly 1-on-1 demo.\n**Result:** He was impressed by the tangible evidence and autocompletion speed, and enthusiastically agreed to adopt the ORM. The migration ended up cutting our runtime production bug reports by over 40%.",
    tips: [
      "Use data, prototypes, and objective benchmarks rather than emotional arguments.",
      "Frame the discussion around shared goals (faster development, fewer bugs) rather than winning the debate.",
      "Respect the other person's perspective and show humility throughout the interaction.",
    ],
  },
  {
    id: "hr-beh-011",
    category: "Behavioral & STAR Situations",
    question: "Describe a time when you had to manage competing priorities from two different managers or stakeholders.",
    difficulty: "Hard",
    intent: "Tests diplomacy, transparency, communication under conflict, and alignment with organizational goals.",
    sampleAnswer:
      "**Situation:** Our product manager requested an urgent user feedback modal for an upcoming marketing campaign, while our engineering manager concurrently assigned me to patch an urgent security vulnerability in our auth headers.\n**Task:** Both deliverables had end-of-week deadlines, and doing both properly with full test coverage exceeded my working capacity.\n**Action:** Rather than silently burning out or doing sloppy work on both, I initiated a joint sync with both managers. I laid out the estimated hours for each deliverable, highlighted the severe business risk of delaying the security patch, and proposed a solution: I would complete the security patch by Wednesday, and build a streamlined, lightweight version of the feedback modal by Friday, deferring custom animation styling to the next sprint.\n**Result:** Both managers appreciated the immediate transparency and alignment. The security vulnerability was eliminated safely, the feedback modal launched on time for the campaign, and no deadlines were missed.",
    tips: [
      "Never make promises you cannot keep; over-communicating early is a superpower.",
      "Bring stakeholders together so they understand the trade-offs collaboratively rather than in silos.",
      "Propose actionable compromise options backed by time estimates and business risk analysis.",
    ],
  },
  {
    id: "hr-beh-012",
    category: "Behavioral & STAR Situations",
    question: "Tell me about a time you received recognition or praise for your contribution. What did you learn?",
    difficulty: "Easy",
    intent: "Checks humility, gratitude, and whether praise motivates you to elevate those around you.",
    sampleAnswer:
      "**Situation:** Following a seamless end-of-year product release where our services handled record peak traffic with zero downtime, our CTO gave me a public shoutout during our company all-hands for architecting our automated database connection pooling and caching strategy.\n**Task:** While the praise felt incredible, I knew the victory was deeply collaborative.\n**Action:** When thanking the team, I publicly highlighted the contributions of our QA engineer who designed the rigorous load testing scripts and our frontend teammate who optimized request debouncing, explaining that my architecture only worked because of their meticulous diligence.\n**Result:** The shoutout boosted morale across the entire pod and reinforced our culture of collective ownership. It taught me that genuine recognition is best used to shine a spotlight on team collaboration.",
    tips: [
      "Acknowledge and appreciate the praise without false modesty.",
      "Immediately share credit with teammates who contributed to the success.",
      "Reflect on how shared victories build high-trust engineering cultures.",
    ],
  },

  // ── 5. Teamwork, Conflict & Leadership ───────────────────────────────────
  {
    id: "hr-team-001",
    category: "Teamwork, Conflict & Leadership",
    question: "How do you handle a strong disagreement with a teammate regarding the best path forward?",
    difficulty: "Medium",
    intent: "Evaluates conflict resolution, objectivity, collaborative problem-solving, and emotional control.",
    sampleAnswer:
      "When disagreements arise, I first take a step back and assume positive intent-we both want the best outcome for the product. I schedule a quick 1-on-1 and ask open-ended questions to genuinely understand their perspective and technical reasoning. Then, I suggest evaluating both options against objective criteria: user experience, system maintainability, performance impact, and delivery timelines. If we still reach an impasse, we build a quick proof-of-concept or consult a senior architect for an unbiased tiebreaker. Once a decision is finalized, I commit to it 100%, even if my initial proposal was not the chosen one.",
    tips: [
      "Demonstrate active listening and assuming positive intent.",
      "Use objective criteria (scalability, UX, deadlines) to remove personal ego from technical debates.",
      "Emphasize the 'Disagree and Commit' philosophy once a direction is decided.",
    ],
  },
  {
    id: "hr-team-002",
    category: "Teamwork, Conflict & Leadership",
    question: "Describe a time when a team member was not pulling their weight. How did you respond?",
    difficulty: "Hard",
    intent: "Tests empathy, private resolution proactiveness, and avoiding passive-aggressive workplace dynamics.",
    sampleAnswer:
      "During a sprint where our pod was shipping a major dashboard update, a teammate was consistently missing daily PR deadlines, which threatened to block downstream QA testing. Instead of complaining to our manager, I reached out to him privately for a friendly coffee chat. It turned out he was struggling with an unfamiliar state management library and felt embarrassed to ask for help publicly. I paired with him for an hour that afternoon, shared code patterns and debugging techniques, and split a complex component with him. He quickly caught up, his confidence returned, and we shipped the sprint on time without any escalation.",
    tips: [
      "Address issues privately with empathy first before escalating to management.",
      "Look for root causes (lack of training, personal struggles, unclear requirements) rather than assuming laziness.",
      "Show how supporting a colleague builds long-term loyalty and team velocity.",
    ],
  },
  {
    id: "hr-team-003",
    category: "Teamwork, Conflict & Leadership",
    question: "Tell me about an experience working effectively with colleagues from diverse backgrounds.",
    difficulty: "Easy",
    intent: "Assesses inclusivity, cultural agility, communication adaptability, and team harmony.",
    sampleAnswer:
      "In my previous company, our engineering pod was distributed across three continents-spanning Tokyo, Bangalore, and San Francisco. With diverse cultural communication norms and wide timezone offsets, synchronous meetings were challenging. I helped establish our team's 'async-first' communication norms: recording short video walkthroughs for complex PRs, writing comprehensive architecture decision records (ADRs), and avoiding colloquial slang in technical tickets. This respect for everyone's timezone and background created our company's highest-retention team and consistently exceeded delivery targets.",
    tips: [
      "Highlight clear, inclusive communication habits that respect cultural and timezone differences.",
      "Show how diverse perspectives lead to better architecture and fewer blind spots.",
      "Express genuine appreciation for multicultural collaboration.",
    ],
  },
  {
    id: "hr-team-004",
    category: "Teamwork, Conflict & Leadership",
    question: "How do you deliver difficult or critical feedback to a colleague without hurting team morale?",
    difficulty: "Hard",
    intent: "Evaluates tact, psychological safety maintenance, and ability to elevate team standards constructively.",
    sampleAnswer:
      "I always deliver critical feedback privately, promptly, and focused strictly on the work or observable behavior-never on the person's character or intelligence. I use the 'Situation-Behavior-Impact' framework: I describe the specific context, what occurred, and the downstream impact on the team or customer, followed by an open question asking for their thoughts. For instance, when reviewing code that lacked error handling, I framed it as: 'In this controller, unhandled promise rejections could crash our Node worker under peak load. Let's wrap this in our standard error handler so we keep system availability at 99.9%.' This turns critique into a shared pursuit of quality.",
    tips: [
      "Keep feedback private, specific, and focused on code/outcomes rather than personal attributes.",
      "Connect the feedback to shared team goals (uptime, customer trust, clean architecture).",
      "Offer collaborative help to implement the improvement together.",
    ],
  },
  {
    id: "hr-team-005",
    category: "Teamwork, Conflict & Leadership",
    question: "Describe your leadership style or how you influence others when you don't have formal authority.",
    difficulty: "Medium",
    intent: "Looks for servant leadership, influence through expertise and empathy, and collaborative persuasion.",
    sampleAnswer:
      "I practice servant leadership grounded in influence through competence, empathy, and clarity. When leading initiatives without formal managerial authority, I focus on building consensus by clearly illustrating the 'why' behind an idea and how it makes everyone's job easier. I lead by example: writing thorough documentation, tackling the unglamorous setup tasks myself, and actively unblocking teammates. When colleagues know you genuinely care about their success and that your technical proposals are thoroughly researched, they naturally rally behind your initiatives.",
    tips: [
      "Demonstrate leading by example and doing the hard groundwork yourself.",
      "Explain how you build consensus by aligning technical initiatives with team benefits.",
      "Highlight mentorship and listening as core leadership tools.",
    ],
  },
  {
    id: "hr-team-006",
    category: "Teamwork, Conflict & Leadership",
    question: "Tell me about a time you had to support a teammate who was struggling under high pressure.",
    difficulty: "Medium",
    intent: "Checks compassion, team solidarity, and readiness to step up during collective crunch periods.",
    sampleAnswer:
      "During a major product launch, our frontend teammate was overwhelmed trying to build out five complex responsive forms while handling urgent bug tickets from staging tests. Seeing his stress during standup, I finished my assigned tasks early and reached out to him. I offered to take over the bug triage and regression testing completely so he could focus with unbroken concentration on the primary user forms. Relieving him of context-switching allowed him to finish the forms with outstanding quality, and we launched smoothly together.",
    tips: [
      "Show awareness of teammates' mental states and workload levels.",
      "Offer specific, practical help (e.g. taking over bug triage) rather than vague platitudes.",
      "Emphasize that winning as a team matters far more than just finishing your individual ticket.",
    ],
  },
  {
    id: "hr-team-007",
    category: "Teamwork, Conflict & Leadership",
    question: "What do you do when you disagree with a managerial decision or company direction?",
    difficulty: "Hard",
    intent: "Tests loyalty, respect for leadership, professional communication of disagreement, and commitment to execution.",
    sampleAnswer:
      "I believe it is my professional duty to voice concerns respectfully and constructively during the decision-making phase, supported by clear data, risk assessments, and alternative proposals. However, once leadership evaluates all inputs and makes a final determination, I fully embrace the 'Disagree and Commit' philosophy. I execute the chosen direction with 100% effort and positive energy, actively working to make it succeed rather than holding back or saying 'I told you so' if difficulties arise.",
    tips: [
      "Acknowledge the responsibility to voice reasoned feedback during the planning stage.",
      "Express total commitment to supporting the final decision once made.",
      "Never undermine leadership or breed cynicism within the team.",
    ],
  },
  {
    id: "hr-team-008",
    category: "Teamwork, Conflict & Leadership",
    question: "Describe the best team dynamic you have ever been part of. What made it work so well?",
    difficulty: "Easy",
    intent: "Discovers what workplace culture brings out your best and whether you know how to nurture it.",
    sampleAnswer:
      "The best team dynamic I experienced was characterized by high psychological safety, rigorous standards, and genuine camaraderie. No one was afraid to ask a 'stupid' question or admit a mistake, because the team focused on blameless learning rather than assigning fault. We celebrated small wins, reviewed each other's code with thoughtful care, and regularly shared knowledge in weekly demos. That culture made coming to work exciting and enabled us to deliver our most complex features ahead of schedule.",
    tips: [
      "Highlight psychological safety, shared standards, and mutual celebration of achievements.",
      "Show how that dynamic translated directly into high engineering productivity.",
      "Indicate your eagerness to help foster that same dynamic in their organization.",
    ],
  },
  {
    id: "hr-team-009",
    category: "Teamwork, Conflict & Leadership",
    question: "How do you ensure quiet or introverted team members have their voices heard during discussions?",
    difficulty: "Medium",
    intent: "Evaluates inclusive leadership, emotional intelligence, and respect for diverse cognitive styles.",
    sampleAnswer:
      "I recognize that the loudest person in the room is rarely the only one with valuable insights. In meetings, I make a deliberate effort to create space for quieter colleagues by pausing fast-paced debates and gently asking: 'Alex, I know you recently worked on this component-what are your thoughts on this approach?' Additionally, I advocate for asynchronous decision-making channels, such as shared design docs or Slack RFCs, allowing thoughtful introverts to formulate and contribute their ideas in writing without being talked over in live meetings.",
    tips: [
      "Advocate for multiple communication channels (async docs, 1-on-1s, quiet pauses).",
      "Demonstrate respectful facilitation without putting people uncomfortably on the spot.",
      "Emphasize that diverse input leads to more resilient technical architecture.",
    ],
  },
  {
    id: "hr-team-010",
    category: "Teamwork, Conflict & Leadership",
    question: "Tell me about a cross-functional collaboration where departments had conflicting goals.",
    difficulty: "Hard",
    intent: "Tests cross-department diplomacy, high-level business acumen, and collaborative alignment.",
    sampleAnswer:
      "Our engineering team needed to implement strict multi-factor authentication (MFA) to meet security compliance, but our growth marketing team strongly objected, fearing that the added login friction would harm sign-up conversion rates. I facilitated a collaborative working session where we mapped out the user funnel together. Instead of enforcing mandatory MFA on the initial landing registration screen, we proposed progressive security: users could sign up instantly with one click, but MFA was only triggered when accessing sensitive financial settings or requesting data exports. Both teams celebrated: conversion remained high, and security compliance was 100% satisfied.",
    tips: [
      "Show understanding of both engineering concerns (security) and business concerns (conversion).",
      "Detail how you brought both parties together to craft a creative win-win solution.",
      "Focus on empathy and shared organizational objectives.",
    ],
  },

  // ── 6. Work Ethic, Adaptability & Pressure ─────────────────────────────────
  {
    id: "hr-work-001",
    category: "Work Ethic, Adaptability & Pressure",
    question: "How do you prioritize your daily workload when faced with multiple urgent incoming requests?",
    difficulty: "Easy",
    intent: "Evaluates time management frameworks, triage capability, and resistance to chaotic distraction.",
    sampleAnswer:
      "I rely on the Eisenhower Matrix combined with clear stakeholder communication. I immediately triage incoming requests into: critical production blockers (do immediately), high-value sprint commitments (schedule dedicated focus blocks), and minor tasks or requests that can be delegated or batched. If two stakeholders submit competing requests that cannot both fit into the workday, I communicate the trade-offs transparently and ask for alignment on business priority rather than silently working late and delivering rushed, untested work.",
    tips: [
      "Mention a recognized prioritization system (Eisenhower Matrix, impact vs. effort).",
      "Highlight clear communication with stakeholders about realistic delivery windows.",
      "Emphasize protecting dedicated focus time for deep architectural work.",
    ],
  },
  {
    id: "hr-work-002",
    category: "Work Ethic, Adaptability & Pressure",
    question: "How do you manage stress and maintain focus during high-pressure or crisis situations?",
    difficulty: "Medium",
    intent: "Assesses emotional resilience, level-headedness during production emergencies, and self-care.",
    sampleAnswer:
      "When a crisis or high-pressure deadline hits, I stay calm by focusing strictly on what I can control and breaking the problem into immediate tactical steps. Panicking or catastrophizing never fixes a bug. I take a deep breath, review error logs methodically, isolate root causes, and communicate transparent status updates to the incident commander. Outside of work, I maintain stress resilience through regular physical exercise, quality sleep, and mindfulness, which ensures I show up with mental clarity when emergencies arise.",
    tips: [
      "Describe a systematic, methodical approach to troubleshooting during incidents.",
      "Mention transparent communication so stakeholders don't panic.",
      "Briefly mention healthy lifestyle habits that reinforce mental stamina.",
    ],
  },
  {
    id: "hr-work-003",
    category: "Work Ethic, Adaptability & Pressure",
    question: "Tell me about a time your project goals or company priorities changed overnight.",
    difficulty: "Medium",
    intent: "Checks agile mindset, adaptability, lack of resentment, and speed of realignment.",
    sampleAnswer:
      "After spending three weeks building an internal analytics visualization dashboard, our executive team secured a major enterprise partnership that required all engineering resources to pivot immediately to building a custom SAML Single Sign-On (SSO) integration. Rather than feeling discouraged that my analytics code was shelved, I recognized the immense business value of the new enterprise deal. I documented my analytics branch cleanly so it could be resumed later, attended the SSO technical kickoff with enthusiasm, and ramped up on SAML protocols to help ship the integration on time.",
    tips: [
      "Emphasize understanding business context: company priorities must pivot to capture market opportunities.",
      "Show professional hygiene: clean commits and documentation so past work isn't lost.",
      "Demonstrate zero resentment and immediate positive energy for the new mission.",
    ],
  },
  {
    id: "hr-work-004",
    category: "Work Ethic, Adaptability & Pressure",
    question: "How do you maintain quality, accuracy, and detail orientation when working under tight timelines?",
    difficulty: "Medium",
    intent: "Tests engineering discipline, avoiding sloppy shortcuts, and maintaining standards under duress.",
    sampleAnswer:
      "I maintain quality under pressure by relying on automated guardrails rather than human willpower. I write unit and integration tests as I code, which guarantees that fast refactoring won't silently break core business logic. I also follow a personal pre-PR checklist: verifying error boundaries, checking responsive layouts, and inspecting network payloads. By scoping down non-essential feature complexity rather than cutting corners on testing, I deliver high-quality, bug-free software even on accelerated timelines.",
    tips: [
      "Emphasize automated tests and CI linting as non-negotiable safety nets.",
      "Advocate for cutting scope rather than cutting quality or testing.",
      "Show that sloppy shortcuts inevitably cost more time in subsequent firefighting.",
    ],
  },
  {
    id: "hr-work-005",
    category: "Work Ethic, Adaptability & Pressure",
    question: "Describe how you stay motivated and disciplined when working on repetitive or tedious tasks.",
    difficulty: "Easy",
    intent: "Checks persistence, professional maturity, and dedication to essential maintenance work.",
    sampleAnswer:
      "I remind myself of the downstream impact of the work: even the most repetitive data migrations or test backfills directly protect our customers' experience and system stability. I gamify the process by setting small timeboxed milestones-such as migrating ten endpoints before a quick stretch break. Furthermore, I constantly ask myself: 'How can I automate this so no one has to do it manually again?' Connecting tedious work to reliability and automation keeps me disciplined and energized.",
    tips: [
      "Connect routine tasks to the broader mission of user trust and system health.",
      "Mention timeboxing techniques that maintain momentum.",
      "Show an instinct to automate repetitive workflows wherever possible.",
    ],
  },
  {
    id: "hr-work-006",
    category: "Work Ethic, Adaptability & Pressure",
    question: "What is your approach to work-life balance and preventing burnout in demanding environments?",
    difficulty: "Easy",
    intent: "Evaluates sustainability, self-management, and understanding that marathon careers require pacing.",
    sampleAnswer:
      "I believe peak professional performance is like athletic training-it requires intense, focused sprints balanced by disciplined recovery. When I am at work, I give 100% focus by eliminating distractions, running efficient meetings, and shipping quality code. When the workday ends, I establish clear boundaries: disconnecting from notifications, exercising, spending time with family, and pursuing creative hobbies. This healthy balance ensures that I return each morning energized, creative, and ready to solve complex problems with full cognitive sharpness.",
    tips: [
      "Frame work-life balance as a strategy for sustained peak performance, not an excuse to do less.",
      "Highlight deep focus during work hours: high productivity reduces the need for constant overtime.",
      "Demonstrate self-awareness and proactive boundary setting.",
    ],
  },
  {
    id: "hr-work-007",
    category: "Work Ethic, Adaptability & Pressure",
    question: "Tell me about a time you worked under minimal supervision and had to manage your own deliverables.",
    difficulty: "Easy",
    intent: "Checks autonomy, trustworthy self-governance, and proactive asynchronous communication.",
    sampleAnswer:
      "During a month when my engineering manager was on parental leave, I was entrusted with delivering our automated PDF export service independently. I created my own milestone roadmap, broken down into weekly deliverables with clear acceptance criteria. Every morning, I posted an asynchronous status update in our team channel outlining what I completed, what was in progress, and confirming zero blockers. I delivered the completed feature on schedule with 95% test coverage, and my manager returned to a fully functioning service with zero escalations.",
    tips: [
      "Highlight structured self-planning: breaking big goals into measurable weekly milestones.",
      "Emphasize proactive asynchronous updates so managers never have to micromanage you.",
      "Demonstrate high reliability and thorough test verification.",
    ],
  },
  {
    id: "hr-work-008",
    category: "Work Ethic, Adaptability & Pressure",
    question: "How do you handle sudden roadblocks when a critical dependent team misses their milestone?",
    difficulty: "Hard",
    intent: "Tests resourcefulness, lack of victim mentality, and proactive unblocking.",
    sampleAnswer:
      "When a dependent team missed their deadline to deliver an upstream payment API endpoint, our frontend team was at risk of standing idle. Instead of pointing fingers or stalling our sprint, I created a mock API service using local fixtures and MSW that perfectly mirrored the agreed OpenAPI specification. This allowed our frontend engineers to build, style, and test the entire UI flow against mock data without losing a single day. When the upstream team finally delivered their endpoint, swapping the mock URL for the live endpoint took less than thirty minutes.",
    tips: [
      "Focus on proactive mitigation: mock servers, interface contracts, and synthetic data.",
      "Refuse to adopt a victim mentality or blame dependent teams.",
      "Show how your solution kept the entire team moving forward efficiently.",
    ],
  },
  {
    id: "hr-work-009",
    category: "Work Ethic, Adaptability & Pressure",
    question: "Describe a situation where you had to push through severe fatigue or obstacles to cross the finish line.",
    difficulty: "Hard",
    intent: "Assesses grit, dedication during crunch times, and awareness of post-push recovery.",
    sampleAnswer:
      "During our cloud data center migration, unexpected latency anomalies in our database replication script delayed our maintenance window into the early hours of Sunday morning. Despite fatigue, our small infrastructure team stayed united on our bridge. I took ownership of verifying data checksums and ensuring consistency across all user tables, taking short walks to maintain alertness and double-checking every SQL command with a peer before execution. We completed the migration with zero data loss, verified all services, and our manager granted the team compensatory rest on Monday to recover fully.",
    tips: [
      "Demonstrate genuine grit while emphasizing safety (peer-checking commands when fatigued).",
      "Highlight team camaraderie and mutual encouragement during tough situations.",
      "Acknowledge the necessity of proper rest once the critical objective is achieved.",
    ],
  },
  {
    id: "hr-work-010",
    category: "Work Ethic, Adaptability & Pressure",
    question: "How do you determine when a deliverable is 'good enough' to ship versus continuing to refine it?",
    difficulty: "Medium",
    intent: "Evaluates understanding of 'Done is better than perfect', lean iteration, and avoiding gold-plating.",
    sampleAnswer:
      "I apply the principle of lean iteration: software is ready to ship when it solves the user's core problem reliably, securely, and with clean, maintainable architecture. Continuing to polish minor UI micro-details or theoretical edge cases in isolation often delays valuable user feedback. I ensure that code is well-tested, telemetry is in place to detect unexpected errors, and user feedback loops are active. Once those quality bars are satisfied, I ship the feature and let real customer usage data guide subsequent refinements.",
    tips: [
      "Emphasize customer feedback: shipping fast provides real learning that beats speculative perfectionism.",
      "State clear non-negotiables: security, data integrity, and core usability must never be compromised.",
      "Show appreciation for continuous, iterative improvements.",
    ],
  },

  // ── 7. Casual, Closing & Practical HR Questions ──────────────────────────
  {
    id: "hr-cas-001",
    category: "Casual, Closing & Practical HR Questions",
    question: "What are your salary expectations for this role?",
    difficulty: "Medium",
    intent: "Checks market compensation awareness, budget alignment, and professional negotiation tact.",
    sampleAnswer:
      "Based on my research into the market rates for this role, the responsibilities outlined in the job description, and the experience I bring in full-stack architecture and reliable systems delivery, I am targeting a compensation range between competitive industry standards for this tier. However, for me, the complete package is what matters most-including equity, health benefits, technical mentorship, and growth opportunities. I am confident that if we both decide I am the right fit for the team, we will reach a mutually agreeable offer.",
    tips: [
      "Provide a researched, reasonable market range rather than an inflexible single number.",
      "Express flexibility and interest in the holistic total compensation package.",
      "Reaffirm that mutual fit and career growth are your guiding priorities.",
    ],
  },
  {
    id: "hr-cas-002",
    category: "Casual, Closing & Practical HR Questions",
    question: "When would you be available to start if an offer is extended?",
    difficulty: "Easy",
    intent: "Clarifies availability timeline and confirms professional respect for current notice periods.",
    sampleAnswer:
      "I have a standard two-week notice period with my current employer, and it is important to me that I complete my deliverables and conduct a thorough knowledge transfer to set my teammates up for success. After that two-week transition, I am ready and excited to dive in 100% with your team.",
    tips: [
      "Be upfront about your true timeline (notice periods, existing travel plans).",
      "Showing respect for your current employer's knowledge transfer reflects high professional integrity.",
      "Reiterate your enthusiasm to begin.",
    ],
  },
  {
    id: "hr-cas-003",
    category: "Casual, Closing & Practical HR Questions",
    question: "Are you open to relocation or hybrid / remote work arrangements?",
    difficulty: "Easy",
    intent: "Confirms logistical feasibility and alignment with the company's workplace policy.",
    sampleAnswer:
      "Yes, I am fully comfortable with the work model outlined for this role. I have extensive experience operating in hybrid and remote teams where disciplined asynchronous communication, clear documentation, and mutual accountability are paramount. If on-site collaboration is required, I am reliable, punctual, and value the face-to-face brainstorming that in-person sessions provide.",
    tips: [
      "State your honest availability regarding office locations or remote setups.",
      "Highlight your proven success in remote/hybrid communication hygiene.",
      "Show adaptability to team needs.",
    ],
  },
  {
    id: "hr-cas-004",
    category: "Casual, Closing & Practical HR Questions",
    question: "What do you enjoy doing outside of work or studies to recharge?",
    difficulty: "Easy",
    intent: "Gauges personality, well-roundedness, and cultural warmth as a future colleague.",
    sampleAnswer:
      "Outside of software development, I enjoy endurance running and hiking. Training for long-distance runs gives me dedicated time away from screens and teaches me patience, pacing, and mental endurance. I also enjoy specialty coffee brewing and cooking for friends on weekends. Having dedicated creative and physical hobbies outside of technology keeps me grounded and refreshed.",
    tips: [
      "Share genuine personal hobbies that reflect character, focus, creativity, or teamwork.",
      "Keep it positive, engaging, and professional.",
      "Avoid discussing controversial or polarizing topics.",
    ],
  },
  {
    id: "hr-cas-005",
    category: "Casual, Closing & Practical HR Questions",
    question: "Do you have any other offers or are you in active interview loops elsewhere?",
    difficulty: "Medium",
    intent: "Assesses timeline urgency, market desirability, and hiring process scheduling.",
    sampleAnswer:
      "I am currently in active interview processes with a couple of other reputable engineering teams at similar stages of evaluation. However, based on the engineering culture, technical problems, and product mission I've observed here, this opportunity is my top choice. If we decide there is mutual alignment, I would be thrilled to join your team.",
    tips: [
      "Be honest without disclosing confidential company names or offer details.",
      "State that this opportunity is a top priority to encourage timely process velocity.",
      "Remain humble and appreciative throughout.",
    ],
  },
  {
    id: "hr-cas-006",
    category: "Casual, Closing & Practical HR Questions",
    question: "What questions do you have for us about the team, culture, or challenges ahead?",
    difficulty: "Easy",
    intent: "Tests intellectual engagement, strategic curiosity, and whether you think critically about joining.",
    sampleAnswer:
      "I would love to ask two questions. First: what is the single biggest architectural or operational bottleneck currently facing this engineering team that the person in this role can help solve in the first 90 days? And second: how does your leadership team approach technical debt vs. new feature velocity when planning roadmap sprints?",
    tips: [
      "Always ask 2-3 thoughtful questions; never say 'No, I have no questions.'",
      "Inquire about immediate challenges, team dynamics, or product strategy.",
      "Avoid asking basic questions that are already answered on the first page of their website.",
    ],
  },
  {
    id: "hr-cas-007",
    category: "Casual, Closing & Practical HR Questions",
    question: "What kind of management style brings out the best in your performance?",
    difficulty: "Easy",
    intent: "Ensures managerial compatibility and mutual communication expectations.",
    sampleAnswer:
      "I work best under a manager who provides clear strategic context on 'why' a goal matters, sets high standards of excellence, and then trusts me with the autonomy to design and deliver the technical solution. I appreciate regular, honest 1-on-1s where we discuss both project health and long-term professional growth, and where feedback flows transparently in both directions.",
    tips: [
      "Highlight autonomy, clear context, and mutual accountability.",
      "Express appreciation for candid, two-way feedback loops.",
      "Avoid criticizing past managers.",
    ],
  },
  {
    id: "hr-cas-008",
    category: "Casual, Closing & Practical HR Questions",
    question: "What would your ideal first 90 days look like in this organization?",
    difficulty: "Medium",
    intent: "Checks structured onboarding awareness and realistic ramp-up expectations.",
    sampleAnswer:
      "In the first 30 days, my priority is listening and learning: understanding the product domain, mastering our deployment pipelines, and pairing with teammates to ship my first PRs. By 60 days, I want to take full ownership of feature tickets, actively contribute to architecture discussions, and unblock peers in code reviews. By 90 days, I want to operate with complete autonomy, deliver a meaningful user-facing feature, and contribute to improving our team's documentation or test tooling.",
    tips: [
      "Structure into 30, 60, and 90 day milestones.",
      "Balance personal ramp-up with team enablement.",
      "Show eagerness to contribute quickly while respecting existing team norms.",
    ],
  },
  {
    id: "hr-cas-009",
    category: "Casual, Closing & Practical HR Questions",
    question: "Is there anything we haven't discussed today that is important for us to consider?",
    difficulty: "Easy",
    intent: "Provides a closing opportunity to reiterate your strongest differentiator or clear up any perceived doubts.",
    sampleAnswer:
      "We've covered a wonderful range of topics today. I just want to reiterate that beyond the technical requirements on paper, what you get with me is an engineer who genuinely cares about user impact, brings steady emotional composure to high-pressure deadlines, and elevates the collaboration of the whole team. I am excited by everything we discussed today and would love the opportunity to contribute here.",
    tips: [
      "Use this as your final closing elevator pitch.",
      "Reiterate enthusiasm and key value propositions.",
      "Keep it under 60 seconds with genuine warmth.",
    ],
  },
  {
    id: "hr-cas-010",
    category: "Casual, Closing & Practical HR Questions",
    question: "If we speak to your former references, what is the single biggest strength they will highlight?",
    difficulty: "Easy",
    intent: "Checks self-awareness, reputation consistency, and professional pride.",
    sampleAnswer:
      "They will tell you that I am extraordinarily dependable. Whether it's an ambiguous production bug on a Friday afternoon, a complex multi-service migration, or simply being there to unblock a junior teammate, they will confirm that once I commit to an outcome, I see it through to completion with meticulous quality and zero drama.",
    tips: [
      "Choose a foundational workplace virtue: dependability, calm problem-solving, or relentless follow-through.",
      "Make sure it matches what your real references would actually say about you.",
      "Deliver with quiet, authentic confidence.",
    ],
  },
];

/**
 * Filter questions by category, difficulty, or full-text query.
 */
export function queryInterviewQuestions(options: {
  category?: string | null;
  difficulty?: string | null;
  search?: string | null;
  page?: number;
  pageSize?: number;
}) {
  const { category, difficulty, search, page = 1, pageSize = 20 } = options;

  let results = [...COMMON_INTERVIEW_QUESTIONS];

  if (category && category !== "All") {
    results = results.filter((q) => q.category === category);
  }

  if (difficulty && difficulty !== "All") {
    results = results.filter(
      (q) => q.difficulty.toLowerCase() === difficulty.toLowerCase()
    );
  }

  if (search && search.trim()) {
    const q = search.trim().toLowerCase();
    results = results.filter(
      (item) =>
        item.question.toLowerCase().includes(q) ||
        item.intent.toLowerCase().includes(q) ||
        item.sampleAnswer.toLowerCase().includes(q) ||
        item.tips.some((tip) => tip.toLowerCase().includes(q))
    );
  }

  const total = results.length;
  const start = (page - 1) * pageSize;
  const items = results.slice(start, start + pageSize);

  return {
    items,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}
