import { createClient } from "@supabase/supabase-js";
import { Section, Candidate, Student, Vote } from "../types";

// Get keys from env or localStorage
const isPlaceholder = (val: string | null | undefined): boolean => {
  if (!val) return true;
  const lower = val.toLowerCase().trim();
  return (
    lower === "" ||
    lower.includes("your-project-id") ||
    lower.includes("your_supabase") ||
    lower.includes("your-anon-key") ||
    lower.includes("placeholder") ||
    lower.includes("your-project-anon-key")
  );
};

const getKeys = () => {
  const envUrl = (import.meta as any).env.VITE_SUPABASE_URL || "";
  const envKey = (import.meta as any).env.VITE_SUPABASE_ANON_KEY || "";
  
  const localUrl = localStorage.getItem("VOTING_SUPABASE_URL") || "";
  const localKey = localStorage.getItem("VOTING_SUPABASE_ANON_KEY") || "";

  const finalUrl = isPlaceholder(envUrl) ? localUrl : envUrl;
  const finalKey = isPlaceholder(envKey) ? localKey : envKey;

  const urlValid = !isPlaceholder(finalUrl);
  const keyValid = !isPlaceholder(finalKey);

  return {
    url: finalUrl,
    key: finalKey,
    isConfigured: urlValid && keyValid,
    source: !isPlaceholder(envUrl) ? "env" : !isPlaceholder(localUrl) ? "settings" : "none"
  };
};

// Lazy creation of Supabase Client to prevent crash if keys are invalid
let supabaseClientInstance: any = null;

export const getSupabaseClient = () => {
  const { url, key, isConfigured } = getKeys();
  if (!isConfigured) return null;
  
  if (!supabaseClientInstance) {
    try {
      supabaseClientInstance = createClient(url, key);
    } catch (e) {
      console.warn("Failed to initialize Supabase client:", e);
      return null;
    }
  }
  return supabaseClientInstance;
};

// ==========================================
// LOCAL DATABASE SEED DATA (FALLBACK & OFFLINE)
// ==========================================

const DEFAULT_SECTIONS: Section[] = [
  { id: "sec-1", section_name: "Head Boy" },
  { id: "sec-2", section_name: "Head Girl" },
  { id: "sec-3", section_name: "Sports Prefect" },
  { id: "sec-4", section_name: "Arts & Culture Prefect" }
];

