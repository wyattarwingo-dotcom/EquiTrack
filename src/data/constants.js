export const STATUSES = ['Pending', 'In Progress', 'Resolved']

// Value used by the "Others…" choice. Reports in a custom location store the typed text instead.
export const OTHER = 'Others'

export const CAMPUSES = [
  {
    name: 'Talamban Campus (USC-TC)',
    buildings: [
      { name: 'Joseph Baumgartner Learning Resource Center (JBLRC)', desc: 'Central campus library and learning resource hub.' },
      { name: 'Michael Richartz Center (MR)', desc: 'Event, conference, and hospitality/tourism facility.' },
      { name: 'School of Architecture, Fine Arts, and Design (SAFAD)', desc: 'Houses architecture, fine arts, and design studios and facilities.' },
      { name: 'Fr. Lawrence Bunzel Building (LB)', desc: 'Houses the School of Engineering and major lecture halls.' },
      { name: 'Robert Hoeppener Building (RH)', desc: 'Houses the School of Healthcare Professions.' },
      { name: 'Philip Van Engelen Building (PE)', desc: 'Houses liberal arts, humanities, and social science departments.' },
      { name: 'SMED Building (SM)', desc: 'Science and Mathematics Education Building.' },
      { name: 'Edgar Oehler Building (EO)', desc: 'Wing of the Arnoldus Science Complex (Chemistry).' },
      { name: 'Franz Oster Building (FO)', desc: 'Wing of the Arnoldus Science Complex (Physics).' },
      { name: 'Enrique Schoenig Building (ES)', desc: 'Wing of the Arnoldus Science Complex (Biology).' },
      { name: 'Basic Education – Talamban (BCT)', desc: 'Houses the basic education units on campus.' },
      { name: 'St. Arnold Janssen & St. Joseph Freinademetz Church', desc: 'Main hillside chapel on campus.' },
      { name: 'University Dormitory', desc: 'On-campus student residential halls.' },
      { name: 'Calibration Building', desc: 'Specialized calibration and testing facility.' },
      { name: 'Registrar', desc: 'Central office for student records and enrollment.' },
      { name: 'USC Machine Shop', desc: 'Engineering and technical fabrication workshop.' },
      { name: 'Alumni & Visitors Center', desc: 'Welcoming hub and office for alumni and campus guests.' },
    ],
  },
  {
    name: 'Downtown Campus (USC-DC / Main Campus)',
    buildings: [
      { name: 'Fr. Arthur Dingman Building / Wing (AD)', desc: 'Main building along P. del Rosario Street housing central offices, classrooms, and the main library.' },
      { name: 'Fr. Joseph Watzlawik Wing (JW)', desc: 'Academic wing along Pelaez Street housing classrooms and lecture rooms.' },
      { name: 'Archbishop Gabriel Reyes Wing (GR)', desc: 'Academic wing housing School of Business and Economics (SBE) classrooms and review centers.' },
      { name: 'Ernest Hoerdemann Building', desc: 'Historic academic building housing classrooms and department facilities.' },
      { name: 'Law and Graduate Business Building', desc: 'Houses the School of Law and Governance and graduate business programs.' },
    ],
  },
]

export const BUILDINGS = CAMPUSES.flatMap((c) => c.buildings.map((b) => b.name))
export const BUILDING_INFO = Object.fromEntries(
  CAMPUSES.flatMap((c) => c.buildings.map((b) => [b.name, b.desc])),
)

// The report table stores the location in a 60-character column
export const MAX_LOCATION_LENGTH = 60

// Sign-up is limited to school emails. The server is the real gatekeeper (see server/emailDomain.js);
// this copy only lets the form give instant feedback. Keep it in sync with ALLOWED_EMAIL_DOMAINS.
export const SCHOOL_EMAIL_DOMAINS = ['usc.edu.ph']
export const isSchoolEmail = (email) => {
  const domain = email.trim().toLowerCase().split('@').pop()
  return SCHOOL_EMAIL_DOMAINS.some((d) => domain === d || domain.endsWith(`.${d}`))
}
export const SCHOOL_EMAIL_MESSAGE = `Please use your school email (${SCHOOL_EMAIL_DOMAINS.map((d) => `@${d}`).join(' or ')}).`
