import React, { useMemo } from "react";
import { Vote, Candidate, Section } from "../types";
import { Award, Users, FileText, CheckCircle, RefreshCw, AlertTriangle, Play, HelpCircle } from "lucide-react";

interface AdminStatsProps {
  sections: Section[];
  candidates: Candidate[];
  votes: Vote[];
  votedIds: string[];
  onlineStudents: Array<{ id: string; timestamp: string }>;
  onReset: () => void;
  isSupabase: boolean;
  onSeedLocalData?: () => void;
}

export default function AdminStats({
  sections,
  candidates,
  votes,
  votedIds,
  onlineStudents,
  onReset,
  isSupabase,
  onSeedLocalData
}: AdminStatsProps) {
  // Total possible students is 1000
  const TOTAL_STUDENTS = 1000;
  const turnoutPercent = useMemo(() => {
    return Math.round((votedIds.length / TOTAL_STUDENTS) * 100);
  }, [votedIds]);

  // Group votes by section
  const sectionStats = useMemo(() => {
    return sections.map(section => {
      // Find all candidates in this section
      const sectionCandidates = candidates.filter(c => c.section_id === section.id);
      
      // Count votes for each candidate in this section
      const candidateVotes = sectionCandidates.map(cand => {
        const voteCount = votes.filter(v => v.candidate_id === cand.id).length;
        return {
          ...cand,
          votesCount: voteCount
        };
      }).sort((a, b) => b.votesCount - a.votesCount); // Sort by highest vote

      const totalSectionVotes = votes.filter(v => v.section_id === section.id).length;

      return {
        ...section,
        candidates: candidateVotes,
        totalVotes: totalSectionVotes
      };
    });
  }, [sections, candidates, votes]);

  return (
    <div className="space-y-8">
      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Turnout Card */}
        <div className="bg-white border border-slate-100 p-6 rounded-[24px] shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between mb-3">
            <span className="text-slate-500 font-medium text-xs tracking-wider uppercase font-sans">Voter Turnout</span>
            <span className="p-2 bg-blue-50 text-blue-600 rounded-xl">
              <Users className="w-5 h-5" />
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold font-sans tracking-tight text-slate-900">{votedIds.length}</span>
            <span className="text-slate-400 text-sm">/ {TOTAL_STUDENTS} students</span>
          </div>
          <div className="mt-4">
            <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
              <span>Progress</span>
              <span>{turnoutPercent}%</span>
            </div>
            <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
              <div 
                className="bg-blue-600 h-full transition-all duration-500" 
                style={{ width: `${Math.min(turnoutPercent, 100)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Total Sections Card */}
        <div className="bg-white border border-slate-100 p-6 rounded-[24px] shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-slate-500 font-medium text-xs tracking-wider uppercase font-sans">Active Sections</span>
            <span className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
              <Award className="w-5 h-5" />
            </span>
          </div>
          <span className="text-3xl font-bold font-sans tracking-tight text-slate-900">{sections.length}</span>
          <p className="text-slate-400 text-xs mt-1">Voting categories defined</p>
        </div>

        {/* Candidates Count */}
        <div className="bg-white border border-slate-100 p-6 rounded-[24px] shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-slate-500 font-medium text-xs tracking-wider uppercase font-sans">Candidates</span>
            <span className="p-2 bg-sky-50 text-sky-600 rounded-xl">
              <FileText className="w-5 h-5" />
            </span>
          </div>
          <span className="text-3xl font-bold font-sans tracking-tight text-slate-900">{candidates.length}</span>
          <p className="text-slate-400 text-xs mt-1">Total contestants registered</p>
        </div>

        {/* Connection Type */}
        <div className="bg-white border border-slate-100 p-6 rounded-[24px] shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <span className="text-slate-500 font-medium text-xs tracking-wider uppercase font-sans">Database Mode</span>
            <span className={`p-1.5 px-2.5 rounded-full text-[10px] font-bold tracking-wider uppercase ${isSupabase ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
              {isSupabase ? 'Supabase Live' : 'Offline Sandbox'}
            </span>
          </div>
          <div>
            <p className="text-xs text-slate-600 leading-relaxed">
              {isSupabase 
                ? "Connected to cloud database. Changes are real-time." 
                : "Using local memory storage fallback. Perfect for instant trials."}
            </p>
          </div>
        </div>
      </div>

      {/* Sections & Candidates breakdown */}
      <div className="space-y-6">
        <h3 className="text-lg font-bold font-sans tracking-tight text-slate-800">Section-by-Section Real-time Standing</h3>
        
        {sectionStats.length === 0 ? (
          <div className="bg-slate-50 border border-slate-100 p-8 rounded-2xl text-center text-slate-400 text-sm">
            No sections available. Add sections above to view standings.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {sectionStats.map(sect => (
              <div key={sect.id} className="bg-white border border-slate-100 p-6 rounded-[28px] shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-slate-50 pb-3">
                  <h4 className="font-bold text-slate-800 text-base font-sans">{sect.section_name}</h4>
                  <span className="text-xs bg-slate-100 text-slate-600 font-mono px-2 py-1 rounded-md">
                    {sect.totalVotes} votes cast
                  </span>
                </div>

                <div className="space-y-3.5">
                  {sect.candidates.length === 0 ? (
                    <p className="text-xs text-slate-400 italic py-2">No candidates in this section yet.</p>
                  ) : (
                    sect.candidates.map((cand, index) => {
                      const share = sect.totalVotes > 0 ? Math.round((cand.votesCount / sect.totalVotes) * 100) : 0;
                      return (
                        <div key={cand.id} className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <div className="flex items-center gap-2">
                              {/* Rank Indicator */}
                              <span className={`w-5 h-5 flex items-center justify-center font-bold rounded-full text-[10px] ${
                                index === 0 && cand.votesCount > 0 
                                  ? 'bg-amber-100 text-amber-700 border border-amber-200' 
                                  : 'bg-slate-100 text-slate-600'
                              }`}>
                                {index + 1}
                              </span>
                              
                              {/* Photo placeholder if exists */}
                              {cand.photo_url && (
                                <img 
                                  src={cand.photo_url} 
                                  alt={cand.name} 
                                  className="w-5 h-5 rounded-full object-cover" 
                                  referrerPolicy="no-referrer"
                                />
                              )}
                              
                              <span className="font-semibold text-slate-700">{cand.name}</span>
                              <span className="text-[10px] text-slate-400 font-normal">({cand.class})</span>
                            </div>
                            <span className="font-mono font-bold text-slate-600">
                              {cand.votesCount} {cand.votesCount === 1 ? 'vote' : 'votes'} ({share}%)
                            </span>
                          </div>
                          
                          {/* Relative progress bar */}
                          <div className="w-full bg-slate-50 h-2.5 rounded-full overflow-hidden border border-slate-100/50">
                            <div 
                              className={`h-full transition-all duration-500 rounded-full ${
                                index === 0 && cand.votesCount > 0 
                                  ? 'bg-gradient-to-r from-amber-400 to-amber-500' 
                                  : 'bg-blue-600'
                              }`}
                              style={{ width: `${share}%` }}
                            />
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Voters Activity Logs & Online/Simulated Active Sessions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
        {/* Active Logins / Sessions */}
        <div className="bg-white border border-slate-100 p-6 rounded-[28px] shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-50 pb-3">
            <h4 className="font-bold text-slate-800 text-base font-sans flex items-center gap-2">
              <span className="w-2.5 h-2.5 bg-green-500 rounded-full animate-pulse inline-block"></span>
              Active Logged-in IDs ({onlineStudents.length})
            </h4>
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Live Sim</span>
          </div>

          {onlineStudents.length === 0 ? (
            <div className="py-6 text-center text-slate-400 text-xs">
              No students are currently active. Test logging in with IDs like "0001", "0123" in another mode!
            </div>
          ) : (
            <div className="max-h-[220px] overflow-y-auto divide-y divide-slate-50">
              {onlineStudents.map(student => (
                <div key={student.id} className="py-2.5 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="p-1 px-2 font-mono bg-green-50 text-green-700 font-bold rounded-md">ID: {student.id}</span>
                    <span className="text-slate-500">Learner authenticated</span>
                  </div>
                  <span className="text-slate-400 font-mono text-[10px]">
                    Active: {new Date(student.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* History of complete submissions */}
        <div className="bg-white border border-slate-100 p-6 rounded-[28px] shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-50 pb-3">
            <h4 className="font-bold text-slate-800 text-base font-sans flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-500" />
              Completed Ballots ({votedIds.length})
            </h4>
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Turnout Log</span>
          </div>

          {votedIds.length === 0 ? (
            <div className="py-6 text-center text-slate-400 text-xs">
              No complete ballots cast yet. Live logs will appear here.
            </div>
          ) : (
            <div className="max-h-[220px] overflow-y-auto divide-y divide-slate-50">
              {[...votedIds].reverse().map((id, index) => (
                <div key={id + index} className="py-2.5 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="p-1 px-2 font-mono bg-slate-100 text-slate-700 font-bold rounded-md">ID: {id}</span>
                    <span className="text-slate-500">Voted in all sections</span>
                  </div>
                  <span className="text-slate-400 font-mono text-[10px] flex items-center gap-1.5">
                    <CheckCircle className="w-3.5 h-3.5 text-green-500" /> Done
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Danger Zone Controls */}
      <div className="bg-red-50/50 border border-red-100 p-6 rounded-[24px] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h4 className="font-bold text-red-900 font-sans flex items-center gap-2 text-sm">
            <AlertTriangle className="w-4 h-4 text-red-600" />
            Administrative Election Reset
          </h4>
          <p className="text-slate-500 text-xs mt-1 max-w-xl">
            This operation clears all registered votes and unlocks all student IDs. If connected to Supabase, this will attempts to wipe the <strong>votes</strong> table and reset student flags.
          </p>
        </div>
        <div className="flex gap-2 shrink-0">
          <button
            onClick={() => {
              if (confirm("Are you sure you want to reset ALL vote data? This cannot be undone.")) {
                onReset();
              }
            }}
            className="w-full sm:w-auto bg-red-600 hover:bg-red-700 active:bg-red-800 text-white font-semibold text-xs px-4 py-2.5 rounded-xl flex items-center justify-center gap-1.5 transition shadow-sm cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Reset Election Data
          </button>
        </div>
      </div>
    </div>
  );
}
