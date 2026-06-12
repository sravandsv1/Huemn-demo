"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  getKnowledgeSources,
  createKnowledgeSource,
  uploadKnowledgeDocument,
  deleteKnowledgeSource,
  crawlKnowledgeSource,
  chatWithKnowledge,
  getConversation
} from "../services/api";
import { useAuthStore } from "@/store/authStore";
import ChatSidebar from "./ChatSidebar";
import ToolSwitcher from "./ToolSwitcher";
import Rotating3DLogo from "./Rotating3DLogo";
import { KNOWLEDGE_QUICK_PROMPTS, PLATFORM_TOOLS_NAV } from "@/config/platformCatalog";
import {
  Search,
  Sparkles,
  BookOpen,
  Globe,
  FileText,
  ArrowRight,
  Trash2,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  History,
  MessageSquare,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Layers,
  Database,
  Plus,
  Menu,
  Mic,
  Paperclip,
  Image as ImageIcon,
  Send
} from "lucide-react";

interface KnowledgeSource {
  id: number;
  name: string;
  source_type: string;
  url?: string;
  file_path?: string;
  auto_crawl: boolean;
  crawl_status: string;
  last_crawled_at?: string;
  next_crawl_at?: string;
  is_active: boolean;
  content_count: number;
  created_at: string;
  error_message?: string;
}

interface SearchResult {
  id: string;
  title: string;
  body: string;
  url?: string;
  source_name?: string;
  source_type?: string;
  relevance_score?: number;
  metadata?: any;
}

interface ChatMessage {
  role: string;
  content: string;
  results?: SearchResult[];
  followUps?: string[];
  confidence?: number;
}

