// =====================================================
// Site Configuration — the content of the pages
// =====================================================

const siteConfig = {

  // ---- Landing page board --------------------------
  // Clockwise from GO: a corner, then its side, four times over. On a wide screen each side has nine spaces, as listed.
  // A phone or tablet spreads each side's own spaces out to fit. phone: false leaves a space out on a phone.
  // group sets the colour band. {} is an empty space: give it a title and a link to use it.
  // houses: 1 to 4 houses, 5 for a hotel. They also show on the card the space links to.
  board: [
    { title: "About Me", corner: true, token: true, big: "GO", link: "about.html" },
    { title: "Ohio State", note: "2021–23", group: "education", link: "education.html#education-2" },
    {},
    { title: "Exams P and FM", note: "2024", group: "education", link: "education.html#certification-2" },
    { title: "Rotman", note: "2024–25", group: "education", link: "education.html#education-1" },
    { title: "Chance", note: "Random space", chance: true, phone: false },
    { title: "CFA Level I", note: "2024", group: "education", link: "education.html#certification-1" },
    {},
    { title: "Indiana", note: "2026", group: "education", link: "education.html#education-3" },
    {},
    { title: "Travel", note: "Just visiting", corner: true, link: "travel.html" },
    { title: "Teaching Assistant", note: "2024–25", group: "experience", houses: 1, link: "experience.html#work-5" },
    {},
    { title: "Equity Research", note: "2024–25", group: "experience", houses: 2, link: "experience.html#work-4" },
    {},
    { title: "Total Portfolio", note: "2025", group: "experience", houses: 3, link: "experience.html#work-3" },
    {},
    { title: "Investment Risk", note: "2025–26", group: "experience", houses: 4, link: "experience.html#work-2" },
    {},
    { title: "Factor Investing", note: "2026–now", group: "experience", houses: 5, link: "experience.html#work-1" },
    { title: "Interests", note: "Free parking", corner: true, link: "interests.html" },
    { title: "Real Estate Fund", note: "2022", group: "projects", link: "projects.html#project-4" },
    {},
    { title: "Ohio Crime Rates", note: "2023", group: "projects", link: "projects.html#project-3" },
    {},
    { title: "Public Pensions", note: "2026–now", group: "projects", link: "projects.html#project-2" },
    { title: "Pension Dashboard", note: "Live", group: "projects", link: "pension-dashboard/" },
    {},
    { title: "Market Data", note: "2026–now", group: "projects", link: "projects.html#project-1" },
    {},
    { title: "Blog", note: "Go to", corner: true, link: "blog.html" },
    {},
    { title: "LinkedIn", link: "https://www.linkedin.com/in/ansh-aroraa/" },
    {},
    { title: "GitHub", link: "https://github.com/AnshArora04" },
    {},
    { title: "Email", link: "mailto:ansh.aro@outlook.com" },
    {},
    { title: "Resume", link: "files/Ansh-Arora-Resume.pdf" },
    {}
  ],

  // ---- About Me tiles ------------------------------
  // size: "large" is two by two, "wide" is two across. link, blue and art (a drawing in img/icons.svg) are optional.
  about: [
    { label: "Hello, I’m Ansh", title: "I research hedge funds at CPP Investments in\u00a0Toronto.", size: "large", art: "city", link: "experience.html" },
    { label: "Building", title: "AIM, my own market data and research platform", size: "wide", blue: true, art: "curves", link: "projects.html#project-1" },
    { label: "Reading", title: "Fundamentals of Data Engineering", note: "Joe Reis and Matt Housley", art: "book" },
    { label: "Planning", title: "Where to travel next", art: "plane", link: "travel.html" },
    { label: "Making", title: "Pizza", note: "From American to Neapolitan", art: "pizza", link: "interests.html#interest-2" },
    { label: "Training", title: "Lifting", art: "dumbbell", link: "interests.html#interest-5" },
    { label: "Listening to", title: "Brew Markets and Acquired", size: "wide", art: "headphones", link: "interests.html#interest-6" }
  ],

  // ---- Projects & Research -------------------------
  projects: [
    {
      title: "Multi-Asset Market Data Platform",
      logo: "img/logos/aim.svg",
      logoDark: "img/logos/aim-dark.svg",
      logoName: "AIM",
      date: "Apr 2026 – Present",
      description: "A research platform I build and run on my own. It pulls equities, fundamentals, SEC filings, institutional positioning, FX, rates, commodities and macro data from 20 sources into PostgreSQL: more than 110 tables and about 112M rows, refreshed by roughly 75 scheduled jobs. The public part is a typed Python library that returns research-ready series, such as Treasury curves fitted with bootstrapping, monotone convex and Nelson-Siegel-Svensson methods.",
      tags: ["Python", "PostgreSQL", "asyncio", "Pydantic", "Polars", "pytest", "SEC EDGAR", "Yield Curves"],
      links: [{ label: "View project", url: "https://github.com/AnshArora04/arora_data" }]
    },
    {
      title: "U.S. Public Pensions and the Rise of Alternatives",
      date: "Mar 2026 – Present",
      description: "A Python replication of the headline results in “The Rise of Alternatives” (Begenau, Liang and Siriwardane, Review of Financial Studies, 2026). It matches the paper’s sample of 3,128 system-years, over which alternatives grew from 9% of assets in 2001 to 30% in 2021. The interactive dashboard lets you explore the cleaned Public Plans Database panel by pension system, consultant and state. It tracks alternatives as a share of risky assets only, which went from 13% to 39%.",
      tags: ["Python", "pandas", "statsmodels", "linearmodels", "FastAPI", "Panel Regression", "Asset Allocation"],
      links: [
        { label: "Open dashboard", url: "pension-dashboard/" },
        { label: "View repo", url: "https://github.com/AnshArora04/research-project" }
      ]
    },
    {
      title: "County Crime Rates in Ohio (Undergrad thesis)",
      date: "Oct 2023 – Dec 2023",
      description: "My undergraduate thesis at Ohio State, titled “Data Driven Justice: Exploring Ohio’s Crime Trends Through Census Analysis”. It asks which local characteristics go with violent and property crime across Ohio’s 88 counties. I joined county crime counts from the FBI and the state’s incident-reporting system to census, education and earnings data, giving 48 candidate variables. The regressions were chosen by running stepwise BIC selection on 10,000 random training samples, and the random forests were tuned over a grid of 180 models. The 16-page paper compares which variables each method relies on for each type of crime.",
      tags: ["R", "tidyverse", "ranger", "H2O", "Random Forest", "Stepwise Regression", "Grid Search", "Census Data"],
      downloads: [
        { label: "Download paper (PDF)", file: "files/ohio-county-crime/ohio-county-crime-paper.pdf" },
        { label: "Download supporting files (ZIP)", file: "files/ohio-county-crime/ohio-county-crime-supporting-files.zip" }
      ]
    },
    {
      title: "Real Estate Fund Analysis and Forecast",
      date: "Sep 2022 – Nov 2022",
      description: "An investment memo on an actively managed real estate income fund, written while I was at Ohio State. It covers the fund’s strategy, fees, turnover and holdings, and compares its performance with the Dow Jones U.S. Select REIT Index through changes in the federal funds rate. I forecast six months of prices for the fund and the index in R, using an ARIMA model and an adapted Black-Scholes model. Both pointed down, and the memo recommended passing on the investment.",
      tags: ["R", "ARIMA", "Black-Scholes", "Time Series", "REITs", "Fund Analysis"]
    }
  ],

  // ---- Experience and Education pages ---------------
  // type "work" and "skill" go on Experience; "education" and "certification" on Education
  // optional courses: [{ group, names }] adds a "Relevant courses" button that opens the list
  // points: **two stars** around words make them bold
  // optional logo: an image at the top of the card; logoDark replaces it in the dark theme
  timeline: [
    {
      type: "work",
      role: "Analyst, Capital Markets & Factor Investing",
      organization: "CPP Investments",
      logo: "img/logos/cpp-investments.png",
      location: "Toronto, ON",
      date: "Jul 2026 – Present",
      points: [
        "**Underwrite hedge fund allocations** across equity long/short, macro, systematic and credit strategies, and assess how each fits the wider portfolio.",
        "Separate manager alpha from equity, momentum, credit, rates and custom factor exposures, and test how it holds up across market regimes.",
        "Write and present the quantitative sections of investment committee memos.",
        "**Built a Python framework** that projects portfolio exposures and capital needs over five years."
      ]
    },
    {
      type: "work",
      role: "Analyst, Investment Risk & Strategy",
      organization: "CPP Investments",
      logo: "img/logos/cpp-investments.png",
      location: "Toronto, ON",
      date: "Jul 2025 – Jun 2026",
      points: [
        "Monitored risk across a global real-assets portfolio, attributing volatility, VaR, beta and active risk by theme, geography, sector and factor.",
        "Reviewed infrastructure and real estate transactions and **prepared portfolio impact analysis** on how new investments changed allocations within the broader real assets portfolio.",
        "**Built scenario tools** that put infrastructure and real estate opportunities through the same factor shocks.",
        "Helped improve private-asset risk models by adding geographic, sector and leverage-driven exposures."
      ]
    },
    {
      type: "work",
      role: "Senior Intern Analyst, Total Portfolio",
      organization: "CPP Investments",
      logo: "img/logos/cpp-investments.png",
      location: "Toronto, ON",
      date: "Jan 2025 – Mar 2025",
      points: [
        "Constructed growth, inflation, real-rate and risk-premium **factor-mimicking portfolios from 14 public and private asset classes**, using 20 years of data.",
        "**Built a portfolio model** combining inverse-volatility and mean-variance weights, including private assets.",
        "Backtested traditional, beta and factor rebalancing in Python for portfolios that hold private assets.",
        "Validated an interest rate swap pricer using interpolated SOFR rates."
      ]
    },
    {
      type: "work",
      role: "Equity Research Analyst",
      organization: "Rotman Student Investment Fund",
      logo: "img/logos/rsif.png",
      location: "Toronto, ON",
      date: "Sep 2024 – Jun 2025",
      points: [
        "**Led the Consumer Discretionary sector**: analyzed financial statements, built valuation models and presented to buy-side professionals.",
        "**Pitched a stock that was approved and added to the fund’s portfolio**.",
        "Updated financial models and drafted commentary for quarterly portfolio reviews.",
        "**One of 21 analysts selected from 80 applicants**."
      ]
    },
    {
      type: "work",
      role: "Teaching Assistant",
      organization: "University of Toronto, Rotman School of Management",
      logo: "img/logos/rotman.svg",
      location: "Toronto, ON",
      date: "Sep 2024 – Jun 2025",
      points: [
        "Ran statistics tutorials for **35 MBA students** in Quantitative Reasoning for Management (RSM5801).",
        "Taught R to **79 students** in Big Data and Marketing Analytics (RSM456) and guided their case studies."
      ]
    },
    {
      type: "education",
      role: "Master of Financial Risk Management",
      organization: "University of Toronto, Rotman School of Management",
      logo: "img/logos/rotman.svg",
      location: "Toronto, ON",
      date: "Sep 2024 – Jun 2025",
      points: [
        "**MFRM Student Director and Student Representative**.",
        "**MFRM Director of the Rotman Asset Management Association**.",
        "Ran a simulated hedge fund portfolio with options strategies in a derivatives course.",
        "Completed Training the Street’s workshop on building a company financial model."
      ],
      courses: [
        { group: "Quantitative modeling", names: ["Derivative Models for Risk Management", "Probabilistic Modelling for Risk-Informed Decisions", "Innovations in Financial Technology", "Credit Risk"] },
        { group: "Investments and markets", names: ["Advanced Investments", "Financial Markets, Risk, and Institutions", "Macroeconomics for Financial Risk Management Professionals"] },
        { group: "Risk management and regulation", names: ["Topics in Financial Risk", "Operational Risk", "Regulation of Financial Institutions", "Rotman Risk Management Project"] }
      ]
    },
    {
      type: "education",
      role: "B.S. Mathematics, Finance Specialization",
      organization: "The Ohio State University",
      logo: "img/logos/ohio-state.svg",
      location: "Columbus, OH",
      date: "Aug 2021 – Dec 2023",
      points: [
        "Completed the **four-year degree in two years**.",
        "Minor in Statistics. Graduated **magna cum laude**, with the **Provost Scholarship** and **Dean’s List**.",
        "Coursework in statistical modeling, regression, machine learning, databases, financial mathematics, derivatives and interest theory.",
        "Member of the Big Data and Analytics Association and student investment clubs."
      ],
      courses: [
        { group: "Mathematics and physics", names: ["Partial Differential Equations for Science and Engineering", "Differential Equations and Their Applications", "Linear Algebra", "Foundations of Higher Mathematics", "Calculus III", "Calculus", "Physics: Mechanics, Kinematics, Fluids, Waves"] },
        { group: "Probability and statistics", names: ["Probability", "Introduction to Mathematical Statistics II", "Statistical Modeling for Discovery I", "Individual Studies (undergraduate thesis)", "Introduction to Statistical Inference for Data Analytics", "Introduction to Probability for Data Analytics", "Introduction to Statistical Analysis I", "Introduction to R for Data Science", "Introduction to SAS Software"] },
        { group: "Computing", names: ["Beginning Scientific Computing", "Introduction to Computer Programming in Python", "Modeling and Problem Solving with Spreadsheets and Databases"] },
        { group: "Investments and finance", names: ["Introduction to Financial Mathematics", "Financial Economics for Actuaries", "Theory of Interest", "Foundations of Finance"] },
        { group: "Other", names: ["Principles of Microeconomics", "Principles of Macroeconomics", "Foundations of Accounting", "Introduction to Logic"] }
      ]
    },
    {
      type: "education",
      role: "Indiana University",
      logo: "img/logos/indiana.png",
      location: "Online",
      date: "Jan 2026 – May 2026",
      points: [
        "MATH-M 413: Introduction to Analysis 1, a course in real analysis.",
        "Taking higher-level mathematics while working, to strengthen my logic and proof writing."
      ]
    },
    {
      type: "certification",
      role: "CFA Program, Level I",
      organization: "CFA Institute",
      logo: "img/logos/cfa-institute.svg",
      date: "Passed Oct 2024"
    },
    {
      type: "certification",
      role: "Exam P: Probability",
      organization: "Society of Actuaries",
      logo: "img/logos/soa.png",
      logoDark: "img/logos/soa-dark.png",
      date: "Passed May 2024"
    },
    {
      type: "certification",
      role: "Exam FM: Financial Mathematics",
      organization: "Society of Actuaries",
      logo: "img/logos/soa.png",
      logoDark: "img/logos/soa-dark.png",
      date: "Passed Feb 2024"
    },
    {
      type: "certification",
      role: "Securities Industry Essentials (SIE)",
      organization: "FINRA",
      logo: "img/logos/finra.svg",
      date: "Passed"
    },
    // Skill cards, most important first.
    {
      type: "skill",
      role: "Investing and risk",
      tags: ["Due diligence", "Valuation", "Factor attribution", "Portfolio construction", "Value at Risk", "Scenario analysis", "Backtesting", "Financial modeling"]
    },
    {
      type: "skill",
      role: "Quantitative methods",
      tags: ["Regression", "Panel data", "Time series", "Machine learning", "Monte Carlo simulation", "Portfolio optimization", "Option pricing", "Yield curve fitting"]
    },
    {
      type: "skill",
      role: "Python",
      tags: ["pandas", "NumPy", "Polars", "SciPy", "scikit-learn", "statsmodels", "linearmodels", "matplotlib", "Cufflinks", "asyncio", "Pydantic", "pytest", "Jupyter"]
    },
    {
      type: "skill",
      role: "Investment data and platforms",
      tags: ["Bloomberg", "Capital IQ", "FactSet", "MSCI RiskMetrics", "Arcana", "Albourne", "AlternativeSoft", "Bipsync", "SEC EDGAR"]
    },
    {
      type: "skill",
      role: "R and statistical software",
      tags: ["tidyverse", "ggplot2", "dplyr", "tidyr", "lubridate", "broom", "GGally", "caret", "randomForest", "ranger", "H2O", "MASS", "alr4", "quantmod", "R Markdown", "SAS", "MATLAB"]
    },
    {
      type: "skill",
      role: "Databases and engineering",
      tags: ["SQL", "PostgreSQL", "Supabase", "MySQL", "Redis", "Microsoft Access", "Data pipelines", "FastAPI", "Celery", "Git", "HTML"]
    },
    {
      type: "skill",
      role: "AI tools",
      tags: ["Claude Code", "Claude Platform", "OpenAI Codex", "OpenAI API Platform", "Custom agent skills"]
    },
    {
      type: "skill",
      role: "Business tools",
      tags: ["Excel", "Tableau", "PowerPoint", "Word", "Outlook", "Google Workspace"]
    }
  ],

  // ---- Interests ------------------------------------
  interests: [
    { title: "Ice cream making", description: "From gelato to frozen custard." },
    { title: "Pizza making", description: "From American to Neapolitan." },
    { title: "Cooking", description: "Italian and Indian fusion." },
    { title: "Board and card games", description: "" },
    { title: "Lifting and volleyball", description: "" },
    { title: "Podcasts", description: "Odd Lots, Acquired and Wall Street Breakfast." }
  ],

  // ---- Travel --------------------------------------
  // A country listed here is white on the globe. at: latitude, longitude, as Google Maps copies them.
  // with: anything the map draws separately that belongs to the country.
  travel: [
    {
      country: "Canada",
      places: [
        { name: "Toronto", at: [43.65, -79.38] },
        { name: "Vancouver", at: [49.28, -123.12] },
        { name: "Montreal", at: [45.50, -73.57] },
        { name: "Niagara Falls", at: [43.09, -79.08] }
      ]
    },
    {
      country: "United States",
      with: ["Puerto Rico"],
      places: [
        { name: "Columbus", at: [39.96, -83.00] },
        { name: "Cleveland", at: [41.50, -81.69] },
        { name: "Cincinnati", at: [39.10, -84.51] },
        { name: "Chicago", at: [41.88, -87.63] },
        { name: "Wisconsin Dells", at: [43.63, -89.77] },
        { name: "Bloomington, MN", at: [44.84, -93.30] },
        { name: "Washington, DC", at: [38.91, -77.04] },
        { name: "Orlando", at: [28.54, -81.38] },
        { name: "Miami", at: [25.76, -80.19] },
        { name: "Key West", at: [24.56, -81.78] },
        { name: "San Juan, Puerto Rico", at: [18.47, -66.11] },
        { name: "Dallas", at: [32.78, -96.80] },
        { name: "Los Angeles", at: [34.05, -118.24] },
        { name: "Santa Barbara", at: [34.42, -119.70] },
        { name: "San Francisco", at: [37.77, -122.42] },
        { name: "Sacramento", at: [38.58, -121.49] }
      ]
    },
    {
      country: "India",
      places: [
        { name: "Delhi", at: [28.61, 77.21] },
        { name: "Jalandhar", at: [31.33, 75.58] }
      ]
    },
    {
      country: "Italy",
      places: [
        { name: "Milan", at: [45.46, 9.19] },
        { name: "Pisa", at: [43.72, 10.40] },
        { name: "Florence", at: [43.77, 11.26] },
        { name: "Rome", at: [41.90, 12.50] },
        { name: "Naples", at: [40.85, 14.27] },
        { name: "Salerno", at: [40.68, 14.77] },
        { name: "Palermo", at: [38.12, 13.36] },
        { name: "Messina", at: [38.19, 15.55] }
      ]
    },
    {
      country: "Mexico",
      places: [
        { name: "Cancún", at: [21.16, -86.85] },
        { name: "Playa del Carmen", at: [20.63, -87.08] }
      ]
    },
    {
      country: "Brazil",
      places: [
        { name: "Rio de Janeiro", at: [-22.91, -43.17] }
      ]
    }
  ],

  // ---- Writing / Blog posts -----------------------
  // Empty for now. A post is { title: "", date: "", excerpt: "", link: "" }.
  writing: []

};
