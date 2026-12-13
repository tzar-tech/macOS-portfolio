"use client";

import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import {
  ArrowDownToLine, ArrowLeft, ArrowRight, ArrowUpRight, Check, ChevronDown, CircleHelp,
  Code2, Command, ExternalLink, FileText, FolderOpen, Globe2, HardDrive,
  Image as ImageIcon, Mail, Maximize2, Minus, Monitor, Moon, Plus,
  RotateCcw, Search, Send, Settings, Sun, Terminal, Trash2, X,
} from "lucide-react";
import { FormEvent, PointerEvent as ReactPointerEvent, useEffect, useMemo, useRef, useState } from "react";
import { portfolio } from "@/data/portfolio";
import { AppId, DesktopWindow, useWindowStore } from "@/lib/window-store";

const apps: { id: AppId; label: string; icon: typeof FolderOpen; color: string }[] = [
  { id: "about", label: "About Me", icon: CircleHelp, color: "#e7a36f" },
  { id: "projects", label: "Projects", icon: FolderOpen, color: "#e9c36d" },
  { id: "resume", label: "Resume", icon: FileText, color: "#e98a79" },
  { id: "terminal", label: "Terminal", icon: Terminal, color: "#90b995" },
  { id: "code", label: "Code Viewer", icon: Code2, color: "#8ca9d5" },
  { id: "browser", label: "Browser", icon: Globe2, color: "#82c5c6" },
  { id: "notes", label: "Notes", icon: FileText, color: "#e3d183" },
  { id: "gallery", label: "Gallery", icon: ImageIcon, color: "#c496cb" },
  { id: "contact", label: "Contact", icon: Mail, color: "#e99689" },
  { id: "settings", label: "Settings", icon: Settings, color: "#a1a7b3" },
];

const wallpapers = [
  { id: "dusk", name: "Dusk garden", background: "radial-gradient(ellipse at 18% 82%, #e58b71 0, transparent 34%), radial-gradient(ellipse at 76% 18%, #d2a369 0, transparent 34%), linear-gradient(128deg, #293e59 0%, #586777 45%, #a67d72 100%)" },
  { id: "tide", name: "Blue tide", background: "radial-gradient(ellipse at 75% 30%, #9cc9c0 0, transparent 31%), radial-gradient(ellipse at 23% 78%, #b4a1b7 0, transparent 34%), linear-gradient(135deg, #344f67, #668c96 54%, #c1a18c)" },
  { id: "citrus", name: "Citrus light", background: "radial-gradient(ellipse at 75% 15%, #f6dd9e 0, transparent 35%), radial-gradient(ellipse at 20% 75%, #e8a079 0, transparent 36%), linear-gradient(135deg, #58776d, #9baf8d 52%, #d6a784)" },
  { id: "night", name: "Night bloom", background: "radial-gradient(ellipse at 68% 30%, #6a638a 0, transparent 35%), radial-gradient(ellipse at 24% 80%, #a56477 0, transparent 34%), linear-gradient(135deg, #172c3c, #384560 56%, #765b6c)" },
];

const defaultAccent = "#d48467";
const text = (value: string) => value.replace(/[^\x20-\x7E]/g, "");

function makeResumePdf() {
  const lines = [
    portfolio.name, portfolio.title, portfolio.location, portfolio.email || portfolio.githubUrl, "",
    "PROFILE", portfolio.bio, "", "PROJECTS",
    ...portfolio.projects.flatMap((project) => [`${project.name} | ${project.category}`, project.description]),
    "", "EDUCATION", ...portfolio.education.map((item) => `${item.Degree} | ${item.institution} | ${item.year}`),
    "", "SKILLS", portfolio.skills.join("  /  "),
  ].flatMap((line) => {
    const safe = text(line);
    if (safe.length <= 88) return [safe];
    const chunks: string[] = [];
    for (let i = 0; i < safe.length; i += 88) chunks.push(safe.slice(i, i + 88));
    return chunks;
  }).slice(0, 42);
  const commands = ["BT", "/F1 10 Tf", "48 748 Td", "14 TL", ...lines.flatMap((line, index) => {
    const escaped = line.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
    return [index === 0 ? `/F1 18 Tf (${escaped}) Tj /F1 10 Tf` : `(${escaped}) Tj`, "T*"];
  }), "ET"].join("\n");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${commands.length} >>\nstream\n${commands}\nendstream`,
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(pdf.length);
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.slice(1).forEach((offset) => { pdf += `${String(offset).padStart(10, "0")} 00000 n \n`; });
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  const url = URL.createObjectURL(new Blob([pdf], { type: "application/pdf" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${portfolio.name.toLowerCase().replace(/\s+/g, "-")}-resume.pdf`;
  anchor.click();
  URL.revokeObjectURL(url);
}

