<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Strict Rules
1. Never modify, refactor, or delete existing unrelated features.
2. Only read and edit files explicitly tagged with `@` in the prompt.
3. Keep all UI strictly in clean light mode (#FFFFFF, #F8FAFC) with brand accents (#2563EB, #8B5CF6) and mobile-responsive layouts.
4. After completing any task, append a 2-line summary of the change to `AGENTS.md`.

## Project Memory — Read First

Before starting any task, read `PROJECT_MEMORY.md` at the repository root. It is the
canonical "Elephant" architecture memory and defines the "Goldfish" execution protocol:

1. Read `PROJECT_MEMORY.md` first for architecture, data flow, and guardrails.
2. State the task scope, then touch only the files required for that task.
3. Never modify, delete, or refactor unrelated features unless explicitly instructed.
4. Update `PROJECT_MEMORY.md` (Task Log + affected sections) when the task is done.
5. End the session cleanly so the next task starts with a fresh context window.

If `PROJECT_MEMORY.md` and this file disagree on architecture, `PROJECT_MEMORY.md` wins
for project-specific behavior; the Next.js 16 rules above win for framework conventions.

<!-- Task Summary (2026-11-30): Removed the profile-completion access lock (backend gate + AppShell/Sidebar/Dashboard UI) so all features open right after login. -->
<!-- Task Summary (2026-11-30): Added a Skill Engine Target Role prompt and a first-run Skill Test roadmap builder that syncs selected skills back to the profile. -->
<!-- Task Summary (2026-12-04): Audited and replaced all unverified claims, fake metrics, Coming Soon/Portfolio placeholders, and inaccurate 7-day trial copy across landing, features, pricing, FAQ, legal, and resume workspace pages with authentic product-led copy for CareerSphereAI (careersphereai.codenxte.com). -->
<!-- Task Summary (2026-12-04): Fixed mobile scale overflow on PricingCard, enforced light-mode canonical URLs/metadata, and verified zero typecheck, lint, or Next.js build errors. -->
<!-- Task Summary (2026-12-04): Upgraded LegalPage with a max-w-4xl light-mode Table of Contents layout and authored production-ready Privacy Policy (/privacy-policy) and Terms & Conditions (/terms) pages for CareerSphere AI (CodeNxte Web & Software Solutions). -->
<!-- Task Summary (2026-12-04): Verified Google AdSense, Razorpay, Indian/Tamil Nadu governing law disclosures, footer/sitemap links, HTTP 200 responses, typecheck, lint, and Next.js build. -->
<!-- Task Summary (2026-12-04): Redesigned all public and marketing pages with the full-width Spatial Roadmap Canvas design system (#F3F4F6 dot-grid canvas, #FFFFFF/#E5E7EB cards, #7C3AED violet, #10B981 green, #EC4899 pink) and curved SVG node connectors. -->
<!-- Task Summary (2026-12-04): Replaced restrictive desktop width caps with fluid w-full edge-to-edge grids across Landing, Pricing, About, Contact, Features, How It Works, Career Paths, FAQ, Help Center, Legal, and Public Profile pages, and verified typecheck, lint, and build. -->
<!-- Task Summary (2026-12-04): Replaced the dotted grid background on public/marketing pages and Hero Spatial Node Canvas with a smooth violet/pink/emerald light ambient mesh gradient over #F3F4F6. -->
<!-- Task Summary (2026-12-04): Verified zero dot-pattern classes remain and confirmed typecheck, ESLint, and Next.js production build pass with zero errors. -->
<!-- Task Summary (2026-12-04): Redesigned all public and marketing pages with the full-width Cobalt/Amethyst Pro-SaaS Bento design system (#F0F4F8 blueprint canvas, #1D4ED8 cobalt, #6B21A8 amethyst, #10B981 emerald, #EF4444 alerts, Rose attribution). -->
<!-- Task Summary (2026-12-04): Replaced Hero, Platform Spotlights, Pipeline, Pricing, About, Contact, Features, How It Works, Career Paths, FAQ, Help Center, Legal, and Public Profile layouts with BENTO_SHELL fluid edge-to-edge grids. -->
<!-- Task Summary (2026-12-04): Redesigned all public/marketing pages with 80% desktop BENTO_SHELL, Ice Blue dot-grid radial canvas, equal-height auto-rows-fr Bento grids, 6-module breakdown, ComparisonSection, searchable FAQ, and interactive FeaturesExplorer. -->
<!-- Task Summary (2026-12-04): Added comprehensive SEO/AEO/GEO metadata, canonical URLs, Twitter cards, robots.ts/sitemap.ts alignment, SoftwareApplication/Organization/FAQPage/BreadcrumbList JSON-LD, and Rose attribution across public routes. -->
<!-- Task Summary (2026-12-04): Elevated public/marketing light-theme gradients (#F0F4F8 -> #F8FAFC -> #EEF2FF + Cobalt/Amethyst/Cyan radial washes + 16px dot-grid), BENTO_GRADIENT_CTA/CARD surfaces, 90% Navbar/Footer chrome, and 85% content width. -->
<!-- Task Summary (2026-12-04): Replaced the HeroSection right-hand tabbed card with an interactive Role-Track Readiness Signal Pipeline (Full-Stack, AI/ML, Data Analyst) featuring live ATS/Drill inputs, CareerScore™ hub, and Rose AI Mentor advice. -->
<!-- Task Summary (2026-12-04): Switched attribution across all public/marketing pages from Rose to Shizuka (shizuka@careersphereai.codenxte.com) and rebuilt HeroSection with a 60%/40% split and vertical Readiness Scorecard. -->
<!-- Task Summary (2026-12-04): Removed the 16px dot pattern from BENTO_CANVAS_CLASS in site.ts and redesigned the HeroSection 40% right panel with an interactive AI Video/Voice Telemetry waveform, twin CareerScore/ATS KPI tiles, and Ask Shizuka prompt console. -->
<!-- Task Summary (2026-12-04): Switched SharedNavbar to fixed top-0 positioning with pt-16 main offsets and restored the animate-marquee MODULE_CHIPS scrolling strip at the bottom of HeroSection. -->
<!-- Task Summary (2026-12-04): Removed duplicated cross-page sections (Hero 4-card strip, duplicate Trust/CareerPaths/Pricing/FAQ blocks) and expanded every public and marketing page (/, /features, /features/*, /how-it-works, /pricing, /about, /career-paths, /faq, /contact, /help-center, legal) into 4 distinct full-screen-paced sections. -->
<!-- Task Summary (2026-12-04): Enforced strict zero-overlap 4-screen blueprints across /, /features, /pricing (billing-only FAQ + Monthly/Annual toggle + ROI), /about (4 tracks + Tamil Nadu GEO facts), and /faq (AEO 40-60w direct-answer snippets + non-billing FAQ), restored Rose (rose@careersphereai.codenxte.com) attribution, and synced pricingData/faq/how-it-works. -->
<!-- Task Summary (2026-12-04): Replaced the dot-pattern BENTO_CANVAS_CLASS background in site.ts with a smooth multi-stop Cobalt/Amethyst/Emerald light ambient mesh gradient over #F8FAFC/#F0F4F8. -->
<!-- Task Summary (2026-12-04): Redesigned HeroSection with a sleek 12-col Cobalt/Amethyst hero, interactive 4-tab live workbench preview (CareerScore, ATS Scanner, Skill Roadmap, Rose AI Mentor), and bottom module quick-dock. -->
<!-- Task Summary (2026-12-04): Removed BENTO_DOT_GRID_CLASS from CanvasBackdrop/site.ts so public and marketing backgrounds render pure smooth light radial/linear gradients with zero dot patterns. -->
<!-- Task Summary (2026-12-04): Replaced direct #FFFFFF / bg-white card, panel, and control surfaces across site.ts tokens, marketing components, public pages, and (marketing) routes with blended light tints (#F8FAFC / #EFF6FF / #F5F3FF). -->
<!-- Task Summary (2026-12-04): Upgraded public/marketing canvas, tinted bands, Bento cards, chrome, and interactive controls to a bright daylight Pearl/Sky/Lavender light theme (#FCFDFF / #F4F8FF / #F8F4FF) with #2563EB -> #7C3AED accents. -->
<!-- Task Summary (2026-12-04): Eliminated remaining muted slate/gray card and canvas surfaces (#F0F4F8 / #F1F5F9 / bg-slate-50) while preserving zero dot patterns and passing typecheck, lint, and full production build. -->
<!-- Task Summary (2026-12-04): Unified public, marketing, and internal workspace routes under the Executive Precision Bento system (#F0F4F8/#F8FAFC/#EEF2FF + 16px dot-grid, #FFFFFF cards, Cobalt/White pills, 90% chrome / 85% content, sticky navbar, 5-tab MobileBottomNav). -->
<!-- Task Summary (2026-12-04): Removed dead ProfileLockGuard/ProfileCompletionModal code, converted /resume into a direct 3-tab Resume & ATS Workbench, deep-linked Dashboard QuickActions, and unified internal AI persona to Rose. -->
<!-- Task Summary (2026-12-04): Completed unified internal Executive Precision Bento redesign across Dashboard (12-col ExecutiveBentoGrid), Skill Engine (inline target role switcher), Aptitude, ATS Scanner (1-click Rose AI fix), Interview Studio, Voice Practice, AI Mentor (split bento without SVG wallpaper), and Settings. -->
<!-- Task Summary (2026-12-04): Aligned Topbar to 90% width, collapsed Sidebar to w-20 with pill nav states, added protected route aliases (/roadmaps, /tests, /ats-scanner, /interviews, /voice-practice) in proxy.ts, and finalized Rose voice/assistant unification. -->
<!-- Task Summary (2026-12-04): Removed the 16px background dot-grid layers from both AppShell.tsx (internal workspace) and CanvasBackdrop.tsx / site.ts (public/marketing pages), leaving pure smooth light gradients. -->
<!-- Task Summary (2026-12-04): Step 0 Source Foundation & Navigation Shell: locked strict 100% Executive Precision Bento light theme (#F0F4F8, #1D4ED8, #6B21A8, #10B981, #EF4444) across tailwind.config.ts, globals.css, layout.tsx, and removed legacy ui-store dark theme switcher & dark: classes. -->
<!-- Task Summary (2026-12-04): Unified Sidebar (collapse toggle + Rose attribution + #EF4444 Logout pill), Topbar (90% width + #1D4ED8->#6B21A8 XP pill), MobileBottomNav, PageWrapper (85% width), and BrandLogo tokens. -->
<!-- Task Summary (2026-12-04): Step 1 Dashboard (Overview): removed redundant 4-StatCard row, 8-button QuickActions grid, duplicate Technical Stack bar, and duplicate ProfileProgressCard; unified /dashboard around WelcomeBanner, 12-col ExecutiveBentoGrid (with pillar trends & 1-click launchers), DailyGoalsCard, ActivityFeed, and compact MomentumCard. -->
<!-- Task Summary (2026-12-04): Enforced strict Executive Precision Bento light tokens (#FFFFFF/#F8FAFC/#1D4ED8/#6B21A8/#10B981/#EF4444), Rose fallback name, and updated dashboard loading skeleton. -->
<!-- Task Summary (2026-12-04): Step 2 CareerScore Hub (/career-score): replaced invalid useMemo timer animation with cleanup-safe useEffect, removed duplicate 4-StatCard row & contest promo copy, and exposed direct "Improve" Cobalt pills in ScoreBreakdownCard and hero. -->
<!-- Task Summary (2026-12-04): Standardized Executive Precision Bento tokens (#1D4ED8/#6B21A8/#10B981/#EF4444/#FFFFFF), fixed Strengths label (>=70%), and set Rose fallback on CareerScorePage & ShareCardModal. -->
<!-- Task Summary (2026-12-05): Step 3 Skill Engine & Roadmaps (/skills, /roadmaps): standardized Executive Precision Bento #1D4ED8 Cobalt and #6B21A8 Amethyst tokens across all 10 SkillEngine subcomponents with inline target-role switcher preserved. -->
<!-- Task Summary (2026-12-05): Step 4 Aptitude & SQL Tests (/aptitude, /tests): standardized Executive Precision Bento #1D4ED8 Cobalt and #6B21A8 Amethyst tokens across all 7 AptitudePage subcomponents while preserving segmented tabs and test/results flows. -->
<!-- Task Summary (2026-12-05): Step 5 Resume & ATS Workbench (/resume, /ats-check, /ats-scanner): standardized Executive Precision Bento #1D4ED8 Cobalt and #6B21A8 Amethyst tokens across all 5 ATS components while preserving the 3-tab ResumeWorkbench and Rose AI Fix flows. -->
<!-- Task Summary (2026-12-05): Step 6 Interview Studio (/studio, /interviews): standardized Executive Precision Bento #1D4ED8 Cobalt and #6B21A8 Amethyst tokens across all 10 InterviewStudio subcomponents while preserving Mock, Resume, Video, and Question Bank flows. -->
<!-- Task Summary (2026-12-05): Step 7 Voice Practice (/voice, /voice-practice): standardized Executive Precision Bento #1D4ED8 Cobalt and #6B21A8 Amethyst tokens across all VoicePractice modules (Live Speaking, Speaking Mock, Vocabulary, Speed Drill, Analytics, History). -->
<!-- Task Summary (2026-12-05): Step 8 AI Mentor (Rose) (/mentor): standardized Executive Precision Bento #1D4ED8 Cobalt and #6B21A8 Amethyst tokens across ChatInput, ChatMessages, and ProgressSummary while preserving split Bento layout and Rose persona. -->
<!-- Task Summary (2026-12-05): Step 9 Growth, Profile & Settings (/daily-challenge, /explorers, /leaderboard, /achievements, /refer, /notifications, /settings, /profile, /billing, /content): standardized Executive Precision Bento #1D4ED8 Cobalt and #6B21A8 Amethyst tokens across 16 components. -->
<!-- Task Summary (2026-12-05): Step 10 Admin Panel (/admin, /admin-login): standardized Executive Precision Bento #1D4ED8 Cobalt and #6B21A8 Amethyst tokens across all 37 Admin Panel modules, completing the full app-wide Executive Precision Bento redesign. -->
<!-- Task Summary (2026-12-05): Applied the 24px architectural Bento grid system across AppShell (including /dashboard), public CanvasBackdrop (site.ts), /login, and /register, and aligned Sign In & Sign Up pages to #1D4ED8 Cobalt and #6B21A8 Amethyst. -->
<!-- Task Summary (2026-12-05): Implemented the centralized AI Purple Design System (#F3E8FF Light, #C4B5FD Soft, #8B5CF6 Standard, #5B21B6 Deep) in globals.css, tailwind.config.ts, AiBadge, AiInsightPanel, and across 20 AI feature components while preserving semantic Blue/Green/Gold/Red separation. -->
<!-- Task Summary (2026-12-05): Standardized the entire CareerSphereAI project (app, auth, public/marketing, workspace, and admin) onto the 4-shade Purple Design System (#F3E8FF Light, #C4B5FD Soft, #8B5CF6 Standard, #5B21B6 Deep) with semantic tokens in globals.css & tailwind.config.ts. -->
<!-- Task Summary (2026-12-13): Executed complete A–Z UI/UX redesign across tokens, reusable UI primitives, collapsible student/admin navigation shells, 17-section landing page, auth pages, student workspace modules, admin console, and error/loading states with Playpen Sans & Logo.png preserved. -->
<!-- Task Summary (2026-12-13): Fixed invalid Sphere-* classes, semantic status indicators, AI/chart palettes, and FeaturesExplorer tab truncation; verified zero errors across typecheck, ESLint, Next.js build (219 pages), and 64 Playwright responsive/visual checks (320px–1920px). -->
<!-- Task Summary (2026-12-13): Aligned entire CareerSphereAI app to exact reference dashboard layout: Overview-first Sidebar, compact search Topbar, 4-button QuickNavStrip, Hero+CareerScore/4-Ring/Stats/Upgrade/3-Col Dashboard, analytics-first Feature Overviews, custom Dropdown-first system, and bespoke illustrations. -->
<!-- Task Summary (2026-12-13): Preserved Playpen Sans, public/Logo.png, and all backend/API/Prisma/auth logic; verified zero errors across typecheck, ESLint, Next.js production build (219 pages), and Playwright responsive checks (320px–1920px). -->
<!-- Task Summary (2026-12-13): Applied full-pill button pattern across Button.tsx and rebuilt CareerScorePage, ScoreBreakdownCard, PageWrapper home breadcrumbs, and career-score loading skeleton to match the exact CareerScore reference layout. -->
<!-- Task Summary (2026-12-13): Preserved real /api/performance calculations, authentic highlight copy, and zero errors across typecheck, ESLint, and Next.js production build. -->
<!-- Task Summary (2026-12-14): Rebuilt Refer & Earn (ReferralPage/index.tsx & refer/loading.tsx) to match the reference layout with Home breadcrumbs, gift/megaphone illustrations, dual XP tiles, full-pill copy controls, circular share channels, 4-block KPI strip, connected Pro Access Milestones, and side-by-side referral claim/history ledger. -->
<!-- Task Summary (2026-12-14): Preserved gamifyService referral/claim endpoints, dynamic referral links, and zero typecheck, ESLint, or Next.js build errors. -->
<!-- Task Summary (2026-12-14): Rebuilt Leaderboard (Leaderboard/index.tsx & leaderboard/loading.tsx) to match the reference layout with Home breadcrumbs, trophy podium art, 5-card Global Cohort Rankings strip, 3 horizontal Top Performers cards, and sortable Global Rankings table. -->
<!-- Task Summary (2026-12-14): Preserved gamifyService.getLeaderboard rankings, ShareCardModal integration, and zero typecheck, ESLint, or Next.js build errors. -->
<!-- Task Summary (2026-12-14): Set public/image.png as the unified fixed/cover background across globals.css body, AppShell (student workspace), CanvasBackdrop/site.ts (public/marketing), Login/Register, and AdminDashboard with soft light legibility veils. -->
<!-- Task Summary (2026-12-14): Preserved Playpen Sans, crisp card contrast, all API/schema logic, and zero typecheck, ESLint, or Next.js build errors. -->
<!-- Task Summary (2026-12-14): Rebuilt XP & Achievements (AchievementsPage/index.tsx & achievements/loading.tsx) to match the reference layout with Home breadcrumbs, trophy/scroll header art, 4 KPI strip, split Achievement XP & Tier Progression row, and Shield Showcase carousel. -->
<!-- Task Summary (2026-12-14): Preserved gamifyService/badgesData APIs, Leaderboard modal, click-to-inspect BadgeCard modal, and zero typecheck, ESLint, or Next.js build errors. -->
<!-- Task Summary (2026-12-14): Standardized shared frosted Bento UI tokens/primitives (Card, Badge, Button, Progress, EmptyState, Input, Tabs, Dropdown, PageWrapper) and upgraded Sidebar, Topbar, MobileBottomNav, and Overview dashboard. -->
<!-- Task Summary (2026-12-14): Preserved public/image.png global background layer and untouched Career Score, Refer & Earn, Leaderboard, and Achievements reference pages with zero typecheck/lint/build errors. -->
<!-- Task Summary (2026-12-14): Phase 2 Career Development UI refactor: updated Skill Engine (/skills) and Aptitude Practice (/aptitude) to the unified frosted glass Bento system with Home breadcrumbs, circular gradient/pastel KPI cards, lavender spotlight banners, gradient progress bars, connected bento stage/drill cards, and pill controls. -->
<!-- Task Summary (2026-12-14): Preserved all roadmap lock/unlock rules, 50-mark tests, timers, AI custom skill generation, public/image.png background, Overview, and reference pages (Career Score, Refer & Earn, Leaderboard, Achievements). -->
<!-- Task Summary (2026-12-14): Phase 3 Resume & Jobs UI refactor: updated Resume ATS Analyzer (/ats-check, /ats-scanner), Resume Workbench (/resume), AI Content Studio (/content), ResumePagePreview toolbar, and Role & Job Matching (/explorers) to the frosted glass Bento system with CareerScore-style Hero/Diagnostic cards, frosted dropzones, match score gradient pills, and role detail modals. -->
<!-- Task Summary (2026-12-14): Preserved all PDF/DOCX/OCR parsing, ATS scoring endpoints, content generation/export flows, A4 resume preview geometry, role matching APIs, and previously completed pages. -->
<!-- Task Summary (2026-12-14): Phase 4 Interview Preparation UI refactor: updated Interview Studio (/studio, /interviews) and Voice Practice (/voice, /voice-practice) to the unified frosted glass Bento system with 4-col gradient spotlight KPIs, CareerScore-style reports + collapsible Q&A accordions, frosted Video/Live stages with non-overlapping mobile PiP & soft rose End pills, Leaderboard-style session tables, and gradient voice visualizers. -->
<!-- Task Summary (2026-12-14): Preserved all Gemini Live TTS/STT/mic/camera/PiP logic, 15m mock interview timers, 2–5m speaking scenario limits, public/image.png background, and all Phases 1–3 & reference pages. -->







<!-- Task Summary (2026-12-14): Phase 5 & Overview Reference Rebuild: rebuilt Overview (/dashboard & loading.tsx) with 4 quick-nav pill buttons, Hero + CareerScore ring row, 5/4/3 Learning Progress / Your Stats / Upgrade Pro row, and Recommended / Recent Activities / Achievements row using real user metrics. -->
<!-- Task Summary (2026-12-14): Completed Phase 5 frosted-glass Bento updates across AI Mentor (/mentor), Daily Challenge (/daily-challenge), Notifications (/notifications), Settings & Billing (/settings, /billing), shared modals/toasts, and dark-class audit while keeping public/image.png and reference pages intact. -->
<!-- Task Summary (2026-12-16): Completed A-Z light-mode UI/UX modernization across CareerSphereAI (#F5F6FF/#FFFFFF, #3185F6/#7138E8/#D94FEA), unified shared components, and rebuilt Landing, Dashboard, CareerScore, Refer & Earn, Skill Engine, Aptitude, Resume/ATS, Interview/Voice, Mentor, Community, Settings, and Admin modules. -->
<!-- Task Summary (2026-12-16): Fixed apiFetch data unwrapping, demo preview BigInt/Postgres fallback, SkillEngine stage mapping, CareerScore status/weight rendering, Leaderboard keys, and verified zero errors across typecheck, unit tests, ESLint, Next.js build, and headless Chromium visual checks. -->
<!-- Task Summary (2026-12-16): Added reusable GirlStudentIllustration component referencing /assets/aistudio/ChatGPT_Image_Dec_15__2026__12_46_10_PM_dbcba589.png in hero and avatar crop variants across Landing (/), Dashboard Overview (/dashboard), Sphere AI Mentor (/mentor), and Voice Practice (/voice). -->
<!-- Task Summary (2026-12-16): Completed missing imports, removed unused icon imports, verified crisp visual rendering with zero broken images/overflow/console errors in Chromium, and confirmed clean TypeScript, Next.js build, and ESLint checks. -->
<!-- Task Summary (2026-12-16): Fixed Continue as Demo Candidate across HTTPS iframes and production by updating session.ts to issue SameSite=None; Secure; Partitioned cookies behind HTTPS proxies, adding a session-scoped Bearer fallback in http.ts, and probing unreachable local Postgres in both dev and start modes in server.mjs. -->
<!-- Task Summary (2026-12-16): Updated /api/auth/demo to support demo candidate sign-in reliably, wired Bearer fallback into LoginPage, AdminLogin, AdminDashboard, and auth-store logout, added unit tests in session.test.ts, and verified end-to-end login/logout/demo login in Chromium. -->
<!-- Task Summary (2026-12-18): Completed full CareerSphereAI UI/UX transformation across the frosted-glass light design system, shared motion/progress/banner primitives, Landing, Auth, Overview Dashboard, CareerScore (aligned formula weights 50/16.7/16.7/16.7), Refer & Earn, ATS, Interview Studio, Achievements, and Leaderboard with 100% feature preservation. -->
<!-- Task Summary (2026-12-18): Fixed Tailwind v3 opacity scale modifiers, SSR Framer Motion instant-visibility wrappers, duplicate Level prefixes, desktop hero scrim transparency in DashboardOverview, and verified clean typecheck, unit tests, lint, build, and headless Chromium screenshots. -->
<!-- Task Summary (2026-12-19): Completed systematic page-by-page audit across all 54 routes with docs/PAGE_AUDIT_CHECKLIST.md, added shared frosted AuthShell & accessible password visibility toggle in Input across all 6 auth routes, aligned Landing/Navbar CTAs to registration, and matched Sidebar/Topbar/Admin heights to h-[72px] with ARIA semantics. -->
<!-- Task Summary (2026-12-19): Fixed real data bugs: AI Mentor Live CareerContext 0% pillar mapping, Topbar unread notification count for flat array responses, DashboardOverview vs Sidebar level mismatch (levelNumber), and removed all remaining opaque bg-[#F5F6FF] page wrappers across Admin, Public Profile, and Shared Resume. -->
<!-- Task Summary (2026-12-19): Recovered and restored original Playpen Sans font across layout.tsx, globals.css, tailwind.config.ts, Toaster, resume templates, email templates, and removed all font-mono/Plus Jakarta/DM Sans/JetBrains overrides. -->
<!-- Task Summary (2026-12-19): Upgraded internal shell contrast, Sidebar rhythm, PageWrapper wrapping, ResumeWorkbench toolbar, SkillEngine KPI/card layout, animated Modal/PageTransition/LoadingSkeleton, all 19 (app) loading/error boundaries, and added APPLICATION_REDESIGN_PROGRESS.md. -->
