(function () {
  var jobs = [
    {
      id: "northwind",
      company: "Northwind Labs",
      title: "Software Engineering Intern",
      location: "Bengaluru",
      season: "Summer 2027",
      family: "SWE",
      level: "intern",
      levelLabel: "Internship",
      score: 84,
      cardReason: "Class of 2027 matches, and Python plus Java are already on the profile.",
      eligibility: "clear",
      eligibilityLabel: "Class of 2027",
      deadline: "2027-01-15",
      deadlineNote: "The sample posting states 15 January 2027. A future date is not proof the role is still open.",
      stipend: "Not stated",
      applicant: { state: "unavailable", text: "Unavailable. Not shown as zero." },
      source: "Synthetic sample. Not fetched.",
      breakdown: [
        { label: "Experience band", mark: "Strong", text: "The posting is an internship for students. The profile has no full-time years. That matches this band." },
        { label: "Skill evidence", mark: "Partial", text: "Python projects and Java coursework cover the required languages. Distributed systems is preferred and has no evidence on the profile. That is missing evidence, not a recorded rejection of the topic." },
        { label: "Career direction", mark: "Strong", text: "Software engineering internship, which matches the stated target." },
        { label: "Eligibility", mark: "Clear", text: "The sample posting names graduating classes of 2026 and 2027." }
      ],
      gaps: [
        { skill: "Python", ask: "Required", reading: "Evidence on the profile", detail: "Course projects and a small RAG demo on resume v2." },
        { skill: "Java", ask: "Required", reading: "Evidence on the profile", detail: "Data-structures coursework." },
        { skill: "Distributed systems", ask: "Preferred", reading: "Missing evidence", detail: "Not mentioned on the profile or either resume version." }
      ],
      jd: "Summer internship in Bengaluru for students graduating in 2026 or 2027. You will work with a product team on backend features. Required: one of Python or Java, and a project you can explain. Preferred: a course or project that touched distributed systems. Twelve weeks, on site three days a week."
    },
    {
      id: "kaveri",
      company: "Kaveri AI",
      title: "Applied Machine Learning Intern",
      location: "Hyderabad",
      season: "Summer 2027",
      family: "AI",
      level: "intern",
      levelLabel: "Internship",
      score: 79,
      cardReason: "ML coursework fits an applied intern role. Production ML and PyTorch are not on the profile.",
      eligibility: "clear",
      eligibilityLabel: "Penultimate or final year",
      deadline: "2026-12-20",
      deadlineNote: "The sample posting states 20 December 2026. A future date is not proof the role is still open.",
      stipend: "Sample posting states Rs 50,000 a month.",
      applicant: { state: "unavailable", text: "Unavailable. Not shown as zero." },
      source: "Synthetic sample. Not fetched.",
      breakdown: [
        { label: "Experience band", mark: "Strong", text: "Intern requisition for a student in the penultimate or final year. Years of full-time work are not the constraint." },
        { label: "Skill evidence", mark: "Partial", text: "An introductory ML course and a classification assignment are on resume v2. The posting also prefers PyTorch and some exposure to a model that other people used. Neither is on the profile. Coursework is not production experience." },
        { label: "Career direction", mark: "Strong", text: "Applied ML is inside the stated target." },
        { label: "Eligibility", mark: "Clear", text: "The sample posting asks for a penultimate or final-year student. May 2027 fits." }
      ],
      gaps: [
        { skill: "Machine learning", ask: "Required", reading: "Coursework only", detail: "Intro course and one classification assignment. No shipped model." },
        { skill: "Python", ask: "Required", reading: "Evidence on the profile", detail: "Used in the RAG demo and the course assignment." },
        { skill: "PyTorch", ask: "Preferred", reading: "Missing evidence", detail: "Absent from v1 and v2. The profile does not claim it." }
      ],
      jd: "Hyderabad internship for penultimate or final-year students. You will help evaluate a classification model on an internal dataset and write up errors. Required: Python and an ML course. Preferred: PyTorch and a project someone else ran in production. Stipend stated as Rs 50,000 a month. Apply by 20 December 2026."
    },
    {
      id: "metrostack",
      company: "MetroStack",
      title: "Backend Engineering Intern",
      location: "Pune, hybrid",
      season: "Summer 2027",
      family: "SWE",
      level: "intern",
      levelLabel: "Internship",
      score: 73,
      cardReason: "Backend coursework fits. Kubernetes is listed and has no profile evidence.",
      eligibility: "clear",
      eligibilityLabel: "Class of 2026 or 2027",
      deadline: "2027-01-08",
      deadlineNote: "The sample posting states 8 January 2027. A future date is not proof the role is still open.",
      stipend: "Not stated",
      applicant: { state: "unavailable", text: "Unavailable. Not shown as zero." },
      source: "Synthetic sample. Not fetched.",
      breakdown: [
        { label: "Experience band", mark: "Strong", text: "Internship. The profile's zero full-time years fit this band." },
        { label: "Skill evidence", mark: "Partial", text: "Java and a SQL course project match the required stack. Kubernetes is preferred. There is no evidence for it." },
        { label: "Career direction", mark: "Strong", text: "Backend engineering matches the recorded interest." },
        { label: "Eligibility", mark: "Clear", text: "The sample posting names 2026 and 2027 graduates." }
      ],
      gaps: [
        { skill: "Java", ask: "Required", reading: "Evidence on the profile", detail: "Data-structures coursework." },
        { skill: "SQL", ask: "Required", reading: "Coursework", detail: "One database project. Window functions are a goal, not a claimed skill." },
        { skill: "Kubernetes", ask: "Preferred", reading: "Missing evidence", detail: "No project and no coursework mention." }
      ],
      jd: "Pune hybrid internship for 2026 or 2027 graduates. The team maintains internal APIs. Required: Java and SQL. Preferred: any exposure to Kubernetes. The sample process mentions a short coding exercise after the form. Deadline 8 January 2027."
    },
    {
      id: "saffron",
      company: "Saffron Pay",
      title: "Software Intern",
      location: "Bengaluru",
      season: "Not stated",
      family: "SWE",
      level: "intern",
      levelLabel: "Title says intern",
      score: 68,
      cardReason: "Language overlap is real, but the posting never says who may apply.",
      eligibility: "needs-checking",
      eligibilityLabel: "Needs checking",
      deadline: null,
      deadlineNote: "No deadline is stated. The listing stays visible. An unknown deadline is not treated as closed.",
      stipend: "Not stated",
      applicant: { state: "unavailable", text: "Unavailable. Not shown as zero." },
      source: "Synthetic sample. Not fetched.",
      breakdown: [
        { label: "Experience band", mark: "Partial", text: "The title says intern. The body never states years of experience or a student requirement, so the band is only partly known." },
        { label: "Skill evidence", mark: "Partial", text: "Python and SQL are required and both have some profile evidence. Payments domain has none." },
        { label: "Career direction", mark: "Strong", text: "Software internship work matches the target, if the role is in fact an internship." },
        { label: "Eligibility", mark: "Needs checking", text: "Graduation year, degree, and student status are absent. The listing is kept. It is not marked eligible, and it is not removed." }
      ],
      gaps: [
        { skill: "Python", ask: "Required", reading: "Evidence on the profile", detail: "Projects on resume v2." },
        { skill: "SQL", ask: "Required", reading: "Coursework", detail: "One database project." },
        { skill: "Payments domain", ask: "Described in the posting", reading: "Missing evidence", detail: "No payments project on the profile." },
        { skill: "Graduation rule", ask: "Not stated", reading: "Needs checking", detail: "The posting does not say which class years may apply." }
      ],
      jd: "Bengaluru. Software intern on the ledger team. Required: Python and SQL. You will fix reconciliation bugs and add tests. The sample text does not state a graduation year, a degree, a deadline, or whether the role is limited to students."
    },
    {
      id: "harbour",
      company: "Harbour Cloud",
      title: "Platform Engineering Intern",
      location: "Remote, India",
      season: "Summer 2027",
      family: "SWE",
      level: "intern",
      levelLabel: "Internship",
      score: 61,
      cardReason: "Python is only a partial stand-in for the Go the posting asks for.",
      eligibility: "clear",
      eligibilityLabel: "Students in India",
      deadline: "2027-01-31",
      deadlineNote: "The sample posting states 31 January 2027. A future date is not proof the role is still open.",
      stipend: "Not stated",
      applicant: {
        state: "sample-clicks",
        text: "Sample source field: 86 apply clicks. Meaning: clicks toward an application, not completed applications. This figure is sample data, not a live source."
      },
      source: "Synthetic sample. Not fetched.",
      breakdown: [
        { label: "Experience band", mark: "Strong", text: "Student internship. The senior-years penalty does not apply." },
        { label: "Skill evidence", mark: "Weak", text: "The posting requires Go. The profile has no Go evidence. Python is accepted only as a second language in the sample text, and Python is present." },
        { label: "Career direction", mark: "Partial", text: "Platform work is adjacent to backend interest. Go itself has no recorded interest either way." },
        { label: "Eligibility", mark: "Clear", text: "The sample posting asks for students who can work from India." }
      ],
      gaps: [
        { skill: "Go", ask: "Required", reading: "Missing evidence", detail: "No project. Interest is not recorded either way. A skills goal asks whether a short trial is worth it. No task exists yet." },
        { skill: "Python", ask: "Secondary", reading: "Evidence on the profile", detail: "Present, and the posting treats it as secondary." }
      ],
      jd: "Remote within India. Platform internship for enrolled students. Required: Go. Python is useful and not sufficient on its own in this sample text. You will write a small internal service and its tests. A sample source field reports 86 apply clicks. Deadline 31 January 2027."
    },
    {
      id: "nila",
      company: "Nila Health",
      title: "Machine Learning Intern",
      location: "Chennai",
      season: "Summer 2027",
      family: "AI",
      level: "intern",
      levelLabel: "Internship",
      score: 54,
      cardReason: "SQL and intro ML overlap. Healthcare ML and production experience are absent.",
      eligibility: "clear",
      eligibilityLabel: "Final-year students",
      deadline: "2027-02-28",
      deadlineNote: "The sample posting states 28 February 2027. A future date is not proof the role is still open.",
      stipend: "Not stated",
      applicant: { state: "unavailable", text: "Unavailable. Not shown as zero." },
      source: "Synthetic sample. Not fetched.",
      breakdown: [
        { label: "Experience band", mark: "Strong", text: "Final-year internship. Full-time years are not the mismatch." },
        { label: "Skill evidence", mark: "Partial", text: "SQL coursework and an intro ML assignment overlap the tools. The posting wants clinical-text experience and a model that has been watched in production. The profile has neither." },
        { label: "Career direction", mark: "Partial", text: "ML matches the target. Healthcare is not on the profile and is not recorded as a preference." },
        { label: "Eligibility", mark: "Clear", text: "Final-year students. May 2027 fits that wording." }
      ],
      gaps: [
        { skill: "SQL", ask: "Required", reading: "Coursework", detail: "One database project." },
        { skill: "Machine learning", ask: "Required", reading: "Coursework only", detail: "Not production ML." },
        { skill: "Healthcare domain", ask: "Described in the posting", reading: "Missing evidence", detail: "No coursework or project on the profile." }
      ],
      jd: "Chennai. Final-year ML internship. You will query clinical notes and report model errors to a review group. Required: SQL and an ML course. The sample team wants prior exposure to healthcare data. Deadline 28 February 2027."
    },
    {
      id: "embedded",
      company: "EmbeddedForge",
      title: "Firmware Engineering Intern",
      location: "Bengaluru",
      season: "Summer 2027",
      family: "Other",
      level: "intern",
      levelLabel: "Internship",
      score: 24,
      cardReason: "The intern band matches on years. Firmware is outside the recorded direction and the evidence.",
      eligibility: "clear",
      eligibilityLabel: "Class of 2026 or 2027",
      deadline: "2026-12-12",
      deadlineNote: "The sample posting states 12 December 2026. A future date is not proof the role is still open.",
      stipend: "Not stated",
      applicant: { state: "unavailable", text: "Unavailable. Not shown as zero." },
      source: "Synthetic sample. Not fetched.",
      breakdown: [
        { label: "Experience band", mark: "Strong", text: "This is an internship for the class of 2026 or 2027. The low score is not a senior-years penalty. Compare with Helios Systems, where the band itself does not fit." },
        { label: "Skill evidence", mark: "Weak", text: "C for microcontrollers and hardware debugging have no evidence on the profile." },
        { label: "Career direction", mark: "Weak", text: "No embedded interest is recorded. Direction is scored separately from years of experience." },
        { label: "Eligibility", mark: "Clear", text: "Student eligibility is stated. The listing stays visible with a low score. The sample pipeline status is Rejected, which is a manual label, not a hidden filter." }
      ],
      gaps: [
        { skill: "Embedded C", ask: "Required", reading: "No evidence and outside recorded direction", detail: "No projects. No interest recorded." },
        { skill: "Hardware bring-up", ask: "Required", reading: "Missing evidence", detail: "Nothing on either resume version." }
      ],
      jd: "Bengaluru firmware internship for the class of 2026 or 2027. Required: C on a microcontroller and a lab course or project with hardware. You will debug a sensor board. Deadline 12 December 2026."
    },
    {
      id: "helios",
      company: "Helios Systems",
      title: "Senior Software Engineer",
      location: "Bengaluru",
      season: "Full time",
      family: "SWE",
      level: "senior",
      levelLabel: "Senior, not an internship",
      score: 17,
      cardReason: "The posting asks for 5–6 years. The profile has none, and the target is an internship.",
      eligibility: "mismatch",
      eligibilityLabel: "Not a student role",
      deadline: "2027-01-05",
      deadlineNote: "The sample posting states 5 January 2027. A future date is not proof the role is still open. The low score does not remove the listing.",
      stipend: "Salary not used in the sample score.",
      applicant: { state: "unavailable", text: "Unavailable. Not shown as zero." },
      source: "Synthetic sample. Not fetched.",
      breakdown: [
        { label: "Experience band", mark: "Weak", text: "The sample posting asks for 5–6 years of software work and ownership of a production service. The profile has 0 full-time years. This penalty is for a senior band. It is a different reason from EmbeddedForge, which is an intern role with a direction mismatch." },
        { label: "Skill evidence", mark: "Partial", text: "Java and SQL overlap the description. Production ownership and distributed systems have no evidence." },
        { label: "Career direction", mark: "Weak", text: "The recorded target is an internship. This is a senior individual-contributor role. A low score here is not a permanent block on senior roles later. No lifetime preference is stored." },
        { label: "Eligibility", mark: "Clear mismatch", text: "The posting is not a student or internship requisition. The fact is present, so this is not Needs checking." }
      ],
      gaps: [
        { skill: "Production ownership", ask: "Required, 5–6 years", reading: "Missing evidence", detail: "The profile is a student record with course projects." },
        { skill: "Java", ask: "Required", reading: "Evidence on the profile", detail: "Coursework only, which does not meet a senior ask." },
        { skill: "Distributed systems", ask: "Required", reading: "Missing evidence", detail: "Not on the profile." }
      ],
      jd: "Bengaluru. Senior software engineer. Required: 5–6 years building backend services, Java, SQL, and day-to-day ownership of a production system. This sample posting is not an internship and does not mention students. It is included so a senior band stays visible and explained."
    }
  ];

  window.RedeData = {
    sampleDay: "2026-11-29",
    weekLabels: ["Mon 23", "Tue 24", "Wed 25", "Thu 26", "Fri 27", "Sat 28", "Sun 29"],
    seed: {
      jobs: jobs,
      applications: {
        saffron: {
          status: "saved",
          followUp: "2026-12-10",
          note: "Check graduation rules before writing a draft."
        },
        harbour: {
          status: "saved",
          followUp: "",
          note: "Go is required. No evidence on the profile yet."
        },
        metrostack: {
          status: "applied",
          followUp: "2026-12-05",
          note: "Sample posting mentions a coding exercise."
        },
        kaveri: {
          status: "interview",
          followUp: "2026-12-02",
          note: "Prepare two questions about the intern project."
        },
        embedded: {
          status: "rejected",
          followUp: "",
          note: "Sample status. Direction mismatch. The listing stays on Opportunities."
        }
      },
      tasks: [
        { id: "t1", title: "Note questions for the Kaveri interview", category: "Applications", column: "todo", today: true, goalId: null, jobId: "kaveri" },
        { id: "t2", title: "Finish the MetroStack coding practice", category: "Applications", column: "doing", today: true, goalId: null, jobId: "metrostack" },
        { id: "t3", title: "Revise the ML project bullet on resume v2", category: "Applications", column: "todo", today: true, goalId: "g-ml", jobId: "kaveri" },
        { id: "t4", title: "Read the OS scheduling chapter", category: "Learning", column: "todo", today: false, goalId: "g-os", jobId: null },
        { id: "t5", title: "Write the RAG demo README", category: "Projects", column: "doing", today: true, goalId: "g-ml", jobId: null },
        { id: "t6", title: "List spring internship deadlines", category: "Admin", column: "done", today: false, goalId: null, jobId: null },
        { id: "t7", title: "SQL window-functions exercise", category: "Learning", column: "todo", today: false, goalId: "g-sql", jobId: null }
      ],
      habits: [
        { id: "coding", name: "One coding problem", days: ["done", "done", "done", "missed", "done", "done", ""] },
        { id: "reading", name: "One technical article or notes", days: ["done", "paused", "done", "done", "done", "missed", ""] },
        { id: "review", name: "Review one opportunity fully", days: ["done", "done", "done", "done", "", "", ""] }
      ],
      goals: [
        { id: "g-ml", title: "Finish one applied-ML demo you can talk through", skill: "Machine learning", detail: "Next actions are already on the task board. This page does not create another copy." },
        { id: "g-os", title: "Explain one operating-systems topic without notes", skill: "Operating systems", detail: "The scheduling chapter is already a task." },
        { id: "g-sql", title: "Write a query that uses a window function", skill: "SQL", detail: "The exercise is already a task. Coursework SQL stays labeled as coursework." },
        { id: "g-go", title: "Decide if a short Go trial is worth the time", skill: "Go", detail: "Harbour Cloud asks for Go. There is no evidence on the profile. No task has been added." }
      ],
      skills: [
        { name: "Python", status: "Evidence on the profile", where: "Northwind, Kaveri, MetroStack, Saffron Pay", note: "Course projects and a small RAG demo." },
        { name: "Java", status: "Evidence on the profile", where: "Northwind, MetroStack, Helios", note: "Data-structures coursework. Not senior-level ownership." },
        { name: "SQL", status: "Coursework", where: "MetroStack, Saffron Pay, Nila Health", note: "One database project. Window functions are a goal, not a claimed skill." },
        { name: "React", status: "Small project", where: "Not required by this sample set", note: "A personal portfolio, not a production app." },
        { name: "Machine learning", status: "Coursework only", where: "Kaveri AI, Nila Health", note: "Intro course and one classification assignment. Not production ML." },
        { name: "PyTorch", status: "Missing evidence", where: "Kaveri AI (preferred)", note: "Absent from both resume versions. Not treated as a skill on the profile." },
        { name: "Go", status: "Missing evidence", where: "Harbour Cloud (required)", note: "No project. Interest is not recorded either way." },
        { name: "Kubernetes", status: "Missing evidence", where: "MetroStack (preferred)", note: "No evidence." },
        { name: "Distributed systems", status: "Missing evidence", where: "Northwind (preferred), Helios", note: "No evidence." },
        { name: "Embedded C / firmware", status: "No evidence and outside recorded direction", where: "EmbeddedForge", note: "No projects. No interest recorded. The intern band itself still matches." },
        { name: "Healthcare domain", status: "Missing evidence", where: "Nila Health", note: "Not on the profile." }
      ],
      news: [
        {
          id: "n1",
          source: "Sample community post",
          date: "27 November 2026",
          title: "A short note on reading a job description before you rewrite a resume",
          summary: "Suggests marking each requirement as evidenced, missing, or unclear before editing a single bullet. The sample card stops there.",
          caveat: ""
        },
        {
          id: "n2",
          source: "Sample company engineering blog",
          date: "26 November 2026",
          title: "How one team logs model errors for an intern project",
          summary: "Describes a weekly error review. The post also says the model is faster than last quarter.",
          caveat: "That speed claim is a vendor-style sentence inside a sample article. This card does not treat it as fact."
        },
        {
          id: "n3",
          source: "Sample newsletter",
          date: "25 November 2026",
          title: "Three debugging questions for a first backend internship",
          summary: "What failed, what changed, and how you would confirm a fix. Practical, and bounded to one sitting.",
          caveat: ""
        },
        {
          id: "n4",
          source: "Sample conference write-up",
          date: "22 November 2026",
          title: "Notes from a student session on evaluating classification errors",
          summary: "A recap of confusion-matrix pitfalls. No paper is attached in this sample.",
          caveat: "Source text was not fetched. Nothing here bypasses a paywall, because nothing was requested."
        }
      ],
      events: [
        { date: "2026-12-02", title: "Kaveri follow-up", detail: "Sample reminder from Applications." },
        { date: "2026-12-05", title: "MetroStack check-in", detail: "Sample reminder from Applications." },
        { date: "2026-12-10", title: "Saffron eligibility check", detail: "Sample reminder. Graduation rules are unstated." },
        { date: "2026-12-12", title: "EmbeddedForge deadline", detail: "Stated in the sample posting." },
        { date: "2026-12-20", title: "Kaveri deadline", detail: "Stated in the sample posting." },
        { date: "2027-01-05", title: "Helios deadline", detail: "Senior role. Low score. Still listed." },
        { date: "2027-01-08", title: "MetroStack deadline", detail: "Stated in the sample posting." },
        { date: "2027-01-15", title: "Northwind deadline", detail: "Stated in the sample posting." },
        { date: "2027-01-31", title: "Harbour deadline", detail: "Stated in the sample posting." }
      ],
      profile: {
        name: "Anika Sharma",
        fictional: "Fictional sample profile. Not a real applicant.",
        degree: "B.Tech Computer Science, Sample Institute of Technology, Hyderabad",
        graduation: "Expected May 2027",
        base: "Hyderabad",
        openTo: "Bengaluru, Pune, Chennai, and remote work in India",
        target: "Software-engineering and AI internships for summer 2027",
        years: "0 full-time years. No internship on the resume yet.",
        direction: "Backend, applied ML, and developer tools. No embedded interest is recorded.",
        evidence: [
          "Python: course projects and a small RAG demo over course notes",
          "Java: data-structures coursework",
          "SQL: one database course project",
          "React: a personal portfolio, not a production app",
          "Machine learning: an introductory course and one classification assignment"
        ]
      },
      resumes: [
        {
          id: "v1",
          name: "General SWE",
          date: "August 2026",
          current: false,
          points: [
            "B.Tech Computer Science, Sample Institute of Technology, expected May 2027",
            "Coursework listed first: data structures, databases, introductory machine learning",
            "Projects: one line on a Python RAG demo over course notes",
            "Portfolio site mentioned without a claim of production use"
          ]
        },
        {
          id: "v2",
          name: "AI internship focus",
          date: "November 2026",
          current: true,
          points: [
            "Same degree line as v1. Expected May 2027",
            "Projects: RAG demo described in two lines, still limited to course notes and local files",
            "Classification assignment remains under coursework, not under projects",
            "Data structures and the SQL course project stay as coursework",
            "No PyTorch, Go, Kubernetes, or years of employment added"
          ]
        }
      ],
      suggestions: [
        {
          id: "s1",
          jobId: "kaveri",
          title: "Reorder a bullet that is already on v2",
          text: "The Kaveri posting emphasizes an ML course and a classification task. Resume v2 already has the classification assignment under coursework. Move that existing bullet above the general coursework list. Do not invent a metric, a dataset size, or a production claim for it."
        },
        {
          id: "s2",
          jobId: "kaveri",
          title: "Leave PyTorch off the resume",
          text: "Kaveri prefers PyTorch. PyTorch is not on v1 or v2, and the profile has no project for it. This prototype will not add it to raise the score."
        },
        {
          id: "s3",
          jobId: "helios",
          title: "Leave years of experience off the resume",
          text: "Helios asks for 5–6 years. The profile has none. Adding years, employers, or production ownership would invent evidence. The low score stays explained instead."
        }
      ]
    }
  };
})();
