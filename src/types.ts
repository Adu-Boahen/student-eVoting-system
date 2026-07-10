export interface Student {
  id: string; // "0001" to "1000"
  has_voted: boolean;
}

export interface Section {
  id: string;
  section_name: string;
}

export interface Candidate {
  id: string;
  name: string;
  class: string;
  photo_url: string;
  section_id: string;
}

export interface Vote {
  id: string;
  student_id: string;
  candidate_id: string;
  section_id: string;
  timestamp: string;
}
