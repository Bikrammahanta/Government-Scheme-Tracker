'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/navbar';
import { 
  getAllOpportunities, 
  addOrUpdateOpportunity, 
  deleteOpportunity, 
  verifyOpportunity, 
  updateOpportunityDeadline,
  resetAllOpportunities
} from '@/lib/opportunities-store';
import { Opportunity, EligibilityRules } from '@/lib/types';
import { 
  Plus, 
  Edit, 
  Trash2, 
  CheckCircle, 
  Calendar, 
  ArrowLeft, 
  ExternalLink, 
  ShieldCheck, 
  Clock, 
  FileText, 
  Sparkles, 
  Search, 
  Database,
  RefreshCw,
  Info,
  X
} from 'lucide-react';

const STATES_IN = [
  'All India', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 
  'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 
  'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 
  'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 
  'Uttarakhand', 'West Bengal', 'Delhi', 'Jammu & Kashmir', 'Ladakh', 'Puducherry'
];

const CATEGORY_OPTIONS = [
  'Scholarship', 'Government Job', 'Government Scheme', 'Subsidy', 'Fellowship', 'Startup Grant', 'Internship', 'Pension Scheme', 'Skill Program'
];

export default function AdminDashboard() {
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  
  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingOpp, setEditingOpp] = useState<Opportunity | null>(null);
  
  // Form states
  const [formTitle, setFormTitle] = useState('');
  const [formCategory, setFormCategory] = useState('Scholarship');
  const [formShortDesc, setFormShortDesc] = useState('');
  const [formFullDesc, setFormFullDesc] = useState('');
  const [formBenefitValue, setFormBenefitValue] = useState(0);
  const [formBenefitType, setFormBenefitType] = useState('Direct Benefit Transfer');
  const [formDeadline, setFormDeadline] = useState('');
  const [formOfficialLink, setFormOfficialLink] = useState('');
  const [formSource, setFormSource] = useState('');
  const [formRequiredDocs, setFormRequiredDocs] = useState('Aadhaar Card');
  const [formTags, setFormTags] = useState('');
  
  // Rule conditions form states
  const [ruleState, setRuleState] = useState('All India');
  const [ruleAgeMin, setRuleAgeMin] = useState('');
  const [ruleAgeMax, setRuleAgeMax] = useState('');
  const [ruleIncomeLimit, setRuleIncomeLimit] = useState('');
  const [ruleEducation, setRuleEducation] = useState('');
  const [ruleCategory, setRuleCategory] = useState('');
  const [ruleGender, setRuleGender] = useState('All');

  // Load and refresh state
  const refreshOpportunities = () => {
    setOpportunities(getAllOpportunities());
  };

  useEffect(() => {
    refreshOpportunities();
  }, []);

  // Format currency
  const formatINR = (value: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(value);
  };

  // Format date helper
  const formatDate = (isoString: string) => {
    if (!isoString) return 'No Date';
    const date = new Date(isoString);
    return date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  // Handle verify action
  const handleVerify = (id: string) => {
    verifyOpportunity(id);
    refreshOpportunities();
  };

  // Handle delete action
  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this opportunity?')) {
      deleteOpportunity(id);
      refreshOpportunities();
    }
  };

  // Handle reset to default mock opportunities
  const handleResetDefaults = () => {
    if (confirm('Are you sure you want to reset all customizations and restore default opportunities? This will clear custom admin data.')) {
      resetAllOpportunities();
      refreshOpportunities();
    }
  };

  // Open modal for adding
  const handleOpenAddModal = () => {
    setEditingOpp(null);
    setFormTitle('');
    setFormCategory('Scholarship');
    setFormShortDesc('');
    setFormFullDesc('');
    setFormBenefitValue(0);
    setFormBenefitType('Direct Benefit Transfer');
    setFormDeadline(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]);
    setFormOfficialLink('https://scholarships.gov.in/');
    setFormSource('National Scholarship Portal, Govt of India');
    setFormRequiredDocs('Aadhaar Card, Income Certificate, Caste Certificate, Marksheet');
    setFormTags('Education Support, Students');
    
    // Reset rules
    setRuleState('All India');
    setRuleAgeMin('');
    setRuleAgeMax('');
    setRuleIncomeLimit('');
    setRuleEducation('Undergraduate');
    setRuleCategory('');
    setRuleGender('All');
    
    setIsModalOpen(true);
  };

  // Open modal for editing
  const handleOpenEditModal = (opp: Opportunity) => {
    setEditingOpp(opp);
    setFormTitle(opp.title);
    setFormCategory(opp.category);
    setFormShortDesc(opp.shortDescription);
    setFormFullDesc(opp.fullDescription);
    setFormBenefitValue(opp.estimatedBenefitValue);
    setFormBenefitType(opp.benefitType);
    setFormDeadline(opp.deadline ? new Date(opp.deadline).toISOString().split('T')[0] : '');
    setFormOfficialLink(opp.officialSourceLink);
    setFormSource(opp.source);
    setFormRequiredDocs(opp.requiredDocuments.join(', '));
    setFormTags(opp.tags.join(', '));

    // Parse rules
    const rules = opp.eligibilityRules;
    setRuleState(rules.state ? String(rules.state.val) : 'All India');
    
    // Age
    if (rules.age && Array.isArray(rules.age.val) && rules.age.val.length > 0) {
      setRuleAgeMin(String(Math.min(...rules.age.val.map(Number))));
      setRuleAgeMax(String(Math.max(...rules.age.val.map(Number))));
    } else if (rules.age) {
      if (rules.age.op === '>=') setRuleAgeMin(String(rules.age.val));
      if (rules.age.op === '<=') setRuleAgeMax(String(rules.age.val));
      if (rules.age.op === '==') {
        setRuleAgeMin(String(rules.age.val));
        setRuleAgeMax(String(rules.age.val));
      }
    } else {
      setRuleAgeMin('');
      setRuleAgeMax('');
    }

    setRuleIncomeLimit(rules.familyIncome ? String(rules.familyIncome.val) : '');
    
    setRuleEducation(
      rules.educationLevel
        ? (Array.isArray(rules.educationLevel.val) ? rules.educationLevel.val.join(', ') : String(rules.educationLevel.val))
        : ''
    );
    
    setRuleCategory(
      rules.category
        ? (Array.isArray(rules.category.val) ? rules.category.val.join(', ') : String(rules.category.val))
        : ''
    );

    setRuleGender(rules.gender ? String(rules.gender.val) : 'All');

    setIsModalOpen(true);
  };

  // Handle Form Submit
  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle || !formDeadline) return;

    const slug = editingOpp ? editingOpp.slug : formTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const id = editingOpp ? editingOpp.id : slug;

    // Construct Eligibility Rules
    const eligibilityRules: EligibilityRules = {};
    
    if (ruleState && ruleState !== 'All India') {
      eligibilityRules.state = { op: '==', val: ruleState };
    }

    if (ruleAgeMin || ruleAgeMax) {
      const min = ruleAgeMin ? Number(ruleAgeMin) : 1;
      const max = ruleAgeMax ? Number(ruleAgeMax) : 120;
      const allowedAges = [];
      for (let a = min; a <= max; a++) {
        allowedAges.push(a);
      }
      eligibilityRules.age = { op: 'in', val: allowedAges };
    }

    if (ruleIncomeLimit) {
      eligibilityRules.familyIncome = { op: '<=', val: Number(ruleIncomeLimit) };
    }

    if (ruleEducation) {
      const list = ruleEducation.split(',').map(s => s.trim()).filter(Boolean);
      if (list.length > 0) {
        eligibilityRules.educationLevel = { op: 'in', val: list };
      }
    }

    if (ruleCategory) {
      const list = ruleCategory.split(',').map(s => s.trim()).filter(Boolean);
      if (list.length > 0) {
        eligibilityRules.category = { op: 'in', val: list };
      }
    }

    if (ruleGender && ruleGender !== 'All') {
      eligibilityRules.gender = { op: '==', val: ruleGender };
    }

    const savedOpp: Opportunity = {
      id,
      title: formTitle,
      slug,
      shortDescription: formShortDesc || formFullDesc.substring(0, 150),
      fullDescription: formFullDesc,
      category: formCategory,
      estimatedBenefitValue: Number(formBenefitValue),
      benefitType: formBenefitType,
      deadline: new Date(formDeadline).toISOString(),
      applicationLink: formOfficialLink,
      officialSourceLink: formOfficialLink,
      requiredDocuments: formRequiredDocs.split(',').map(d => d.trim()).filter(Boolean),
      eligibilityRules,
      faq: editingOpp?.faq || [
        { question: `Who can apply for ${formTitle}?`, answer: `Citizens satisfying the eligibility criteria listed above.` }
      ],
      tags: formTags.split(',').map(t => t.trim()).filter(Boolean),
      source: formSource || 'Government of India'
    };

    // Store in source verification property if needed
    (savedOpp as any).sourceName = formSource;
    (savedOpp as any).sourceUrl = formOfficialLink;
    (savedOpp as any).sourceLastVerified = editingOpp ? (editingOpp as any).sourceLastVerified || new Date().toISOString() : new Date().toISOString();

    addOrUpdateOpportunity(savedOpp);
    refreshOpportunities();
    setIsModalOpen(false);
  };

  // Filter opportunities based on search and category
  const filteredOpps = opportunities.filter(opp => {
    const matchesSearch = opp.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          opp.shortDescription.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          opp.source.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesCategory = selectedCategory === 'All' || opp.category === selectedCategory;
    
    return matchesSearch && matchesCategory;
  });

  const totalCapital = filteredOpps.reduce((sum, opp) => sum + opp.estimatedBenefitValue, 0);
  const categoriesCount = Array.from(new Set(opportunities.map(o => o.category))).length;
  const statesCount = Array.from(new Set(opportunities.map(o => o.eligibilityRules.state ? String(o.eligibilityRules.state.val) : 'All India'))).length;

  return (
    <div className="flex flex-col min-h-screen bg-slate-950 text-slate-100">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        
        {/* Header Back Link */}
        <div>
          <Link 
            href="/dashboard" 
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-slate-200 transition cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Citizen Dashboard
          </Link>
        </div>

        {/* Hero Title Area */}
        <div className="md:flex md:items-center md:justify-between border-b border-slate-800 pb-5 gap-4">
          <div className="min-w-0 flex-1">
            <h1 className="text-3xl font-extrabold tracking-tight text-white flex items-center gap-2">
              Opportunity Copilot Admin <ShieldCheck className="h-7 w-7 text-indigo-500" />
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1.5">
              CRUD Operations, Source Verification Audit Trails, and Universal Eligibility engine managers.
            </p>
          </div>
          
          <div className="mt-4 flex flex-wrap gap-2 md:mt-0">
            <button
              onClick={handleResetDefaults}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/50 text-xs font-semibold px-4 py-2 hover:bg-slate-900 hover:text-white transition cursor-pointer text-slate-300"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Reset Default Mock
            </button>

            <button
              onClick={handleOpenAddModal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-black text-white hover:bg-indigo-500 transition shadow-lg shadow-indigo-600/20 cursor-pointer"
            >
              <Plus className="h-4 w-4" /> Add Opportunity
            </button>
          </div>
        </div>

        {/* Stats Block */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-5 space-y-1 relative overflow-hidden">
            <span className="block text-[9px] uppercase font-bold text-slate-500 tracking-wider">Total Opportunities</span>
            <div className="text-2xl font-black text-white">{opportunities.length}</div>
            <span className="block text-[10px] text-slate-400 font-medium">{filteredOpps.length} Active in current filter</span>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-5 space-y-1">
            <span className="block text-[9px] uppercase font-bold text-slate-500 tracking-wider">Estimated Support Value</span>
            <div className="text-2xl font-black text-emerald-400">{formatINR(totalCapital)}</div>
            <span className="block text-[10px] text-slate-400 font-medium">Accumulated matching funds</span>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-5 space-y-1">
            <span className="block text-[9px] uppercase font-bold text-slate-500 tracking-wider">Supported Categories</span>
            <div className="text-2xl font-black text-indigo-400">{categoriesCount}</div>
            <span className="block text-[10px] text-slate-400 font-medium">Distinct opportunity verticals</span>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-5 space-y-1">
            <span className="block text-[9px] uppercase font-bold text-slate-500 tracking-wider">Active Geographies</span>
            <div className="text-2xl font-black text-amber-500">{statesCount} States</div>
            <span className="block text-[10px] text-slate-400 font-medium">Including national scope</span>
          </div>
        </div>

        {/* Table Filters & Search */}
        <div className="flex flex-col sm:flex-row gap-4 items-center justify-between bg-slate-900/25 p-4 rounded-xl border border-slate-900">
          <div className="relative w-full sm:max-w-xs">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
            <input
              type="text"
              placeholder="Search index by keyword..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-lg border border-slate-800 bg-slate-950 pl-9 pr-4 py-2 text-xs font-medium text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
            <span className="text-[10px] uppercase font-bold text-slate-400 shrink-0">Vertical:</span>
            <button 
              onClick={() => setSelectedCategory('All')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 cursor-pointer ${
                selectedCategory === 'All' ? 'bg-indigo-600 text-white' : 'bg-slate-900/60 text-slate-400 hover:text-slate-200'
              }`}
            >
              All
            </button>
            {CATEGORY_OPTIONS.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 cursor-pointer ${
                  selectedCategory === cat ? 'bg-indigo-600 text-white' : 'bg-slate-900/60 text-slate-400 hover:text-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Table View */}
        <div className="rounded-xl border border-slate-900 bg-slate-900/10 overflow-hidden shadow-2xl">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-900 text-left">
              <thead className="bg-slate-900/40">
                <tr>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-slate-400">Opportunity Details</th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-slate-400">Target State</th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-slate-400">Benefit Amount</th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-slate-400">Deadline</th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-slate-400">Source Audit</th>
                  <th className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-wider text-slate-400">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900 bg-slate-950/20 text-xs">
                {filteredOpps.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                      <Database className="h-8 w-8 text-slate-700 mx-auto mb-2" />
                      No matching opportunities found. Add new ones or reset defaults!
                    </td>
                  </tr>
                ) : (
                  filteredOpps.map(opp => {
                    const lastVerified = (opp as any).sourceLastVerified || new Date().toISOString();
                    const targetState = opp.eligibilityRules.state ? String(opp.eligibilityRules.state.val) : 'All India';

                    return (
                      <tr key={opp.id} className="hover:bg-slate-900/20 transition">
                        <td className="px-6 py-4 space-y-1">
                          <div className="font-extrabold text-white text-sm line-clamp-1">{opp.title}</div>
                          <div className="flex items-center gap-2 text-[10px]">
                            <span className="rounded bg-slate-900 border border-slate-800 px-1.5 py-0.5 text-slate-400 font-bold uppercase">
                              {opp.category}
                            </span>
                            <span className="text-slate-500 line-clamp-1">Source: {opp.source}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-slate-300 font-medium">
                          {targetState}
                        </td>
                        <td className="px-6 py-4 font-black text-emerald-400">
                          {formatINR(opp.estimatedBenefitValue)}
                          <span className="block text-[10px] text-slate-500 font-normal">{opp.benefitType}</span>
                        </td>
                        <td className="px-6 py-4 font-semibold text-slate-300">
                          <div className="flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5 text-indigo-500" />
                            {formatDate(opp.deadline)}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-slate-400">
                          <div className="space-y-1">
                            <a 
                              href={opp.officialSourceLink} 
                              target="_blank" 
                              rel="noopener noreferrer" 
                              className="text-indigo-400 hover:underline inline-flex items-center gap-1 font-semibold"
                            >
                              Verify URL <ExternalLink className="h-3 w-3" />
                            </a>
                            <div className="text-[10px] text-slate-500 flex items-center gap-1">
                              <Clock className="h-3 w-3" /> Checked: {formatDate(lastVerified)}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleVerify(opp.id)}
                              className="inline-flex items-center gap-1 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-1 hover:bg-emerald-500/20 transition cursor-pointer font-bold text-[10px]"
                              title="Mark verified as of today"
                            >
                              <CheckCircle className="h-3.5 w-3.5" /> Verify
                            </button>
                            
                            <button
                              onClick={() => handleOpenEditModal(opp)}
                              className="p-1 rounded bg-slate-900 border border-slate-800 text-slate-400 hover:text-white transition cursor-pointer"
                              title="Edit Opportunity"
                            >
                              <Edit className="h-3.5 w-3.5" />
                            </button>
                            
                            <button
                              onClick={() => handleDelete(opp.id)}
                              className="p-1 rounded bg-red-950/20 border border-red-950/55 text-red-500 hover:bg-red-500/10 transition cursor-pointer"
                              title="Delete Opportunity"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {/* CRUD Add/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="relative w-full max-w-4xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl max-h-[90vh] overflow-y-auto flex flex-col">
            
            {/* Modal Title */}
            <div className="flex justify-between items-center px-6 py-4 border-b border-slate-800 shrink-0">
              <h3 className="text-lg font-black text-white flex items-center gap-2">
                {editingOpp ? 'Edit Opportunity' : 'Add Opportunity'} <Sparkles className="h-4 w-4 text-indigo-500" />
              </h3>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded text-slate-400 hover:text-white transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSave} className="p-6 space-y-6 overflow-y-auto">
              
              {/* Part 1: Basic Metadata */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold uppercase text-indigo-400 border-b border-slate-800 pb-1">1. Basic Metadata</h4>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1.5">Opportunity Title</label>
                    <input 
                      type="text" 
                      required
                      placeholder="e.g. PM Yashasvi Financial Aid Scheme"
                      value={formTitle} 
                      onChange={(e) => setFormTitle(e.target.value)}
                      className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1.5">Category (Vertical)</label>
                    <select
                      value={formCategory}
                      onChange={(e) => setFormCategory(e.target.value)}
                      className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    >
                      {CATEGORY_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1.5">Benefit Value (₹ / Year or Salary)</label>
                    <input 
                      type="number" 
                      required
                      value={formBenefitValue} 
                      onChange={(e) => setFormBenefitValue(Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1.5">Benefit Type</label>
                    <select
                      value={formBenefitType}
                      onChange={(e) => setFormBenefitType(e.target.value)}
                      className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    >
                      <option value="Direct Benefit Transfer">Direct Benefit Transfer</option>
                      <option value="Fee Waiver">Fee Waiver</option>
                      <option value="Stipend">Stipend</option>
                      <option value="Subsidy">Subsidy</option>
                      <option value="Loan">Loan</option>
                      <option value="Monthly Salary">Monthly Salary</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1.5">Application Deadline</label>
                    <input 
                      type="date" 
                      required
                      value={formDeadline} 
                      onChange={(e) => setFormDeadline(e.target.value)}
                      className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1.5">Short Description</label>
                  <input 
                    type="text" 
                    placeholder="Brief 1-sentence description..."
                    value={formShortDesc} 
                    onChange={(e) => setFormShortDesc(e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1.5">Full Detailed Description</label>
                  <textarea 
                    rows={4}
                    placeholder="Enter comprehensive scheme details, payouts, application procedures..."
                    value={formFullDesc} 
                    onChange={(e) => setFormFullDesc(e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              </div>

              {/* Part 2: Rules Engine Criteria mapping */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold uppercase text-indigo-400 border-b border-slate-800 pb-1">2. Target Eligibility Criteria (Universal Engine Rules)</h4>
                
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1.5">Target State</label>
                    <select
                      value={ruleState}
                      onChange={(e) => setRuleState(e.target.value)}
                      className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    >
                      {STATES_IN.map(st => <option key={st} value={st}>{st}</option>)}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1.5">Age Range Limit (Min - Max)</label>
                    <div className="flex items-center gap-2">
                      <input 
                        type="number" 
                        placeholder="Min (e.g. 18)"
                        value={ruleAgeMin} 
                        onChange={(e) => setRuleAgeMin(e.target.value)}
                        className="w-1/2 rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                      <span className="text-slate-500 text-xs">to</span>
                      <input 
                        type="number" 
                        placeholder="Max (e.g. 35)"
                        value={ruleAgeMax} 
                        onChange={(e) => setRuleAgeMax(e.target.value)}
                        className="w-1/2 rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1.5">Family Income Cap (₹ / Year)</label>
                    <input 
                      type="number" 
                      placeholder="e.g. 250000 (Omit for no limit)"
                      value={ruleIncomeLimit} 
                      onChange={(e) => setRuleIncomeLimit(e.target.value)}
                      className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1.5">Education Requirements (comma list)</label>
                    <input 
                      type="text" 
                      placeholder="e.g. Class 10, Undergraduate"
                      value={ruleEducation} 
                      onChange={(e) => setRuleEducation(e.target.value)}
                      className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1.5">Social Categories (comma list)</label>
                    <input 
                      type="text" 
                      placeholder="e.g. SC, ST, OBC (Leave empty for All)"
                      value={ruleCategory} 
                      onChange={(e) => setRuleCategory(e.target.value)}
                      className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1.5">Target Gender</label>
                    <select
                      value={ruleGender}
                      onChange={(e) => setRuleGender(e.target.value)}
                      className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    >
                      <option value="All">All Genders</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female Only</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Part 3: Sourcing & Documents */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold uppercase text-indigo-400 border-b border-slate-800 pb-1">3. Sources & Documentation Verification</h4>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1.5">Official Source Name</label>
                    <input 
                      type="text" 
                      required
                      placeholder="e.g. National Scholarship Portal"
                      value={formSource} 
                      onChange={(e) => setFormSource(e.target.value)}
                      className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1.5">Official Portal URL</label>
                    <input 
                      type="url" 
                      required
                      placeholder="e.g. https://scholarships.gov.in/"
                      value={formOfficialLink} 
                      onChange={(e) => setFormOfficialLink(e.target.value)}
                      className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1.5">Required Documents Checklist (comma list)</label>
                    <input 
                      type="text" 
                      placeholder="Aadhaar Card, Income Certificate, caste Certificate"
                      value={formRequiredDocs} 
                      onChange={(e) => setFormRequiredDocs(e.target.value)}
                      className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1.5">System Tags (comma list)</label>
                    <input 
                      type="text" 
                      placeholder="Education, College, Technical"
                      value={formTags} 
                      onChange={(e) => setFormTags(e.target.value)}
                      className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                </div>
              </div>

              {/* Modal Actions */}
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-lg border border-slate-800 px-4 py-2 text-xs font-bold text-slate-400 hover:text-white transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-indigo-600 px-5 py-2 text-xs font-black text-white hover:bg-indigo-500 transition shadow-lg shadow-indigo-600/25 cursor-pointer"
                >
                  Save Opportunity
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