function AppContent({ id, onWallpaper }: { id: AppId; onWallpaper: (wallpaperId: string) => void }) {
  const activeProjectId = useWindowStore((state) => state.selectedProjectId);
  const selectProject = useWindowStore((state) => state.selectProject);
  const [terminalInput, setTerminalInput] = useState("");
  const [terminalLines, setTerminalLines] = useState<string[]>([`Welcome to ${portfolio.name.split(" ")[0].toLowerCase()}-os [Version 1.0]`, "Type 'help' to see available commands.", ""]);
  const [notes, setNotes] = useState<{ id: number; text: string; updated: string }[]>([]);
  const [activeNote, setActiveNote] = useState<number | null>(null);
  const [selectedCodeId, setSelectedCodeId] = useState(portfolio.projects[0]?.id ?? "");
  const [galleryIndex, setGalleryIndex] = useState<number | null>(null);
  const [browserUrl, setBrowserUrl] = useState("");
  const [contactStatus, setContactStatus] = useState("");
  const [contactError, setContactError] = useState("");
  const [contactBusy, setContactBusy] = useState(false);
  const terminalEnd = useRef<HTMLDivElement>(null);
  const activeProject = portfolio.projects.find((project) => project.id === activeProjectId) ?? null;

  useEffect(() => {
    window.setTimeout(() => {
      try {
        const saved = localStorage.getItem("portfolio-os-notes");
        if (saved) setNotes(JSON.parse(saved) as { id: number; text: string; updated: string }[]);
      } catch (error) {
        console.error("Could not load saved notes.", error);
      }
    }, 0);
  }, []);

  useEffect(() => terminalEnd.current?.scrollIntoView({ behavior: "smooth" }), [terminalLines]);

  const saveNotes = (updated: typeof notes) => {
    setNotes(updated);
    try {
      localStorage.setItem("portfolio-os-notes", JSON.stringify(updated));
    } catch (error) {
      console.error("Could not save notes.", error);
    }
  };

  const runCommand = (event: FormEvent) => {
    event.preventDefault();
    const command = terminalInput.trim().toLowerCase();
    if (!command) return;
    const result: Record<string, string[]> = {
      help: ["help     show available commands", "about    learn about Tzar", "projects list selected work", "skills   print the toolkit", "contact  show contact details", "theme    switch the desktop theme", "clear    clear the terminal"],
      about: [portfolio.bio],
      projects: portfolio.projects.length
        ? portfolio.projects.map((project) => `${project.name} — ${project.description}`)
        : ["No public projects are listed on GitHub yet."],
      skills: [portfolio.skills.join("  ·  ")],
      contact: [portfolio.email || portfolio.githubUrl],
      theme: ["Theme is controlled from the top bar or Settings."],
      clear: [],
    };
    setTerminalLines((lines) => command === "clear" ? [] : [...lines, `${portfolio.name.split(" ")[0].toLowerCase()}@desktop ~ % ${terminalInput}`, ...(result[command] ?? [`Command not found: ${command}. Try 'help'.`]), ""]);
    setTerminalInput("");
  };

  const submitContact = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setContactError("");
    setContactStatus("");
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const formData = new FormData(form);
    const payload = Object.fromEntries(formData.entries());
    if (portfolio.contactEndpoint) {
      setContactBusy(true);
      try {
        const response = await fetch(portfolio.contactEndpoint, {
          method: "POST",
          headers: { Accept: "application/json" },
          body: formData,
        });
        if (!response.ok) throw new Error(`Contact service returned ${response.status}`);
        setContactStatus("Thanks! Your message has been sent.");
        form.reset();
      } catch (error) {
        console.error("Contact form submission failed.", error);
        setContactError("Could not send your message. Please try again or use the GitHub profile link.");
      } finally {
        setContactBusy(false);
      }
      return;
    }
    if (!portfolio.email) {
      setContactError("No email address is listed publicly. Add an email address or Formspree endpoint in src/data/portfolio.ts.");
      return;
    }
    const subject = encodeURIComponent(`Portfolio message from ${String(payload.name)}`);
    const body = encodeURIComponent(`${String(payload.message)}\n\nFrom: ${String(payload.name)} (${String(payload.email)})`);
    window.open(`mailto:${portfolio.email}?subject=${subject}&body=${body}`, "_blank", "noopener,noreferrer");
    setContactStatus("Your email app should open with the message ready to send.");
  };

  switch (id) {
    case "about":
      return <div className="app-scroll about-view">
        <div className="about-hero">
          <div className="avatar-art"><Image src={portfolio.avatarUrl} alt={portfolio.name} width={300} height={320} unoptimized /><span>{portfolio.name.split(" ").map((part) => part[0]).join("").slice(0, 2)}</span></div>
          <div><p className="eyebrow">{portfolio.location} <span>·</span> Exploring technology and learning</p><h1>{portfolio.name}</h1><p className="about-title">{portfolio.title}</p>
            <p className="about-bio">{portfolio.bio}</p>
            <a className="text-link" href={portfolio.githubUrl} target="_blank" rel="noreferrer">GitHub profile <ArrowUpRight size={15} /></a>
          </div>
        </div>
        <div className="content-columns">
          <section><h2>Education</h2>{portfolio.education.map((item) => <div className="resume-item" key={item.Degree}><div><strong>{item.Degree}</strong><span>{item.institution}</span></div><small>{item.year}</small></div>)}<h2 className="section-spaced">Skills</h2><div className="tag-list">{portfolio.skills.map((skill) => <span className="tag" key={skill}>{skill}</span>)}</div></section>
        </div>
      </div>;
    case "projects":
      return <div className="app-scroll projects-view">
        {activeProject ? <><button className="back-button" onClick={() => selectProject(null)}><ArrowLeft size={15} /> All projects</button><div className="project-preview" style={{ background: activeProject.gradient }}><span>{activeProject.category}</span><strong>{activeProject.name}</strong></div><div className="project-detail"><div><p className="eyebrow">SELECTED PROJECT</p><h1>{activeProject.name}</h1><p>{activeProject.description}</p><div className="tag-list">{activeProject.tech.map((item) => <span className="tag" key={item}>{item}</span>)}</div></div><div className="project-actions">{activeProject.liveUrl && <a className="action-button" href={activeProject.liveUrl} target="_blank" rel="noreferrer">Live demo <ExternalLink size={14} /></a>}{activeProject.githubUrl && <a className="action-button secondary" href={activeProject.githubUrl} target="_blank" rel="noreferrer">GitHub <Code2 size={14} /></a>}{!activeProject.liveUrl && !activeProject.githubUrl && <p className="muted small">Add project URLs in <code>src/data/portfolio.ts</code>.</p>}</div></div></> :
          <><div className="section-heading"><div><p className="eyebrow">A FEW THINGS I’VE MADE</p><h1>Selected work</h1></div><span className="muted">{portfolio.projects.length} projects</span></div>{portfolio.projects.length ? <div className="project-grid">{portfolio.projects.map((project, index) => <button className="project-card" key={project.id} onClick={() => selectProject(project.id)}><span className="project-art" style={{ background: project.gradient }}><span className="project-index">0{index + 1}</span><span className="project-art-title">{project.name}</span><ArrowUpRight size={17} /></span><span className="project-card-copy"><strong>{project.name}</strong><small>{project.category}</small></span><span className="project-card-desc">{project.description}</span></button>)}</div> : <div className="empty-portfolio"><FolderOpen size={25} /><p>No public projects are listed on this GitHub account yet.</p><a className="text-link" href={portfolio.githubUrl} target="_blank" rel="noreferrer">View GitHub profile <ArrowUpRight size={14} /></a></div>}</>}
      </div>;
    case "resume":
      return <div className="resume-app"><div className="resume-toolbar"><span><FileText size={16} /> {portfolio.name.toLowerCase().replace(/\s+/g, "-")}-resume.pdf</span><button className="icon-button" aria-label="Download resume PDF" title="Download PDF" onClick={makeResumePdf}><ArrowDownToLine size={17} /></button></div><div className="resume-paper"><div className="resume-paper-header"><div><p className="eyebrow">CURRICULUM VITAE</p><h1>{portfolio.name}</h1><p>{portfolio.title}</p></div><span>{portfolio.location}<br />{portfolio.email || portfolio.githubUrl}</span></div><h2>Profile</h2><p>{portfolio.bio}</p><h2>Projects</h2>{portfolio.projects.length ? portfolio.projects.map((project) => <div className="paper-entry" key={project.id}><div><strong>{project.name}</strong><span>{project.category}</span></div><p className="muted">{project.description}</p></div>) : <p className="muted">No public projects listed yet.</p>}<h2>Education</h2>{portfolio.education.map((item) => <div className="paper-entry" key={item.Degree}><div><strong>{item.Degree}</strong><span>{item.year}</span></div><p className="muted">{item.institution}</p></div>)}<h2>Skills</h2><p>{portfolio.skills.join(" · ")}</p></div></div>;
    case "terminal":
      return <div className="terminal-app"><div className="terminal-top"><span /><span /><span /><small>{portfolio.name.split(" ")[0].toLowerCase()}@desktop: ~</small></div><div className="terminal-output">{terminalLines.map((line, index) => <div className={line.startsWith(portfolio.name.split(" ")[0].toLowerCase()) ? "terminal-command" : "terminal-result"} key={`${line}-${index}`}>{line || "\u00a0"}</div>)}<div ref={terminalEnd} /></div><form className="terminal-input" onSubmit={runCommand}><span>{portfolio.name.split(" ")[0].toLowerCase()}@desktop ~ %</span><input aria-label="Terminal command" autoComplete="off" value={terminalInput} onChange={(event) => setTerminalInput(event.target.value)} /><button className="sr-only" type="submit">Run command</button></form></div>;
    case "code":
      const selectedCode = portfolio.projects.find((project) => project.id === selectedCodeId);
      const codeFiles: Record<string, string> = { "study-sense": "Backend/app.py", archival: "lib/main.dart", "smart-task-management": "index.html" };
      return <div className="code-app"><div className="code-sidebar"><p className="eyebrow">PROJECT FILES</p>{portfolio.projects.map((project) => <button className={`file-row ${project.id === selectedCode?.id ? "file-selected" : ""}`} key={project.id} onClick={() => setSelectedCodeId(project.id)}><FileText size={14} />{project.name}</button>)}</div>{selectedCode ? <div className="code-editor"><div className="code-tab"><Code2 size={14} /> {codeFiles[selectedCode.id] ?? selectedCode.name} <span>Read only</span></div><pre>{selectedCode.code.split("\n").map((line, index) => <div className="code-line" key={index}><span className="line-number">{index + 1}</span><code>{line.split(/(from|import|async|def|return|const|void|main|runApp|app|FastAPI|title|version|html|head|body|script|DOCTYPE|=>)/g).map((token, tokenIndex) => <span className={/^(from|import|async|def|return|const|void|main|runApp|app|FastAPI)$/.test(token) ? "syntax-keyword" : /^(title|version|html|head|body|script|DOCTYPE)$/.test(token) ? "syntax-name" : token === "=>" ? "syntax-operator" : ""} key={tokenIndex}>{token}</span>)}</code></div>)}</pre><div className="code-footer">{selectedCode.tech.slice(0, 3).join(" · ")} <span>UTF-8</span> <span>Read-only sample from GitHub</span></div></div> : <div className="code-empty"><Code2 size={25} /><p>No public code samples are available yet.</p><a className="text-link" href={portfolio.githubUrl} target="_blank" rel="noreferrer">View GitHub profile <ArrowUpRight size={14} /></a></div>}</div>;
    case "browser":
      return <div className="browser-app"><div className="browser-toolbar"><button className="icon-button" aria-label="Go back" onClick={() => setBrowserUrl("")}><ArrowLeft size={16} /></button><button className="icon-button" aria-label="Go forward" onClick={() => setBrowserUrl(portfolio.projects.find((project) => project.liveUrl)?.liveUrl ?? "")}><ArrowRight size={16} /></button><div className="browser-address"><span className="secure-dot" /><input value={browserUrl || "Choose a project demo"} onChange={(event) => setBrowserUrl(event.target.value)} aria-label="Demo URL" placeholder="Enter a URL" /></div><button className="icon-button" aria-label="Open URL in new tab" disabled={!browserUrl} onClick={() => browserUrl && window.open(browserUrl, "_blank", "noopener,noreferrer")}><ExternalLink size={16} /></button></div>{browserUrl ? <div className="browser-frame-wrap"><iframe className="browser-frame" src={browserUrl} title="Project demo preview" /><div className="browser-fallback">If this preview is blocked, <a href={browserUrl} target="_blank" rel="noreferrer">open it in a new tab <ArrowUpRight size={13} /></a></div></div> : <div className="browser-start"><div className="browser-orbit"><Globe2 size={32} /></div><h2>Your project browser</h2><p>Choose one of your live demos to open a preview here.</p><div className="browser-shortcuts">{portfolio.projects.filter((project) => project.liveUrl).map((project) => <button key={project.id} onClick={() => setBrowserUrl(project.liveUrl)}><span style={{ background: project.gradient }} />{project.name}<ArrowUpRight size={14} /></button>)}</div>{portfolio.projects.every((project) => !project.liveUrl) && <><p className="muted small">There are no public project demos on this profile yet.</p><a className="text-link" href={portfolio.githubUrl} target="_blank" rel="noreferrer">Visit GitHub profile <ArrowUpRight size={14} /></a></>}</div>}</div>;
    case "notes":
      return <div className="notes-app"><aside className="notes-sidebar"><div className="notes-sidebar-head"><strong>My notes</strong><button className="icon-button" aria-label="Create note" onClick={() => { const id = Date.now(); saveNotes([{ id, text: "", updated: new Date().toLocaleDateString() }, ...notes]); setActiveNote(id); }}><Plus size={16} /></button></div>{notes.map((note) => <div className={`note-row ${activeNote === note.id ? "selected" : ""}`} key={note.id}><button onClick={() => setActiveNote(note.id)}><strong>{note.text.trim().split("\n")[0] || "New note"}</strong><small>{note.updated}</small></button><button className="delete-note" aria-label="Delete note" onClick={() => { saveNotes(notes.filter((item) => item.id !== note.id)); if (activeNote === note.id) setActiveNote(null); }}><Trash2 size={14} /></button></div>)}</aside><div className="note-editor">{activeNote === null ? <div className="empty-note"><FileText size={24} /><p>Select a note or create a new one.</p><button className="action-button" onClick={() => { const id = Date.now(); saveNotes([{ id, text: "", updated: new Date().toLocaleDateString() }, ...notes]); setActiveNote(id); }}><Plus size={14} /> New note</button></div> : <><div className="note-meta">Saved locally on this device</div><textarea aria-label="Note content" autoFocus placeholder="Start writing..." value={notes.find((note) => note.id === activeNote)?.text ?? ""} onChange={(event) => saveNotes(notes.map((note) => note.id === activeNote ? { ...note, text: event.target.value, updated: new Date().toLocaleDateString() } : note))} /></>}</div></div>;
    case "gallery":
      return <div className="app-scroll gallery-view"><div className="section-heading"><div><p className="eyebrow">MOODBOARD & EXPERIMENTS</p><h1>Little things</h1></div><span className="muted">{portfolio.gallery.length} pieces</span></div>{portfolio.gallery.length ? <div className="gallery-grid">{portfolio.gallery.map((item, index) => <button className="gallery-card" key={item.name} onClick={() => setGalleryIndex(index)}><span className="gallery-art" style={{ background: item.gradient }}><span className="gallery-shape shape-one" /><span className="gallery-shape shape-two" /><span className="gallery-shape shape-three" /><span className="gallery-zoom"><Maximize2 size={15} /></span></span><strong>{item.name}</strong><small>{item.detail}</small></button>)}</div> : <div className="empty-portfolio"><ImageIcon size={25} /><p>No gallery images have been added yet.</p><a className="text-link" href={portfolio.githubUrl} target="_blank" rel="noreferrer">View GitHub profile <ArrowUpRight size={14} /></a></div>}<AnimatePresence>{galleryIndex !== null && <motion.div className="gallery-preview" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setGalleryIndex(null)} role="dialog" aria-modal="true" aria-label={`${portfolio.gallery[galleryIndex].name} full screen preview`}><button className="gallery-close icon-button" aria-label="Close preview"><X size={20} /></button><div className="gallery-preview-art" style={{ background: portfolio.gallery[galleryIndex].gradient }} onClick={(event) => event.stopPropagation()}><span className="gallery-shape shape-one" /><span className="gallery-shape shape-two" /><span className="gallery-shape shape-three" /></div><p>{portfolio.gallery[galleryIndex].name} <span>· {portfolio.gallery[galleryIndex].detail}</span></p></motion.div>}</AnimatePresence></div>;
    case "contact":
      return <div className="app-scroll contact-view"><div className="contact-intro"><div className="contact-icon"><Send size={20} /></div><p className="eyebrow">LET’S MAKE SOMETHING GOOD</p><h1>Say hello.</h1><p>Have an idea or want to work together? Send me a note.</p><a className="text-link" href={`mailto:${portfolio.email}`}>{portfolio.email} <ArrowUpRight size={15} /></a></div><form className="contact-form" onSubmit={submitContact}><label>Your name<input name="name" autoComplete="name" required minLength={2} placeholder="Jane Smith" /></label><label>Email address<input name="email" type="email" autoComplete="email" required placeholder="jane@example.com" /></label><label>Message<textarea name="message" required minLength={10} rows={4} placeholder="Tell me a little about what you have in mind..." /></label>{contactError && <p className="form-error" role="alert">{contactError}</p>}{contactStatus && <p className="form-success" role="status"><Check size={15} /> {contactStatus}</p>}<button className="send-button" type="submit" disabled={contactBusy}>{contactBusy ? "Sending…" : "Send message"} <ArrowUpRight size={15} /></button><p className="form-note">{portfolio.contactEndpoint ? "Messages are sent securely through the configured Formspree endpoint." : "Submit opens your default email app. Configure a Formspree endpoint to send directly."}</p></form></div>;
    case "settings":
      return <SettingsApp onWallpaper={onWallpaper} />;
  }
}

