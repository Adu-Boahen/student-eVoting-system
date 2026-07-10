import React, { useState, useEffect, useTransition } from "react";
import { Section, Candidate, Vote } from "./types";
import { dbService } from "./lib/db";
import AdminStats from "./components/AdminStats";
import SupabaseHelp from "./components/SupabaseHelp";
import bgImage from "https://images.pexels.com/photos/7103121/pexels-photo-7103121.jpeg";
import { 
  Vote as VoteIcon, 
  Lock, 
  LogOut, 
  Plus, 
  Trash2, 
  Edit3, 
  Database, 
  Settings, 
  X, 
  Check, 
  ChevronRight, 
  Info, 
  AlertCircle, 
  HelpCircle, 
  UserPlus, 
  Image as ImageIcon,
  KeyRound,
  FileSpreadsheet,
  CheckCircle2,
  RefreshCcw,
  Sparkles,
  School,
  Users
} from "lucide-react";

export default function App() {
  // Navigation states
  const [currentView, setCurrentView] = useState<"LOGIN" | "VOTING" | "ADMIN">("LOGIN");
  
  // Database states
  const [sections, setSections] = useState<Section[]>([]);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [votes, setVotes] = useState<Vote[]>([]);
  const [votedIds, setVotedIds] = useState<string[]>([]);
  const [onlineStudents, setOnlineStudents] = useState<Array<{ id: string; timestamp: string }>>([]);
  const [isPending, startTransition] = useTransition();

  // Authentication states
  const [studentId, setStudentId] = useState("");
  const [currentVoterId, setCurrentVoterId] = useState<string | null>(null);
  const [adminPassword, setAdminPassword] = useState("");
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false);

  // Voting flow states
  const [currentSectionIndex, setCurrentSectionIndex] = useState(0);
  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(null);
  const [isVotingSubmitting, setIsVotingSubmitting] = useState(false);
  const [showThankYou, setShowThankYou] = useState(false);

  // Admin interactive forms states
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [tempDbUrl, setTempDbUrl] = useState("");
  const [tempDbKey, setTempDbKey] = useState("");
  const [dbSource, setDbSource] = useState("none");

  // Add section form
  const [newSectionName, setNewSectionName] = useState("");
  const [editingSectionId, setEditingSectionId] = useState<string | null>(null);
  const [editingSectionName, setEditingSectionName] = useState("");

  // Add candidate form
  const [newCandName, setNewCandName] = useState("");
  const [newCandClass, setNewCandClass] = useState("");
  const [newCandSectionId, setNewCandSectionId] = useState("");
  const [newCandPhotoUrl, setNewCandPhotoUrl] = useState("");
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  // Error/Message banners
  const [loginError, setLoginError] = useState<string | null>(null);
  const [adminError, setAdminError] = useState<string | null>(null);

  // Load configuration and core database on startup
  useEffect(() => {
    const config = dbService.getDbConfig();
    setTempDbUrl(config.url);
    setTempDbKey(config.key);
    setDbSource(config.source);
    
    refreshAllData();
  }, []);

  // Sync online students list & database status periodically (every 5 seconds)
  useEffect(() => {
    const timer = setInterval(() => {
      refreshDataLightweight();
    }, 5000);
    return () => clearInterval(timer);
  }, [isAdminLoggedIn, currentView]);

  const refreshAllData = async () => {
    try {
      const sectList = await dbService.getSections();
      const candList = await dbService.getCandidates();
      const votesList = await dbService.getAllVotes();
      const votedList = await dbService.getVotedStudentIds();
      const onlineList = await dbService.getOnlineStudents();

      setSections(sectList);
      setCandidates(candList);
      setVotes(votesList);
      setVotedIds(votedList);
      setOnlineStudents(onlineList);
    } catch (e) {
      console.warn("Failed to load databases:", e);
    }
  };

  const refreshDataLightweight = async () => {
    try {
      const votesList = await dbService.getAllVotes();
      const votedList = await dbService.getVotedStudentIds();
      const onlineList = await dbService.getOnlineStudents();
      setVotes(votesList);
      setVotedIds(votedList);
      setOnlineStudents(onlineList);
    } catch (e) {
      console.warn("Silent sync failed:", e);
    }
  };

  // Pre-set candidate photo choices
  const candidatePhotoPresets = [
    { name: "Sleek Male 1", url: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=150&q=80" },
    { name: "Sleek Female 1", url: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80" },
    { name: "Sleek Male 2", url: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80" },
    { name: "Sleek Female 2", url: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=150&q=80" },
    { name: "Sleek Male 3", url: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80" },
    { name: "Sleek Female 3", url: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80" }
  ];

  // Helper for photo upload conversion to Base64 (for local persistence / easy Supabase handling)
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        setNewCandPhotoUrl(base64String);
        setImagePreview(base64String);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSelectPreset = (url: string) => {
    setNewCandPhotoUrl(url);
    setImagePreview(url);
  };

  // ==========================================
  // AUTHTENTICATION HANDLERS
  // ==========================================

  const handleStudentLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);

    // Format input to 4 digit learner ID if they just typed a number
    let formattedId = studentId.trim();
    if (formattedId.length > 0 && formattedId.length < 4 && !isNaN(Number(formattedId))) {
      formattedId = formattedId.padStart(4, "0");
    }

    if (!formattedId) {
      setLoginError("Please enter your Learner ID.");
      return;
    }

    try {
      const { valid, alreadyVoted } = await dbService.validateStudentId(formattedId);
      
      if (!valid) {
        setLoginError("Invalid Learner ID. Enter a unique ID between 0001 and 1000.");
        return;
      }

      if (alreadyVoted) {
        setLoginError("You have already voted. Learners are restricted to one complete voting session.");
        return;
      }

      // Success
      setCurrentVoterId(formattedId);
      setStudentId(""); // Clear input
      await dbService.markStudentOnline(formattedId, new Date().toISOString());
      
      // Load first section
      setCurrentSectionIndex(0);
      setSelectedCandidateId(null);
      setCurrentView("VOTING");
      refreshAllData();
    } catch (e) {
      setLoginError("An error occurred during verification. Please try again.");
    }
  };

  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setAdminError(null);
    if (adminPassword === "1234") {
      setIsAdminLoggedIn(true);
      setAdminPassword("");
      setCurrentView("ADMIN");
      refreshAllData();
    } else {
      setAdminError("Incorrect password. Please try again.");
    }
  };

  const handleStudentLogout = async () => {
    if (currentVoterId) {
      await dbService.markStudentOffline(currentVoterId);
    }
    setCurrentVoterId(null);
    setCurrentView("LOGIN");
  };

  const handleAdminLogout = () => {
    setIsAdminLoggedIn(false);
    setCurrentView("LOGIN");
  };

  // ==========================================
  // VOTING ENGINE
  // ==========================================

  const handleCastVote = async () => {
    if (!currentVoterId || !selectedCandidateId) return;

    const currentSection = sections[currentSectionIndex];
    if (!currentSection) return;

    setIsVotingSubmitting(true);
    try {
      // 1. Submit the vote to database
      await dbService.submitVote(currentVoterId, selectedCandidateId, currentSection.id);
      
      // 2. Check if we have more sections
      if (currentSectionIndex < sections.length - 1) {
        // Move to next section
        setSelectedCandidateId(null);
        setCurrentSectionIndex(prev => prev + 1);
        setIsVotingSubmitting(false);
      } else {
        // This was the last section! Finalize entire ballot session
        await dbService.finalizeVotingSession(currentVoterId);
        await dbService.markStudentOffline(currentVoterId);
        
        // Clear session and show Thank You animation page
        setCurrentVoterId(null);
        setShowThankYou(true);
        setIsVotingSubmitting(false);

        // Auto redirect back to login page after 4 seconds
        setTimeout(() => {
          setShowThankYou(false);
          setCurrentView("LOGIN");
          refreshAllData();
        }, 4000);
      }
    } catch (err) {
      alert("Error submitting your vote. Please check connection and try again.");
      setIsVotingSubmitting(false);
    }
  };

  // ==========================================
  // ADMIN FUNCTIONS
  // ==========================================

  const handleSaveConfig = () => {
    dbService.saveSettings(tempDbUrl, tempDbKey);
    setShowConfigModal(false);
    setDbSource(tempDbUrl ? "settings" : "none");
    refreshAllData();
  };

  const handleClearConfig = () => {
    dbService.clearSettings();
    setTempDbUrl("");
    setTempDbKey("");
    setDbSource("none");
    setShowConfigModal(false);
    refreshAllData();
  };

  const handleAddSection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSectionName.trim()) return;

    await dbService.addSection(newSectionName.trim());
    setNewSectionName("");
    refreshAllData();
  };

  const handleStartEditSection = (section: Section) => {
    setEditingSectionId(section.id);
    setEditingSectionName(section.section_name);
  };

  const handleSaveEditSection = async (id: string) => {
    if (!editingSectionName.trim()) return;
    await dbService.editSection(id, editingSectionName.trim());
    setEditingSectionId(null);
    refreshAllData();
  };

  const handleDeleteSection = async (id: string) => {
    if (confirm("Are you sure you want to delete this section? All candidates and votes inside this section will be permanently deleted!")) {
      await dbService.deleteSection(id);
      refreshAllData();
    }
  };

  const handleAddCandidate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCandName.trim() || !newCandClass.trim() || !newCandSectionId) {
      alert("Please enter candidate name, class, and select a section.");
      return;
    }

    const photoToUse = newCandPhotoUrl || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80";

    await dbService.addCandidate({
      name: newCandName.trim(),
      class: newCandClass.trim(),
      photo_url: photoToUse,
      section_id: newCandSectionId
    });

    // Reset form
    setNewCandName("");
    setNewCandClass("");
    setNewCandSectionId("");
    setNewCandPhotoUrl("");
    setImagePreview(null);
    refreshAllData();
  };

  const handleDeleteCandidate = async (id: string) => {
    if (confirm("Are you sure you want to delete this candidate? All their accumulated votes will be deleted.")) {
      await dbService.deleteCandidate(id);
      refreshAllData();
    }
  };

  const handleResetElectionData = async () => {
    await dbService.resetElection();
    refreshAllData();
  };

  // Seed sample local candidates if database is empty for gorgeous testing!
  const handleSeedLocalData = () => {
    localStorage.clear();
    // reload defaults
    window.location.reload();
  };

  // Variables for current section candidates
  const currentSection = sections[currentSectionIndex];
  const currentSectionCandidates = currentSection 
    ? candidates.filter(c => c.section_id === currentSection.id)
    : [];

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 flex flex-col antialiased selection:bg-blue-600/15 selection:text-blue-900">
      {/* GLOBAL HEADER */}
      <header className="bg-white/80 border-b border-slate-100/80 sticky top-0 z-40 backdrop-blur-md transition-shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-600 text-white rounded-2xl shadow-lg shadow-blue-500/10 flex items-center justify-center">
              <School className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-bold text-slate-900 tracking-tight text-sm sm:text-base font-sans">
                School Voting System
              </h1>
              <p className="text-[11px] text-slate-400 font-medium">Digital Election Platform</p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Database status banner button */}
            <button
              onClick={() => setShowConfigModal(true)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                dbSource !== "none"
                  ? "bg-emerald-50 text-emerald-700 border-emerald-100 hover:bg-emerald-100"
                  : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
              }`}
            >
              <Database className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">DB: {dbSource !== "none" ? "Supabase Live" : "Offline Sandbox"}</span>
              <span className="sm:hidden">{dbSource !== "none" ? "Live" : "Offline"}</span>
            </button>

            {/* Quick help button */}
            <button
              onClick={() => {
                alert(
                  "Interactive School Voting Sandbox:\n\n" +
                  "• Login with any Learner ID between '0001' and '1000' (e.g. 0001, 0025, 0500).\n" +
                  "• Submit votes section-by-section to complete your ballot.\n" +
                  "• Admin panel is accessible with password '1234' on the bottom right."
                );
              }}
              className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-50 transition"
              title="Help Information"
            >
              <HelpCircle className="w-5 h-5" />
            </button>

            {/* Admin toggle view shortcut / state */}
            {currentView === "LOGIN" && (
              <button
                onClick={() => setCurrentView("ADMIN")}
                className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 active:bg-slate-950 text-white px-3.5 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition shadow-sm cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Admin Login</span>
              </button>
            )}

            {currentView === "ADMIN" && (
              <button
                onClick={handleAdminLogout}
                className="flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Exit Admin</span>
              </button>
            )}

            {currentView === "VOTING" && currentVoterId && (
              <button
                onClick={handleStudentLogout}
                className="flex items-center gap-1.5 bg-red-50 hover:bg-red-100 text-red-600 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Abort Session</span>
                <span className="sm:hidden">Abort</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* VIEWPORT AREA */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 flex flex-col justify-center">
        
        {/* THANK YOU OVERLAY SCREEN (AUTO REDIRECT AFTER BALLOT) */}
        {showThankYou && (
          <div className="bg-white border border-slate-100 p-8 sm:p-12 rounded-3xl shadow-xl max-w-md mx-auto text-center space-y-6 animate-fade-in py-16">
            <div className="w-20 h-20 bg-green-50 text-green-500 rounded-full flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-bold font-sans text-slate-900 tracking-tight">Ballot Cast Successfully!</h2>
              <p className="text-slate-500 text-sm leading-relaxed">
                Thank you for voting. Your selection has been securely registered in the school database with a timestamp.
              </p>
            </div>
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100/80 text-slate-500 text-xs flex items-center justify-center gap-2">
              <RefreshCcw className="w-3.5 h-3.5 animate-spin text-blue-500" />
              <span>Registering session... Returning to login.</span>
            </div>
          </div>
        )}

        {/* 1. LOGIN VIEW */}
        {!showThankYou && currentView === "LOGIN" && (
          <div className="max-w-md w-full mx-auto space-y-6">
            {/* Introduction Card */}
            <div className="bg-white border border-slate-100/80 p-8 sm:p-10 rounded-[32px] shadow-xl shadow-slate-100/40 space-y-6 animate-fade-in">
              <div className="text-center space-y-2">
                <span className="p-3 bg-blue-50 text-blue-600 rounded-2xl inline-flex items-center justify-center shadow-inner">
                  <VoteIcon className="w-8 h-8" />
                </span>
                <h2 className="text-2xl font-bold font-sans text-slate-900 tracking-tight pt-2">Learner Ballot Portal</h2>
                <p className="text-slate-400 text-xs">Enter your learner credentials below to begin your ballot.</p>
              </div>

              {loginError && (
                <div className="bg-red-50 border border-red-100 p-3.5 rounded-xl text-red-700 text-xs flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
                  <span className="leading-relaxed font-semibold">{loginError}</span>
                </div>
              )}

              <form onSubmit={handleStudentLogin} className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="student-id" className="text-xs font-bold text-slate-700 uppercase tracking-wide">
                    Learner ID (0001–1000)
                  </label>
                  <input
                    id="student-id"
                    type="text"
                    pattern="\d*"
                    maxLength={4}
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value.replace(/\D/g, ""))}
                    placeholder="e.g. 0124"
                    className="w-full bg-slate-50 border border-slate-200/80 rounded-2xl px-4 py-3 text-slate-800 font-mono font-bold text-center text-lg placeholder:text-slate-300 focus:bg-white focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition animate-all duration-300"
                  />
                </div>

                <div className="bg-amber-50/75 border border-amber-100 rounded-2xl p-4 text-[11px] text-amber-800 space-y-1">
                  <span className="font-bold flex items-center gap-1">
                    <Info className="w-3.5 h-3.5" /> Important Instructions:
                  </span>
                  <p className="leading-relaxed">
                    You can only vote once using your ID. Ensure you complete all voting sections in one session. Closing the browser or logging out early aborts your ballot.
                  </p>
                </div>

                <button
                  type="submit"
                  className="w-full bg-slate-900 hover:bg-blue-600 active:bg-slate-950 text-white font-bold py-3.5 rounded-2xl transition shadow-lg shadow-slate-200 cursor-pointer flex items-center justify-center gap-2"
                >
                  <span>Verify ID & Begin Ballot</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </form>
            </div>

            {/* Quick ID Picker for Fast Trial Testing */}
            <div className="bg-slate-100/50 border border-slate-200/50 p-4 rounded-2xl text-center">
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block mb-2">Sandbox Quick Testing</span>
              <div className="flex flex-wrap justify-center gap-1.5">
                {["0001", "0024", "0150", "0999"].map(testId => (
                  <button
                    key={testId}
                    onClick={() => setStudentId(testId)}
                    className="p-1 px-2.5 font-mono text-xs bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-blue-50 hover:border-blue-100 font-bold transition active:scale-95 cursor-pointer"
                  >
                    ID: {testId}
                  </button>
                ))}
              </div>
            </div>

            {/* Simulated election information dashboard */}
            <div className="bg-white border border-slate-100 p-5 rounded-2xl shadow-xs flex items-center justify-between text-xs text-slate-500">
              <span className="flex items-center gap-1.5 font-medium">
                <Users className="w-4 h-4 text-slate-400" />
                Voters logged: <strong>{votedIds.length}</strong>
              </span>
              <span className="font-mono bg-slate-50 p-1 px-2 rounded-md">
                Election system live
              </span>
            </div>
          </div>
        )}

        {/* 2. ADMIN LOGIN FORM INSTEAD OF DIRECT VIEW IF NOT AUTHENTICATED */}
        {!showThankYou && currentView === "ADMIN" && !isAdminLoggedIn && (
          <div className="max-w-md w-full mx-auto bg-white border border-slate-100/80 p-8 sm:p-10 rounded-[32px] shadow-xl shadow-slate-100/40 space-y-6">
            <div className="text-center space-y-2">
              <span className="p-3 bg-slate-900 text-white rounded-2xl inline-flex items-center justify-center">
                <Lock className="w-6 h-6" />
              </span>
              <h2 className="text-xl font-bold font-sans text-slate-900 tracking-tight pt-2">Admin Security Panel</h2>
              <p className="text-slate-400 text-xs">Verify administrator credentials to access management console.</p>
            </div>

            {adminError && (
              <div className="bg-red-50 border border-red-100 p-3 rounded-xl text-red-700 text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4" />
                <span>{adminError}</span>
              </div>
            )}

            <form onSubmit={handleAdminLogin} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wide">
                  Admin Passcode
                </label>
                <input
                  type="password"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  placeholder="Enter admin passcode"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-slate-800 text-center font-semibold text-base placeholder:text-slate-300 focus:bg-white focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition"
                />
                <span className="text-[10px] text-slate-400 block text-center">Hint: Demo password is <strong className="text-blue-600 font-semibold">1234</strong></span>
              </div>

              <button
                type="submit"
                className="w-full bg-slate-900 hover:bg-blue-600 active:bg-slate-950 text-white font-bold py-3.5 rounded-2xl transition shadow-lg shadow-slate-200 cursor-pointer"
              >
                Unlock Administrator Suite
              </button>
            </form>
          </div>
        )}

        {/* 3. VOTING PROCESS INTERFACE */}
        {!showThankYou && currentView === "VOTING" && currentVoterId && (
          <div className="max-w-2xl w-full mx-auto space-y-6">
            
            {/* Voter current state ticker / header */}
            <div className="bg-white border border-slate-100/80 p-5 rounded-[24px] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="p-1.5 px-2.5 bg-blue-50 text-blue-700 rounded-xl font-mono font-bold text-xs sm:text-sm">
                  Voter ID: {currentVoterId}
                </span>
                <span className="text-slate-300">|</span>
                <div className="text-xs">
                  <p className="font-semibold text-slate-700">Learner Ballot Session</p>
                  <p className="text-slate-400">Do not refresh or exit the page</p>
                </div>
              </div>

              {/* Step completion progress */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-500">
                  Section {sections.length > 0 ? currentSectionIndex + 1 : 0} of {sections.length}
                </span>
                <div className="w-24 bg-slate-100 h-2 rounded-full overflow-hidden">
                  <div 
                    className="bg-blue-600 h-full transition-all duration-300"
                    style={{ width: `${sections.length > 0 ? ((currentSectionIndex + 1) / sections.length) * 100 : 0}%` }}
                  />
                </div>
              </div>
            </div>

            {/* ACTIVE BALLOT CARD */}
            {sections.length === 0 ? (
              <div className="bg-white border border-slate-100 p-12 rounded-3xl text-center space-y-4">
                <AlertCircle className="w-12 h-12 text-slate-400 mx-auto" />
                <h3 className="text-lg font-bold text-slate-800">No Election Sections Configured</h3>
                <p className="text-slate-400 text-xs max-w-sm mx-auto">
                  Ask the school election administrator to configure sections and candidates in the Admin Panel.
                </p>
                <button
                  onClick={handleStudentLogout}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-xl text-xs font-semibold transition"
                >
                  Return to Login
                </button>
              </div>
            ) : !currentSection ? (
              <div className="bg-white border border-slate-100 p-12 rounded-3xl text-center space-y-4">
                <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
                <h3 className="text-lg font-bold text-slate-800">Ballot Complete</h3>
                <p className="text-slate-400 text-xs max-w-sm mx-auto">
                  Click below to submit your finalize ballot.
                </p>
                <button
                  onClick={handleCastVote}
                  className="bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-500/20 text-white px-5 py-2.5 rounded-xl text-xs font-semibold transition"
                >
                  Submit & Finalize Ballot
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Current Section Prompt header */}
                <div className="text-center space-y-1">
                  <span className="text-[10px] uppercase tracking-widest font-extrabold text-blue-600">Active Vote Ballot</span>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-950 font-sans tracking-tight">
                    {currentSection.section_name}
                  </h2>
                  <p className="text-slate-400 text-xs">Choose exactly ONE candidate from the contenders listed below.</p>
                </div>

                {/* Candidate selection cards list */}
                {currentSectionCandidates.length === 0 ? (
                  <div className="bg-white border border-slate-100 p-12 rounded-3xl text-center space-y-3">
                    <AlertCircle className="w-10 h-10 text-amber-500 mx-auto" />
                    <h4 className="font-bold text-slate-800 text-sm">No Candidates Registered</h4>
                    <p className="text-slate-400 text-xs max-w-sm mx-auto">
                      There are currently no contenders assigned to the <strong>{currentSection.section_name}</strong> section.
                    </p>
                    <button
                      onClick={() => {
                        // Skip or go to next
                        if (currentSectionIndex < sections.length - 1) {
                          setCurrentSectionIndex(prev => prev + 1);
                        } else {
                          // Finalize empty or abort
                          handleStudentLogout();
                        }
                      }}
                      className="bg-slate-100 hover:bg-slate-200 text-slate-600 px-4 py-2 rounded-xl text-xs font-semibold transition"
                    >
                      Skip Section
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {currentSectionCandidates.map((cand) => {
                      const isSelected = selectedCandidateId === cand.id;
                      return (
                        <div
                          key={cand.id}
                          onClick={() => {
                            if (!isVotingSubmitting) {
                              setSelectedCandidateId(cand.id);
                            }
                          }}
                          className={`bg-white border rounded-[32px] p-6 flex flex-col items-center text-center cursor-pointer transition-all duration-300 relative group overflow-hidden ${
                            isSelected
                              ? "border-blue-500 ring-4 ring-blue-500/10 scale-[1.02] shadow-xl shadow-blue-500/5"
                              : "border-slate-100 hover:border-slate-300 hover:shadow-md"
                          }`}
                        >
                          {/* Selected indicator corner */}
                          {isSelected && (
                            <div className="absolute top-4 right-4 bg-blue-600 text-white p-1 rounded-full shadow-md">
                              <Check className="w-3.5 h-3.5" />
                            </div>
                          )}

                          {/* Candidate avatar photo */}
                          <div className="w-28 h-28 rounded-[24px] overflow-hidden bg-slate-100 border-2 border-white shadow-md mb-4 shrink-0 relative">
                            <img
                              src={cand.photo_url}
                              alt={cand.name}
                              className="w-full h-full object-cover transition duration-500 group-hover:scale-105"
                              referrerPolicy="no-referrer"
                            />
                          </div>

                          <div className="flex-1 space-y-1">
                            <h4 className="font-extrabold text-slate-900 text-sm leading-tight font-sans tracking-tight">
                              {cand.name}
                            </h4>
                            <p className="text-blue-600 text-[11px] font-bold uppercase tracking-wider">{cand.class}</p>
                          </div>

                          <div className="mt-4 w-full">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (!isVotingSubmitting) {
                                  setSelectedCandidateId(cand.id);
                                }
                              }}
                              className={`w-full py-3 rounded-2xl text-xs font-bold transition-all duration-300 ${
                                isSelected
                                  ? "bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-500/20"
                                  : "bg-slate-50 hover:bg-blue-50 hover:text-blue-600 text-slate-700"
                              }`}
                            >
                              {isSelected ? "Candidate Selected" : "Select Candidate"}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Submit action panel */}
                <div className="bg-white border border-slate-100/80 p-5 rounded-[24px] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="text-slate-500 text-xs">
                    {selectedCandidateId ? (
                      <span className="text-emerald-700 font-semibold flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                        Ready! Click 'Cast Vote & Next' to record.
                      </span>
                    ) : (
                      <span className="flex items-center gap-1.5">
                        <Info className="w-4 h-4 text-slate-400" />
                        Please select a candidate to continue.
                      </span>
                    )}
                  </div>

                  <button
                    onClick={handleCastVote}
                    disabled={!selectedCandidateId || isVotingSubmitting}
                    className={`px-7 py-3.5 rounded-2xl font-bold text-xs tracking-wide transition flex items-center justify-center gap-1.5 shadow-sm ${
                      selectedCandidateId && !isVotingSubmitting
                        ? "bg-blue-600 hover:bg-blue-700 text-white cursor-pointer active:scale-95 shadow-lg shadow-blue-500/15"
                        : "bg-slate-100 text-slate-400 cursor-not-allowed"
                    }`}
                  >
                    {isVotingSubmitting ? (
                      <>
                        <RefreshCcw className="w-3.5 h-3.5 animate-spin" />
                        <span>Submitting ballot...</span>
                      </>
                    ) : (
                      <>
                        <span>Cast Vote &amp; Next</span>
                        <ChevronRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 4. MAIN SECURE ADMIN VIEW */}
        {!showThankYou && currentView === "ADMIN" && isAdminLoggedIn && (
          <div className="space-y-8 animate-fade-in">
            
            {/* Admin sub header with action controls */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
              <div>
                <h2 className="text-2xl font-bold font-sans tracking-tight text-slate-900 flex items-center gap-2">
                  <span>Election Command Center</span>
                </h2>
                <p className="text-slate-500 text-xs mt-1">Configure sections, add candidates, and view real-time voter metrics.</p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowConfigModal(true)}
                  className="flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer"
                >
                  <Settings className="w-4 h-4" />
                  <span>Configure Supabase</span>
                </button>
                <button
                  onClick={refreshAllData}
                  className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition"
                  title="Force Refresh Metrics"
                >
                  <RefreshCcw className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* SECTION & CANDIDATES CONFIGURATOR DOCK */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* Left Column: Sections list & Form (4 Cols) */}
              <div className="lg:col-span-5 bg-white border border-slate-100/80 p-6 rounded-[28px] shadow-sm space-y-6">
                <div className="space-y-1">
                  <h3 className="font-bold text-slate-900 text-sm font-sans">A. Section Management</h3>
                  <p className="text-slate-400 text-[11px]">Define voting brackets or categories</p>
                </div>

                {/* Add new section form */}
                <form onSubmit={handleAddSection} className="flex gap-2">
                  <input
                    type="text"
                    value={newSectionName}
                    onChange={(e) => setNewSectionName(e.target.value)}
                    placeholder="e.g. Disciplinary Prefect"
                    className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs placeholder:text-slate-400 focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/5 outline-none transition"
                  />
                  <button
                    type="submit"
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1 shrink-0 cursor-pointer shadow-md shadow-blue-500/10 transition"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add
                  </button>
                </form>

                {/* Sections list with Edit / Delete */}
                <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
                  {sections.length === 0 ? (
                    <p className="text-xs text-slate-400 py-4 text-center italic">No sections configured.</p>
                  ) : (
                    sections.map((sect) => (
                      <div key={sect.id} className="flex items-center justify-between p-2.5 bg-slate-50/50 hover:bg-slate-50 border border-slate-100/80 rounded-xl group transition text-xs">
                        {editingSectionId === sect.id ? (
                          <div className="flex gap-1 flex-1 mr-2">
                            <input
                              type="text"
                              value={editingSectionName}
                              onChange={(e) => setEditingSectionName(e.target.value)}
                              className="bg-white border border-slate-300 rounded-lg px-2 py-1 text-xs flex-1"
                            />
                            <button
                              onClick={() => handleSaveEditSection(sect.id)}
                              className="p-1 text-emerald-600 hover:bg-emerald-50 rounded"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setEditingSectionId(null)}
                              className="p-1 text-slate-400 hover:bg-slate-100 rounded"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <>
                            <span className="font-semibold text-slate-800">{sect.section_name}</span>
                            <div className="flex items-center gap-0.5 opacity-60 group-hover:opacity-100 transition">
                              <button
                                onClick={() => handleStartEditSection(sect)}
                                className="p-1 text-slate-500 hover:text-blue-600 rounded hover:bg-slate-100"
                                title="Edit Section Name"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeleteSection(sect.id)}
                                className="p-1 text-red-500 hover:text-red-700 rounded hover:bg-red-50"
                                title="Delete Section"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Right Column: Candidates list & Form (7 Cols) */}
              <div className="lg:col-span-7 bg-white border border-slate-100/80 p-6 rounded-[28px] shadow-sm space-y-6">
                <div className="space-y-1">
                  <h3 className="font-bold text-slate-900 text-sm font-sans">B. Candidate Management</h3>
                  <p className="text-slate-400 text-[11px]">Enroll students onto a specific ballot section</p>
                </div>

                {/* Enroll candidate form */}
                <form onSubmit={handleAddCandidate} className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50/50 p-4 rounded-2xl border border-slate-100/50">
                  <div className="space-y-1.5 md:col-span-2">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Candidate Photo Profile</label>
                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                      {/* Photo preview circle */}
                      <div className="w-12 h-12 bg-slate-200 rounded-xl overflow-hidden border border-slate-200 flex items-center justify-center shrink-0">
                        {imagePreview ? (
                          <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                        ) : (
                          <ImageIcon className="w-5 h-5 text-slate-400" />
                        )}
                      </div>
                      
                      {/* Upload and URL input */}
                      <div className="flex-1 space-y-2 w-full">
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handlePhotoUpload}
                            className="text-xs text-slate-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[11px] file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
                          />
                          <input
                            type="text"
                            value={newCandPhotoUrl}
                            onChange={(e) => {
                              setNewCandPhotoUrl(e.target.value);
                              setImagePreview(e.target.value);
                            }}
                            placeholder="Or paste photo URL directly"
                            className="bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-[11px] flex-1 outline-none focus:border-blue-500"
                          />
                        </div>

                        {/* Presets shortcut */}
                        <div className="space-y-1">
                          <span className="text-[9px] text-slate-400 block font-medium">Or select from pre-set sandbox avatars:</span>
                          <div className="flex flex-wrap gap-1">
                            {candidatePhotoPresets.map((preset, idx) => (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => handleSelectPreset(preset.url)}
                                className="text-[9px] bg-white border border-slate-200 rounded px-1.5 py-0.5 hover:bg-blue-50 font-medium transition cursor-pointer"
                              >
                                {preset.name}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Candidate Fullname</label>
                    <input
                      type="text"
                      required
                      value={newCandName}
                      onChange={(e) => setNewCandName(e.target.value)}
                      placeholder="e.g. Alexander Wright"
                      className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs outline-none focus:border-blue-500"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Learner Class / Grade</label>
                    <input
                      type="text"
                      required
                      value={newCandClass}
                      onChange={(e) => setNewCandClass(e.target.value)}
                      placeholder="e.g. Grade 12A"
                      className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs outline-none focus:border-blue-500"
                    />
                  </div>

                  <div className="space-y-1 md:col-span-2">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Assign to Voting Section</label>
                    <div className="flex gap-2">
                      <select
                        required
                        value={newCandSectionId}
                        onChange={(e) => setNewCandSectionId(e.target.value)}
                        className="flex-1 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs outline-none focus:border-blue-500"
                      >
                        <option value="">-- Choose Section --</option>
                        {sections.map(s => (
                          <option key={s.id} value={s.id}>{s.section_name}</option>
                        ))}
                      </select>
                      <button
                        type="submit"
                        className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs px-4 py-2 rounded-lg flex items-center gap-1 shrink-0 cursor-pointer shadow-md shadow-blue-500/10 transition"
                      >
                        <UserPlus className="w-3.5 h-3.5" /> Enlist Candidate
                      </button>
                    </div>
                  </div>
                </form>

                {/* Candidate list roster with delete */}
                <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                  {candidates.length === 0 ? (
                    <p className="text-xs text-slate-400 py-4 text-center italic">No candidates registered.</p>
                  ) : (
                    candidates.map((cand) => {
                      const candidateSectionName = sections.find(s => s.id === cand.section_id)?.section_name || "Unassigned";
                      return (
                        <div key={cand.id} className="flex items-center justify-between p-2.5 bg-slate-50/50 hover:bg-slate-50 border border-slate-100/80 rounded-xl transition text-xs">
                          <div className="flex items-center gap-2.5">
                            <img src={cand.photo_url} alt={cand.name} className="w-7 h-7 rounded-lg object-cover bg-slate-100 shrink-0" referrerPolicy="no-referrer" />
                            <div>
                              <h5 className="font-bold text-slate-800">{cand.name}</h5>
                              <p className="text-slate-400 text-[10px]">{cand.class} • <span className="font-medium text-blue-600">{candidateSectionName}</span></p>
                            </div>
                          </div>
                          <button
                            onClick={() => handleDeleteCandidate(cand.id)}
                            className="p-1 text-slate-400 hover:text-red-600 rounded hover:bg-red-50 transition cursor-pointer"
                            title="Delete Candidate"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

            {/* REAL-TIME STATS AND RESULTS SECTION */}
            <div className="border-t border-slate-200 pt-8 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-slate-900 text-lg font-sans">C. Real-time Voting Analytics Dashboard</h3>
                <span className="text-xs text-slate-400">Updates dynamically</span>
              </div>
              <AdminStats
                sections={sections}
                candidates={candidates}
                votes={votes}
                votedIds={votedIds}
                onlineStudents={onlineStudents}
                onReset={handleResetElectionData}
                isSupabase={dbSource !== "none"}
                onSeedLocalData={handleSeedLocalData}
              />
            </div>
          </div>
        )}
      </main>

      {/* FOOTER COLOFON */}
      <footer className="bg-white border-t border-slate-100 py-6 mt-12 text-slate-400 text-xs text-center">
        <div className="max-w-7xl mx-auto px-4 space-y-1.5">
          <p className="font-semibold text-slate-500">Secure School Election System • One Student One Vote Policy</p>
          <p className="max-w-md mx-auto leading-relaxed">
            Authorized voter authentication with automatic ballot finalization. Database sync is fully auditable.
          </p>
        </div>
      </footer>

      {/* SUPABASE CONNECTION / KEYS MODAL */}
      {showConfigModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-[32px] border border-slate-100 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2">
                <Database className="w-5 h-5 text-blue-600" />
                <h3 className="font-bold text-slate-900 text-base font-sans">Supabase Backend Configuration</h3>
              </div>
              <button
                onClick={() => setShowConfigModal(false)}
                className="p-1.5 hover:bg-slate-50 rounded-lg text-slate-400 hover:text-slate-600 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <p className="text-slate-500 text-xs leading-relaxed">
                You are currently running in the **Offline Sandbox** mode. All credentials and mock data persist locally in your browser. Enter your actual Supabase URL and Anon Key to test or launch the election on a real remote cloud backend.
              </p>

              <div className="space-y-3.5">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wide">
                    Supabase Project URL
                  </label>
                  <input
                    type="url"
                    value={tempDbUrl}
                    onChange={(e) => setTempDbUrl(e.target.value)}
                    placeholder="https://your-project-id.supabase.co"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs outline-none focus:bg-white focus:border-blue-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wide">
                    Supabase Anon Public API Key
                  </label>
                  <input
                    type="text"
                    value={tempDbKey}
                    onChange={(e) => setTempDbKey(e.target.value)}
                    placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.ey..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs outline-none focus:bg-white focus:border-blue-500 font-mono"
                  />
                </div>
              </div>

              {/* Quick instructions container */}
              <SupabaseHelp />

              <div className="flex items-center justify-between gap-4 pt-2">
                <button
                  onClick={handleClearConfig}
                  className="text-xs font-bold text-red-600 hover:bg-red-50 p-2 px-3 rounded-xl transition cursor-pointer"
                >
                  Clear Config & Reset Sandbox
                </button>

                <div className="flex gap-2">
                  <button
                    onClick={() => setShowConfigModal(false)}
                    className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs px-4 py-2.5 rounded-xl transition"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSaveConfig}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition shadow-md shadow-blue-500/10 cursor-pointer"
                  >
                    Connect Database
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
