"use client";
/**
 * Speaking Mock scenario library - 30 scenario-based voice exercises
 * across 6 real-world categories. Static data (no backend dependency);
 * attempts + AI analysis persist via /api/speaking-mock.
 */

/** The six real-world categories a speaking scenario can belong to. */
export type SpeakingCategory =
  | 'Daily Communication'
  | 'Workplace'
  | 'Job & Career'
  | 'Customer Communication'
  | 'Social Situations'
  | 'Professional Situations';

/** Difficulty bands. */
export type SpeakingDifficulty = 'Easy' | 'Medium' | 'Hard';

/** Overall bands produced by {@link scoreLabel}. */
export type SpeakingScoreLabel = 'Excellent' | 'Good' | 'Developing' | 'Needs Improvement';

/** A single scenario-based voice exercise. */
export interface SpeakingScenario {
  id: string;
  title: string;
  category: SpeakingCategory;
  difficulty: SpeakingDifficulty;
  estimatedDuration: string;
  situation: string;
  objective: string;
  /** Ordered talking points the speaker should cover. */
  instructions: string[];
  conversationGoal: string;
  timeLimit: number;
}

export const SPEAKING_CATEGORIES: SpeakingCategory[] = [
  'Daily Communication',
  'Workplace',
  'Job & Career',
  'Customer Communication',
  'Social Situations',
  'Professional Situations',
];

export const SPEAKING_DIFFICULTIES: SpeakingDifficulty[] = ['Easy', 'Medium', 'Hard'];

export const SPEAKING_MIN_TIME = 120; // 2 minutes minimum required
export const SPEAKING_MAX_TIME = 300; // 5 minutes maximum (auto-submits)
export const SPEAKING_TIME_LIMIT = SPEAKING_MAX_TIME; // 5 minutes max per session
export const MIN_TRANSCRIPT_WORDS = 8;

const S = (
  id: string,
  title: string,
  category: SpeakingCategory,
  difficulty: SpeakingDifficulty,
  situation: string,
  objective: string,
  instructions: string[],
  conversationGoal: string,
): SpeakingScenario => ({
  id,
  title,
  category,
  difficulty,
  estimatedDuration: difficulty === 'Easy' ? '2–5 minutes' : difficulty === 'Medium' ? '3–5 minutes' : '4–5 minutes',
  situation,
  objective,
  instructions,
  conversationGoal,
  timeLimit: SPEAKING_MAX_TIME,
});