function SettingsApp({ onWallpaper }: { onWallpaper: (wallpaperId: string) => void }) {
  const [accent, setAccent] = useState(defaultAccent);
  const [theme, setTheme] = useState("light");
  const [resetMessage, setResetMessage] = useState("");
  useEffect(() => {
    window.setTimeout(() => {
      setAccent(localStorage.getItem("portfolio-os-accent") ?? defaultAccent);
      setTheme(localStorage.getItem("portfolio-os-theme") ?? "light");
    }, 0);
  }, []);
  const chooseAccent = (color: string) => {
    setAccent(color);
    document.documentElement.style.setProperty("--accent", color);
    localStorage.setItem("portfolio-os-accent", color);
  };
  const chooseTheme = (next: string) => {
    setTheme(next);
    document.documentElement.dataset.theme = next;
    localStorage.setItem("portfolio-os-theme", next);
  };
  const reset = () => {
    localStorage.removeItem("portfolio-os-accent");
    localStorage.removeItem("portfolio-os-theme");
    localStorage.removeItem("portfolio-os-wallpaper");
    document.documentElement.style.setProperty("--accent", defaultAccent);
    document.documentElement.dataset.theme = "light";
    onWallpaper("dusk");
    setAccent(defaultAccent);
    setTheme("light");
    setResetMessage("Desktop settings have been reset.");
  };
  return <div className="app-scroll settings-view"><div className="section-heading"><div><p className="eyebrow">MAKE IT YOURS</p><h1>Settings</h1></div><Settings size={22} /></div><section className="settings-section"><h2>Appearance</h2><div className="theme-options"><button className={theme === "light" ? "selected" : ""} onClick={() => chooseTheme("light")}><Sun size={18} /><span>Light</span></button><button className={theme === "dark" ? "selected" : ""} onClick={() => chooseTheme("dark")}><Moon size={18} /><span>Dark</span></button></div></section><section className="settings-section"><h2>Accent color</h2><div className="color-options">{["#d48467", "#b981a7", "#6e9e9a", "#7d91bf", "#b19358"].map((color) => <button key={color} style={{ background: color }} className={accent === color ? "selected" : ""} onClick={() => chooseAccent(color)} aria-label={`Set accent color ${color}`} />)}</div></section><section className="settings-section"><h2>Desktop wallpaper</h2><div className="wallpaper-options">{wallpapers.map((wallpaper) => <button key={wallpaper.id} className="wallpaper-choice" onClick={() => onWallpaper(wallpaper.id)}><span style={{ background: wallpaper.background }} /><small>{wallpaper.name}</small></button>)}</div></section><section className="settings-section reset-section"><h2>Reset desktop</h2><p>Reset your theme, wallpaper, and accent color.</p><button className="action-button secondary" onClick={reset}><RotateCcw size={14} /> Reset settings</button>{resetMessage && <small className="form-success"><Check size={13} /> {resetMessage}</small>}</section></div>;
}

