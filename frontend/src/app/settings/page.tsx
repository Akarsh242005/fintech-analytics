"use client";

import { motion } from "framer-motion";
import { 
  Settings, Database, Play, RefreshCw, CheckCircle, 
  Terminal, ShieldAlert, Cpu, Network
} from "lucide-react";
import { useEffect, useState, useCallback } from "react";

type ETLLog = {
  id: number;
  job_name: string;
  status: string;
  rows_processed: number;
  error_message: string | null;
  started_at: string;
  completed_at: string;
};

export default function SettingsPage() {
  const [logs, setLogs] = useState<ETLLog[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(true);
  const [runningETL, setRunningETL] = useState(false);
  const [etlMessage, setEtlMessage] = useState<string | null>(null);

  const fetchLogs = useCallback(async () => {
    setLoadingLogs(true);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/v1/etl/logs`);
      const data = await res.json();
      setLogs(data.data || []);
    } catch (err) {
      console.error("Failed to fetch ETL logs:", err);
    } finally {
      setLoadingLogs(false);
    }
  }, []);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const handleTriggerETL = async () => {
    setRunningETL(true);
    setEtlMessage("Starting data generator (10,000 txns)...");
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/v1/etl/run`, {
        method: "POST"
      });
      const data = await res.json();
      if (data.status === "success") {
        setEtlMessage(`ETL run success! Processed ${data.rows_processed} records.`);
        fetchLogs();
      } else {
        setEtlMessage(`ETL failed: ${data.error || "Unknown error"}`);
      }
    } catch (err) {
      console.error("ETL request failed:", err);
      setEtlMessage("Failed to connect to the backend server.");
    } finally {
      setTimeout(() => {
        setRunningETL(false);
        setEtlMessage(null);
      }, 5000); // Keep message for 5s
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <Settings className="w-8 h-8 text-muted-foreground" />
          Platform Settings & ETL Hub
        </h2>
        <p className="text-muted-foreground mt-1">Configure service preferences, audit ETL ingestion jobs, and verify infrastructure connections.</p>
      </div>

      {/* Network Infrastructure Panel */}
      <div className="grid gap-6 md:grid-cols-3">
        {[
          { 
            title: "PostgreSQL Database", 
            address: "localhost:5435", 
            db: "fintech_db", 
            status: "Connected", 
            color: "border-green-500/20 text-green-400 bg-green-500/10",
            icon: Database 
          },
          { 
            title: "Redis Key-Value Cache", 
            address: "localhost:6379", 
            db: "db 0 (Active)", 
            status: "Running", 
            color: "border-green-500/20 text-green-400 bg-green-500/10",
            icon: Cpu 
          },
          { 
            title: "Power BI BI-Gateway", 
            address: "localhost:5435", 
            db: "vw_powerbi_* Views", 
            status: "Ready", 
            color: "border-blue-500/20 text-blue-400 bg-blue-500/10",
            icon: Network 
          }
        ].map((infra, idx) => (
          <motion.div
            key={infra.title}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: idx * 0.05 }}
            className="glass p-5 rounded-xl border border-border"
          >
            <div className="flex justify-between items-start mb-3">
              <h4 className="font-semibold text-foreground text-sm">{infra.title}</h4>
              <infra.icon className="w-5 h-5 text-muted-foreground" />
            </div>
            <div className="space-y-1 font-mono text-xs text-muted-foreground">
              <p>Address: <span className="text-foreground">{infra.address}</span></p>
              <p>Target: <span className="text-foreground">{infra.db}</span></p>
            </div>
            <div className="mt-4 flex items-center justify-between">
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${infra.color}`}>
                {infra.status}
              </span>
              <span className="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse" />
            </div>
          </motion.div>
        ))}
      </div>

      {/* Grid: Manual Trigger & ETL Audits */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Manual ETL Trigger */}
        <div className="glass p-6 rounded-xl space-y-6 flex flex-col justify-between">
          <div className="space-y-3">
            <h3 className="text-lg font-bold flex items-center gap-2">
              <Play className="w-5 h-5 text-primary" />
              Manual Job Control
            </h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Triggers the pipeline synthetically. This will generate a fresh dataset of 10,000 mock transaction ledgers, reset the transactional DB tables, map fraud anomaly scores, and refresh PostgreSQL views.
            </p>
          </div>

          <div className="space-y-4">
            {etlMessage && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`p-3 rounded-lg border text-xs font-mono flex items-center gap-2 ${
                  etlMessage.includes("success") 
                    ? "bg-green-500/10 border-green-500/20 text-green-400"
                    : etlMessage.includes("failed")
                    ? "bg-red-500/10 border-red-500/20 text-red-400"
                    : "bg-primary/10 border-primary/20 text-primary"
                }`}
              >
                <Terminal className="w-4 h-4 shrink-0" />
                <span className="truncate">{etlMessage}</span>
              </motion.div>
            )}

            <button
              onClick={handleTriggerETL}
              disabled={runningETL}
              className="w-full flex items-center justify-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground py-3 rounded-lg font-semibold text-sm transition-all shadow-lg shadow-primary/20 disabled:opacity-50 active:scale-98 cursor-pointer"
            >
              {runningETL ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Play className="w-4 h-4" />
              )}
              Trigger ETL Job Pipeline
            </button>
          </div>
        </div>

        {/* ETL Job Log History */}
        <div className="glass p-6 rounded-xl lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between border-b border-border/50 pb-4">
            <div>
              <h3 className="text-lg font-bold flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-green-400" />
                ETL System Log Ledger
              </h3>
              <p className="text-xs text-muted-foreground">Historical records of automated and manual transactional updates.</p>
            </div>
            <button 
              onClick={fetchLogs}
              disabled={loadingLogs}
              className="p-1.5 rounded border border-border hover:bg-white/5 transition-all text-muted-foreground hover:text-foreground cursor-pointer"
              title="Refresh logs"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingLogs ? 'animate-spin' : ''}`} />
            </button>
          </div>

          <div className="overflow-x-auto min-h-[220px]">
            <table className="w-full text-left text-xs">
              <thead className="text-[10px] text-muted-foreground uppercase bg-white/5 border-b border-border/50">
                <tr>
                  <th className="px-4 py-3 font-semibold">Job ID</th>
                  <th className="px-4 py-3 font-semibold">Started At</th>
                  <th className="px-4 py-3 font-semibold text-right">Rows</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Execution Info</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/30">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="px-4 py-3 font-mono text-foreground font-semibold"># {log.id}</td>
                    <td className="px-4 py-3 text-muted-foreground">{log.started_at}</td>
                    <td className="px-4 py-3 text-right text-foreground font-bold">{log.rows_processed.toLocaleString()}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                        log.status === "SUCCESS" 
                          ? "bg-green-500/10 text-green-400 border border-green-500/20" 
                          : "bg-red-500/10 text-red-400 border border-red-500/20"
                      }`}>
                        {log.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 max-w-[200px] truncate text-muted-foreground" title={log.error_message || "Completed successfully"}>
                      {log.error_message ? (
                        <span className="text-red-400 flex items-center gap-1">
                          <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                          {log.error_message}
                        </span>
                      ) : (
                        "No errors logged"
                      )}
                    </td>
                  </tr>
                ))}
                {!loadingLogs && logs.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                      No ingestion runs have been recorded.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