const DEFAULT_CANDIDATES: Candidate[] = [
  // Head Boy
  { id: "cand-1", name: "Alexander Wright", class: "Grade 12A", photo_url: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=300&q=80", section_id: "sec-1" },
  { id: "cand-2", name: "Marcus Johnson", class: "Grade 12B", photo_url: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80", section_id: "sec-1" },
  { id: "cand-3", name: "Ethan Vance", class: "Grade 11C", photo_url: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=300&q=80", section_id: "sec-1" },
  
  // Head Girl
  { id: "cand-4", name: "Sophia Martinez", class: "Grade 12A", photo_url: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=300&q=80", section_id: "sec-2" },
  { id: "cand-5", name: "Chloe Henderson", class: "Grade 12C", photo_url: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=300&q=80", section_id: "sec-2" },
  { id: "cand-6", name: "Aria Nkosi", class: "Grade 11B", photo_url: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80", section_id: "sec-2" },

  // Sports Prefect
  { id: "cand-7", name: "Tyler Brooks", class: "Grade 12B", photo_url: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=300&q=80", section_id: "sec-3" },
  { id: "cand-8", name: "Zoe Patel", class: "Grade 11A", photo_url: "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=300&q=80", section_id: "sec-3" },

  // Arts Prefect
  { id: "cand-9", name: "Lucas Vance", class: "Grade 12C", photo_url: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=300&q=80", section_id: "sec-4" },
  { id: "cand-10", name: "Maya Lin", class: "Grade 12A", photo_url: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=300&q=80", section_id: "sec-4" }
];

// Helper to seed localStorage
const initLocalDb = () => {
  if (!localStorage.getItem("VOTING_SECTIONS")) {
    localStorage.setItem("VOTING_SECTIONS", JSON.stringify(DEFAULT_SECTIONS));
  }
  if (!localStorage.getItem("VOTING_CANDIDATES")) {
    localStorage.setItem("VOTING_CANDIDATES", JSON.stringify(DEFAULT_CANDIDATES));
  }
  if (!localStorage.getItem("VOTING_VOTED_STUDENTS")) {
    localStorage.setItem("VOTING_VOTED_STUDENTS", JSON.stringify([]));
  }
  if (!localStorage.getItem("VOTING_VOTES")) {
    localStorage.setItem("VOTING_VOTES", JSON.stringify([]));
  }
  if (!localStorage.getItem("VOTING_ONLINE_STUDENTS")) {
    // Keep track of active sessions/online students (simulated for admin)
    localStorage.setItem("VOTING_ONLINE_STUDENTS", JSON.stringify([]));
  }
};

initLocalDb();

// ==========================================
// CORE DB SERVICE (AUTO DETECTS SUPABASE VS LOCAL)
// ==========================================

export const dbService = {
  // Check if we are using real Supabase or fallback
  isSupabaseConfigured(): boolean {
    return getKeys().isConfigured;
  },

  getDbConfig() {
    return getKeys();
  },

  saveSettings(url: string, key: string) {
    localStorage.setItem("VOTING_SUPABASE_URL", url);
    localStorage.setItem("VOTING_SUPABASE_ANON_KEY", key);
    // Reset client
    supabaseClientInstance = null;
  },

  clearSettings() {
    localStorage.removeItem("VOTING_SUPABASE_URL");
    localStorage.removeItem("VOTING_SUPABASE_ANON_KEY");
    // Reset client
    supabaseClientInstance = null;
  },

  // 1. STUDENTS / AUTHENTICATION
  async validateStudentId(studentId: string): Promise<{ valid: boolean; alreadyVoted: boolean }> {
    // Standard rule: 0001 to 1000
    const idNum = parseInt(studentId, 10);
    if (isNaN(idNum) || idNum < 1 || idNum > 1000 || studentId.length !== 4) {
      return { valid: false, alreadyVoted: false };
    }

    const client = getSupabaseClient();
    if (client) {
      try {
        // Query student from Supabase
        const { data, error } = await client
          .from("students")
          .select("has_voted")
          .eq("id", studentId)
          .single();

        if (error) {
          // If student doesn't exist, try to insert it as a valid student that hasn't voted yet
          if (error.code === "PGRST116") { // single row not found
            const { error: insertError } = await client
              .from("students")
              .insert([{ id: studentId, has_voted: false }]);
            if (insertError) {
              console.warn("Failed to register student in Supabase:", insertError);
            }
            return { valid: true, alreadyVoted: false };
          }
          console.warn("Error fetching student from Supabase:", error);
          throw error;
        }
        return { valid: true, alreadyVoted: !!data.has_voted };
      } catch (err) {
        console.warn("Supabase validateStudentId failed, falling back to local:", err);
      }
    }

    // Local storage fallback
    const votedList: string[] = JSON.parse(localStorage.getItem("VOTING_VOTED_STUDENTS") || "[]");
    const alreadyVoted = votedList.includes(studentId);
    return { valid: true, alreadyVoted };
  },

  // Record that a student has logged in (simulated online state)
  async markStudentOnline(studentId: string, loginTime: string): Promise<void> {
    const onlineList = JSON.parse(localStorage.getItem("VOTING_ONLINE_STUDENTS") || "[]");
    const filtered = onlineList.filter((item: any) => item.id !== studentId);
    filtered.push({ id: studentId, timestamp: loginTime });
    localStorage.setItem("VOTING_ONLINE_STUDENTS", JSON.stringify(filtered));
  },

  async markStudentOffline(studentId: string): Promise<void> {
    const onlineList = JSON.parse(localStorage.getItem("VOTING_ONLINE_STUDENTS") || "[]");
    const filtered = onlineList.filter((item: any) => item.id !== studentId);
    localStorage.setItem("VOTING_ONLINE_STUDENTS", JSON.stringify(filtered));
  },

  async getOnlineStudents(): Promise<Array<{ id: string; timestamp: string }>> {
    return JSON.parse(localStorage.getItem("VOTING_ONLINE_STUDENTS") || "[]");
  },

  // 2. SECTIONS
  async getSections(): Promise<Section[]> {
    const client = getSupabaseClient();
    if (client) {
      try {
        const { data, error } = await client
          .from("sections")
          .select("*")
          .order("id", { ascending: true });
        
        if (!error && data) return data;
        console.warn("Error fetching sections from Supabase:", error);
      } catch (err) {
        console.warn("Supabase getSections failed:", err);
      }
    }

    // Local storage fallback
    return JSON.parse(localStorage.getItem("VOTING_SECTIONS") || "[]");
  },

  async addSection(name: string): Promise<Section> {
    const client = getSupabaseClient();
    if (client) {
      try {
        const { data, error } = await client
          .from("sections")
          .insert([{ section_name: name }])
          .select()
          .single();
        if (!error && data) return data;
        console.warn("Error adding section to Supabase:", error);
      } catch (err) {
        console.warn("Supabase addSection failed:", err);
      }
    }

    // Local Storage
    const sections: Section[] = JSON.parse(localStorage.getItem("VOTING_SECTIONS") || "[]");
    const newSection: Section = {
      id: "sec-" + Date.now(),
      section_name: name
    };
    sections.push(newSection);
    localStorage.setItem("VOTING_SECTIONS", JSON.stringify(sections));
    return newSection;
  },

  async editSection(id: string, name: string): Promise<void> {
    const client = getSupabaseClient();
    if (client) {
      try {
        const { error } = await client
          .from("sections")
          .update({ section_name: name })
          .eq("id", id);
        if (!error) return;
        console.warn("Error editing section in Supabase:", error);
      } catch (err) {
        console.warn("Supabase editSection failed:", err);
      }
    }

    // Local Storage
    const sections: Section[] = JSON.parse(localStorage.getItem("VOTING_SECTIONS") || "[]");
    const updated = sections.map(s => s.id === id ? { ...s, section_name: name } : s);
    localStorage.setItem("VOTING_SECTIONS", JSON.stringify(updated));
  },

  async deleteSection(id: string): Promise<void> {
    const client = getSupabaseClient();
    if (client) {
      try {
        const { error } = await client
          .from("sections")
          .delete()
          .eq("id", id);
        if (!error) return;
        console.warn("Error deleting section in Supabase:", error);
      } catch (err) {
        console.warn("Supabase deleteSection failed:", err);
      }
    }

    // Local Storage
    const sections: Section[] = JSON.parse(localStorage.getItem("VOTING_SECTIONS") || "[]");
    const filtered = sections.filter(s => s.id !== id);
    localStorage.setItem("VOTING_SECTIONS", JSON.stringify(filtered));

    // Also delete candidates associated with this section
    const candidates: Candidate[] = JSON.parse(localStorage.getItem("VOTING_CANDIDATES") || "[]");
    const filteredCandidates = candidates.filter(c => c.section_id !== id);
    localStorage.setItem("VOTING_CANDIDATES", JSON.stringify(filteredCandidates));

    // Also delete votes associated with this section
    const votes: Vote[] = JSON.parse(localStorage.getItem("VOTING_VOTES") || "[]");
    const filteredVotes = votes.filter(v => v.section_id !== id);
    localStorage.setItem("VOTING_VOTES", JSON.stringify(filteredVotes));
  },

  // 3. CANDIDATES
  async getCandidates(): Promise<Candidate[]> {
    const client = getSupabaseClient();
    if (client) {
      try {
        const { data, error } = await client
          .from("candidates")
          .select("*")
          .order("name", { ascending: true });
        if (!error && data) return data;
        console.warn("Error fetching candidates from Supabase:", error);
      } catch (err) {
        console.warn("Supabase getCandidates failed:", err);
      }
    }

    // Local Storage Fallback
    return JSON.parse(localStorage.getItem("VOTING_CANDIDATES") || "[]");
  },

  async addCandidate(candidate: Omit<Candidate, "id">): Promise<Candidate> {
    const client = getSupabaseClient();
    if (client) {
      try {
        const { data, error } = await client
          .from("candidates")
          .insert([candidate])
          .select()
          .single();
        if (!error && data) return data;
        console.warn("Error adding candidate to Supabase:", error);
      } catch (err) {
        console.warn("Supabase addCandidate failed:", err);
      }
    }

    // Local Storage
    const candidates: Candidate[] = JSON.parse(localStorage.getItem("VOTING_CANDIDATES") || "[]");
    const newCandidate: Candidate = {
      ...candidate,
      id: "cand-" + Date.now()
    };
    candidates.push(newCandidate);
    localStorage.setItem("VOTING_CANDIDATES", JSON.stringify(candidates));
    return newCandidate;
  },

  async deleteCandidate(id: string): Promise<void> {
    const client = getSupabaseClient();
    if (client) {
      try {
        const { error } = await client
          .from("candidates")
          .delete()
          .eq("id", id);
        if (!error) return;
        console.warn("Error deleting candidate from Supabase:", error);
      } catch (err) {
        console.warn("Supabase deleteCandidate failed:", err);
      }
    }

    // Local Storage
    const candidates: Candidate[] = JSON.parse(localStorage.getItem("VOTING_CANDIDATES") || "[]");
    const filtered = candidates.filter(c => c.id !== id);
    localStorage.setItem("VOTING_CANDIDATES", JSON.stringify(filtered));

    // Delete votes for this candidate too
    const votes: Vote[] = JSON.parse(localStorage.getItem("VOTING_VOTES") || "[]");
    const filteredVotes = votes.filter(v => v.candidate_id !== id);
    localStorage.setItem("VOTING_VOTES", JSON.stringify(filteredVotes));
  },

  // 4. VOTING ENGINE
  async submitVote(studentId: string, candidateId: string, sectionId: string): Promise<void> {
    const client = getSupabaseClient();
    if (client) {
      try {
        const { error } = await client
          .from("votes")
          .insert([{
            student_id: studentId,
            candidate_id: candidateId,
            section_id: sectionId
          }]);
        if (!error) return;
        console.warn("Error submitting vote to Supabase:", error);
        throw error;
      } catch (err) {
        console.warn("Supabase submitVote failed, falling back to local:", err);
      }
    }

    // Local Storage
    const votes: Vote[] = JSON.parse(localStorage.getItem("VOTING_VOTES") || "[]");
    // Check if duplicate for this section + student just to be absolutely safe (local prevention)
    const duplicate = votes.some(v => v.student_id === studentId && v.section_id === sectionId);
    if (!duplicate) {
      votes.push({
        id: "vote-" + Date.now() + "-" + Math.random().toString(36).substr(2, 4),
        student_id: studentId,
        candidate_id: candidateId,
        section_id: sectionId,
        timestamp: new Date().toISOString()
      });
      localStorage.setItem("VOTING_VOTES", JSON.stringify(votes));
    }
  },

  async finalizeVotingSession(studentId: string): Promise<void> {
    const client = getSupabaseClient();
    if (client) {
      try {
        const { error } = await client
          .from("students")
          .update({ has_voted: true })
          .eq("id", studentId);
        
        if (!error) return;
        console.warn("Error finalizing student voting status in Supabase:", error);
        throw error;
      } catch (err) {
        console.warn("Supabase finalizeVotingSession failed, falling back to local:", err);
      }
    }

    // Local Storage
    const votedList: string[] = JSON.parse(localStorage.getItem("VOTING_VOTED_STUDENTS") || "[]");
    if (!votedList.includes(studentId)) {
      votedList.push(studentId);
      localStorage.setItem("VOTING_VOTED_STUDENTS", JSON.stringify(votedList));
    }
  },

  // 5. ANALYTICS / ADMIN STATS
  async getAllVotes(): Promise<Vote[]> {
    const client = getSupabaseClient();
    if (client) {
      try {
        const { data, error } = await client
          .from("votes")
          .select("*");
        if (!error && data) return data;
        console.warn("Error fetching all votes from Supabase:", error);
      } catch (err) {
        console.warn("Supabase getAllVotes failed:", err);
      }
    }

    // Local Storage Fallback
    return JSON.parse(localStorage.getItem("VOTING_VOTES") || "[]");
  },

  async getVotedStudentIds(): Promise<string[]> {
    const client = getSupabaseClient();
    if (client) {
      try {
        const { data, error } = await client
          .from("students")
          .select("id")
          .eq("has_voted", true);
        
        if (!error && data) {
          return data.map((s: any) => s.id);
        }
        console.warn("Error fetching voted student IDs from Supabase:", error);
      } catch (err) {
        console.warn("Supabase getVotedStudentIds failed:", err);
      }
    }

    // Local Storage Fallback
    return JSON.parse(localStorage.getItem("VOTING_VOTED_STUDENTS") || "[]");
  },

  // Clear all vote data to reset the election (extremely helpful admin test tool!)
  async resetElection(): Promise<void> {
    const client = getSupabaseClient();
    if (client) {
      try {
        // Delete all votes first due to foreign key constraints
        const { error: err1 } = await client.from("votes").delete().neq("id", "00000000-0000-0000-0000-000000000000");
        // Reset student has_voted status
        const { error: err2 } = await client.from("students").update({ has_voted: false }).neq("id", "none");
        
        if (!err1 && !err2) return;
        console.warn("Error resetting election in Supabase:", { err1, err2 });
      } catch (err) {
        console.warn("Supabase resetElection failed:", err);
      }
    }

    // Local Storage
    localStorage.setItem("VOTING_VOTED_STUDENTS", JSON.stringify([]));
    localStorage.setItem("VOTING_VOTES", JSON.stringify([]));
    localStorage.setItem("VOTING_ONLINE_STUDENTS", JSON.stringify([]));
  }
};
