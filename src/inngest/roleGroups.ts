/**
 * Canonical role groups.
 *
 * Each canonical role maps to up to 4 related job-title strings. These strings
 * are used both:
 *   1. as the OR terms inside the Google search query, and
 *   2. for deduplication — a unique role that matches one of these strings
 *      collapses into this canonical group (so we only build one search per
 *      canonical, even if multiple variants appear in the input).
 *
 * Example: a user picking "Backend Developer" or "Frontend Developer" both
 * resolve to the "Software Engineer" canonical because those strings live
 * inside Software Engineer's list.
 */
export const roleGroups: Record<string, string[]> = {
  // ─── Engineering ────────────────────────────────────────────────────────────
  "Software Engineer": [
    "Frontend Developer",
    "Backend Developer",
    "Full Stack Developer",
    "Software Developer",
  ],
  "DevOps Engineer": [
    "Site Reliability Engineer",
    "Platform Engineer",
    "Infrastructure Engineer",
    "SRE",
  ],
  "QA Engineer": [
    "Test Engineer",
    "QA Analyst",
    "Automation Engineer",
    "SDET",
  ],
  "Data Engineer": [
    "ETL Engineer",
    "Big Data Engineer",
    "Analytics Engineer",
    "Data Pipeline Engineer",
  ],
  "Mobile Developer": [
    "iOS Developer",
    "Android Developer",
    "React Native Developer",
    "Flutter Developer",
  ],
  "Cloud Engineer": [
    "Cloud Architect",
    "AWS Engineer",
    "Azure Engineer",
    "GCP Engineer",
  ],
  "Security Engineer": [
    "Application Security Engineer",
    "Information Security Engineer",
    "Cybersecurity Engineer",
    "InfoSec Engineer",
  ],

  // ─── Product / Design ───────────────────────────────────────────────────────
  "Product Manager": [
    "Senior Product Manager",
    "Group Product Manager",
    "Technical Product Manager",
    "Associate Product Manager",
  ],
  "Product Owner": [
    "Agile Product Owner",
    "Product Lead",
    "Senior Product Owner",
    "Technical Product Owner",
  ],
  "UX Designer": [
    "User Experience Designer",
    "Interaction Designer",
    "Senior UX Designer",
    "UX Specialist",
  ],
  "UI Designer": [
    "User Interface Designer",
    "Visual Designer",
    "Senior UI Designer",
    "Web Designer",
  ],
  "UX Researcher": [
    "User Researcher",
    "Senior UX Researcher",
    "Design Researcher",
    "Research Designer",
  ],
  "Product Designer": [
    "Senior Product Designer",
    "Lead Product Designer",
    "Digital Product Designer",
    "UX/UI Designer",
  ],
  "Graphic Designer": [
    "Visual Designer",
    "Brand Designer",
    "Senior Graphic Designer",
    "Marketing Designer",
  ],

  // ─── Data / AI ──────────────────────────────────────────────────────────────
  "Data Scientist": [
    "Applied Scientist",
    "Research Scientist",
    "Quantitative Analyst",
    "Statistician",
  ],
  "Data Analyst": [
    "Reporting Analyst",
    "Analytics Specialist",
    "Marketing Analyst",
    "Operations Analyst",
  ],
  "Business Analyst": [
    "Systems Analyst",
    "Product Analyst",
    "Process Analyst",
    "Functional Analyst",
  ],
  "BI Analyst": [
    "Business Intelligence Analyst",
    "Tableau Developer",
    "Power BI Developer",
    "BI Developer",
  ],
  "ML Engineer": [
    "Machine Learning Engineer",
    "MLOps Engineer",
    "Deep Learning Engineer",
    "Computer Vision Engineer",
  ],
  "AI Engineer": [
    "LLM Engineer",
    "Generative AI Engineer",
    "Applied AI Engineer",
    "AI Research Engineer",
  ],

  // ─── Marketing ──────────────────────────────────────────────────────────────
  "Growth Manager": [
    "Growth Lead",
    "Growth Marketing Manager",
    "Head of Growth",
    "Senior Growth Manager",
  ],
  "Digital Marketing Manager": [
    "Online Marketing Manager",
    "Marketing Manager",
    "Digital Marketing Lead",
    "Marketing Operations Manager",
  ],
  "SEO Specialist": [
    "SEO Manager",
    "Search Engine Optimizer",
    "SEO Strategist",
    "Organic Search Specialist",
  ],
  "Content Strategist": [
    "Content Manager",
    "Senior Content Strategist",
    "Content Marketing Manager",
    "Editorial Strategist",
  ],
  "Performance Marketing Manager": [
    "Paid Media Manager",
    "PPC Manager",
    "Performance Marketing Lead",
    "Acquisition Marketing Manager",
  ],
  "Brand Manager": [
    "Senior Brand Manager",
    "Brand Marketing Manager",
    "Brand Strategist",
    "Associate Brand Manager",
  ],
  "Social Media Manager": [
    "Social Media Specialist",
    "Community Manager",
    "Social Media Strategist",
    "Senior Social Media Manager",
  ],

  // ─── Sales ──────────────────────────────────────────────────────────────────
  "Sales Representative": [
    "Sales Development Representative",
    "Inside Sales Representative",
    "Business Development Representative",
    "SDR",
  ],
  "Account Executive": [
    "Senior Account Executive",
    "Enterprise Account Executive",
    "Mid-Market Account Executive",
    "AE",
  ],
  "Sales Manager": [
    "Regional Sales Manager",
    "Sales Director",
    "Inside Sales Manager",
    "Head of Sales",
  ],
  "Account Manager": [
    "Senior Account Manager",
    "Strategic Account Manager",
    "Key Account Manager",
    "Customer Success Manager",
  ],

  // ─── HR / People ────────────────────────────────────────────────────────────
  "HR Manager": [
    "Human Resources Manager",
    "Senior HR Manager",
    "HR Generalist",
    "Head of HR",
  ],
  "Recruiter": [
    "Technical Recruiter",
    "Senior Recruiter",
    "Sourcer",
    "Corporate Recruiter",
  ],
  "Talent Acquisition": [
    "Talent Acquisition Specialist",
    "Talent Acquisition Manager",
    "Talent Acquisition Partner",
    "Senior Talent Acquisition Specialist",
  ],
  "People Operations": [
    "People Ops Manager",
    "People Operations Specialist",
    "People Operations Partner",
    "Senior People Operations",
  ],
  "HR Business Partner": [
    "Senior HR Business Partner",
    "HRBP",
    "People Business Partner",
    "Strategic HR Business Partner",
  ],

  // ─── Finance ────────────────────────────────────────────────────────────────
  "Financial Analyst": [
    "Senior Financial Analyst",
    "FP&A Analyst",
    "Corporate Finance Analyst",
    "Investment Analyst",
  ],
  "Accountant": [
    "Senior Accountant",
    "Staff Accountant",
    "Tax Accountant",
    "Public Accountant",
  ],
  "Finance Manager": [
    "Senior Finance Manager",
    "FP&A Manager",
    "Controller",
    "Head of Finance",
  ],

  // ─── Operations / PM ────────────────────────────────────────────────────────
  "Operations Manager": [
    "Senior Operations Manager",
    "Operations Director",
    "Head of Operations",
    "Operations Lead",
  ],
  "Business Operations": [
    "Business Operations Manager",
    "BizOps Analyst",
    "Strategy and Operations",
    "Senior Business Operations",
  ],
  "Project Manager": [
    "Senior Project Manager",
    "Program Manager",
    "Technical Project Manager",
    "PMO Manager",
  ],
  "Scrum Master": [
    "Senior Scrum Master",
    "Agile Coach",
    "Agile Project Manager",
    "Release Train Engineer",
  ],
  "Technical Writer": [
    "Senior Technical Writer",
    "Documentation Specialist",
    "API Documentation Writer",
    "Content Engineer",
  ],
};

/**
 * Map of normalized role string (lowercased, trimmed) -> canonical role key.
 * Built from each canonical key plus every term in its group.
 */
export const aliasToCanonical: ReadonlyMap<string, string> = (() => {
  const map = new Map<string, string>();
  const norm = (s: string) => s.trim().toLowerCase();

  for (const [canonical, similar] of Object.entries(roleGroups)) {
    map.set(norm(canonical), canonical);
    for (const s of similar) map.set(norm(s), canonical);
  }
  return map;
})();

/** Resolve any role string to its canonical group key, or `undefined` if unknown. */
export function resolveCanonical(role: string): string | undefined {
  return aliasToCanonical.get(role.trim().toLowerCase());
}
