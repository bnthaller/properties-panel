// Users (Last, First)
const usersRaw = [
  "Aaron, Hank", "Cobb, Ty", "DiMaggio, Joe", "Mays, Willie", "Robinson, Jackie",
  "Mantle, Mickey", "Gehrig, Lou", "Wagner, Honus", "Williams, Ted", "Maris, Roger",
  "Ruth, Babe",

  "Brady, Tom", "Montana, Joe", "Rice, Jerry", "Sanders, Barry", "Payton, Walter",
  "Brown, Jim", "Unitas, Johnny", "Marino, Dan", "Favre, Brett", "Manning, Peyton",
  "Brees, Drew", "Rodgers, Aaron",

  "Gretzky, Wayne", "Lemieux, Mario", "Orr, Bobby", "Howe, Gordie", "Yzerman, Steve",
  "Crosby, Sidney", "Ovechkin, Alex", "Jagr, Jaromir", "Esposito, Phil", "Dryden, Ken",
  "Hasek, Dominik",

  "Woods, Tiger", "Nicklaus, Jack", "Palmer, Arnold", "Watson, Tom", "Player, Gary",
  "Spieth, Jordan", "McIlroy, Rory", "Hogan, Ben", "Jones, Bobby", "Sarazen, Gene",
  "Nelson, Byron"
];

export const edmsUsers = usersRaw
  .slice()
  .sort((a, b) => {
    const [lastA, firstA] = a.split(", ");
    const [lastB, firstB] = b.split(", ");
    if (lastA < lastB) return -1;
    if (lastA > lastB) return 1;
    if (firstA < firstB) return -1;
    if (firstA > firstB) return 1;
    return 0;
  })
  .map((name) => ({ name, groups: [] })); // groups filled at runtime

// Predefined groups with new naming convention
export const permissionGroups = [
  { name: "Corporate_Admins",              originalName: "Admins",                         fullControl: true,  contribute: false, read: false },
  { name: "Corporate_Marketing",           originalName: "Marketing Team",                 fullControl: false, contribute: true,  read: false },
  { name: "Corporate_All Employees",       originalName: "All Employees",                  fullControl: false, contribute: false, read: true  },
  { name: "Annex 1_Data Management",       originalName: "Data Management - Annex 1",      fullControl: false, contribute: true,  read: false },
  { name: "Annex 2_Data Management",       originalName: "Data Management - Annex 2",      fullControl: false, contribute: false, read: true  },
  { name: "Annex 3_Data Management",       originalName: "Data Management - Annex 3",      fullControl: false, contribute: true,  read: false },
  { name: "Annex 4_Data Management",       originalName: "Data Management - Annex 4",      fullControl: false, contribute: false, read: true  },
  { name: "Corporate_Data Management",     originalName: "Data Management - Corporate",    fullControl: true,  contribute: false, read: false },
  { name: "Corporate_IT",                  originalName: "Corporate IT Group",             fullControl: true,  contribute: false, read: false },
  { name: "Annex 1_Project Management",    originalName: "Project Management - Annex 1",   fullControl: false, contribute: true,  read: false },
  { name: "Annex 2_Project Management",    originalName: "Project Management - Annex 2",   fullControl: false, contribute: false, read: true  },
  { name: "Annex 3_Project Management",    originalName: "Project Management - Annex 3",   fullControl: false, contribute: true,  read: false },
  { name: "Annex 4_Project Management",    originalName: "Project Management - Annex 4",   fullControl: false, contribute: false, read: true  },
  { name: "Corporate_Project Management",  originalName: "Project Management - Corporate", fullControl: true,  contribute: false, read: false }
];

