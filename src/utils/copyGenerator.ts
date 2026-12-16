import {
  ParsedJobSummary,
  PlatformDraft,
  ScreeningQuestion,
  TargetGroup,
} from '../types';
import { MVP_COMPANY, REAL_CT_GROUPS } from '../data/mvpData';

export function parseLinkedInPost(rawText: string): ParsedJobSummary {
  const clean = rawText.trim();
  const lower = clean.toLowerCase();

  // Detect Title from first line or keywords
  let title = 'Licensed HVAC Service Technician (CT S-2 / D-2)';
  const firstLine = clean.split('\n').find((l) => l.trim().length > 4) || '';
  if (lower.includes('plumber') || lower.includes('p-2') || lower.includes('p-1')) {
    title = 'Licensed Journeyman Plumber (CT P-2 / P-1)';
  } else if (lower.includes('apprentice') || lower.includes('helper') || lower.includes('entry')) {
    title = 'HVAC & Hydronics Helper / Registered Apprentice';
  } else if (lower.includes('install') && !lower.includes('service technician')) {
    title = 'Lead HVAC Residential Installer (CT S-2 / D-2)';
  } else if (lower.includes('dispatcher') || lower.includes('csr') || lower.includes('office')) {
    title = 'HVAC & Plumbing Service Dispatcher (Trumbull, CT)';
  } else if (firstLine.length > 6 && firstLine.length < 95) {
    const matchHiring = firstLine.match(/(?:hiring|looking for|seeking)\s+(?:an?\s+)?([^.!?\n]+)/i);
    if (matchHiring && matchHiring[1]) {
      title = matchHiring[1].replace(/\s+to join.*$/i, '').replace(/\s+in\s+trumbull.*$/i, '').trim();
    }
  }

  // Extract Pay Range
  const payMatch = clean.match(/\$\d{2,3}(?:,\d{3})?\s*(?:–|-|to)\s*\$\d{2,3}(?:,\d{3})?(?:\s*\/?\s*(?:hr|hour|yr|year))?/i);
  let payRange = payMatch ? payMatch[0] : '$42 – $54 / hr';
  if (!payRange.toLowerCase().includes('hr') && !payRange.toLowerCase().includes('yr') && !payRange.includes('000')) {
    payRange = `${payRange} / hr`;
  }

  // Extract Licenses
  const licenses: string[] = [];
  if (/\bs-?2\b/i.test(clean)) licenses.push('CT S-2');
  if (/\bs-?1\b/i.test(clean)) licenses.push('CT S-1');
  if (/\bd-?2\b/i.test(clean)) licenses.push('CT D-2');
  if (/\bb-?2\b/i.test(clean)) licenses.push('CT B-2');
  if (/\bp-?2\b/i.test(clean)) licenses.push('CT P-2');
  if (/\bp-?1\b/i.test(clean)) licenses.push('CT P-1');
  if (/epa\s*(?:section\s*)?608/i.test(clean)) licenses.push('EPA 608 Universal');
  if (/osha/i.test(clean)) licenses.push('OSHA-10');
  if (/ctdol|apprentice/i.test(clean)) licenses.push('CTDOL Hours Sponsored');
  if (licenses.length === 0) {
    licenses.push('CT Trade License Preferred', 'Clean CT Driver’s License');
  }

  // Extract Perks
  const keyPerks: string[] = [];
  if (/van|truck|sprinter/i.test(clean)) keyPerks.push('Take-home stocked service van');
  if (/401\(?k\)?/i.test(clean)) keyPerks.push('401(k) w/ company match');
  if (/health|medical/i.test(clean)) keyPerks.push('Full medical insurance');
  if (/tool/i.test(clean)) keyPerks.push('Annual tool allowance');
  if (/family|4th|generation|private equity|non-pe|zero pe/i.test(clean)) {
    keyPerks.push('4th-gen family-owned (zero PE sales quotas)');
  }
  if (/mon.*fri|7:00|schedule/i.test(clean)) keyPerks.push('Mon–Fri 7:00 AM – 5:00 PM');
  if (keyPerks.length < 3) {
    keyPerks.push('4th-gen Trumbull family shop', 'Competitive W-2 weekly pay', 'Fair rotating on-call');
  }

  const isPlumbing = lower.includes('plumber') || lower.includes('p-2');
  const isApprentice = lower.includes('apprentice') || lower.includes('helper');

  const screeningQuestions: ScreeningQuestion[] = isApprentice
    ? [
        {
          id: 'dyn-a1',
          question: 'Have you completed HVAC/Plumbing trade school (Porter & Chester, Lincoln Tech, Bullard-Havens) or logged prior helper hours?',
          required: true,
          weight: '35% Match Weight',
        },
        {
          id: 'dyn-a2',
          question: 'Do you hold your EPA 608 certification or OSHA-10 card?',
          required: true,
          weight: '25% Match Weight',
        },
        {
          id: 'dyn-a3',
          question: 'Can you commute reliably to 383 Unity Rd, Trumbull by 7:00 AM Mon–Fri?',
          required: true,
          weight: '40% Match Weight',
        },
      ]
    : isPlumbing
      ? [
          {
            id: 'dyn-p1',
            question: 'Do you currently hold an active Connecticut P-2 or P-1 license?',
            required: true,
            weight: '40% Match Weight',
          },
          {
            id: 'dyn-p2',
            question: 'How many years of residential boiler, tankless water heater, and luxury finish experience do you have?',
            required: true,
            weight: '30% Match Weight',
          },
          {
            id: 'dyn-p3',
            question: 'What town do you commute from (to Trumbull, CT) and is your CT driving record clean?',
            required: true,
            weight: '30% Match Weight',
          },
        ]
      : [
          {
            id: 'dyn-h1',
            question: `Do you currently hold an active ${licenses.slice(0, 2).join(' / ')} license and EPA 608 Universal?`,
            required: true,
            weight: '35% Match Weight',
          },
          {
            id: 'dyn-h2',
            question: 'How many years of independent residential boiler, heat pump, and A/C diagnostic experience do you have?',
            required: true,
            weight: '30% Match Weight',
          },
          {
            id: 'dyn-h3',
            question: 'What town do you commute from (to Trumbull, CT 06611), and do you have a clean CT driving record?',
            required: true,
            weight: '20% Match Weight',
          },
          {
            id: 'dyn-h4',
            question: 'Are you looking for a craft-first family shop with zero high-pressure sales quotas?',
            required: false,
            weight: '15% Match Weight',
          },
        ];

  return {
    title,
    payRange,
    licenses,
    location: 'Trumbull, CT (Fairfield County)',
    workType: 'Full-Time · W-2 · Mon–Fri 7–5',
    keyPerks: keyPerks.slice(0, 4),
    urgency: 'High Priority · Immediate Truck Slot',
    screeningQuestions,
  };
}

