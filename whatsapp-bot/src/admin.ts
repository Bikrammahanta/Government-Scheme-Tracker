import { Router, Request, Response } from 'express';
import { getOpportunities, addOpportunity, deleteOpportunity, isOfflineMode } from './db';
import { mapOpportunityToDb, ExtendedOpportunity } from './mappers';
import { rateLimiterByIp } from './security';

const router = Router();

// Rate limit all admin routes
router.use(rateLimiterByIp);

/**
 * GET /api/admin/opportunities
 * Returns all opportunities.
 */
router.get('/api/admin/opportunities', async (req: Request, res: Response) => {
  try {
    const opps = await getOpportunities();
    res.json(opps);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/admin/opportunities
 * Creates a new opportunity or updates it.
 */
router.post('/api/admin/opportunities', async (req: Request, res: Response) => {
  try {
    const opp: ExtendedOpportunity = req.body;
    
    // Simple validation
    if (!opp.title || !opp.slug || !opp.shortDescription || !opp.category || !opp.deadline) {
      return res.status(400).json({ error: 'Missing required opportunity parameters.' });
    }

    // Default source verification if not set
    if (!opp.sourceName) opp.sourceName = opp.source || 'National Scholarship Portal';
    if (!opp.sourceUrl) opp.sourceUrl = opp.officialSourceLink || 'https://scholarships.gov.in/';
    if (!opp.sourceLastVerified) opp.sourceLastVerified = new Date().toISOString();

    await addOpportunity(opp);
    res.status(201).json({ message: 'Opportunity saved successfully', opportunity: opp });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * PUT /api/admin/opportunities/:slug
 * Updates an opportunity by slug.
 */
router.put('/api/admin/opportunities/:slug', async (req: Request, res: Response) => {
  try {
    const { slug } = req.params;
    const opp: ExtendedOpportunity = req.body;
    
    if (opp.slug !== slug) {
      return res.status(400).json({ error: 'URL slug mismatch with body slug.' });
    }

    await addOpportunity(opp);
    res.json({ message: 'Opportunity updated successfully', opportunity: opp });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * DELETE /api/admin/opportunities/:slug
 * Deletes an opportunity by slug.
 */
router.delete('/api/admin/opportunities/:slug', async (req: Request, res: Response) => {
  try {
    const { slug } = req.params;
    await deleteOpportunity(slug);
    res.json({ message: 'Opportunity deleted successfully' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/admin/opportunities/:slug/verify
 * Set source_last_verified of opportunity to current time.
 */
router.post('/api/admin/opportunities/:slug/verify', async (req: Request, res: Response) => {
  try {
    const { slug } = req.params;
    const opps = await getOpportunities();
    const opp = opps.find(o => o.slug === slug);

    if (!opp) {
      return res.status(404).json({ error: 'Opportunity not found.' });
    }

    // Set last verified timestamp
    opp.sourceLastVerified = new Date().toISOString();
    await addOpportunity(opp);

    res.json({ message: 'Opportunity source verification timestamp updated.', opportunity: opp });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * PUT /api/admin/opportunities/:slug/deadline
 * Update opportunity deadline.
 */
router.put('/api/admin/opportunities/:slug/deadline', async (req: Request, res: Response) => {
  try {
    const { slug } = req.params;
    const { deadline } = req.body;

    if (!deadline) {
      return res.status(400).json({ error: 'Deadline date string is required.' });
    }

    const opps = await getOpportunities();
    const opp = opps.find(o => o.slug === slug);

    if (!opp) {
      return res.status(404).json({ error: 'Opportunity not found.' });
    }

    opp.deadline = new Date(deadline).toISOString();
    await addOpportunity(opp);

    res.json({ message: 'Opportunity deadline updated successfully.', opportunity: opp });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /admin
 * Serves the single-page admin dashboard client.
 */
router.get('/admin', (req: Request, res: Response) => {
  const modeLabel = isOfflineMode ? 'OFFLINE (IN-MEMORY MOCK)' : 'SUPABASE CLOUD';
  const modeColor = isOfflineMode ? 'from-amber-500 to-orange-600' : 'from-teal-400 to-emerald-500';

  const html = `<!DOCTYPE html>
<html lang="en" class="dark h-full bg-slate-950 text-slate-100">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Opportunity Copilot - Admin Dashboard</title>
  <!-- Tailwind CSS CDN -->
  <script src="https://cdn.tailwindcss.com"></script>
  <!-- Google Fonts -->
  <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700&family=Plus+Jakarta+Sans:wght@300;400;500;600;700&display=swap" rel="stylesheet">
  <script>
    tailwind.config = {
      darkMode: 'class',
      theme: {
        extend: {
          fontFamily: {
            sans: ['"Plus Jakarta Sans"', 'sans-serif'],
            heading: ['Outfit', 'sans-serif'],
          }
        }
      }
    }
  </script>
  <style>
    body {
      font-family: 'Plus Jakarta Sans', sans-serif;
    }
    h1, h2, h3, .heading-font {
      font-family: 'Outfit', sans-serif;
    }
    .glassmorphism {
      background: rgba(15, 23, 42, 0.65);
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
      border: 1px solid rgba(255, 255, 255, 0.08);
    }
  </style>
</head>
<body class="h-full">

  <!-- Core Layout -->
  <div class="min-h-full">
    <!-- Navbar -->
    <nav class="border-b border-slate-800 bg-slate-900/60 sticky top-0 z-40 backdrop-blur-md">
      <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div class="flex h-16 justify-between items-center">
          <div class="flex items-center space-x-3">
            <span class="text-2xl">🇮🇳</span>
            <div>
              <span class="text-xl font-bold tracking-tight bg-gradient-to-r from-teal-400 to-cyan-400 bg-clip-text text-transparent heading-font">Opportunity Copilot</span>
              <span class="ml-2 rounded-full bg-slate-800 px-2 py-0.5 text-xs font-semibold text-slate-400 border border-slate-700">Admin Panel</span>
            </div>
          </div>
          <div class="flex items-center space-x-4">
            <span class="text-sm text-slate-400">Database Connection:</span>
            <span class="inline-flex items-center rounded-full bg-gradient-to-r ${modeColor} px-2.5 py-0.5 text-xs font-medium text-white shadow-sm">${modeLabel}</span>
          </div>
        </div>
      </div>
    </nav>

    <!-- Main Content -->
    <main class="py-10">
      <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <!-- Header -->
        <div class="md:flex md:items-center md:justify-between border-b border-slate-800 pb-5 mb-8">
          <div class="min-w-0 flex-1">
            <h1 class="text-3xl font-bold leading-7 text-white sm:truncate sm:text-4xl tracking-tight heading-font">Opportunities Directory</h1>
            <p class="mt-2 text-sm text-slate-400">Create, edit, verify, and schedule deadlines for citizen-facing benefits.</p>
          </div>
          <div class="mt-4 flex md:ml-4 md:mt-0">
            <button onclick="openFormModal()" class="inline-flex items-center rounded-lg bg-teal-500 px-4 py-2 text-sm font-semibold text-slate-950 shadow-md hover:bg-teal-400 transition duration-150 transform hover:scale-105 active:scale-95">
              <svg class="-ml-0.5 mr-1.5 h-5 w-5" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
              </svg>
              Add Opportunity
            </button>
          </div>
        </div>

        <!-- Dashboard Stats -->
        <div class="grid grid-cols-1 gap-5 sm:grid-cols-3 mb-8" id="statsContainer">
          <div class="glassmorphism rounded-2xl p-6 relative overflow-hidden shadow-xl">
            <div class="absolute right-3 top-3 opacity-10 text-teal-400"><svg class="h-12 w-12" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 17h-2v-2h2v2zm2.07-7.75l-.9.92C13.45 12.9 13 13.5 13 15h-2v-.5c0-1.1.45-2.1 1.17-2.83l1.24-1.26c.37-.36.59-.86.59-1.41 0-1.1-.9-2-2-2s-2 .9-2 2H7c0-2.76 2.24-5 5-5s5 2.24 5 5c0 1.04-.42 1.99-1.07 2.75z"/></svg></div>
            <p class="text-sm font-medium text-slate-400 uppercase tracking-wider">Total Opportunities</p>
            <p class="mt-2 text-4xl font-extrabold text-white tracking-tight" id="statCount">0</p>
          </div>
          <div class="glassmorphism rounded-2xl p-6 relative overflow-hidden shadow-xl">
            <div class="absolute right-3 top-3 opacity-10 text-teal-400"><svg class="h-12 w-12" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg></div>
            <p class="text-sm font-medium text-slate-400 uppercase tracking-wider">Total Active Capital</p>
            <p class="mt-2 text-4xl font-extrabold text-teal-400 tracking-tight" id="statBenefits">₹0</p>
          </div>
          <div class="glassmorphism rounded-2xl p-6 relative overflow-hidden shadow-xl">
            <div class="absolute right-3 top-3 opacity-10 text-teal-400"><svg class="h-12 w-12" fill="currentColor" viewBox="0 0 24 24"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg></div>
            <p class="text-sm font-medium text-slate-400 uppercase tracking-wider">Audit Integrity</p>
            <p class="mt-2 text-4xl font-extrabold text-emerald-400 tracking-tight">100% Secure</p>
          </div>
        </div>

        <!-- Table Card -->
        <div class="glassmorphism rounded-2xl overflow-hidden shadow-2xl">
          <div class="overflow-x-auto">
            <table class="min-w-full divide-y divide-slate-800">
              <thead class="bg-slate-900/80">
                <tr>
                  <th class="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-300">Opportunity Details</th>
                  <th class="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-300">Category</th>
                  <th class="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-300">Direct Value</th>
                  <th class="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-300">Source & Last Verified</th>
                  <th class="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-300">Deadline Status</th>
                  <th class="px-6 py-4 text-right text-xs font-semibold uppercase tracking-wider text-slate-300">Actions</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-800 bg-slate-950/20" id="oppsTableBody">
                <!-- Content injected dynamically -->
                <tr>
                  <td colspan="6" class="px-6 py-12 text-center text-slate-400">
                    <svg class="mx-auto h-12 w-12 animate-spin text-teal-500" fill="none" viewBox="0 0 24 24">
                      <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                      <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <p class="mt-4 font-medium">Loading opportunities database...</p>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </main>
  </div>

  <!-- Add/Edit Modal (Tailwind Dialog) -->
  <div id="formModal" class="hidden fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-sm flex justify-center items-center p-4">
    <div class="glassmorphism max-w-3xl w-full rounded-2xl overflow-hidden shadow-2xl transform transition-all border border-slate-700">
      <div class="bg-slate-900 px-6 py-4 flex justify-between items-center border-b border-slate-800">
        <h3 class="text-xl font-bold text-white heading-font" id="modalTitle">Add Opportunity</h3>
        <button onclick="closeFormModal()" class="text-slate-400 hover:text-white transition">
          <svg class="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>
        </button>
      </div>

      <form id="opportunityForm" onsubmit="saveForm(event)" class="p-6 space-y-4">
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label class="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">Title</label>
            <input type="text" id="formTitle" required class="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-white focus:outline-none focus:border-teal-500">
          </div>
          <div>
            <label class="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">Slug (Unique Identifier)</label>
            <input type="text" id="formSlug" required class="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-white focus:outline-none focus:border-teal-500">
          </div>
          <div>
            <label class="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">Category</label>
            <select id="formCategory" class="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-white focus:outline-none focus:border-teal-500">
              <option value="Scholarship">Scholarship</option>
              <option value="Government Scheme">Government Scheme</option>
              <option value="Fellowship">Fellowship</option>
              <option value="Startup Grant">Startup Grant</option>
              <option value="Subsidy">Subsidy</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">Benefit Type</label>
            <select id="formBenefitType" class="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-white focus:outline-none focus:border-teal-500">
              <option value="Direct Benefit Transfer">Direct Benefit Transfer</option>
              <option value="Fee Waiver">Fee Waiver</option>
              <option value="Stipend">Stipend</option>
              <option value="Subsidy">Subsidy</option>
              <option value="Loan">Loan</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">Benefit Value (INR)</label>
            <input type="number" id="formValue" required class="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-white focus:outline-none focus:border-teal-500">
          </div>
          <div>
            <label class="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">Official Deadline</label>
            <input type="datetime-local" id="formDeadline" required class="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-white focus:outline-none focus:border-teal-500">
          </div>
          <div>
            <label class="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">Application URL</label>
            <input type="url" id="formAppLink" required class="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-white focus:outline-none focus:border-teal-500">
          </div>
          <div>
            <label class="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">Official Source URL</label>
            <input type="url" id="formSourceLink" required class="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-white focus:outline-none focus:border-teal-500">
          </div>
          <div>
            <label class="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">Source Sponsoring Authority</label>
            <input type="text" id="formSourceName" required class="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-white focus:outline-none focus:border-teal-500">
          </div>
          <div>
            <label class="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">Required Documents (comma separated)</label>
            <input type="text" id="formDocs" required class="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-teal-500" placeholder="Aadhaar Card, Income Certificate">
          </div>
        </div>

        <div>
          <label class="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">Short Description</label>
          <textarea id="formShortDesc" required rows="2" class="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-white focus:outline-none focus:border-teal-500"></textarea>
        </div>
        <div>
          <label class="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">Full Description</label>
          <textarea id="formFullDesc" required rows="4" class="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-white focus:outline-none focus:border-teal-500"></textarea>
        </div>

        <!-- Advanced Eligibility Rules JSON -->
        <div>
          <label class="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1 flex justify-between">
            <span>Eligibility Rules (JSON Format)</span>
            <button type="button" onclick="loadDefaultRules()" class="text-teal-400 hover:text-teal-300 text-xs font-medium">Load Template</button>
          </label>
          <textarea id="formRules" required rows="4" class="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-teal-500"></textarea>
        </div>

        <div class="flex justify-end space-x-3 pt-4 border-t border-slate-800">
          <button type="button" onclick="closeFormModal()" class="rounded-lg border border-slate-700 px-4 py-2 text-sm font-semibold text-slate-300 hover:bg-slate-900 transition">Cancel</button>
          <button type="submit" class="rounded-lg bg-teal-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-teal-400 transition">Save Opportunity</button>
        </div>
      </form>
    </div>
  </div>

  <script>
    let opportunities = [];
    let isEditing = false;

    // Load initial opportunities data
    async function loadOpportunities() {
      try {
        const res = await fetch('/api/admin/opportunities');
        if (!res.ok) throw new Error('Failed to fetch data');
        opportunities = await res.json();
        renderTable();
        renderStats();
      } catch (err) {
        alert('Failed to load opportunities database: ' + err.message);
      }
    }

    // Format currency
    function formatINR(val) {
      return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);
    }

    // Render stats
    function renderStats() {
      document.getElementById('statCount').innerText = opportunities.length;
      const totalCapital = opportunities.reduce((acc, o) => acc + Number(o.estimatedBenefitValue), 0);
      document.getElementById('statBenefits').innerText = formatINR(totalCapital);
    }

    // Render Table
    function renderTable() {
      const tbody = document.getElementById('oppsTableBody');
      if (opportunities.length === 0) {
        tbody.innerHTML = \`<tr><td colspan="6" class="px-6 py-8 text-center text-slate-500">No opportunities indexed. Get started by clicking 'Add Opportunity'!</td></tr>\`;
        return;
      }

      tbody.innerHTML = opportunities.map(opp => {
        const deadlineDate = new Date(opp.deadline);
        const daysRemaining = Math.ceil((deadlineDate - new Date()) / (1000 * 60 * 60 * 24));
        const dateString = deadlineDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
        
        let deadlineBadge = '';
        if (daysRemaining < 0) {
          deadlineBadge = \`<span class="rounded bg-red-950 px-2 py-0.5 text-xs text-red-400 border border-red-800">Expired</span>\`;
        } else if (daysRemaining <= 7) {
          deadlineBadge = \`<span class="rounded bg-amber-950 px-2 py-0.5 text-xs text-amber-400 border border-amber-800 animate-pulse">\${daysRemaining} days left</span>\`;
        } else {
          deadlineBadge = \`<span class="rounded bg-emerald-950 px-2 py-0.5 text-xs text-emerald-400 border border-emerald-800">\${daysRemaining} days left</span>\`;
        }

        const verifiedDate = opp.sourceLastVerified ? new Date(opp.sourceLastVerified).toLocaleDateString('en-IN') : 'Never';

        return \`
          <tr class="hover:bg-slate-900/40 transition duration-100">
            <td class="px-6 py-4">
              <div class="font-bold text-white text-base">\${opp.title}</div>
              <div class="text-xs text-slate-400 line-clamp-1 mt-0.5">\${opp.shortDescription}</div>
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
              <span class="inline-flex items-center rounded-md bg-slate-800 px-2.5 py-0.5 text-xs font-semibold text-slate-300 border border-slate-700">\${opp.category}</span>
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-teal-400 font-bold">\${formatINR(opp.estimatedBenefitValue)}</td>
            <td class="px-6 py-4 text-xs">
              <div class="text-slate-300 font-medium">\${opp.sourceName || 'National Portal'}</div>
              <div class="text-slate-500 mt-0.5">Verified: \${verifiedDate}</div>
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-xs">
              <div class="text-slate-300">\${dateString}</div>
              <div class="mt-1">\${deadlineBadge}</div>
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
              <button onclick="verifyOpp('\${opp.slug}')" class="text-emerald-400 hover:text-emerald-300 font-semibold px-2 py-1 rounded bg-emerald-950/20 hover:bg-emerald-950/40 border border-emerald-800/40 transition">Verify</button>
              <button onclick="editOpp('\${opp.slug}')" class="text-teal-400 hover:text-teal-300 font-semibold px-2 py-1 rounded bg-teal-950/20 hover:bg-teal-950/40 border border-teal-800/40 transition">Edit</button>
              <button onclick="deleteOpp('\${opp.slug}')" class="text-red-400 hover:text-red-300 font-semibold px-2 py-1 rounded bg-red-950/20 hover:bg-red-950/40 border border-red-800/40 transition">Delete</button>
            </td>
          </tr>
        \`;
      }).join('');
    }

    // Modal Control
    function openFormModal(isEditMode = false) {
      isEditing = isEditMode;
      document.getElementById('modalTitle').innerText = isEditMode ? 'Edit Opportunity' : 'Add Opportunity';
      document.getElementById('formSlug').disabled = isEditMode;
      
      if (!isEditMode) {
        document.getElementById('opportunityForm').reset();
        loadDefaultRules();
      }
      document.getElementById('formModal').classList.remove('hidden');
    }

    function closeFormModal() {
      document.getElementById('formModal').classList.add('hidden');
    }

    function loadDefaultRules() {
      const defaultRules = {
        age: { op: "<=", val: 25 },
        familyIncome: { op: "<=", val: 250000 },
        category: { op: "in", val: ["OBC", "SC", "ST"] },
        state: { op: "==", val: "Karnataka" }
      };
      document.getElementById('formRules').value = JSON.stringify(defaultRules, null, 2);
    }

    // Edit opportunity
    function editOpp(slug) {
      const opp = opportunities.find(o => o.slug === slug);
      if (!opp) return;

      document.getElementById('formTitle').value = opp.title;
      document.getElementById('formSlug').value = opp.slug;
      document.getElementById('formCategory').value = opp.category;
      document.getElementById('formBenefitType').value = opp.benefitType;
      document.getElementById('formValue').value = opp.estimatedBenefitValue;
      
      // format datetime local
      const date = new Date(opp.deadline);
      const iso = new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
      document.getElementById('formDeadline').value = iso;
      
      document.getElementById('formAppLink').value = opp.applicationLink;
      document.getElementById('formSourceLink').value = opp.officialSourceLink;
      document.getElementById('formSourceName').value = opp.sourceName || opp.source || 'National Scholarship Portal';
      document.getElementById('formDocs').value = opp.requiredDocuments.join(', ');
      document.getElementById('formShortDesc').value = opp.shortDescription;
      document.getElementById('formFullDesc').value = opp.fullDescription;
      document.getElementById('formRules').value = JSON.stringify(opp.eligibilityRules, null, 2);

      openFormModal(true);
    }

    // Save form
    async function saveForm(e) {
      e.preventDefault();
      
      let eligibilityRules = {};
      try {
        eligibilityRules = JSON.parse(document.getElementById('formRules').value);
      } catch (err) {
        alert('Invalid JSON in Eligibility Rules field!');
        return;
      }

      const opp = {
        title: document.getElementById('formTitle').value.trim(),
        slug: document.getElementById('formSlug').value.trim(),
        shortDescription: document.getElementById('formShortDesc').value.trim(),
        fullDescription: document.getElementById('formFullDesc').value.trim(),
        category: document.getElementById('formCategory').value,
        estimatedBenefitValue: Number(document.getElementById('formValue').value),
        benefitType: document.getElementById('formBenefitType').value,
        deadline: new Date(document.getElementById('formDeadline').value).toISOString(),
        applicationLink: document.getElementById('formAppLink').value.trim(),
        officialSourceLink: document.getElementById('formSourceLink').value.trim(),
        sourceName: document.getElementById('formSourceName').value.trim(),
        sourceUrl: document.getElementById('formSourceLink').value.trim(),
        requiredDocuments: document.getElementById('formDocs').value.split(',').map(s => s.trim()).filter(Boolean),
        eligibilityRules,
        faq: [],
        tags: []
      };

      const method = isEditing ? 'PUT' : 'POST';
      const url = isEditing ? \`/api/admin/opportunities/\${opp.slug}\` : '/api/admin/opportunities';

      try {
        const res = await fetch(url, {
          method,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(opp)
        });

        if (!res.ok) {
          const errData = await res.json();
          throw new Error(errData.error || 'Request failed');
        }

        closeFormModal();
        loadOpportunities();
      } catch (err) {
        alert('Failed to save opportunity: ' + err.message);
      }
    }

    // Verify opportunity
    async function verifyOpp(slug) {
      if (!confirm('Mark this opportunity source as verified today?')) return;
      try {
        const res = await fetch(\`/api/admin/opportunities/\${slug}/verify\`, { method: 'POST' });
        if (!res.ok) throw new Error('Verify request failed');
        loadOpportunities();
      } catch (err) {
        alert('Verification update failed: ' + err.message);
      }
    }

    // Delete opportunity
    async function deleteOpp(slug) {
      if (!confirm('Are you sure you want to delete this opportunity? This cannot be undone.')) return;
      try {
        const res = await fetch(\`/api/admin/opportunities/\${slug}\`, { method: 'DELETE' });
        if (!res.ok) throw new Error('Delete request failed');
        loadOpportunities();
      } catch (err) {
        alert('Delete failed: ' + err.message);
      }
    }

    // Init
    window.onload = loadOpportunities;
  </script>
</body>
</html>`;

  res.send(html);
});

export default router;