export default function EnhancedKnowledgeAI({ embedded = false }: { embedded?: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const { token } = useAuthStore();
  const [activeTab, setActiveTab] = useState<"query" | "sources">("query");

  // Tool Switcher State
  const [showToolSwitcher, setShowToolSwitcher] = useState(false);
  const switcherRef = useRef<HTMLDivElement>(null);

  // Close switcher on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (switcherRef.current && !switcherRef.current.contains(event.target as Node)) {
        setShowToolSwitcher(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Sidebar & Conversation State
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [currentConversationId, setCurrentConversationId] = useState<number | null>(null);

  // Query state
  const [query, setQuery] = useState("");
  const [conversationHistory, setConversationHistory] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);

  // Sources state
  const [sources, setSources] = useState<KnowledgeSource[]>([]);
  const [sourcesLoading, setSourcesLoading] = useState(false);
  const [showAddSource, setShowAddSource] = useState(false);
  const [newSourceName, setNewSourceName] = useState("");
  const newSourceUrlRef = useRef<HTMLInputElement>(null);
  const [newSourceType, setNewSourceType] = useState<"website" | "document">("website");
  const [autoCrawl, setAutoCrawl] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Chat specific file/voice state
  const [chatFile, setChatFile] = useState<File | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const chatFileInputRef = useRef<HTMLInputElement>(null);

  // Scroll to bottom on new message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [conversationHistory, loading]);

  // Load sources on mount
  useEffect(() => {
    if (token && activeTab === "sources") {
      loadSources();
    }
  }, [token, activeTab]);

  const loadSources = async () => {
    if (!token) return;
    setSourcesLoading(true);
    try {
      const res = await getKnowledgeSources(token);
      if (res.sources) {
        setSources(res.sources);
      }
    } catch (error) {
      console.error("Error loading sources:", error);
    } finally {
      setSourcesLoading(false);
    }
  };

  const handleSelectConversation = async (id: number) => {
    if (!token) return;
    setLoading(true);
    setCurrentConversationId(id);
    setActiveTab("query");

    try {
      const conv = await getConversation(id.toString(), token);
      if (conv && conv.messages) {
        const history = conv.messages.map((msg: any) => ({
          role: msg.role,
          content: msg.content,
          results: msg.citations,
          // Note: older messages might not have followUps/confidence stored
          confidence: msg.citations && msg.citations.length > 0 ? 0.8 : 0 // approximate
        }));
        setConversationHistory(history);
      }
    } catch (e) {
      console.error("Failed to load conversation", e);
    } finally {
      setLoading(false);
    }
  };

  const handleNewChat = () => {
    setCurrentConversationId(null);
    setConversationHistory([]);
    setQuery("");
  };

  const handleSearch = async (e?: any, overrideQuery?: string) => {
    if (e) e.preventDefault();
    const searchQuery = overrideQuery || query;
    if (!searchQuery.trim() || !token) return;

    setLoading(true);
    setQuery(""); // Clear input

    // Add user message immediately
    const userMsg: ChatMessage = { role: "user", content: searchQuery };
    const nextHistory = [...conversationHistory, userMsg];
    setConversationHistory(nextHistory);

    try {
      const res = await chatWithKnowledge(searchQuery, token, currentConversationId);

      if (res.conversation_id) {
        setCurrentConversationId(res.conversation_id);
      }

      // Add assistant message
      const asstMsg: ChatMessage = {
        role: "assistant",
        content: res.solution || "I couldn't generate a response.",
        results: res.results,
        followUps: res.follow_up_questions,
        confidence: res.confidence || (res.results && res.results.length > 0 ? 0.8 : 0)
      };

      setConversationHistory([...nextHistory, asstMsg]);
    } catch (error) {
      console.error("Search error:", error);
      setConversationHistory([
        ...nextHistory,
        { role: "assistant", content: "An error occurred while searching. Please try again." }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSourceTypeChange = (value: "website" | "document") => {
    setNewSourceType(value);
    setAutoCrawl(false);
    if (newSourceUrlRef.current) {
      newSourceUrlRef.current.value = "";
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleAddSource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;

    try {
      let res;
      if (newSourceType === "document") {
        const file = fileInputRef.current?.files?.[0];
        if (!file) {
          alert("Please select a document to upload.");
          return;
        }
        const extension = file.name.split(".").pop()?.toLowerCase();
        const supportedExtensions = ["pdf", "doc", "docx", "txt", "md", "html", "csv", "json"];
        if (!extension || !supportedExtensions.includes(extension)) {
          alert("Unsupported file type. Please upload PDF, DOC, DOCX, TXT, MD, HTML, CSV, or JSON.");
          return;
        }
        setUploadingFile(true);
        const formData = new FormData();
        formData.append("file", file);
        formData.append("name", newSourceName);
        formData.append("auto_crawl", String(autoCrawl));
        res = await uploadKnowledgeDocument(formData, token);
        setUploadingFile(false);
      } else {
        const urlValue = newSourceUrlRef.current?.value?.trim() || "";
        res = await createKnowledgeSource({
          name: newSourceName,
          source_type: newSourceType,
          url: urlValue,
          auto_crawl: autoCrawl
        }, token);
      }

      if (res.success) {
        setNewSourceName("");
        setAutoCrawl(false);
        if (newSourceUrlRef.current) {
          newSourceUrlRef.current.value = "";
        }
        setShowAddSource(false);
        await loadSources();
        if (res.source?.id) {
          setTimeout(loadSources, 2000);
        }
      } else {
        alert(res.error || "Failed to add source");
      }
    } catch (error) {
      console.error("Error adding source:", error);
      alert("Error adding source");
    }
  };

  const handleDeleteSource = async (id: number) => {
    if (!token || !confirm("Are you sure you want to delete this source?")) return;
    try {
      await deleteKnowledgeSource(id, token);
      await loadSources();
    } catch (error) {
      console.error("Error deleting source:", error);
    }
  };

  const handleCrawlSource = async (id: number) => {
    if (!token) return;
    try {
      await crawlKnowledgeSource(id, token);
      await loadSources();
    } catch (error) {
      console.error("Error crawling source:", error);
    }
  };

  const renderSolutionWithCitations = (text: string, results: SearchResult[] = []) => {
    if (!text) return null;

    const parts = text.split(/(\[\d+\])/g);

    return parts.map((part, i) => {
      if (part.match(/^\[\d+\]$/)) {
        const index = parseInt(part.replace(/[\[\]]/g, "")) - 1;
        const source = results[index];
        return (
          <sup
            key={i}
            className="inline-flex items-center justify-center w-5 h-5 ml-0.5 text-[10px] font-bold text-blue-400 bg-blue-500/10 rounded-full cursor-pointer hover:bg-blue-500 hover:text-white transition-all duration-300"
            title={source ? source.title : "Source"}
            onClick={() => document.getElementById(`source-${index}`)?.scrollIntoView({ behavior: 'smooth' })}
          >
            {index + 1}
          </sup>
        );
      }
      return <span key={i}>{part}</span>;
    });
  };

  const getSourceIcon = (type: string) => {
    switch (type?.toLowerCase()) {
      case 'website': return <Globe className="w-4 h-4" />;
      case 'document': return <FileText className="w-4 h-4" />;
      case 'jira': return <Layers className="w-4 h-4" />;
      case 'database': return <Database className="w-4 h-4" />;
      default: return <BookOpen className="w-4 h-4" />;
    }
  };

  return (
    <div className={`flex ${embedded ? 'h-full w-full' : 'h-screen w-screen m-0 p-0'} bg-gradient-to-br from-[#050508] via-[#0a0a0f] to-[#050508] text-white font-sans selection:bg-purple-500/30 overflow-hidden`}>

      {/* Sidebar */}
      {!embedded && (
        <ChatSidebar
          isOpen={sidebarOpen}
          setIsOpen={setSidebarOpen}
          currentConversationId={currentConversationId}
          onSelectConversation={handleSelectConversation}
          onNewChat={handleNewChat}
        />
      )}

      {/* Main Content */}
      <div className={`flex-1 flex flex-col h-full transition-all duration-500 ease-out ${!embedded && sidebarOpen ? 'ml-[260px]' : 'ml-0'}`}>

        {/* Navigation Header - Minimal */}
        <div className="absolute top-0 left-0 right-0 p-4 z-20 flex justify-between items-center bg-gradient-to-b from-black/80 to-transparent pointer-events-none backdrop-blur-sm">
          <div className="flex items-center gap-3 pointer-events-auto">
            <button
              onClick={() => router.back()}
              className="text-white/60 hover:text-white p-2 rounded-xl hover:bg-white/5 transition-all duration-300"
              title="Go Back"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            {!embedded && !sidebarOpen && (
              <button onClick={() => setSidebarOpen(true)} className="text-white/60 hover:text-white p-2 rounded-xl hover:bg-white/5 transition-all duration-300">
                <Menu className="w-5 h-5" />
              </button>
            )}

            {/* Tool Switcher Trigger (Hidden if desired, or styled minimally) */}
            {!embedded && <ToolSwitcher variant="minimal" />}
          </div>

          <div className="pointer-events-auto bg-black/40 backdrop-blur-xl rounded-2xl p-1.5 flex gap-1 shadow-2xl shadow-purple-500/10 border border-white/10">
            <button
              onClick={() => setActiveTab("query")}
              className={`px-5 py-2 rounded-xl text-sm font-semibold transition-all duration-300 ${
                activeTab === "query"
                  ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white shadow-lg shadow-purple-500/20'
                  : 'text-white/60 hover:text-white hover:bg-white/5'
              }`}
            >
              Chat
            </button>
            <button
              onClick={() => setActiveTab("sources")}
              className={`px-5 py-2 rounded-xl text-sm font-semibold transition-all duration-300 ${
                activeTab === "sources"
                  ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white shadow-lg shadow-purple-500/20'
                  : 'text-white/60 hover:text-white hover:bg-white/5'
              }`}
            >
              Sources
            </button>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto custom-scrollbar relative pt-20">

          {/* QUERY TAB */}
          {activeTab === "query" && (
            <div className="h-full flex flex-col relative">

              {/* Messages Area */}
              <div className="flex-1 overflow-y-auto custom-scrollbar px-4 md:px-8 pb-40">
                {conversationHistory.length === 0 ? (
                  // Welcome / Empty State
                  <div className="h-full flex flex-col items-center justify-center max-w-4xl mx-auto text-center px-4 -mt-10">
                    <motion.div
                      initial={{ opacity: 0, scale: 0.8, y: 20 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      transition={{ duration: 0.8, ease: "easeOut" }}
                      className="mb-8"
                    >
                      <Rotating3DLogo size="large" />
                    </motion.div>

                    <motion.h1
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.8, delay: 0.2, ease: "easeOut" }}
                      className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-white via-purple-200 to-blue-200 bg-clip-text text-transparent mb-4"
                    >
                      Knowledge AI
                    </motion.h1>

                    <motion.p
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.8, delay: 0.3, ease: "easeOut" }}
                      className="text-white/60 mb-10 max-w-2xl text-lg"
                    >
                      Search docs, tickets, and crawled sources. Escalates to{" "}
                      <Link href="/chat/customer-service" className="text-indigo-400 hover:text-indigo-300 transition-colors duration-300">
                        Customer Service Hub
                      </Link>{" "}
                      when live help is needed.
                    </motion.p>

                    {/* Search Bar (Centered) */}
                    <motion.div
                      initial={{ opacity: 0, y: 40 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.8, delay: 0.4, ease: "easeOut" }}
                      className="w-full max-w-2xl mb-10"
                    >
                      <form onSubmit={(e) => handleSearch(e)} className="relative group">
                        <div className="relative flex items-center bg-white/5 backdrop-blur-xl rounded-3xl shadow-2xl shadow-purple-500/10 overflow-hidden transition-all duration-500 border border-white/10 hover:border-white/20 focus-within:border-purple-500/50 focus-within:ring-4 focus-within:ring-purple-500/20">
                          <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-6 h-6 text-white/40 group-focus-within:text-purple-400 transition-colors duration-300" />

                          <input
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            className="flex-1 bg-transparent border-none text-white pl-16 pr-40 py-5 text-lg focus:outline-none placeholder:text-white/30 transition-all duration-300"
                            placeholder={chatFile ? `Attached: ${chatFile.name}` : "Ask Knowledge AI anything..."}
                            autoFocus
                          />

                          {/* Voice Search + Attachment Group */}
                          <div className="flex items-center gap-1 pr-2">
                            <button
                              type="button"
                              onClick={() => setIsRecording(!isRecording)}
                              className={`p-3 rounded-2xl transition-all duration-300 ${isRecording ? 'text-red-500 animate-pulse bg-red-500/10' : 'text-white/40 hover:text-white hover:bg-white/5'}`}
                              title="Voice Search"
                            >
                              <Mic className="w-5 h-5" />
                            </button>

                            <input
                              type="file"
                              ref={chatFileInputRef}
                              className="hidden"
                              onChange={(e) => e.target.files?.[0] && setChatFile(e.target.files[0])}
                            />
                            <button
                              type="button"
                              onClick={() => chatFileInputRef.current?.click()}
                              className={`p-3 rounded-2xl transition-all duration-300 ${chatFile ? 'text-blue-400 bg-blue-500/10' : 'text-white/40 hover:text-white hover:bg-white/5'}`}
                              title="Attach file"
                            >
                              <Paperclip className="w-5 h-5" />
                            </button>
                          </div>

                          <button
                            type="submit"
                            disabled={!query.trim() && !chatFile}
                            className="mr-4 p-3 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 rounded-2xl text-white shadow-lg shadow-purple-500/20 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none"
                          >
                            <Send className="w-5 h-5" />
                          </button>
                        </div>
                      </form>
                    </motion.div>

                    <motion.div
                      initial={{ opacity: 0, y: 40 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.8, delay: 0.5, ease: "easeOut" }}
                      className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full max-w-2xl mb-10"
                    >
                      {KNOWLEDGE_QUICK_PROMPTS.map((item, i) => (
                        <motion.button
                          key={i}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.5, delay: 0.6 + i * 0.1, ease: "easeOut" }}
                          onClick={() => handleSearch(undefined, item.query)}
                          className="text-left p-5 rounded-2xl border border-white/5 hover:border-purple-500/30 hover:bg-white/5 text-sm text-zinc-400 hover:text-white transition-all duration-300 bg-white/2 backdrop-blur-sm group"
                        >
                          <span className="block text-[11px] uppercase tracking-wider text-indigo-400/80 mb-2 font-semibold">{item.label}</span>
                          <span className="line-clamp-2 text-zinc-300 group-hover:text-white transition-colors duration-300">{item.query}</span>
                        </motion.button>
                      ))}
                    </motion.div>

                    {!embedded && (
                      <motion.div
                        initial={{ opacity: 0, y: 40 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, delay: 0.8, ease: "easeOut" }}
                        className="flex flex-wrap justify-center gap-2 max-w-2xl"
                      >
                        {PLATFORM_TOOLS_NAV.filter((t) => ["customer-service", "agent-builder", "hil", "gov-verticals"].includes(t.id)).map((t) => (
                          <Link
                            key={t.id}
                            href={t.path}
                            className="text-xs px-4 py-2 rounded-full bg-white/5 border border-white/10 text-white/60 hover:text-white hover:bg-white/10 transition-all duration-300"
                          >
                            {t.icon} {t.name}
                          </Link>
                        ))}
                        <Link href="/settings" className="text-xs px-4 py-2 rounded-full bg-white/5 border border-white/10 text-white/60 hover:text-white hover:bg-white/10 transition-all duration-300">
                          ⚙️ Configure connectors
                        </Link>
                      </motion.div>
                    )}
                  </div>
                ) : (
                  // Chat History
                  <div className="max-w-4xl mx-auto space-y-8 pt-8 px-4">
                    {conversationHistory.map((msg, idx) => (
                      <motion.div
                        key={idx}
                        initial={{ opacity: 0, y: 40 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, delay: idx * 0.1, ease: "easeOut" }}
                        className={`group flex gap-5 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                      >
                        {msg.role === "user" ? (
                          <motion.div
                            initial={{ scale: 0.95 }}
                            animate={{ scale: 1 }}
                            className="bg-gradient-to-r from-indigo-600/90 to-purple-600/90 backdrop-blur-xl text-white px-6 py-4 rounded-3xl max-w-[85%] border border-white/10 shadow-2xl shadow-indigo-500/20"
                          >
                            <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                          </motion.div>
                        ) : (
                          <div className="flex gap-5 max-w-[95%]">
                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500/20 to-blue-500/20 ring-1 ring-white/20 flex-shrink-0 flex items-center justify-center text-white mt-1">
                              <Sparkles className="w-5 h-5 text-purple-400" />
                            </div>
                            <div className="space-y-5 pt-1">
                              <div className="prose prose-invert prose-p:leading-relaxed prose-li:text-zinc-300 max-w-none text-zinc-300">
                                <p className="whitespace-pre-wrap">{renderSolutionWithCitations(msg.content, msg.results)}</p>
                              </div>

                              {/* Sources Grid */}
                              {msg.results && msg.results.length > 0 && (
                                <motion.div
                                  initial={{ opacity: 0, x: -20 }}
                                  animate={{ opacity: 1, x: 0 }}
                                  transition={{ duration: 0.5, delay: 0.3, ease: "easeOut" }}
                                  className="flex gap-3 overflow-x-auto pb-3 scrollbar-hide"
                                >
                                  {msg.results.map((r, i) => (
                                    <button
                                      key={i}
                                      id={`source-${i}`}
                                      className="flex-shrink-0 flex items-center gap-3 p-4 rounded-2xl bg-white/5 hover:bg-white/10 transition-all duration-300 border border-white/5 hover:border-purple-500/30 max-w-[220px]"
                                    >
                                      <div className="p-2 bg-gradient-to-br from-purple-500/20 to-blue-500/20 rounded-xl text-zinc-300">
                                        {getSourceIcon(r.source_type || 'document')}
                                      </div>
                                      <div className="text-left overflow-hidden">
                                        <div className="text-xs font-semibold text-zinc-200 truncate">{r.title || "Untitled"}</div>
                                        <div className="text-[10px] text-zinc-500 truncate">{r.source_type}</div>
                                      </div>
                                    </button>
                                  ))}
                                </motion.div>
                              )}

                              {/* Follow-up Questions */}
                              {msg.followUps && msg.followUps.length > 0 && (
                                <motion.div
                                  initial={{ opacity: 0, y: 20 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  transition={{ duration: 0.5, delay: 0.5, ease: "easeOut" }}
                                  className="flex flex-wrap gap-2 pt-3"
                                >
                                  {msg.followUps.map((q, i) => (
                                    <motion.button
                                      key={i}
                                      initial={{ opacity: 0, scale: 0.9 }}
                                      animate={{ opacity: 1, scale: 1 }}
                                      transition={{ duration: 0.3, delay: 0.6 + i * 0.1, ease: "easeOut" }}
                                      onClick={() => handleSearch(undefined, q)}
                                      className="px-4 py-2.5 rounded-full border border-white/10 hover:border-purple-500/30 hover:bg-white/5 text-sm text-zinc-400 hover:text-white transition-all duration-300"
                                    >
                                      {q}
                                    </motion.button>
                                  ))}
                                </motion.div>
                              )}
                            </div>
                          </div>
                        )}
                      </motion.div>
                    ))}

                    {loading && (
                      <motion.div
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="flex gap-5 max-w-[95%]"
                      >
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500/20 to-blue-500/20 flex-shrink-0 flex items-center justify-center text-white mt-1">
                          <Sparkles className="w-5 h-5 text-purple-400 animate-pulse" />
                        </div>
                        <div className="space-y-2 pt-2">
                          <div className="flex gap-1.5">
                            <motion.div
                              animate={{ y: [0, -6, 0] }}
                              transition={{ duration: 0.8, repeat: Infinity, delay: 0 }}
                              className="w-2.5 h-2.5 bg-white/50 rounded-full"
                            />
                            <motion.div
                              animate={{ y: [0, -6, 0] }}
                              transition={{ duration: 0.8, repeat: Infinity, delay: 0.2 }}
                              className="w-2.5 h-2.5 bg-white/50 rounded-full"
                            />
                            <motion.div
                              animate={{ y: [0, -6, 0] }}
                              transition={{ duration: 0.8, repeat: Infinity, delay: 0.4 }}
                              className="w-2.5 h-2.5 bg-white/50 rounded-full"
                            />
                          </div>
                        </div>
                      </motion.div>
                    )}
                    <div ref={messagesEndRef} className="h-5" />
                  </div>
                )}
              </div>

              {/* Bottom Input Area (Fixed) */}
              {conversationHistory.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 50 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, ease: "easeOut" }}
                  className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-[#050508] via-[#050508] to-transparent pt-16"
                >
                  <div className="max-w-4xl mx-auto">
                    <form onSubmit={(e) => handleSearch(e)} className="relative group">
                      <div className="relative flex items-center bg-white/5 backdrop-blur-xl rounded-3xl shadow-2xl shadow-purple-500/10 border border-white/10 focus-within:border-purple-500/50 focus-within:ring-4 focus-within:ring-purple-500/20 transition-all duration-500 overflow-hidden">
                        <input
                          value={query}
                          onChange={(e) => setQuery(e.target.value)}
                          className="flex-1 bg-transparent border-none text-white px-6 py-5 focus:outline-none placeholder:text-white/30 text-base max-h-32 transition-all duration-300"
                          placeholder="Message Knowledge AI..."
                          autoFocus
                        />
                        <button
                          type="submit"
                          disabled={loading || !query.trim()}
                          className="mr-4 p-3 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 rounded-2xl text-white shadow-lg shadow-purple-500/20 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none"
                        >
                          <Send className="w-5 h-5" />
                        </button>
                      </div>
                      <div className="text-center mt-4">
                        <p className="text-[10px] text-white/30">AI can make mistakes. Consider checking important information.</p>
                      </div>
                    </form>
                  </div>
                </motion.div>
              )}
            </div>
          )}

          {/* SOURCES TAB */}
          {activeTab === "sources" && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, ease: "easeOut" }}
              className="p-6 md:p-10 h-full overflow-y-auto custom-scrollbar"
            >
              <div className="max-w-6xl mx-auto">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-10">
                  <div>
                    <h2 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-white via-purple-200 to-blue-200 bg-clip-text text-transparent mb-3">
                      Knowledge Sources
                    </h2>
                    <p className="text-white/50 text-lg">Manage the data sources your AI learns from.</p>
                  </div>
                  <button
                    onClick={() => setShowAddSource(true)}
                    className="flex items-center gap-3 px-6 py-3 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white rounded-2xl transition-all duration-300 font-semibold shadow-lg shadow-purple-500/20"
                  >
                    <Plus className="w-5 h-5" />
                    Add Source
                  </button>
                </div>

                {/* Sources Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {sources.map((source, idx) => (
                    <motion.div
                      key={source.id}
                      initial={{ opacity: 0, y: 40 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.5, delay: idx * 0.1, ease: "easeOut" }}
                      className="group bg-white/5 backdrop-blur-xl border border-white/5 rounded-3xl p-6 hover:border-purple-500/30 hover:bg-white/10 transition-all duration-300"
                    >
                      <div className="flex justify-between items-start mb-4">
                        <div className="p-3 bg-gradient-to-br from-purple-500/20 to-blue-500/20 rounded-2xl text-blue-400 group-hover:bg-purple-500/20 transition-all duration-300">
                          {getSourceIcon(source.source_type)}
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleCrawlSource(source.id)}
                            className="p-2 text-white/40 hover:text-blue-400 hover:bg-blue-500/10 rounded-xl transition-all duration-300"
                            title="Re-index"
                          >
                            <RefreshCw className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteSource(source.id)}
                            className="p-2 text-white/40 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-all duration-300"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <h3 className="font-semibold text-white mb-2 truncate" title={source.name}>{source.name}</h3>
                      <p className="text-sm text-white/40 mb-5 truncate">{source.url || source.file_path || "No URL"}</p>

                      <div className="flex items-center justify-between text-xs text-white/30 border-t border-white/5 pt-4">
                        <span className="flex items-center gap-2">
                          <Database className="w-3.5 h-3.5" />
                          {source.content_count} chunks
                        </span>
                        <span className={`px-3 py-1 rounded-full ${source.crawl_status === 'completed' ? 'bg-green-500/10 text-green-400' : 'bg-yellow-500/10 text-yellow-400'}`}>
                          {source.crawl_status}
                        </span>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {/* Add Source Modal */}
          <AnimatePresence>
            {showAddSource && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-6"
                onClick={() => setShowAddSource(false)}
              >
                <motion.div
                  initial={{ scale: 0.9, y: 50 }}
                  animate={{ scale: 1, y: 0 }}
                  exit={{ scale: 0.9, y: 50 }}
                  transition={{ type: "spring", damping: 25, stiffness: 300 }}
                  onClick={(e) => e.stopPropagation()}
                  className="bg-black/70 backdrop-blur-2xl border border-white/10 rounded-3xl p-8 max-w-lg w-full shadow-2xl animate-in fade-in zoom-in duration-300"
                >
                  <h3 className="text-2xl font-bold text-white mb-7">Add Knowledge Source</h3>
                  <form onSubmit={handleAddSource} className="space-y-5">
                    <div>
                      <label className="block text-sm font-semibold text-white/60 mb-2">Source Name</label>
                      <input
                        required
                        value={newSourceName}
                        onChange={(e) => setNewSourceName(e.target.value)}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-white focus:outline-none focus:border-purple-500 transition-all duration-300"
                        placeholder="e.g., Company Wiki"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-white/60 mb-2">Type</label>
                      <select
                        value={newSourceType}
                        onChange={(e) => handleSourceTypeChange(e.target.value as "website" | "document")}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-white focus:outline-none focus:border-purple-500 transition-all duration-300"
                      >
                        <option value="website">Website URL</option>
                        <option value="document">Upload Document</option>
                      </select>
                    </div>

                    {newSourceType === "website" ? (
                      <div>
                        <label className="block text-sm font-semibold text-white/60 mb-2">URL</label>
                        <input
                          required
                          type="url"
                          ref={newSourceUrlRef}
                          className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-white focus:outline-none focus:border-purple-500 transition-all duration-300"
                          placeholder="https://..."
                        />
                        <div className="mt-3 flex items-center gap-3">
                          <input
                            type="checkbox"
                            id="autoCrawl"
                            checked={autoCrawl}
                            onChange={(e) => setAutoCrawl(e.target.checked)}
                            className="rounded bg-white/5 border-white/10 w-4 h-4"
                          />
                          <label htmlFor="autoCrawl" className="text-sm text-white/60">Auto-crawl daily</label>
                        </div>
                      </div>
                    ) : (
                      <div>
                        <label className="block text-sm font-semibold text-white/60 mb-2">Document</label>
                        <input
                          required
                          type="file"
                          ref={fileInputRef}
                          accept=".pdf,.doc,.docx,.txt,.md,.html,.csv,.json"
                          className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-white focus:outline-none focus:border-purple-500 transition-all duration-300 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-purple-500 file:text-white hover:file:bg-purple-600 file:cursor-pointer"
                        />
                      </div>
                    )}

                    <div className="flex gap-3 mt-8">
                      <button
                        type="button"
                        onClick={() => setShowAddSource(false)}
                        className="flex-1 px-6 py-3 bg-white/5 hover:bg-white/10 text-white rounded-2xl transition-all duration-300 font-semibold"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={uploadingFile}
                        className="flex-1 px-6 py-3 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white rounded-2xl transition-all duration-300 font-semibold disabled:opacity-50"
                      >
                        {uploadingFile ? "Uploading..." : "Add Source"}
                      </button>
                    </div>
                  </form>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

        </div>
      </div>
    </div>
  );
}