// Category metadata (read-only defaults; can be edited and persisted in-memory)
export const CATEGORY_METADATA = {
  "Annex 1 DEG": {
    "Category": "Annex 1 DEG",
    "Description": "Design Engineering Group documentation.",
    "Owning Org": "Engineering",
    "Retention": "Permanent",
    "Confidentiality": "Internal",
    "Last Updated": "2024-06-15"
  },
  "Annex 2 DAL": {
    "Category": "Annex 2 DAL",
    "Description": "Development Assurance Level records.",
    "Owning Org": "Quality",
    "Retention": "7 Years",
    "Confidentiality": "Restricted",
    "Last Updated": "2024-04-02"
  },
  "Annex 2 Drawings": {
    "Category": "Annex 2 Drawings",
    "Description": "Engineering drawings under Annex 2.",
    "Owning Org": "Engineering",
    "Retention": "Life of Program",
    "Confidentiality": "Internal",
    "Last Updated": "2024-03-11"
  },
  "Annex 2 VFs": {
    "Category": "Annex 2 VFs",
    "Description": "Verification forms and checklists.",
    "Owning Org": "Quality",
    "Retention": "10 Years",
    "Confidentiality": "Restricted",
    "Last Updated": "2024-02-28"
  },
  "Annex 3 RCCD": {
    "Category": "Annex 3 RCCD",
    "Description": "Requirements and configuration control docs.",
    "Owning Org": "Systems Engineering",
    "Retention": "Life of Program",
    "Confidentiality": "Internal",
    "Last Updated": "2024-05-23"
  },
  "Annex 3 SDD Category": {
    "Category": "Annex 3 SDD Category",
    "Description": "System Design Description artifacts.",
    "Owning Org": "Systems Engineering",
    "Retention": "Life of Program",
    "Confidentiality": "Internal",
    "Last Updated": "2024-05-23"
  },
  "Annex 4 Change Request": {
    "Category": "Annex 4 Change Request",
    "Description": "Change request forms and history.",
    "Owning Org": "Configuration Management",
    "Retention": "7 Years",
    "Confidentiality": "Internal",
    "Last Updated": "2024-07-01"
  },
  "Annex 4 Configuration Items": {
    "Category": "Annex 4 Configuration Items",
    "Description": "Registered configuration items and baselines.",
    "Owning Org": "Configuration Management",
    "Retention": "Life of Program",
    "Confidentiality": "Restricted",
    "Last Updated": "2024-06-20"
  },
  "Annex 4 Documents": {
    "Category": "Annex 4 Documents",
    "Description": "General Annex 4 controlled documents.",
    "Owning Org": "Records",
    "Retention": "10 Years",
    "Confidentiality": "Internal",
    "Last Updated": "2024-06-05"
  },
  "Annex 4 Drawings": {
    "Category": "Annex 4 Drawings",
    "Description": "Annex 4 controlled drawings.",
    "Owning Org": "Engineering",
    "Retention": "Life of Program",
    "Confidentiality": "Restricted",
    "Last Updated": "2024-07-10"
  },
  "Annex 4 Software": {
    "Category": "Annex 4 Software",
    "Description": "Software configurations and releases.",
    "Owning Org": "Software Engineering",
    "Retention": "Life of Program",
    "Confidentiality": "Restricted",
    "Last Updated": "2024-07-19"
  },
  "Controlled (Subject to Revision)": {
    "Category": "Controlled (Subject to Revision)",
    "Description": "Documents under formal revision control.",
    "Owning Org": "Records",
    "Retention": "10 Years",
    "Confidentiality": "Internal",
    "Last Updated": "2024-03-18"
  },
  "Corporate DAL": {
    "Category": "Corporate DAL",
    "Description": "Corporate-level DAL policy and artifacts.",
    "Owning Org": "Corporate QA",
    "Retention": "7 Years",
    "Confidentiality": "Internal",
    "Last Updated": "2024-01-29"
  },
  "Expiration Date": {
    "Category": "Expiration Date",
    "Description": "Records that include a formal expiration date.",
    "Owning Org": "Compliance",
    "Retention": "Until Expiry + 1 Year",
    "Confidentiality": "Internal",
    "Last Updated": "2024-07-07"
  },
  "General Category": {
    "Category": "General Category",
    "Description": "General-purpose classification.",
    "Owning Org": "Corporate",
    "Retention": "As Needed",
    "Confidentiality": "Public",
    "Last Updated": "2024-02-14"
  },
  "Handling Statement": {
    "Category": "Handling Statement",
    "Description": "Documents with a handling requirement statement.",
    "Owning Org": "Security",
    "Retention": "As Needed",
    "Confidentiality": "Restricted",
    "Last Updated": "2024-05-01"
  },
  "NFE": {
    "Category": "NFE",
    "Description": "Not-for-Export designated materials.",
    "Owning Org": "Compliance",
    "Retention": "As Needed",
    "Confidentiality": "Restricted",
    "Last Updated": "2024-06-30"
  },
  "Proprietary": {
    "Category": "Proprietary",
    "Description": "Company proprietary information.",
    "Owning Org": "Legal",
    "Retention": "As Needed",
    "Confidentiality": "Confidential",
    "Last Updated": "2024-04-17"
  },
  "TDL": {
    "Category": "TDL",
    "Description": "Technical Data List entries.",
    "Owning Org": "Records",
    "Retention": "Life of Program",
    "Confidentiality": "Internal",
    "Last Updated": "2024-03-09"
  },
  "Training Content Library": {
    "Category": "Training Content Library",
    "Description": "Training modules and related content.",
    "Owning Org": "L&D",
    "Retention": "As Needed",
    "Confidentiality": "Internal",
    "Last Updated": "2024-06-01"
  },
  "TRL Index": {
    "Category": "TRL Index",
    "Description": "Technology Readiness Level references.",
    "Owning Org": "R&D",
    "Retention": "As Needed",
    "Confidentiality": "Internal",
    "Last Updated": "2024-05-26"
  },
  "Vendor Maintenance": {
    "Category": "Vendor Maintenance",
    "Description": "Vendor-related maintenance documents.",
    "Owning Org": "Supply Chain",
    "Retention": "7 Years",
    "Confidentiality": "Internal",
    "Last Updated": "2024-07-12"
  }
};
