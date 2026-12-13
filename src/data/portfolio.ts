export type Project = {
  id: string;
  name: string;
  category: string;
  description: string;
  tech: string[];
  gradient: string;
  liveUrl: string;
  githubUrl: string;
  code: string;
};

export type GalleryItem = {
  name: string;
  detail: string;
  gradient: string;
};

export const portfolio = {
  name: "Tzar",
  title: "Tech Solution",
  location: "India",
  email: "xo.tzartech@gmail.com",
  githubUrl: "https://github.com/tzar-tech",
  avatarUrl: "https://avatars.githubusercontent.com/u/232210209?v=4",
  bio: "I am a just a person who want to explore technology and loves to learn new things.",
  education: [
    { Degree: "Bachelor in Computer Science", institution: "SVNIT", year: "2025" },
  ],
  skills: [
    "Python", "Dart", "Flutter", "JavaScript", "TypeScript", "Java", "C / C++",
    "FastAPI", "React", "PostgreSQL", "SQLite", "Firebase", "HTML / CSS",
  ],
  projects: [] as Project[],
  gallery: [] as GalleryItem[],
  contactEndpoint: "",
};