function WindowFrame({ item, mobile, children }: { item: DesktopWindow; mobile: boolean; children: React.ReactNode }) {
  const { close, minimize, maximize, focus, move, resize, activeId } = useWindowStore();
  const app = apps.find((entry) => entry.id === item.id)!;
  const Icon = app.icon;
  const drag = useRef<{ x: number; y: number; left: number; top: number } | null>(null);
  const resizing = useRef<{ x: number; y: number; width: number; height: number } | null>(null);
  const onPointerMove = (event: PointerEvent) => {
    if (drag.current) move(item.id, Math.max(0, drag.current.left + event.clientX - drag.current.x), Math.max(42, drag.current.top + event.clientY - drag.current.y));
    if (resizing.current) resize(item.id, Math.max(360, resizing.current.width + event.clientX - resizing.current.x), Math.max(300, resizing.current.height + event.clientY - resizing.current.y));
  };
  const stopPointer = () => {
    drag.current = null;
    resizing.current = null;
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerup", stopPointer);
  };
  const startDrag = (event: ReactPointerEvent) => {
    if (mobile || item.maximized || event.button !== 0 || (event.target as HTMLElement).closest("button")) return;
    focus(item.id);
    drag.current = { x: event.clientX, y: event.clientY, left: item.x, top: item.y };
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", stopPointer);
  };
  const startResize = (event: ReactPointerEvent) => {
    event.preventDefault();
    event.stopPropagation();
    resizing.current = { x: event.clientX, y: event.clientY, width: item.width, height: item.height };
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", stopPointer);
  };
  return <motion.section className={`desktop-window ${activeId === item.id ? "window-active" : ""} ${item.maximized ? "window-maximized" : ""}`} style={!item.maximized && !mobile ? { left: item.x, top: item.y, width: item.width, height: item.height, zIndex: item.z } : { zIndex: item.z }} initial={{ opacity: 0, scale: 0.96, y: 8 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96, y: 8 }} transition={{ duration: 0.16 }} onPointerDown={() => focus(item.id)} aria-label={`${app.label} window`}>
    <header className="window-titlebar" onPointerDown={startDrag} onDoubleClick={() => maximize(item.id)}><div className="window-controls"><button className="window-control close-control" aria-label={`Close ${app.label}`} onClick={() => close(item.id)}><X size={10} /></button><button className="window-control minimize-control" aria-label={`Minimize ${app.label}`} onClick={() => minimize(item.id)}><Minus size={10} /></button><button className="window-control maximize-control" aria-label={`Maximize ${app.label}`} onClick={() => maximize(item.id)}><Maximize2 size={9} /></button></div><span className="window-title"><Icon size={14} style={{ color: app.color }} />{app.label}</span><span className="window-title-spacer" aria-hidden="true" /></header>
    <div className="window-content">{children}</div>
    {!item.maximized && !mobile && <button className="window-resize" onPointerDown={startResize} aria-label={`Resize ${app.label} window`} />}
  </motion.section>;
}

