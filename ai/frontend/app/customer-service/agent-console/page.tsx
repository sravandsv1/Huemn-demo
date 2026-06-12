"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Device, Call } from "@twilio/voice-sdk";
import { useAuthStore } from "@/store/authStore";
import { toast } from "react-hot-toast";
import { 
  Phone, 
  PhoneOff, 
  Mic, 
  MicOff, 
  User, 
  Clock, 
  Headphones,
  Ticket,
  BookOpen,
  ArrowLeftCircle,
  LayoutDashboard,
  X,
  Settings,
  RefreshCw
} from "lucide-react";
import AgentConsoleHub from "@/components/customer-service/AgentConsoleHub";
import SessionContextPanel from "@/components/customer-service/SessionContextPanel";
import VerticalBadge from "@/components/customer-service/VerticalBadge";
import TicketConsole from "@/components/TicketConsole";
import EnhancedKnowledgeAI from "@/components/EnhancedKnowledgeAI";
import ToolSwitcher from "@/components/ToolSwitcher";
import ConnectorConfig from "@/components/ConnectorConfig";
import ConnectorStatusDropdown from "@/components/ConnectorStatusDropdown";
import { addAgentConversationMessage, getAgentConversation, getConnectorConfigs, startToolSession, getAgentTickets, getAgentTicketDetails, API_BASE } from "@/services/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import StatusWidget from "@/components/StatusWidget";
import { useStatusStore } from "@/store/statusStore";
import { getConnectorLabelsForTool } from "@/config/platformCatalog";
import { TOOLS } from "@/config/tools";

const CUSTOMER_SERVICE_CONNECTORS = getConnectorLabelsForTool(TOOLS.CUSTOMER_SERVICE);

interface QueuedCall {
  session_id: string;
  queue_name: string;
  priority: number;
  wait_time: number;
  context: any;
  required_skills: string[];
  timestamp: number;
}

const tabVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: "easeOut" } },
  exit: { opacity: 0, y: -20, transition: { duration: 0.3 } }
};

const cardVariants = {
  hover: { 
    scale: 1.02, 
    boxShadow: "0 10px 40px rgba(99, 102, 241, 0.2)", 
    transition: { duration: 0.3 } 
  }
};

const floatVariants = {
  initial: { y: 0 },
  animate: { y: [0, -10, 0], transition: { duration: 6, repeat: Infinity, ease: "easeInOut" } }
};

