import type { IconType } from "react-icons";
import {
  FiAward,
  FiBookOpen,
  FiBriefcase,
  FiMic,
  FiPlayCircle,
  FiTarget,
  FiTool,
  FiUsers,
} from "react-icons/fi";

export interface Resource {
  name: string;
  description: string;
  url: string;
}

export interface ResourceCategory {
  id: string;
  title: string;
  description: string;
  Icon: IconType;
  items: Resource[];
}

// The page renders the
// categories in this order.
export const RESOURCE_CATEGORIES: ResourceCategory[] = [
  {
    id: "documentation",
    title: "Documentation",
    description: "The official references worth bookmarking for every subject.",
    Icon: FiBookOpen,
    items: [
      {
        name: "MDN Web Docs",
        description:
          "The primary open-source documentation for HTML, CSS and JavaScript.",
        url: "https://developer.mozilla.org/",
      },
      {
        name: "React",
        description:
          "The official documentation with interactive guides for modern React.",
        url: "https://react.dev/",
      },
      {
        name: "TypeScript Handbook",
        description: "The official documentation for TypeScript.",
        url: "https://www.typescriptlang.org/docs",
      },
      {
        name: "Express.js & Node.js",
        description:
          "The official documentation for the Express.js Node.js framework.",
        url: "https://expressjs.com/",
      },
      {
        name: "MongoDB",
        description: "The official documentation for MongoDB.",
        url: "https://www.mongodb.com/docs",
      },
      {
        name: "PostgreSQL",
        description:
          "The official documentation for PostgreSQL and working with SQL.",
        url: "https://www.postgresql.org/docs/",
      },
    ],
  },
  {
    id: "tutorials",
    title: "Tutorials",
    description: "Hand-picked walkthroughs for when a flashcard isn't enough.",
    Icon: FiPlayCircle,
    items: [
      {
        name: "W3Schools",
        description:
          "Free reference guides and short lessons for web languages, with examples you can edit and run in the browser.",
        url: "https://www.w3schools.com/",
      },
      {
        name: "Traversy Media",
        description:
          "Beginner-friendly YouTube crash courses and project builds covering web development from HTML to full-stack apps.",
        url: "https://www.youtube.com/@TraversyMedia",
      },
      {
        name: "Amigoscode",
        description:
          "YouTube tutorials focused on Java, Spring Boot, databases and backend development, explained step by step.",
        url: "https://www.youtube.com/@amigoscode/videos",
      },
    ],
  },
  {
    id: "courses",
    title: "Courses",
    description:
      "Structured, longer-form learning paths. Some courses may have a paywall.",
    Icon: FiAward,
    items: [
      {
        name: "Codeacademy",
        description:
          "A beginner-friendly, free, online platform to learn programming and tech skills through interactive lessons.",
        url: "https://www.codecademy.com/",
      },
      {
        name: "The Odin Project",
        description:
          "A free, open-source, self-paced curriculum for becoming a web developer with project-based learning.",
        url: "https://www.theodinproject.com/",
      },
      {
        name: "The Complete JavaScript Course: From Zero to Expert!",
        description:
          "A paid Udemy course that teaches modern JavaScript development with projects, challenges, and theory.",
        url: "https://www.udemy.com/course/the-complete-javascript-course/",
      },
      {
        name: "JavaScript Data Structures & Algorithms",
        description:
          "A paid Udemy course that teaches data structures and algorithms with JavaScript and Leetcode exercises.",
        url: "https://www.udemy.com/course/data-structures-algorithms-javascript/",
      },
      {
        name: "The Ultimate React Course: React, Next.js, Redux & More ",
        description:
          "A paid Udemy course the teaches React from fundamentals to advanced concepts, along with Next.js, Redux, and more.",
        url: "udemy.com/course/the-ultimate-react-course/",
      },
      {
        name: "Node.js, Express, MongoDB & More: The Complete Bootcamp",
        description:
          "A paid Udemy course that teaches Node internals, Express APIs, Mongoose aggregation, and more.",
        url: "https://www.udemy.com/course/nodejs-express-mongodb-bootcamp/",
      },
    ],
  },
  {
    id: "interview-prep",
    title: "Interview Prep",
    description: "Practice problems and guides for technical interviews.",
    Icon: FiTarget,
    items: [
      {
        name: "AlgoExpert",
        description:
          "A curated set of interview questions with in-depth video walkthroughs and a built-in coding workspace.",
        url: "https://www.algoexpert.io/",
      },
      {
        name: "Tech Interview Handbook",
        description: "Free guides covering every stage of the interview.",
        url: "https://www.techinterviewhandbook.org/",
      },
      {
        name: "NeetCode",
        description: "Curated Leetcode problem lists with video explanations.",
        url: "https://neetcode.io/",
      },
      {
        name: "LeetCode",
        description:
          "The standard bank of coding technical interview problems.",
        url: "https://leetcode.com/",
      },
      {
        name: "JavaScript Interview Hell",
        description:
          "Prepare for your next developer job with this free JavaScript interview quiz to boost your front-end development skills.",
        url: "https://www.javascript-interview-hell.com/",
      },
      {
        name: "Skilled.dev",
        description:
          "A structured interview course that teaches the patterns behind problems, not just the answers.",
        url: "https://skilled.dev/",
      },
    ],
  },
  {
    id: "mock-interviews",
    title: "Mock Interviews",
    description: "Rehearse out loud before it counts.",
    Icon: FiMic,
    items: [
      {
        name: "Pramp",
        description:
          "A peer-to-peer mock interview platform designed to help software engineers practice live interviews.",
        url: "https://www.pramp.com/",
      },
      {
        name: "Intervue",
        description:
          "Mock interviews with experienced engineers, plus detailed written feedback after each session.",
        url: "https://www.intervue.io/",
      },
      {
        name: "Mocklingo",
        description:
          "AI-run mock interviews for technical and behavioral rounds, with instant feedback on clarity and confidence.",
        url: "https://mocklingo.com/",
      },
      {
        name: "HackerRank",
        description:
          "AI-led mock interviews in a real coding environment, with a scorecard when you finish.",
        url: "https://www.hackerrank.com/mock-interviews",
      },
      {
        name: "Fiverr",
        description:
          "Hire an experienced engineer or career coach for a one-on-one mock interview at your own budget.",
        url: "https://www.fiverr.com/",
      },
      {
        name: "OneCompiler",
        description:
          "A free online editor for 60+ languages, handy for timed practice or running a mock with a friend.",
        url: "https://onecompiler.com/",
      },
    ],
  },
  {
    id: "community-boards",
    title: "Communities",
    description:
      "Safe spaces to connect with other engineers, find mentorship, or get support during your job hunt.",
    Icon: FiUsers,
    items: [
      {
        name: "Latinas in Tech",
        description:
          "A nonprofit network of Latina women in tech, with chapters, events and a members-only job board.",
        url: "https://latinasintech.org/",
      },
      {
        name: "Techqueria",
        description:
          "A nonprofit serving Latinx professionals in tech through a large Slack community, chapters and mentorship.",
        url: "https://techqueria.org/",
      },
      {
        name: "Baddies in Tech",
        description:
          "A career community for Black and brown women in tech, with a Discord, a resource database and meetups.",
        url: "https://www.baddiesintech.com/",
      },
      {
        name: "Latina Geeks",
        description:
          "Hands-on workshops and a supportive community helping Latinas build skills in tech and entrepreneurship.",
        url: "https://latinageeks.com/",
      },
      {
        name: "Latinas Who Code",
        description:
          "A community for Latinas and Latinx folks learning to code, with study groups, mentorship and events.",
        url: "https://www.latinxswhocode.org/",
      },
      {
        name: "Rewriting the Code",
        description:
          "A network for college women in tech offering mentorship, peer support and connections to internships.",
        url: "https://rewritingthecode.org/",
      },
    ],
  },
  {
    id: "job-boards",
    title: "Job Boards",
    description:
      "Where to look for software engineering roles once you're ready.",
    Icon: FiBriefcase,
    items: [
      {
        name: "LinkedIn Jobs",
        description: "The largest general job board.",
        url: "https://www.linkedin.com/jobs/",
      },
      {
        name: "Handshake",
        description:
          "The go-to board for students and new grads, with roles and recruiting events tied to your school.",
        url: "https://joinhandshake.com/",
      },
      {
        name: "HiringCafe",
        description:
          "Searches jobs pulled straight from company career pages, with filters that cut out reposts and spam.",
        url: "https://hiring.cafe/",
      },
      {
        name: "Glassdoor",
        description:
          "Job listings alongside company reviews, salary data and real interview questions from past candidates.",
        url: "https://www.glassdoor.com/Job/",
      },
      {
        name: "Wellfound",
        description: "Roles at startups, with salary ranges up front.",
        url: "https://wellfound.com/jobs",
      },
      {
        name: "Jobright",
        description:
          "An AI job search assistant that matches you to fresh openings and helps tailor your resume for each one.",
        url: "https://jobright.ai/",
      },
      {
        name: "Hacker News: Who's Hiring",
        description:
          "Hacker News's monthly Who is hiring? threads feature direct job postings from companies across different tech stacks.",
        url: "https://hnhiring.com/",
      },
      {
        name: "YCombinator",
        description:
          "A prominent startup accelerator and venture capital firm that funds early-stage companies.",
        url: "https://www.ycombinator.com/jobs",
      },
      {
        name: "ZipRecruiter",
        description:
          "An online employment marketplace that connects job seekers with employers using AI-driven matching technology.",
        url: "https://www.ziprecruiter.com/",
      },
      {
        name: "EchoJobs",
        description:
          "A job board just for software engineers, searchable by tech stack, level and location.",
        url: "https://echojobs.io/",
      },
      {
        name: "WeWorkRemotely",
        description:
          "One of the largest boards for fully remote roles, with a strong programming section.",
        url: "https://weworkremotely.com/",
      },
      {
        name: "GitHub",
        description:
          "A community-updated list of 2027 software engineering internships and new-grad roles.",
        url: "https://github.com/speedyapply/2027-SWE-College-Jobs",
      },
    ],
  },
  {
    id: "additional-tools",
    title: "Additional Tools",
    description: "Handy utilities for your job hunt.",
    Icon: FiTool,
    items: [
      {
        name: "Huntr",
        description:
          "A job tracker board for organizing your applications, contacts and interview stages in one place.",
        url: "https://huntr.co/",
      },
      {
        name: "Resume ATS Checker",
        description:
          "Scans your resume the way applicant tracking systems do and flags formatting or keyword gaps.",
        url: "https://www.resume-now.com/resume/ats-resume-checker",
      },
    ],
  },
];
