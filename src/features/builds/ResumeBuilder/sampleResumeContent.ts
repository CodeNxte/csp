"use client";
/**
 * Shared sample resume (Rahul Kumar, MERN fresher) - the same content the
 * original 30-template file shipped with, converted once to the canonical
 * content model. Used ONLY for template thumbnails/previews so every card
 * shows its actual implementation rendering real data.
 */
import type { ResumeContent } from '@/features/builds/ResumeBuilder/contentModel';

export const SAMPLE_RESUME_CONTENT: ResumeContent = {
  schemaVersion: 1,
  personal: {
    fullName: 'Rahul Kumar',
    jobTitle: 'Computer Science Graduate | Full Stack Developer | MERN Stack',
    email: 'rahul.kumar@email.com',
    phone: '+91 98765 43210',
    location: 'Chennai, Tamil Nadu, India',
    linkedin: 'https://linkedin.com/in/rahulkumar',
    github: 'https://github.com/rahulkumar',
    website: '',
  },
  summary:
    'Motivated B.E. Computer Science graduate with hands-on experience building full-stack web applications using the MERN stack. Strong foundation in data structures, REST API design, and databases. Seeking an entry-level Software Developer role to build scalable, user-focused products.',
  experience: [
    {
      id: 'sample_exp1',
      title: 'Web Development Intern',
      company: 'XYZ Technologies',
      location: 'Chennai, India',
      startDate: '2025-06',
      endDate: '2025-07',
      current: false,
      bullets: [
        'Built reusable React components with Tailwind CSS, improving UI consistency across 6 modules.',
        'Collaborated with a team of 5 developers using Git and Agile practices.',
        'Resolved 20+ bugs and improved page performance by 25%.',
      ],
    },
  ],
  education: [
    {
      id: 'sample_edu1',
      degree: 'B.E. in Computer Science and Engineering',
      field: '',
      school: 'ABC Institute of Technology, Anna University',
      location: 'Chennai, India',
      gradYear: '2026',
      gpa: '8.2 / 10',
    },
  ],
  skills: [
    {
      group: 'Skills',
      items: ['JavaScript', 'TypeScript', 'React.js', 'Node.js', 'Express.js', 'MongoDB', 'MySQL', 'REST APIs', 'Python', 'Git and GitHub', 'Docker', 'Tailwind CSS'],
    },
  ],
  projects: [
    {
      id: 'sample_p1',
      name: 'Task Management Web App',
      tech: 'React, Node.js, Express, MongoDB, Socket.io',
      link: '',
      bullets: [
        'Built authentication, role-based access, and real-time updates for 100+ test users.',
        'Designed 15+ REST API endpoints secured with JWT and input validation.',
        'Deployed the application on Vercel and Render.',
      ],
    },
    {
      id: 'sample_p2',
      name: 'E-Commerce Website',
      tech: 'React, Node.js, MongoDB, Razorpay',
      link: '',
      bullets: [
        'Integrated Razorpay payments with product search, cart, and order tracking.',
        'Reduced page load time by 30% using lazy loading and image optimization.',
        'Created an admin dashboard to manage products, orders, and customers.',
      ],
    },
  ],
  certifications: [
    { id: 'sample_c1', name: 'Full Stack Web Development', issuer: 'Coursera', year: '2025' },
    { id: 'sample_c2', name: 'JavaScript Algorithms and Data Structures', issuer: 'freeCodeCamp', year: '2024' },
  ],
  achievements: [
    { id: 'sample_a1', title: 'Hackathon Finalist', description: 'Built a working prototype in 24 hours at College Hackathon 2025.' },
    { id: 'sample_a2', title: '300+ Problems Solved', description: 'Solved 300+ coding problems on LeetCode and HackerRank.' },
  ],
  strengths: [
    { id: 'sample_s1', title: 'Quick Learner', description: 'Shipped 3 full-stack projects through self-driven learning.' },
    { id: 'sample_s2', title: 'Problem Solving', description: 'Strong in data structures and algorithms.' },
    { id: 'sample_s3', title: 'Team Collaboration', description: 'Worked in an Agile team of 5 developers.' },
  ],
  awards: [{ id: 'sample_aw1', title: 'Best Project Award', description: 'Final-year project, ABC Institute of Technology, 2026.' }],
  languages: [
    { id: 'sample_l1', name: 'English', level: 'Professional' },
    { id: 'sample_l2', name: 'Tamil', level: 'Native' },
    { id: 'sample_l3', name: 'Hindi', level: 'Beginner' },
  ],
  interests: ['Open-source contribution', 'Competitive programming', 'Tech blogging'],
  sectionOrder: ['summary', 'skills', 'experience', 'projects', 'education', 'certifications', 'achievements', 'strengths', 'awards', 'languages', 'interests'],
  hiddenSections: [],
};