export const SPEAKING_SCENARIOS: SpeakingScenario[] = [
  // ── Daily Communication ──
  S('speaking-001', 'Introduce Yourself to Someone New', 'Daily Communication', 'Easy',
    'You are at a community event and strike up a conversation with a person standing next to you.',
    'Introduce yourself naturally and start a friendly conversation.',
    ['Your name and what you do', 'Where you are from', 'Your hobbies or interests', 'A question to keep the conversation going'],
    'Have a warm, natural first conversation.'),
  S('speaking-002', 'Ask for Information at a Help Desk', 'Daily Communication', 'Easy',
    'You are at a railway station and need to find the right platform and ticket counter for your train.',
    'Ask clear questions and get the information you need.',
    ['Greet politely and state what you need', 'Ask about the platform and timing', 'Ask about the ticket price or counter', 'Confirm what you understood and thank them'],
    'Get accurate information through polite questions.'),
  S('speaking-003', 'Make a Polite Request to a Neighbour', 'Daily Communication', 'Easy',
    'You need your neighbour to lower the volume of late-night music because you have an early morning.',
    'Make the request firmly but politely without creating conflict.',
    ['Greet and explain the situation briefly', 'State your request clearly', 'Suggest an alternative or compromise', 'Thank them warmly'],
    'Resolve a small everyday issue with polite language.'),
  S('speaking-004', 'Give Directions to a Visitor', 'Daily Communication', 'Medium',
    'A visitor in your city stops you on the street and asks how to reach the nearest metro station and a good place for lunch nearby.',
    'Give clear, step-by-step directions and a helpful recommendation.',
    ['Orient them with a nearby landmark', 'Explain the route in simple steps', 'Mention distance or time', 'Recommend a lunch spot and why'],
    'Guide someone confidently with sequenced instructions.'),
  S('speaking-005', 'Talk About Your Weekend Plans', 'Daily Communication', 'Easy',
    'A colleague asks what you are doing this weekend over a coffee break.',
    'Talk naturally about your plans with reasons and details.',
    ['What you plan to do', 'Who you will spend time with', 'Why you are looking forward to it', 'Ask about their weekend too'],
    'Hold a relaxed, balanced two-way chat.'),

  // ── Workplace ──
  S('speaking-006', 'Introduce Yourself to a New Colleague', 'Workplace', 'Easy',
    'You have joined a new company and are meeting one of your teammates for the first time.',
    'Introduce yourself naturally and start a friendly professional conversation.',
    ['Your name and role', 'Your background or previous experience', 'What you will be working on', 'A question for your colleague'],
    'Have a natural professional introduction.'),
  S('speaking-007', 'Give a Project Status Update in a Team Meeting', 'Workplace', 'Medium',
    'It is the weekly team stand-up and it is your turn to update everyone on your project.',
    'Deliver a concise, structured status update.',
    ['What you completed since last week', 'What you are working on now', 'Any blockers or risks', 'What you need from the team'],
    'Update the team clearly in under a few minutes.'),
  S('speaking-008', 'Ask Your Manager for Clarification', 'Workplace', 'Medium',
    'Your manager assigned a task, but the deadline and one requirement are unclear. You knock on their door to clarify.',
    'Get the missing information without sounding careless.',
    ['Reference the task briefly', 'State exactly what is unclear', 'Propose your understanding and confirm', 'Agree on next steps and thank them'],
    'Clarify ambiguity while sounding proactive.'),
  S('speaking-009', 'Explain a Project Delay to Stakeholders', 'Workplace', 'Hard',
    'Your project will miss its deadline by a week. You must explain this to stakeholders on a call.',
    'Own the delay, explain the cause, and present a recovery plan.',
    ['State the delay honestly and early', 'Explain the root cause briefly', 'Present the revised timeline', 'Describe what prevents a repeat'],
    'Deliver bad news with accountability and a plan.'),
  S('speaking-010', 'Request Leave from Your Manager', 'Workplace', 'Easy',
    'You need three days of leave next month for a family function and must discuss cover for your work.',
    'Make a clear request that shows you planned ahead.',
    ['State the dates and reason briefly', 'Explain how your work will be covered', 'Offer to finish urgent items early', 'Ask for approval politely'],
    'Request time off professionally with cover arranged.'),

  // ── Job & Career ──
  S('speaking-011', 'Answer "Tell Me About Yourself" in an HR Round', 'Job & Career', 'Medium',
    'You are in an HR interview and the interviewer opens with the classic "Tell me about yourself."',
    'Deliver a crisp present-past-future summary in about two minutes.',
    ['Your current role and key strength', 'Relevant past experience with one achievement', 'Why this role and company interest you', 'Close with enthusiasm for the opportunity'],
    'Make a memorable first impression quickly.'),
  S('speaking-012', 'Explain Your Resume Project in a Mock Interview', 'Job & Career', 'Medium',
    'The interviewer points at a project on your resume and asks you to walk them through it.',
    'Explain your contribution, decisions, and impact with specifics.',
    ['What the project does and its context', 'Your specific role and responsibilities', 'A technical challenge and how you solved it', 'The measurable outcome'],
    'Prove depth on your own resume claims.'),
  S('speaking-013', 'Answer "Why Should We Hire You?"', 'Job & Career', 'Hard',
    'At the end of a competitive interview, the panel asks why they should choose you over other candidates.',
    'Connect your strengths directly to their needs with evidence.',
    ['Two or three strengths relevant to the role', 'A concrete achievement proving each', 'What unique perspective you bring', 'Confident, specific closing line'],
    'Sell your fit with evidence, not adjectives.'),
  S('speaking-014', 'Discuss Your Career Goals for the Next Five Years', 'Job & Career', 'Easy',
    'An interviewer asks where you see yourself in the next five years.',
    'Show ambition that aligns with the role and company growth.',
    ['The skills you want to master', 'The responsibilities you aim for', 'How this role is the right step', 'Long-term direction with flexibility'],
    'Sound driven yet realistic and committed.'),
  S('speaking-015', 'Talk About a Strength and a Weakness Honestly', 'Job & Career', 'Medium',
    'The interviewer asks for one strength and one genuine weakness.',
    'Be honest and self-aware while staying employable.',
    ['A strength with a real example', 'A genuine weakness (not a disguised strength)', 'What you are doing to improve it', 'Progress you have already made'],
    'Show self-awareness with an improvement story.'),

  // ── Customer Communication ──
  S('speaking-016', 'Handle a Customer Enquiry About Your Product', 'Customer Communication', 'Easy',
    'A potential customer calls to ask what your product does and whether it suits a small business.',
    'Explain the product simply and check their needs.',
    ['Greet warmly and understand their situation', 'Explain key features in plain language', 'Connect one feature to their need', 'Suggest a clear next step'],
    'Turn curiosity into a confident next step.'),
  S('speaking-017', 'Handle an Angry Customer Complaint', 'Customer Communication', 'Hard',
    'A customer is upset because their order arrived damaged and late. They are raising their voice.',
    'Calm the situation, take ownership, and fix it.',
    ['Acknowledge feelings without arguing', 'Apologize sincerely for the specific failure', 'Offer a concrete solution or replacement', 'Confirm they are satisfied before closing'],
    'De-escalate with empathy and ownership.'),
  S('speaking-018', 'Apologize for a Service Mistake', 'Customer Communication', 'Medium',
    'Your team sent a client the wrong invoice, and the client has just flagged it on a call.',
    'Apologize professionally and restore trust fast.',
    ['Acknowledge the exact mistake', 'Apologize without excuses', 'Explain the correction and timeline', 'Offer a goodwill gesture or check'],
    'Recover trust with a clean, quick apology.'),
  S('speaking-019', 'Suggest a Solution to a Hesitant Buyer', 'Customer Communication', 'Medium',
    'A buyer likes your service but hesitates over the onboarding effort involved.',
    'Address the concern and make the solution feel easy.',
    ['Repeat back their concern to show listening', 'Explain how onboarding works step by step', 'Share support or success examples', 'Propose a low-risk way to start'],
    'Remove friction with reassurance and proof.'),
  S('speaking-020', 'Explain Your Pricing to a Cost-Conscious Client', 'Customer Communication', 'Hard',
    'A client says a competitor is cheaper and asks you to justify your pricing on a call.',
    'Defend value without discounting immediately or criticizing competitors.',
    ['Thank them for being direct', 'Break down what the price includes', 'Translate features into business value', 'Offer options instead of a flat discount'],
    'Win on value, not on price.'),

  // ── Social Situations ──
  S('speaking-021', 'Start a Conversation at a Friend\'s Party', 'Social Situations', 'Easy',
    'You arrive at a friend\'s party where you know almost nobody and want to join a small group chatting nearby.',
    'Join in naturally and keep the conversation alive.',
    ['A friendly opener or introduction', 'Something about how you know the host', 'An open question about them', 'A follow-up that shows you listened'],
    'Break the ice without awkwardness.'),
  S('speaking-022', 'Invite a Friend to a Weekend Trip', 'Social Situations', 'Easy',
    'You are planning a weekend trip and call a friend to invite them along.',
    'Make the invitation exciting and easy to accept.',
    ['Share the plan with one highlight', 'Explain why you thought of them', 'Give practical details (dates, cost)', 'Handle a maybe with a light alternative'],
    'Invite with energy and clear details.'),
  S('speaking-023', 'Discuss a Movie You Recently Watched', 'Social Situations', 'Easy',
    'Over lunch, friends ask about a movie you watched last weekend.',
    'Share your opinion with reasons and examples.',
    ['What the movie is about (no spoilers)', 'What you liked most and why', 'One thing you disliked or questioned', 'Recommend it (or not) to them'],
    'Give opinions that invite discussion.'),
  S('speaking-024', 'Talk About Your Travel Experience', 'Social Situations', 'Medium',
    'New acquaintances ask about the most memorable trip you have taken.',
    'Tell it like a short story with color and feeling.',
    ['Where you went and with whom', 'One vivid moment or surprise', 'A challenge or funny incident', 'What the trip taught you or changed'],
    'Tell a travel story people remember.'),
  S('speaking-025', 'Ask Someone About Their Interests', 'Social Situations', 'Easy',
    'You are getting to know a new friend and want the conversation to go deeper than small talk.',
    'Ask thoughtful questions and respond with genuine curiosity.',
    ['An open question about passions or hobbies', 'A follow-up digging into details', 'Share a related interest of yours', 'Suggest doing something around it together'],
    'Move from small talk to real connection.'),

  // ── Professional Situations ──
  S('speaking-026', 'Introduce Yourself at a Networking Event', 'Professional Situations', 'Medium',
    'You are at an industry networking event and join a circle of professionals exchanging introductions.',
    'Deliver a memorable 60-second professional intro.',
    ['Your name, role, and company', 'What your work focuses on', 'One achievement or interesting detail', 'An open question to the group'],
    'Be remembered after the handshake.'),
  S('speaking-027', 'Introduce Your Company to a Potential Partner', 'Professional Situations', 'Hard',
    'You have five minutes with a potential business partner who knows nothing about your company.',
    'Pitch the company clearly and spark partnership interest.',
    ['What the company does in one line', 'The problem you solve and for whom', 'Traction, clients, or proof points', 'What partnership could look like'],
    'Turn a cold intro into a warm lead.'),
  S('speaking-028', 'Negotiate a Deadline with a Client', 'Professional Situations', 'Hard',
    'A client demands delivery two weeks earlier than planned, which risks quality. You must negotiate.',
    'Protect quality while keeping the relationship strong.',
    ['Acknowledge the urgency behind the request', 'Explain the trade-off honestly', 'Propose a phased or partial delivery', 'Agree on a revised plan in writing'],
    'Say not-yet without saying no.'),
  S('speaking-029', 'Explain Your Service to a Non-Technical Client', 'Professional Situations', 'Medium',
    'A non-technical client needs to understand a technical service before signing off.',
    'Translate jargon into plain business language.',
    ['Start with the outcome, not the technology', 'Use an everyday analogy', 'Walk through the process in three steps', 'Check understanding and invite questions'],
    'Make the complex feel simple.'),
  S('speaking-030', 'Give Constructive Feedback to a Teammate', 'Professional Situations', 'Hard',
    'A teammate\'s recent work has quality issues, and as a peer you need to raise it kindly but clearly.',
    'Be direct about the issue while preserving the relationship.',
    ['Open with genuine appreciation', 'Describe the specific issue, not the person', 'Explain the impact on the team', 'Agree together on a fix and offer help'],
    'Be candid and kind at the same time.'),
];

export const getScenarioById = (id: string | null | undefined): SpeakingScenario | null =>
  SPEAKING_SCENARIOS.find((s) => s.id === id) || null;

export const formatDuration = (totalSeconds: number | string | null | undefined): string => {
  const s = Math.max(0, Math.round(Number(totalSeconds) || 0));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

export const scoreLabel = (score: number | string | null | undefined): SpeakingScoreLabel => {
  const s = Number(score) || 0;
  if (s >= 85) return 'Excellent';
  if (s >= 70) return 'Good';
  if (s >= 55) return 'Developing';
  return 'Needs Improvement';
};

export const DRAFT_KEY_PREFIX = 'speaking-mock-draft-';