export function generatePlatformDrafts(rawText: string, parsed: ParsedJobSummary): PlatformDraft[] {
  const lower = rawText.toLowerCase();
  const isPlumbing = lower.includes('plumber') || lower.includes('p-2');
  const isApprentice = lower.includes('apprentice') || lower.includes('helper');
  const licenseStr = parsed.licenses.join(' · ');

  const cloneGroups = (platform: TargetGroup['platform']) =>
    REAL_CT_GROUPS.filter((g) => g.platform === platform).map((g) => {
      let selected = g.selected;
      if (isPlumbing && g.id === 'rd-hvac') selected = false;
      if (isPlumbing && g.id === 'rd-plumbing') selected = true;
      if (!isPlumbing && !isApprentice && g.id === 'rd-plumbing') selected = false;
      if (isApprentice && (g.id === 'rd-skilledtrades' || g.id === 'rd-connecticut' || g.id === 'rd-bridgeport')) {
        selected = true;
      }
      return { ...g, selected };
    });

  const redditDraft: PlatformDraft = {
    platform: 'reddit',
    platformLabel: 'Reddit Communities',
    badgeColor: '#FF4500',
    headline: `[Trumbull, CT] 4th-Gen Family Shop (ZERO Private Equity) hiring ${parsed.title} — ${parsed.payRange}`,
    body: `Posting transparently because we know this sub hates vague "competitive pay" ads.

I’m Matt Villegas, owner of **MVP Plumbing & Heating** in **Trumbull, CT (383 Unity Rd)** — 4th-generation family craft dating back to 1923, zero PE backing, and zero pushy sales quotas.

**The Role:** ${parsed.title}
**Pay:** ${parsed.payRange} (W-2, weekly direct deposit)
**Credentials:** ${licenseStr}
**Hours:** Mon–Fri 7:00 AM – 5:00 PM · Fair rotating on-call (no-heat emergencies only)

**What’s actually different here:**
${parsed.keyPerks.map((p) => `• ${p}`).join('\n')}
• Clean, stocked trucks so you aren’t wasting 2 hours a day at supply houses
• Fairfield County residential work (Trumbull, Fairfield, Westport, Shelton, Monroe) — we fix it right the first time

Happy to answer any blunt questions right here in the comments (van setup, on-call, dispatch software, anything). Or DM / text me directly at **${MVP_COMPANY.phone}** for a confidential coffee at the shop.`,
    hashtagsOrTags: ['Trumbull CT', 'Fairfield County', 'Transparent Pay', 'Non-PE Shop', ...parsed.licenses.slice(0, 2)],
    algorithmScore: 97,
    algorithmWhy:
      'Reddit’s upvote algorithm & strict trade-sub moderators immediately bury corporate HR copy. Putting exact hourly pay in brackets in the headline, addressing anti-PE sentiment upfront, and inviting blunt comments drives 4.2x higher comment velocity and keeps the thread on the Hot feed for 36+ hours.',
    signals: [
      { label: 'Headline Bracket Hook', detail: '[Trumbull, CT] + exact dollar pay prevents auto-downvotes' },
      { label: 'Anti-Corporate Peer Voice', detail: 'First-person owner voice passes r/HVAC & r/Connecticut culture checks' },
      { label: 'Open-Comment Trigger', detail: 'Inviting blunt questions sparks comments that fuel Reddit Hot-ranking' },
      { label: 'Zero External Link Penalty', detail: 'Text/DM CTA avoids Reddit’s link-spam suppression filter' },
    ],
    bestTime: 'Tue / Thu · 7:15 AM or 6:30 PM EST',
    estimatedReach: '6,800 – 11,400 local CT views',
    groups: cloneGroups('reddit'),
    status: 'ready',
  };

  const facebookDraft: PlatformDraft = {
    platform: 'facebook',
    platformLabel: 'Facebook Groups',
    badgeColor: '#1877F2',
    headline: `Know a great local ${isPlumbing ? 'Plumber' : isApprentice ? 'HVAC Apprentice' : 'HVAC Tech'} near Trumbull, Shelton, or Monroe? Tag them below!`,
    body: `Hey neighbors 👋

Our 4th-generation local family shop — **MVP Plumbing & Heating** right here at 383 Unity Rd in Trumbull — is growing and looking to add a great **${parsed.title}** to the crew!

If you have a brother, husband, neighbor, or friend who is tired of long I-95 commutes or working for giant out-of-state corporate companies, please tag them or share this with them:

✅ **Pay:** ${parsed.payRange}
✅ **Schedule:** Mon–Fri, 7:00 AM – 5:00 PM (home for dinner!)
✅ **Perks:** ${parsed.keyPerks.slice(0, 3).join(' · ')}
✅ **Looking for:** ${licenseStr}

We’ve built a 5.0-star local reputation because we treat our technicians like family and our customers like neighbors.

📲 Text or call Matt directly (100% confidential): **${MVP_COMPANY.phone}**
🌐 Or check us out: mvpplumb.com

Thank you so much for supporting a local Trumbull family business!`,
    hashtagsOrTags: ['TrumbullCT', 'SheltonCT', 'MonroeCT', 'FairfieldCountyJobs', 'SupportLocalCT'],
    algorithmScore: 95,
    algorithmWhy:
      'Facebook Group ranking prioritizes comment tags ("Tag your neighbor/brother") and early local engagement within the first 20 minutes. Opening with a warm neighbor referral question instead of a dry job description generates 3.4x more organic reach across Trumbull, Shelton, and Monroe feeds.',
    signals: [
      { label: 'Spouse & Neighbor Tag Prompt', detail: 'First line triggers @mention comments — Facebook’s #1 reach multiplier' },
      { label: 'Scannable Checkmark Block', detail: 'Mobile-friendly 4-line pay & perk stack keeps dwell time high' },
      { label: 'Local Commute Callout', detail: 'Naming Unity Rd, Route 8 & I-95 pain points resonates immediately' },
      { label: 'Text-First Frictionless CTA', detail: 'Busy techs tap to text Matt directly instead of filling out a 20-min form' },
    ],
    bestTime: 'Mon / Thu · 7:30 AM EST',
    estimatedReach: '8,200 – 14,000 Fairfield County residents',
    groups: cloneGroups('facebook'),
    status: 'ready',
  };

  const indeedDraft: PlatformDraft = {
    platform: 'indeed',
    platformLabel: 'Indeed Algorithm Listing',
    badgeColor: '#2164F3',
    headline: `${parsed.title} — ${parsed.payRange} (Take-Home Van · Trumbull, CT)`,
    body: `JOB SUMMARY
MVP Plumbing & Heating, LLC (5.0★ Google Rated · Family-Owned Since 1923) is hiring a full-time ${parsed.title} based out of Trumbull, CT (06611).

PAY & SCHEDULE
• Compensation: ${parsed.payRange} (W-2, Weekly Pay)
• Shift: Full-Time · Monday – Friday, 7:00 AM – 5:00 PM
• Service Area: Trumbull, Fairfield, Shelton, Monroe, Westport & Greenwich, CT

REQUIRED QUALIFICATIONS (VERIFIED BY QUICK-APPLY)
• ${parsed.licenses.join('\n• ')}
• Valid Connecticut Driver’s License (Clean Record)
• Strong diagnostic skills and clean residential workmanship

BENEFITS INCLUDED
• ${parsed.keyPerks.join('\n• ')}
• Direct mentorship & zero corporate red tape — work directly with owner Matt Villegas

WHY TECHS STAY AT MVP
We are a 4th-generation local Trumbull mechanical shop — never private-equity owned. We invest in stocked vans, modern diagnostic tools, and steady year-round residential service.`,
    hashtagsOrTags: ['Indeed Quick Apply', 'ZIP 06611', ...parsed.licenses, 'Full-Time W-2'],
    algorithmScore: 96,
    algorithmWhy:
      'Indeed’s search ranker gives an immediate +42% impression boost to listings with explicit hourly wage figures in the title, structured CT license strings (S-2/D-2/P-2/EPA 608), and ≤4 Quick-Apply screening questions that filter out unqualified clicks before Matt sees them.',
    signals: [
      { label: 'Title Salary + License Indexing', detail: 'Matches exact CT technician search queries ("CT S-2", "$42/hr", "Trumbull")' },
      { label: 'Structured Benefit Tags', detail: 'Triggers Indeed’s filter badges (401k, Company Vehicle, Health Insurance)' },
      { label: 'Auto-Screening Gate', detail: 'Pins MVP’s 3–4 exact dealbreaker questions right inside Quick-Apply' },
      { label: 'Monday 6 AM Refresh Cadence', detail: 'Captures Sunday night / Monday morning frustrated-commuter searches' },
    ],
    bestTime: 'Monday · 6:00 AM EST',
    estimatedReach: '1,800 – 3,100 high-intent active job seekers',
    groups: cloneGroups('indeed'),
    status: 'ready',
  };

  const linkedinDraft: PlatformDraft = {
    platform: 'linkedin',
    platformLabel: 'LinkedIn Founder Post',
    badgeColor: '#0A66C2',
    headline: `Why great Fairfield County techs are walking away from private-equity vans (and what we’re building in Trumbull)`,
    body: `My great-grandfather started in this trade in 1923.

A hundred years later, something wild is happening across Connecticut: private equity firms are buying up local plumbing and HVAC shops—and turning skilled technicians into high-pressure salespeople.

The result? Great craftspeople burn out. Homeowners lose trust.

At MVP Plumbing & Heating in Trumbull, we’re building the exact opposite.

We’re hiring a **${parsed.title}** (${parsed.payRange}) who wants to be proud of every boiler wall, heat pump install, and service call they sign their name to.

What you get here:
→ ${parsed.keyPerks[0] || 'Stocked take-home service van'}
→ ${parsed.keyPerks[1] || 'Mon–Fri 7:00 AM – 5:00 PM'}
→ ${parsed.keyPerks[2] || 'Full medical + 401(k) match'}
→ Direct respect from a 4th-generation owner who knows the tools

If you hold your ${licenseStr}—or know a rockstar tech in Fairfield/New Haven County who deserves a better home—send me a confidential DM or text ${MVP_COMPANY.phone}.

(Full job link dropped in the first comment below 👇)`,
    hashtagsOrTags: ['#ConnecticutJobs', '#HVAC', '#SkilledTrades', '#FairfieldCounty', '#TrumbullCT'],
    algorithmScore: 93,
    algorithmWhy:
      'LinkedIn’s feed algorithm rewards short 1–2 line hook paragraphs ("See more" click rate) and penalizes outbound URLs in the main body. Placing the application link in Comment #1 and opening with Matt’s 1923 family story attracts passive senior technicians who aren’t actively checking Indeed.',
    signals: [
      { label: '2-Line Scroll-Stopper Hook', detail: 'Maximizes "See More" expansion rate — LinkedIn’s core distribution signal' },
      { label: 'Link-in-Comment Rule', detail: 'Avoids LinkedIn’s ~40% outbound link reach penalty' },
      { label: 'Passive Senior Tech Appeal', detail: 'Speaks directly to experienced S-2/P-2 pros unhappy at corporate shops' },
      { label: 'Confidential DM Invitation', detail: 'Removes fear of their current employer seeing a public application' },
    ],
    bestTime: 'Tuesday · 8:30 AM EST',
    estimatedReach: '2,400 – 4,500 local CT professionals',
    groups: cloneGroups('linkedin'),
    status: 'ready',
  };

  const localDraft: PlatformDraft = {
    platform: 'local',
    platformLabel: 'CT Local & Trade Boards',
    badgeColor: '#0E6BB5',
    headline: `${parsed.title} — ${parsed.payRange} — Trumbull Family Shop (Immediate Opening)`,
    body: `MVP PLUMBING & HEATING, LLC · 383 UNITY RD, TRUMBULL, CT 06611
Direct Owner Line: ${MVP_COMPANY.phone} | ${MVP_COMPANY.email}

POSITION: ${parsed.title}
PAY: ${parsed.payRange} (W-2, Weekly Direct Deposit)
CREDENTIALS: ${licenseStr}
HOURS: Mon–Fri 7:00 AM – 5:00 PM (Year-round steady work)

STRAIGHT TALK:
We are a 5.0-star, 4th-generation family-owned plumbing & heating company in Trumbull serving Fairfield County. No corporate games, no pushy sales quotas—just clean residential craft, stocked vans, full benefits, and a respectful crew.

${isApprentice ? 'NOTE FOR PORTER & CHESTER / LINCOLN TECH / BULLARD-HAVENS GRADS:\nWe officially sponsor and log CTDOL apprenticeship hours toward your Connecticut S-2 or P-2 license.\n\n' : ''}TO APPLY (30 SECONDS):
Text or call Matt Villegas directly at ${MVP_COMPANY.phone} with your name, town, and CT license status.`,
    hashtagsOrTags: ['Craigslist Fairfield CT', 'CHCC / CT-PHCC', 'Porter & Chester Stratford', 'Lincoln Tech Shelton'],
    algorithmScore: 92,
    algorithmWhy:
      'Veteran Fairfield County tradespeople still check Craigslist Skilled Trades at 6:30 AM, while trade school career offices (Porter & Chester Stratford & Lincoln Tech Shelton — both 10 mins from Trumbull) place motivated EPA 608 grads directly into local shops.',
    signals: [
      { label: 'Plain-Text No-Fluff Format', detail: 'Outperforms HTML flyers on Craigslist Fairfield County' },
      { label: '10-Minute Trade School Pipeline', detail: 'Directly taps Stratford & Shelton HVAC cohorts before competitors' },
      { label: 'CHCC / CT-PHCC Alignment', detail: 'Formatted to Connecticut licensing board standards (CTDOL)' },
      { label: 'Direct Cell Text-to-Apply', detail: 'Converts veteran techs who don’t keep an updated PDF resume' },
    ],
    bestTime: 'Mon / Thu · 6:45 AM EST',
    estimatedReach: '1,400 – 2,600 targeted CT trade pros & grads',
    groups: cloneGroups('local'),
    status: 'ready',
  };

  return [redditDraft, facebookDraft, indeedDraft, linkedinDraft, localDraft];
}