export default function Desktop() {
  const windows = useWindowStore((state) => state.windows);
  const activeId = useWindowStore((state) => state.activeId);
  const open = useWindowStore((state) => state.open);
  const minimize = useWindowStore((state) => state.minimize);
  const selectProject = useWindowStore((state) => state.selectProject);
  const restoreAll = useWindowStore((state) => state.restoreAll);
  const [booting, setBooting] = useState(true);
  const [clock, setClock] = useState("");
  const [mobile, setMobile] = useState(false);
  const [theme, setTheme] = useState("light");
  const [wallpaper, setWallpaper] = useState(wallpapers[0]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [launcherOpen, setLauncherOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState("");
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);
  const desktopRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const savedTheme = localStorage.getItem("portfolio-os-theme") ?? "light";
      const savedWallpaper = localStorage.getItem("portfolio-os-wallpaper") ?? "dusk";
      const savedAccent = localStorage.getItem("portfolio-os-accent") ?? defaultAccent;
      setTheme(savedTheme);
      document.documentElement.dataset.theme = savedTheme;
      document.documentElement.style.setProperty("--accent", savedAccent);
      setWallpaper(wallpapers.find((item) => item.id === savedWallpaper) ?? wallpapers[0]);
      setBooting(false);
    }, 950);
    const updateClock = () => setClock(new Intl.DateTimeFormat("en", { weekday: "short", hour: "numeric", minute: "2-digit" }).format(new Date()));
    updateClock();
    const clockTimer = window.setInterval(updateClock, 30000);
    const resize = () => setMobile(window.innerWidth < 760);
    resize();
    window.addEventListener("resize", resize);
    if (window.innerWidth >= 760) open("about");
    return () => { window.clearTimeout(timer); window.clearInterval(clockTimer); window.removeEventListener("resize", resize); };
  }, [open]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen((value) => !value);
        setSearch("");
      }
      if (event.key === "Escape") {
        setSearchOpen(false);
        setLauncherOpen(false);
        setContextMenu(null);
        setMenuOpen("");
      }
      if (event.shiftKey && event.key === "F10") {
        event.preventDefault();
        setContextMenu({ x: Math.max(12, window.innerWidth / 2 - 100), y: Math.max(50, window.innerHeight / 2 - 90) });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const setWallpaperById = (id: string) => {
    const selected = wallpapers.find((item) => item.id === id);
    if (!selected) return;
    setWallpaper(selected);
    localStorage.setItem("portfolio-os-wallpaper", id);
    setContextMenu(null);
  };
  const toggleTheme = () => {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    localStorage.setItem("portfolio-os-theme", next);
  };
  const searchResults = useMemo(() => {
    const query = search.trim().toLowerCase();
    return [
      ...apps.filter((app) => !query || app.label.toLowerCase().includes(query) || app.id.includes(query)).map((app) => ({ kind: "app" as const, label: app.label, id: app.id })),
      ...portfolio.projects.filter((project) => query && `${project.name} ${project.category} ${project.description} ${project.tech.join(" ")}`.toLowerCase().includes(query)).map((project) => ({ kind: "project" as const, label: project.name, id: project.id })),
    ].slice(0, 8);
  }, [search]);

  const launch = (id: AppId) => {
    open(id);
    setLauncherOpen(false);
    setMenuOpen("");
    setSearchOpen(false);
  };
  const chooseSearchResult = (result: (typeof searchResults)[number]) => {
    if (result.kind === "project") selectProject(result.id);
    launch(result.kind === "app" ? result.id : "projects");
  };
  const context = (event: React.MouseEvent) => {
    event.preventDefault();
    setContextMenu({ x: Math.min(event.clientX, window.innerWidth - 210), y: Math.min(event.clientY, window.innerHeight - 185) });
  };

  return <main className="desktop" ref={desktopRef} style={{ backgroundImage: wallpaper.background }} onContextMenu={context} onClick={() => { if (contextMenu) setContextMenu(null); }}>
    <AnimatePresence>{booting && <motion.div className="boot-screen" initial={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}><div className="boot-mark"><Monitor size={30} /></div><strong>{portfolio.name.split(" ")[0]} OS</strong><span>Starting your workspace</span><div className="boot-progress"><i /></div></motion.div>}</AnimatePresence>
    <header className="topbar"><div className="topbar-left"><button className="brand-button" aria-label="Open system menu" onClick={() => setMenuOpen(menuOpen === "system" ? "" : "system")}><span className="brand-mark"><Monitor size={15} /></span><strong>{portfolio.name.split(" ")[0]} OS</strong><ChevronDown size={12} /></button><button className={`topbar-menu ${menuOpen === "file" ? "menu-selected" : ""}`} onClick={() => setMenuOpen(menuOpen === "file" ? "" : "file")}>File</button><button className={`topbar-menu ${menuOpen === "view" ? "menu-selected" : ""}`} onClick={() => setMenuOpen(menuOpen === "view" ? "" : "view")}>View</button><button className={`topbar-menu ${menuOpen === "help" ? "menu-selected" : ""}`} onClick={() => setMenuOpen(menuOpen === "help" ? "" : "help")}>Help</button></div><div className="topbar-right"><button className="topbar-action search-shortcut" aria-label="Search apps and projects" onClick={() => { setSearchOpen(true); setMenuOpen(""); }}><Search size={14} /><span>Search</span><kbd><Command size={10} /> K</kbd></button><button className="topbar-action theme-button" aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`} onClick={toggleTheme}>{theme === "light" ? <Moon size={15} /> : <Sun size={15} />}</button><button className="topbar-clock" onClick={() => launch("settings")} aria-label="Open date and settings">{clock}</button></div></header>

    {menuOpen && <div className="system-menu" role="menu" onClick={(event) => event.stopPropagation()}>{menuOpen === "system" ? <><strong>{portfolio.name.split(" ")[0]} OS</strong><button role="menuitem" onClick={() => launch("about")}><CircleHelp size={15} /> About this portfolio</button><button role="menuitem" onClick={() => launch("settings")}><Settings size={15} /> System settings</button><button role="menuitem" onClick={() => { restoreAll(); open("about"); setMenuOpen(""); }}><RotateCcw size={15} /> Restart desktop</button></> : menuOpen === "file" ? <><strong>File</strong><button role="menuitem" onClick={() => launch("projects")}><FolderOpen size={15} /> Open projects</button><button role="menuitem" onClick={() => launch("notes")}><Plus size={15} /> New note</button><button role="menuitem" onClick={() => setSearchOpen(true)}><Search size={15} /> Search…</button></> : menuOpen === "view" ? <><strong>View</strong><button role="menuitem" onClick={toggleTheme}>{theme === "light" ? <Moon size={15} /> : <Sun size={15} />} Toggle appearance</button><button role="menuitem" onClick={() => setLauncherOpen(true)}><HardDrive size={15} /> Show applications</button><button role="menuitem" onClick={() => launch("settings")}><Monitor size={15} /> Change wallpaper</button></> : <><strong>Help</strong><button role="menuitem" onClick={() => launch("about")}><CircleHelp size={15} /> About {portfolio.name.split(" ")[0]}</button><button role="menuitem" onClick={() => launch("contact")}><Mail size={15} /> Get in touch</button><button role="menuitem" onClick={() => { setSearchOpen(true); setMenuOpen(""); }}><Command size={15} /> Keyboard shortcut: ⌘K</button></>}</div>}

    <div className={`desktop-icons ${mobile ? "mobile-home" : ""}`} aria-label="Applications">{apps.map((app) => { const Icon = app.icon; return <button className="desktop-icon" key={app.id} onClick={() => launch(app.id)} aria-label={`Open ${app.label}`}><span className="desktop-icon-tile" style={{ "--app-color": app.color } as React.CSSProperties}><Icon size={22} strokeWidth={1.8} /></span><span>{app.label}</span></button>; })}</div>
    {!mobile && <button className="wallpaper-hint" onClick={() => launch("settings")}><span>✦</span> Right-click to change wallpaper</button>}

    <AnimatePresence>{windows.filter((item) => !item.minimized).map((item) => <WindowFrame key={item.id} item={item} mobile={mobile}><AppContent key={item.id} id={item.id} onWallpaper={setWallpaperById} /></WindowFrame>)}</AnimatePresence>
    <AnimatePresence>{searchOpen && <motion.div className="search-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(event) => { if (event.target === event.currentTarget) setSearchOpen(false); }}><motion.div className="search-dialog" initial={{ y: -16, scale: 0.98 }} animate={{ y: 0, scale: 1 }} exit={{ y: -10, scale: 0.98 }}><div className="search-field"><Search size={18} /><input autoFocus value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && searchResults[0]) { event.preventDefault(); chooseSearchResult(searchResults[0]); } }} placeholder="Search apps and projects..." aria-label="Search apps and projects" /><kbd>ESC</kbd></div><div className="search-results">{searchResults.length ? searchResults.map((result) => { const app = apps.find((entry) => entry.id === result.id); const Icon = result.kind === "project" ? FolderOpen : app!.icon; return <button key={`${result.kind}-${result.id}`} onClick={() => chooseSearchResult(result)}><span className="result-icon"><Icon size={16} /></span><span>{result.label}</span><small>{result.kind === "project" ? "Project" : "Application"}</small><ArrowUpRight size={14} /></button>; }) : <p>No apps or projects found.</p>}</div><div className="search-footer">Navigate with your keyboard <span>↵ to open</span></div></motion.div></motion.div>}</AnimatePresence>
    <AnimatePresence>{launcherOpen && <motion.div className="launcher-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setLauncherOpen(false)}><motion.div className="launcher-panel" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 16, opacity: 0 }} onClick={(event) => event.stopPropagation()}><div className="launcher-heading"><div><p className="eyebrow">YOUR WORKSPACE</p><h2>Applications</h2></div><button className="icon-button" aria-label="Close applications" onClick={() => setLauncherOpen(false)}><X size={18} /></button></div><div className="launcher-grid">{apps.map((app) => { const Icon = app.icon; return <button key={app.id} onClick={() => launch(app.id)}><span style={{ "--app-color": app.color } as React.CSSProperties}><Icon size={23} /></span><small>{app.label}</small></button>; })}</div><div className="launcher-bottom"><span>{portfolio.name}’s portfolio</span><button onClick={() => launch("settings")}><Settings size={14} /> Settings</button></div></motion.div></motion.div>}</AnimatePresence>
    {contextMenu && <div className="context-menu" style={{ left: contextMenu.x, top: contextMenu.y }} role="menu" onClick={(event) => event.stopPropagation()}><strong>Desktop</strong><button role="menuitem" onClick={() => { setContextMenu(null); setLauncherOpen(true); }}><FolderOpen size={14} /> Open applications</button><div className="context-divider" /><span>Change wallpaper</span>{wallpapers.map((item) => <button key={item.id} role="menuitem" onClick={() => setWallpaperById(item.id)}><i style={{ background: item.background }} />{item.name}{wallpaper.id === item.id && <Check size={13} />}</button>)}</div>}
    <AnimatePresence>{!mobile && <div className="dock-shell"><motion.nav className="dock" initial={{ y: 25, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.5 }} aria-label="Application dock"><button className="dock-launcher" onClick={() => setLauncherOpen((value) => !value)} aria-label="Show applications"><span className="launcher-glyph"><span /><span /><span /><span /></span></button><div className="dock-separator" />{apps.slice(0, 8).map((app) => { const Icon = app.icon; const isOpen = windows.some((item) => item.id === app.id); return <button className={`dock-app ${activeId === app.id ? "dock-active" : ""}`} key={app.id} onClick={() => isOpen && activeId === app.id ? minimize(app.id) : launch(app.id)} title={app.label} aria-label={`${isOpen ? "Switch to" : "Open"} ${app.label}`}><span className="dock-icon" style={{ "--app-color": app.color } as React.CSSProperties}><Icon size={21} strokeWidth={1.8} /></span>{isOpen && <i className="dock-indicator" />}</button>; })}<div className="dock-separator" /><button className="dock-settings" onClick={() => launch("settings")} aria-label="Open settings"><Settings size={19} /></button></motion.nav></div>}</AnimatePresence>
    {mobile && <nav className="mobile-nav"><button onClick={() => setLauncherOpen((value) => !value)} aria-label="Show apps"><span className="launcher-glyph"><span /><span /><span /><span /></span></button><span>{activeId ? apps.find((app) => app.id === activeId)?.label : `${portfolio.name.split(" ")[0]} OS`}</span><button onClick={toggleTheme} aria-label="Toggle theme">{theme === "light" ? <Moon size={17} /> : <Sun size={17} />}</button></nav>}
  </main>;
}