export default function AgentConsolePage({ onSwitchToCustomerView }: { onSwitchToCustomerView?: () => void }) {
  const router = useRouter();
  const { user, token } = useAuthStore();
  const { status, setStatus, error: statusError } = useStatusStore();
  const [device, setDevice] = useState<Device | null>(null);
  const [activeCall, setActiveCall] = useState<Call | null>(null);
  const [queuedCalls, setQueuedCalls] = useState<QueuedCall[]>([]);
  const [incomingConnection, setIncomingConnection] = useState<Call | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [callDuration, setCallDuration] = useState(0);
  const [activeTab, setActiveTab] = useState<"hub" | "voice" | "tickets" | "knowledge">("hub");
  const [highlightTicketId, setHighlightTicketId] = useState<number | null>(null);
  const [ticketStats, setTicketStats] = useState({ total: 0, open: 0 });
  const [linkedTicketInfo, setLinkedTicketInfo] = useState<any>(null);
  const [activeQueueContext, setActiveQueueContext] = useState<Record<string, unknown> | null>(null);
  const [ticketConsoleFocusId, setTicketConsoleFocusId] = useState<number | null>(null);
  const [transcript, setTranscript] = useState<Array<{role: string, text: string, timestamp: number}>>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [sessionInput, setSessionInput] = useState("");
  const [chatMessages, setChatMessages] = useState<Array<{role: string, text: string, timestamp: number}>>([]);
  const [chatInput, setChatInput] = useState("");
  const [voiceMasking, setVoiceMasking] = useState(false);
  const [ivrCallSid, setIvrCallSid] = useState<string | null>(null);
  const [ivrVoiceId, setIvrVoiceId] = useState<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const lastRoutingErrorRef = useRef<{ message: string; ts: number } | null>(null);
  const previousQueueCountRef = useRef(0);
  const [showConnectorConfig, setShowConnectorConfig] = useState(false);
  const [connectorConfigs, setConnectorConfigs] = useState<any[]>([]);
  const [connectorLoading, setConnectorLoading] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);

  // Handle status errors
  useEffect(() => {
    if (statusError) {
      toast.error(statusError);
    }
  }, [statusError]);

  // Auto-scroll transcript
  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [transcript]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  useEffect(() => {
    if (token) {
      loadConnectorStatus();
    }
  }, [token]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const sid = params.get("session_id") || params.get("sessionId");
    if (sid && sid !== sessionId) {
      setSessionId(sid);
      setSessionInput(sid);
    }
    const tid = params.get("ticket");
    if (tid) {
      const n = parseInt(tid, 10);
      if (!Number.isNaN(n)) {
        setHighlightTicketId(n);
        setTicketConsoleFocusId(n);
        setActiveTab("hub");
      }
    }
  }, [sessionId]);

  useEffect(() => {
    if (!token) return;
    const loadStats = async () => {
      const res = await getAgentTickets(token, { include_unassigned: true, sort_by: "priority" });
      if (res?.tickets) {
        setTicketStats({
          total: res.tickets.length,
          open: res.tickets.filter((t: { status?: string }) => t.status === "open" || t.status === "in_progress").length,
        });
      }
    };
    loadStats();
    const interval = setInterval(loadStats, 30000);
    return () => clearInterval(interval);
  }, [token]);

  useEffect(() => {
    if (!highlightTicketId || !token) return;
    getAgentTicketDetails(highlightTicketId, token).then((res) => {
      if (res?.ticket) setLinkedTicketInfo(res.ticket);
    });
  }, [highlightTicketId, token]);

  useEffect(() => {
    if (!token) return;
    startToolSession("customer_service", token).catch(() => {});
    const interval = setInterval(() => {
      startToolSession("customer_service", token).catch(() => {});
    }, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [token]);

  const loadConnectorStatus = async () => {
    if (!token) return;
    setConnectorLoading(true);
    const response = await getConnectorConfigs(token);
    if (response && Array.isArray(response.configs)) {
      setConnectorConfigs(response.configs);
    }
    setConnectorLoading(false);
  };

  const configuredMap = connectorConfigs.reduce((acc: Record<string, boolean>, cfg: any) => {
    const hasValue =
      cfg.is_active &&
      (cfg.api_key || cfg.secret || cfg.password || (cfg.config_data && Object.keys(cfg.config_data).length > 0));
    acc[cfg.provider] = Boolean(hasValue);
    return acc;
  }, {});

  const handleSendChat = async () => {
    if (!sessionId || !token || !chatInput.trim()) return;
    const content = chatInput.trim();
    setChatInput("");
    const optimistic = {
      role: "agent",
      text: content,
      timestamp: Date.now() / 1000
    };
    setChatMessages((prev) => [...prev, optimistic]);
    if (activeCall) {
      setTranscript((prev) => [...prev, optimistic]);
    }
    try {
      if (voiceMasking && ivrCallSid) {
        const response = await fetch(`${API_BASE}/api/ivr/calls/${ivrCallSid}/agent-say`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            message: content,
            voice_id: ivrVoiceId || undefined,
            session_id: sessionId,
            agent_id: user?.id
          })
        });
        if (!response.ok) {
          const error = await response.json().catch(() => ({}));
          throw new Error(error.detail || error.error || "Failed to speak on call");
        }
      } else {
        await addAgentConversationMessage(sessionId, "agent", content, token);
      }
    } catch (e) {
      console.error("Failed to send agent message:", e);
    }
  };

  const loadChatHistory = useCallback(async (sid: string) => {
    if (!token || !sid) return;
    try {
      const result: any = await getAgentConversation(sid, token);
      if (result && Array.isArray(result.messages)) {
        const history = result.messages.map((msg: any) => ({
          role: msg.role === "agent" ? "agent" : msg.role === "assistant" ? "assistant" : "user",
          text: msg.content,
          timestamp: msg.created_at ? new Date(msg.created_at).getTime() / 1000 : Date.now() / 1000
        }));
        setChatMessages(history);
        if (result.context) {
          setVoiceMasking(Boolean(result.context.voice_masking));
          setIvrCallSid(result.context.ivr_call_sid || result.context.call_sid || null);
          setIvrVoiceId(result.context.ivr_voice_id || null);
        }
      }
    } catch (error) {
      console.error("Failed to load chat history:", error);
    }
  }, [token]);

  const handleLoadSession = () => {
    const trimmed = sessionInput.trim();
    if (!trimmed) return;
    setSessionId(trimmed);
    loadChatHistory(trimmed);
  };

  useEffect(() => {
    if (!sessionId) {
      setChatMessages([]);
      return;
    }
    loadChatHistory(sessionId);
    const interval = setInterval(() => {
      loadChatHistory(sessionId);
    }, 3000);
    return () => clearInterval(interval);
  }, [sessionId, loadChatHistory]);

  // Initialize Twilio Device
  useEffect(() => {
    if (!token || !user) return;

    const initDevice = async () => {
      try {
        const response = await fetch(`${API_BASE}/api/voice/token`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            console.warn("Voice token fetch failed:", errorData);
            setVoiceError(errorData.detail || "Voice service unavailable");
            return;
        }
        
        const data = await response.json();
        const newDevice = new Device(data.token, {
            logLevel: 1,
            codecPreferences: ["opus", "pcmu"] as any,
        });

        newDevice.on("registered", () => {
          console.log("Twilio Device Registered");
          setIsReady(true);
          setVoiceError(null);
        });

        newDevice.on("incoming", (call) => {
          console.log("Incoming call:", call);
          
          // Extract session_id from custom parameters
          const customParams = call.customParameters;
          const sid = customParams.get("session_id");
          if (sid) {
              console.log("Session ID detected:", sid);
              setSessionId(sid);
          }
          
          setIncomingConnection(call);
          setStatus("busy");
          
          call.on("disconnect", () => {
            setIncomingConnection(null);
            setActiveCall(null);
            setStatus("online");
            setCallDuration(0);
            setSessionId(null);
            setTranscript([]);
            setVoiceMasking(false);
            setIvrCallSid(null);
            setIvrVoiceId(null);
          });
          
          call.on("accept", () => {
              setIncomingConnection(null);
              setActiveCall(call);
          });
        });

        newDevice.on("error", (error: any) => {
            console.error("Twilio Device Error:", error);
            setIsReady(false);
            
            // Handle specific error codes
            if (error.code === 20101) { // Invalid Access Token
                setVoiceError("Invalid Voice Configuration");
            } else if (error.code === 31205) { // Token Expired
                 setVoiceError("Voice Token Expired");
            } else {
                setVoiceError("Voice Connection Error");
            }
        });

        newDevice.register();
        setDevice(newDevice);
      } catch (error) {
        console.error("Device init error:", error);
        toast.error("Failed to initialize voice client");
      }
    };

    initDevice();

    return () => {
      if (device) {
        device.destroy();
      }
    };
  }, [token, user]);

  useEffect(() => {
    if (!sessionId || !token) return;
    loadChatHistory(sessionId);
  }, [sessionId, token, loadChatHistory]);

  useEffect(() => {
    if (!sessionId || !activeCall) return;

    const wsProtocol = API_BASE.startsWith("https") ? "wss" : "ws";
    const wsHost = API_BASE.replace(/^https?:\/\//, "");
    const wsUrl = `${wsProtocol}://${wsHost}/api/routing/ws/call/${sessionId}/transcript`;
    
    console.log("Connecting to transcript WS:", wsUrl);
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      console.log("Transcript WS connected");
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === "transcript") {
                const entry = {
                  role: data.role === "agent" ? "agent" : data.role === "assistant" ? "assistant" : "user",
                  text: data.text,
                  timestamp: data.timestamp
                };
                setTranscript((prev) => [...prev, entry]);
                setChatMessages((prev) => [...prev, entry]);
        }
      } catch (e) {
        console.error("Error parsing transcript message:", e);
      }
    };

    ws.onclose = () => {
      console.log("Transcript WS disconnected");
    };

    return () => {
      ws.close();
      wsRef.current = null;
    };
  }, [sessionId, activeCall]);

  // Poll for queued calls
  useEffect(() => {
    if (status === "offline") return;

    const fetchQueuedCalls = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/routing/queues/calls`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setQueuedCalls(data);
          lastRoutingErrorRef.current = null;
        } else {
          const errorData = await res.json().catch(() => ({}));
          const message = errorData.detail || "Routing unavailable. Ensure Redis is running.";
          const now = Date.now();
          const lastError = lastRoutingErrorRef.current;
          if (!lastError || lastError.message !== message || now - lastError.ts > 10000) {
            toast.error(message);
            lastRoutingErrorRef.current = { message, ts: now };
          }
        }
      } catch (e) {
        console.error("Polling error:", e);
      }
    };

    fetchQueuedCalls(); // Initial fetch
    const interval = setInterval(fetchQueuedCalls, 3000);

    return () => clearInterval(interval);
  }, [status, token]);

  useEffect(() => {
    const previous = previousQueueCountRef.current;
    if (queuedCalls.length > previous) {
      try {
        if (!audioContextRef.current) {
          audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
        }
        const ctx = audioContextRef.current;
        const oscillator = ctx.createOscillator();
        const gain = ctx.createGain();
        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(880, ctx.currentTime);
        gain.gain.setValueAtTime(0.0001, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.6);
        oscillator.connect(gain);
        gain.connect(ctx.destination);
        oscillator.start();
        oscillator.stop(ctx.currentTime + 0.65);
      } catch (e) {
        console.error("Notification sound failed:", e);
      }
      toast.success("A customer is waiting in the queue");
    }
    previousQueueCountRef.current = queuedCalls.length;
  }, [queuedCalls.length]);

  // Call duration timer
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (activeCall) {
      interval = setInterval(() => {
        setCallDuration((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [activeCall]);

  const acceptQueuedCall = async (call: QueuedCall) => {
      try {
          const res = await fetch(`${API_BASE}/api/routing/call/${call.session_id}/accept`, {
              method: "POST",
              headers: {
                  Authorization: `Bearer ${token}`,
                  "Content-Type": "application/json"
              },
              body: JSON.stringify({
                  agent_id: String(user?.id)
              })
          });

          if (!res.ok) {
              const error = await res.json();
              throw new Error(error.detail || "Failed to accept call");
          }
          const result = await res.json().catch(() => ({}));

          const masked = Boolean(result.voice_masking) || Boolean(call.context?.voice_masking);
          setVoiceMasking(masked);
          setIvrCallSid(result.ivr_call_sid || call.context?.ivr_call_sid || call.context?.call_sid || null);
          setIvrVoiceId(result.ivr_voice_id || call.context?.ivr_voice_id || null);

          toast.success("Call accepted. Connecting...");
          setSessionId(call.session_id);
          setActiveQueueContext(call.context || null);
          loadChatHistory(call.session_id);
          setQueuedCalls((prev) => prev.filter((entry) => entry.session_id !== call.session_id));
      } catch (error: any) {
          toast.error(error.message);
      }
  };

  const handleIncomingAccept = () => {
      if (incomingConnection) {
          incomingConnection.accept();
      }
  };

  const handleHangup = () => {
      if (activeCall) {
          activeCall.disconnect();
      } else if (incomingConnection) {
          incomingConnection.reject();
      }
  };

  const toggleMute = () => {
      if (activeCall) {
          activeCall.mute(!isMuted);
          setIsMuted(!isMuted);
      }
  };

  const handleReturnToBot = async () => {
      if (!activeCall) return;
      
      const params = activeCall.parameters || {};
      const callSid = params.CallSid || params.callSid;

      if (!callSid) {
          toast.error("Could not determine Call SID");
          return;
      }

      try {
          const res = await fetch(`${API_BASE}/api/ivr/calls/${callSid}/return-to-bot`, {
              method: "POST",
              headers: { 
                  Authorization: `Bearer ${token}`,
                  "Content-Type": "application/json"
              }
          });
          
          if (res.ok) {
              toast.success("Call returned to bot");
              activeCall.disconnect();
          } else {
               const err = await res.json();
               toast.error(`Failed to return call: ${err.error || 'Unknown error'}`);
          }
      } catch (e) {
          console.error(e);
          toast.error("Error returning call");
      }
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const tabs = [
    { id: "hub", icon: LayoutDashboard, label: "Hub", color: "cyan" },
    { id: "voice", icon: Headphones, label: "Voice", color: "indigo" },
    { id: "tickets", icon: Ticket, label: "Tickets", color: "purple" },
    { id: "knowledge", icon: BookOpen, label: "Knowledge", color: "pink" }
  ] as const;

  const colorMap = {
    cyan: "from-cyan-500/20 to-cyan-600/20 border-cyan-500/30 shadow-[0_0_20px_rgba(34,211,238,0.2)]",
    indigo: "from-indigo-500/20 to-indigo-600/20 border-indigo-500/30 shadow-[0_0_20px_rgba(99,102,241,0.2)]",
    purple: "from-purple-500/20 to-purple-600/20 border-purple-500/30 shadow-[0_0_20px_rgba(168,85,247,0.2)]",
    pink: "from-pink-500/20 to-pink-600/20 border-pink-500/30 shadow-[0_0_20px_rgba(236,72,153,0.2)]"
  };

  return (
    <div className="flex flex-col h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-white overflow-hidden relative">
      {/* Background Effects */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <motion.div 
          animate={{ 
            scale: [1, 1.1, 1], 
            opacity: [0.1, 0.15, 0.1] 
          }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-gradient-to-br from-purple-600/20 to-blue-600/20 rounded-full blur-[120px]" 
        />
        <motion.div 
          animate={{ 
            scale: [1, 1.15, 1], 
            opacity: [0.08, 0.12, 0.08] 
          }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut", delay: 1 }}
          className="absolute bottom-[-10%] right-[-10%] w-[45%] h-[45%] bg-gradient-to-br from-blue-600/20 to-cyan-500/20 rounded-full blur-[120px]" 
        />
      </div>

      {/* Header */}
      <header className="relative z-10 bg-white/5 backdrop-blur-2xl border-b border-white/10 px-6 py-4 flex items-center justify-between shrink-0 shadow-lg">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.back()}
            className="text-white/70 hover:text-white hover:bg-white/10 rounded-xl transition-all duration-300"
          >
            <ArrowLeftCircle className="h-5 w-5 mr-2" />
            Back
          </Button>
          
          <div className="h-8 w-px bg-white/10" />
          
          <div className="flex items-center gap-2">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <Button
                  key={tab.id}
                  variant="ghost"
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`gap-2 px-4 py-2.5 rounded-2xl transition-all duration-400 ${
                    activeTab === tab.id
                      ? `bg-gradient-to-r ${colorMap[tab.color]} text-white border`
                      : "text-white/60 hover:text-white hover:bg-white/10"
                  }`}
                >
                  <Icon className={`h-5 w-5 ${activeTab === tab.id ? "" : "opacity-70"}`} />
                  <span className="font-medium">{tab.label}</span>
                </Button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <ToolSwitcher variant="minimal" />
          
          <button
            onClick={loadConnectorStatus}
            className="flex items-center gap-2 text-sm px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-all duration-300 text-white/80 hover:text-white"
          >
            <RefreshCw className={`h-4 w-4 ${connectorLoading ? "animate-spin" : ""}`} />
            {connectorLoading ? "Refreshing..." : "Refresh"}
          </button>
          
          <ConnectorStatusDropdown items={CUSTOMER_SERVICE_CONNECTORS.map((connector) => ({
            key: connector.key,
            label: connector.label,
            configured: configuredMap[connector.key],
          }))} />
          
          <button
            onClick={() => setShowConnectorConfig(true)}
            className="flex items-center gap-2 text-sm px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-all duration-300 text-white/80 hover:text-white"
          >
            <Settings className="h-4 w-4" />
            Configure
          </button>
        </div>
      </header>

      {/* Connector Config */}
      <AnimatePresence>
        {showConnectorConfig && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="relative z-10 bg-white/5 backdrop-blur-xl border-b border-white/10 overflow-hidden"
          >
            <div className="px-6 py-4">
              <ConnectorConfig currentTool="customer_service" onClose={() => setShowConnectorConfig(false)} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="relative z-10 flex-1 overflow-hidden">
        <AnimatePresence mode="wait">
          {activeTab === "hub" && (
            <motion.div
              key="hub"
              variants={tabVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="h-full"
            >
              <AgentConsoleHub
                queuedCalls={queuedCalls}
                ticketCount={ticketStats.total}
                openTicketCount={ticketStats.open}
                status={status}
                highlightTicketId={highlightTicketId}
                onGoVoice={() => setActiveTab("voice")}
                onGoTickets={(id) => {
                  if (id) setTicketConsoleFocusId(id);
                  setActiveTab("tickets");
                }}
                onAcceptCall={acceptQueuedCall}
              />
            </motion.div>
          )}

          {activeTab === "voice" && (
            <motion.div
              key="voice"
              variants={tabVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="h-full flex overflow-hidden"
            >
              {/* Sidebar */}
              <motion.div 
                initial={{ x: -100, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ duration: 0.5, ease: "easeOut" }}
                className="w-80 bg-gradient-to-b from-black/40 to-black/30 backdrop-blur-2xl border-r border-white/10 flex flex-col"
              >
                <div className="p-6 border-b border-white/10 bg-gradient-to-r from-indigo-500/10 to-transparent">
                  <h1 className="text-xl font-bold flex items-center gap-3 text-white">
                    <div className="p-2.5 rounded-2xl bg-gradient-to-br from-indigo-500/20 to-indigo-600/20 border border-indigo-500/30">
                      <Headphones className="h-6 w-6 text-indigo-400" />
                    </div>
                    Agent Console
                  </h1>
                  <div className="mt-4">
                    <StatusWidget />
                  </div>
                  {status !== 'offline' && (
                      <div className="mt-3 flex items-center gap-2 px-3 py-2 bg-black/30 rounded-xl">
                          <div className={`w-2.5 h-2.5 rounded-full ${isReady ? 'bg-green-500' : 'bg-red-500'} animate-pulse`} />
                          <span className="text-xs text-white/70">
                              {isReady ? 'Voice Client Ready' : voiceError || 'Voice Disconnected'}
                          </span>
                      </div>
                  )}
                </div>

                {/* Active Call Panel */}
                <AnimatePresence>
                  {(activeCall || incomingConnection) && (
                    <motion.div 
                      initial={{ scale: 0.9, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.9, opacity: 0 }}
                      transition={{ duration: 0.4, type: "spring" }}
                      className="p-4 bg-gradient-to-br from-indigo-950/30 to-purple-950/20 m-4 rounded-2xl border border-indigo-500/20 shadow-xl"
                    >
                        <div className="text-center mb-5">
                            <motion.div 
                              animate={{ scale: [1, 1.05, 1] }}
                              transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                              className="w-20 h-20 bg-gradient-to-br from-indigo-500/20 to-indigo-600/20 rounded-full flex items-center justify-center mx-auto mb-3 border border-indigo-500/30"
                            >
                              <User className="h-10 w-10 text-indigo-400" />
                            </motion.div>
                            <h3 className="font-semibold text-lg text-white mb-1">Incoming Customer</h3>
                            <p className="text-sm text-indigo-400 font-medium mb-3">
                                {incomingConnection ? "Incoming Call..." : "Connected"}
                            </p>
                            {activeCall && <p className="text-3xl font-mono text-white tracking-wider font-light">{formatDuration(callDuration)}</p>}
                        </div>

                        <div className="flex justify-center gap-4">
                            {incomingConnection && !activeCall ? (
                                <>
                                    <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.95 }}>
                                      <Button 
                                        size="lg" 
                                        className="bg-gradient-to-r from-green-500 to-green-600 hover:from-green-400 hover:to-green-500 rounded-full h-16 w-16 shadow-lg shadow-green-500/30" 
                                        onClick={handleIncomingAccept}
                                      >
                                          <Phone className="h-7 w-7" />
                                      </Button>
                                    </motion.div>
                                    <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.95 }}>
                                      <Button 
                                        size="lg" 
                                        variant="destructive" 
                                        className="rounded-full h-16 w-16 shadow-lg shadow-red-500/30" 
                                        onClick={handleHangup}
                                      >
                                          <PhoneOff className="h-7 w-7" />
                                      </Button>
                                    </motion.div>
                                </>
                            ) : (
                                <>
                                    <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.95 }}>
                                      <Button 
                                        size="lg" 
                                        variant="outline" 
                                        className={`rounded-full h-16 w-16 ${isMuted ? 'bg-gradient-to-r from-red-500/20 to-red-600/20 border-red-500/30 text-red-400' : 'bg-transparent border-white/10 text-white hover:bg-white/10'}`} 
                                        onClick={toggleMute}
                                      >
                                          {isMuted ? <MicOff className="h-7 w-7" /> : <Mic className="h-7 w-7" />}
                                      </Button>
                                    </motion.div>
                                    <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.95 }}>
                                      <Button 
                                        size="lg" 
                                        variant="outline" 
                                        className="rounded-full h-16 w-16 bg-gradient-to-r from-blue-500/20 to-blue-600/20 border-blue-500/30 text-blue-400 hover:bg-blue-500/30 hover:border-blue-400/40" 
                                        onClick={handleReturnToBot} 
                                        title="Return to Bot"
                                      >
                                          <ArrowLeftCircle className="h-7 w-7" />
                                      </Button>
                                    </motion.div>
                                    <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.95 }}>
                                      <Button 
                                        size="lg" 
                                        variant="destructive" 
                                        className="rounded-full h-16 w-16 shadow-lg shadow-red-500/30" 
                                        onClick={handleHangup}
                                      >
                                          <PhoneOff className="h-7 w-7" />
                                      </Button>
                                    </motion.div>
                                </>
                            )}
                        </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Queued Calls List */}
                <div className="flex-1 overflow-hidden flex flex-col">
                  <div className="px-6 py-4 bg-white/5 border-y border-white/10 flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-white/70 uppercase tracking-widest">Queue ({queuedCalls.length})</h3>
                    <Clock className="w-4 h-4 text-white/40" />
                  </div>
                  <ScrollArea className="flex-1">
                    <div className="p-4 space-y-3">
                      {queuedCalls.length === 0 ? (
                          <div className="text-center py-12 text-white/40">
                              <Clock className="h-12 w-12 mx-auto mb-3 opacity-20" />
                              <p className="text-lg">No calls in queue</p>
                              <p className="text-sm text-white/30 mt-1">You&apos;re all caught up!</p>
                          </div>
                      ) : (
                        queuedCalls.map((call, idx) => (
                            <motion.div
                              key={call.session_id}
                              initial={{ opacity: 0, x: -20 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ duration: 0.3, delay: idx * 0.05 }}
                              whileHover="hover"
                              variants={cardVariants}
                              className="cursor-pointer bg-white/5 hover:bg-white/10 border border-white/10 hover:border-indigo-500/30 rounded-2xl p-4 transition-all duration-300"
                            >
                                <CardContent className="p-0 space-y-3">
                                    <div className="flex justify-between items-start">
                                        <Badge variant={call.priority > 5 ? "destructive" : "default"} className="bg-gradient-to-r from-indigo-500/20 to-purple-500/20 text-indigo-300 border border-indigo-500/30">
                                            Priority {call.priority}
                                        </Badge>
                                        <span className="text-xs text-white/60 font-mono">
                                            {Math.floor((Date.now() / 1000 - call.timestamp))}s wait
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <VerticalBadge
                                        vertical={
                                          (call.context?.vertical as string) ||
                                          (call.context?.gov_vertical as string) ||
                                          call.queue_name
                                        }
                                      />
                                      <span className="text-xs text-white/50 font-mono truncate">
                                        {call.session_id.substring(0, 10)}…
                                      </span>
                                    </div>
                                    <p className="text-xs text-white/60">{call.queue_name} queue</p>
                                    <Button 
                                      className="w-full mt-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 rounded-xl" 
                                      onClick={() => acceptQueuedCall(call)}
                                    >
                                        Accept Call
                                    </Button>
                                </CardContent>
                            </motion.div>
                        ))
                      )}
                    </div>
                  </ScrollArea>
                </div>
              </motion.div>

              {/* Main Content Area */}
              <div className="flex-1 flex flex-col bg-transparent">
                <motion.header 
                  initial={{ y: -20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.5, delay: 0.2 }}
                  className="h-20 border-b border-white/10 flex items-center justify-between px-8 bg-white/5 backdrop-blur-xl"
                >
                    <h2 className="text-xl font-semibold text-white flex items-center gap-3">
                        {status === 'offline' ? (
                            "Agent Offline"
                        ) : activeCall ? (
                          <div className="flex items-center gap-2">
                            <span className="relative flex h-3.5 w-3.5">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                              <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-red-500"></span>
                            </span>
                            Active Session
                          </div>
                        ) : isReady ? "Ready for Calls" : voiceError ? `Voice Unavailable` : "Connecting to Voice..."}
                    </h2>
                    <div className="flex items-center gap-4">
                        {onSwitchToCustomerView && (
                          <Button 
                            variant="outline" 
                            size="sm" 
                            onClick={onSwitchToCustomerView}
                            className="border-blue-500/30 text-blue-400 hover:bg-blue-500/10 hover:text-blue-300 rounded-xl"
                          >
                            Switch to Customer View
                          </Button>
                        )}
                        {status !== 'offline' && (
                            <Badge variant="outline" className={`flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 ${isReady ? 'border-green-500/30 text-green-400' : 'border-red-500/30 text-red-400'}`}>
                                <div className={`w-2 h-2 rounded-full ${isReady ? 'bg-green-500' : 'bg-red-500'}`} />
                                Voice Client {isReady ? 'Ready' : 'Not Ready'}
                            </Badge>
                        )}
                    </div>
                </motion.header>

                <main className="flex-1 p-6 overflow-auto">
                    {activeCall ? (
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full">
                            <motion.div
                              initial={{ opacity: 0, x: -20 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ duration: 0.5, delay: 0.3 }}
                            >
                              <Card className="h-full flex flex-col bg-white/5 backdrop-blur-2xl border-white/10 shadow-2xl border rounded-3xl overflow-hidden">
                                  <CardHeader className="bg-white/5 border-b border-white/10 p-6">
                                      <CardTitle className="text-white text-lg">Session Context</CardTitle>
                                  </CardHeader>
                                  <CardContent className="flex-1 overflow-auto p-6">
                                      <SessionContextPanel
                                        sessionId={sessionId}
                                        queueContext={activeQueueContext}
                                        ticketInfo={linkedTicketInfo}
                                        onOpenTicket={(id) => {
                                          setTicketConsoleFocusId(id);
                                          setActiveTab("tickets");
                                        }}
                                      />
                                  </CardContent>
                              </Card>
                            </motion.div>

                            <motion.div
                              initial={{ opacity: 0, y: 20 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ duration: 0.5, delay: 0.4 }}
                            >
                              <Card className="h-full flex flex-col bg-white/5 border-white/10 rounded-3xl overflow-hidden">
                                  <CardHeader className="p-6 border-b border-white/10">
                                      <CardTitle className="text-white text-lg">Live Transcript</CardTitle>
                                  </CardHeader>
                                  <CardContent className="flex-1 overflow-auto bg-black/20 p-6">
                                      {transcript.length === 0 ? (
                                          <div className="text-center text-white/40 py-12">
                                              <p className="text-lg">Real-time transcription will appear here...</p>
                                          </div>
                                      ) : (
                                          <div className="space-y-4">
                                              {transcript.map((msg, idx) => {
                                                  const isAgent = msg.role === "agent";
                                                  const isAssistant = msg.role === "assistant";
                                                  return (
                                                  <motion.div 
                                                    key={idx}
                                                    initial={{ opacity: 0, y: 10 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    transition={{ duration: 0.3 }}
                                                    className={`flex ${isAgent ? 'justify-end' : 'justify-start'}`}
                                                  >
                                                      <div className={`max-w-[85%] p-4 rounded-2xl ${
                                                          isAgent
                                                          ? 'bg-gradient-to-br from-indigo-900/50 to-indigo-800/40 text-indigo-100 border border-indigo-500/30 rounded-tr-none'
                                                          : isAssistant
                                                          ? 'bg-gradient-to-br from-purple-900/40 to-purple-800/30 text-purple-100 border border-purple-500/30 rounded-tl-none'
                                                          : 'bg-white/10 border border-white/10 text-white rounded-tl-none'
                                                      }`}>
                                                          <p className="text-sm leading-relaxed">{msg.text}</p>
                                                          <span className="text-[10px] opacity-50 block mt-2 text-right">
                                                              {new Date(msg.timestamp * 1000).toLocaleTimeString()}
                                                          </span>
                                                      </div>
                                                  </motion.div>
                                                  );
                                              })}
                                              <div ref={transcriptEndRef} />
                                          </div>
                                      )}
                                  </CardContent>
                              </Card>
                            </motion.div>

                            <motion.div
                              initial={{ opacity: 0, x: 20 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ duration: 0.5, delay: 0.5 }}
                            >
                              <Card className="h-full flex flex-col bg-white/5 border-white/10 rounded-3xl overflow-hidden">
                                  <CardHeader className="p-6 border-b border-white/10">
                                      <CardTitle className="text-white text-lg">Agent Chat</CardTitle>
                                  </CardHeader>
                                  <CardContent className="flex-1 overflow-auto bg-black/20 p-6">
                                      {chatMessages.length === 0 ? (
                                          <div className="text-center text-white/40 py-12">
                                              <p className="text-lg">Conversation history will appear here...</p>
                                          </div>
                                      ) : (
                                          <div className="space-y-4">
                                              {chatMessages.map((msg, idx) => {
                                                  const isAgent = msg.role === "agent";
                                                  const isAssistant = msg.role === "assistant";
                                                  return (
                                                  <motion.div 
                                                    key={idx}
                                                    initial={{ opacity: 0, y: 10 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    transition={{ duration: 0.3 }}
                                                    className={`flex ${isAgent ? 'justify-end' : 'justify-start'}`}
                                                  >
                                                      <div className={`max-w-[85%] p-4 rounded-2xl ${
                                                          isAgent
                                                          ? 'bg-gradient-to-br from-indigo-900/50 to-indigo-800/40 text-indigo-100 border border-indigo-500/30 rounded-tr-none'
                                                          : isAssistant
                                                          ? 'bg-gradient-to-br from-purple-900/40 to-purple-800/30 text-purple-100 border border-purple-500/30 rounded-tl-none'
                                                          : 'bg-white/10 border border-white/10 text-white rounded-tl-none'
                                                      }`}>
                                                          <p className="text-sm leading-relaxed">{msg.text}</p>
                                                          <span className="text-[10px] opacity-50 block mt-2 text-right">
                                                              {new Date(msg.timestamp * 1000).toLocaleTimeString()}
                                                          </span>
                                                      </div>
                                                  </motion.div>
                                                  );
                                              })}
                                              <div ref={chatEndRef} />
                                          </div>
                                      )}
                                  </CardContent>
                                  <div className="p-4 border-t border-white/10 bg-white/5">
                                      <div className="flex items-center gap-3">
                                          <input
                                              value={chatInput}
                                              onChange={(e) => setChatInput(e.target.value)}
                                              onKeyDown={(e) => {
                                                if (e.key === "Enter") {
                                                  e.preventDefault();
                                                  handleSendChat();
                                                }
                                              }}
                                              className="flex-1 bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-indigo-500/50 transition-all duration-300"
                                              placeholder="Send a message to the customer..."
                                          />
                                          <Button 
                                            onClick={handleSendChat} 
                                            className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 rounded-xl px-6"
                                          >
                                            Send
                                          </Button>
                                      </div>
                                  </div>
                              </Card>
                            </motion.div>
                        </div>
                    ) : (
                        <div className="h-full flex flex-col items-center justify-center text-white/40">
                            <motion.div
                              initial={{ opacity: 0, scale: 0.9 }}
                              animate={{ opacity: 1, scale: 1 }}
                              transition={{ duration: 0.6 }}
                              className="grid grid-cols-1 lg:grid-cols-2 gap-8 h-full w-full max-w-5xl p-8"
                            >
                                <motion.div whileHover="hover" variants={cardVariants}>
                                  <Card className="h-full flex flex-col bg-white/5 border-white/10 rounded-3xl overflow-hidden shadow-xl">
                                      <CardHeader className="p-6 border-b border-white/10 bg-white/5">
                                          <CardTitle className="text-white text-lg">Voice Console</CardTitle>
                                      </CardHeader>
                                      <CardContent className="flex-1 flex flex-col items-center justify-center p-8">
                                          <motion.div variants={floatVariants} initial="initial" animate="animate">
                                            <div className="w-32 h-32 bg-gradient-to-br from-indigo-500/20 to-purple-500/20 rounded-full flex items-center justify-center mb-6 border border-indigo-500/30 shadow-lg">
                                              <Headphones className="h-14 w-14 text-white/40" />
                                            </div>
                                          </motion.div>
                                          <h3 className="text-2xl font-medium text-white/70 mb-3">Waiting for calls</h3>
                                          <p className="max-w-md text-center text-white/50 leading-relaxed">
                                              Set your status to "Online" to receive calls from the queue. 
                                              Incoming calls will appear in the sidebar.
                                          </p>
                                      </CardContent>
                                  </Card>
                                </motion.div>

                                <motion.div whileHover="hover" variants={cardVariants}>
                                  <Card className="h-full flex flex-col bg-white/5 border-white/10 rounded-3xl overflow-hidden shadow-xl">
                                      <CardHeader className="p-6 border-b border-white/10 bg-white/5">
                                          <CardTitle className="text-white text-lg">Agent Chat</CardTitle>
                                      </CardHeader>
                                      <CardContent className="flex-1 overflow-auto bg-black/20 p-6">
                                          {chatMessages.length === 0 ? (
                                              <div className="text-center text-white/40 py-12">
                                                  <p className="text-lg">Conversation history will appear here...</p>
                                              </div>
                                          ) : (
                                              <div className="space-y-4">
                                                  {chatMessages.map((msg, idx) => (
                                                      <div key={idx} className={`flex ${msg.role === 'agent' ? 'justify-end' : 'justify-start'}`}>
                                                          <div className={`max-w-[85%] p-4 rounded-2xl ${
                                                              msg.role === 'agent' 
                                                              ? 'bg-gradient-to-br from-indigo-900/50 to-indigo-800/40 text-indigo-100 border border-indigo-500/30 rounded-tr-none' 
                                                              : 'bg-white/10 border border-white/10 text-white rounded-tl-none'
                                                          }`}>
                                                              <p className="text-sm leading-relaxed">{msg.text}</p>
                                                              <span className="text-[10px] opacity-50 block mt-2 text-right">
                                                                  {new Date(msg.timestamp * 1000).toLocaleTimeString()}
                                                              </span>
                                                          </div>
                                                      </div>
                                                  ))}
                                                  <div ref={chatEndRef} />
                                              </div>
                                          )}
                                      </CardContent>
                                      <div className="p-6 border-t border-white/10 bg-white/5">
                                          <div className="flex items-center gap-3 mb-4">
                                              <input
                                                  value={sessionInput}
                                                  onChange={(e) => setSessionInput(e.target.value)}
                                                  onKeyDown={(e) => {
                                                    if (e.key === "Enter") {
                                                      e.preventDefault();
                                                      handleLoadSession();
                                                    }
                                                  }}
                                                  className="flex-1 bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-indigo-500/50 transition-all duration-300"
                                                  placeholder="Paste session id to load history..."
                                              />
                                              <Button 
                                                onClick={handleLoadSession} 
                                                className="bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl"
                                              >
                                                  Load
                                              </Button>
                                          </div>
                                          <div className="flex items-center gap-3">
                                              <input
                                                  value={chatInput}
                                                  onChange={(e) => setChatInput(e.target.value)}
                                                  onKeyDown={(e) => {
                                                    if (e.key === "Enter") {
                                                      e.preventDefault();
                                                      handleSendChat();
                                                    }
                                                  }}
                                                  className="flex-1 bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-indigo-500/50 transition-all duration-300"
                                                  placeholder="Send a message to the customer..."
                                              />
                                              <Button 
                                                onClick={handleSendChat} 
                                                className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 rounded-xl px-6"
                                                disabled={!sessionId}
                                              >
                                                  Send
                                              </Button>
                                          </div>
                                      </div>
                                  </Card>
                                </motion.div>
                            </motion.div>
                        </div>
                    )}
                </main>
              </div>
            </motion.div>
          )}

          {activeTab === "tickets" && (
            <motion.div
              key="tickets"
              variants={tabVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="h-full p-4"
            >
              <TicketConsole
                initialTicketId={ticketConsoleFocusId}
                onSessionLink={(sid) => {
                  setSessionId(sid);
                  setSessionInput(sid);
                  setActiveTab("voice");
                  loadChatHistory(sid);
                }}
              />
            </motion.div>
          )}

          {activeTab === "knowledge" && (
            <motion.div
              key="knowledge"
              variants={tabVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="h-full p-4"
            >
              <EnhancedKnowledgeAI embedded={true} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
