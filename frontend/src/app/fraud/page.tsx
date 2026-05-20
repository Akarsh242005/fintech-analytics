"use client";

import { motion, AnimatePresence } from "framer-motion";
import { 
  AlertTriangle, ShieldCheck, ShieldAlert, CheckCircle2, 
  RefreshCw, Power, Server, Shield
} from "lucide-react";
import { useEffect, useState, useCallback } from "react";

type Alert = {
  id: number;
  transaction_id: string;
  reason: string;
  severity: string;
  created_at: string;
  resolved: boolean;
  amount: number;
  merchant_name: string;
};

type Rule = {
  id: string;
  name: string;
  description: string;
  severity: string;
  enabled: boolean;
};

export default function FraudPage() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [rules, setRules] = useState<Rule[]>([]);
  const [loadingAlerts, setLoadingAlerts] = useState(true);
  const [loadingRules, setLoadingRules] = useState(true);
  const [resolvedCount, setResolvedCount] = useState(0);

  const fetchAlerts = useCallback(async () => {
    setLoadingAlerts(true);
    try {
      // Fetch both active and resolved alerts to calculate rates
      const [activeRes, resolvedRes] = await Promise.all([
        fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/v1/fraud/alerts?resolved=false&limit=50`),
        fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/v1/fraud/alerts?resolved=true&limit=50`)
      ]);
      
      const activeData = await activeRes.json();
      const resolvedData = await resolvedRes.json();
      
      setAlerts(activeData.data || []);
      setResolvedCount(resolvedData.total || 0);
    } catch (err) {
      console.error("Failed to fetch fraud alerts:", err);
    } finally {
      setLoadingAlerts(false);
    }
  }, []);

  const fetchRules = useCallback(async () => {
    setLoadingRules(true);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/v1/fraud/rules`);
      const data = await res.json();
      setRules(data.data || []);
    } catch (err) {
      console.error("Failed to fetch heuristic rules:", err);
    } finally {
      setLoadingRules(false);
    }
  }, []);

  useEffect(() => {
    fetchAlerts();
    fetchRules();
  }, [fetchAlerts, fetchRules]);

  const handleResolveAlert = async (alertId: number) => {
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/v1/fraud/alerts/${alertId}/resolve`, {
        method: "POST"
      });
      if (res.ok) {
        // Optimistically filter out the resolved alert with animation
        setAlerts(prev => prev.filter(a => a.id !== alertId));
        setResolvedCount(prev => prev + 1);
      }
    } catch (err) {
      console.error("Failed to resolve alert:", err);
    }
  };

  const handleToggleRule = async (ruleId: string) => {
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/v1/fraud/rules/${ruleId}/toggle`, {
        method: "POST"
      });
      if (res.ok) {
        const data = await res.json();
        setRules(prev => prev.map(r => r.id === ruleId ? { ...r, enabled: data.enabled } : r));
      }
    } catch (err) {
      console.error("Failed to toggle rule:", err);
    }
  };

  // Metrics
  const activeAlertsCount = alerts.length;
  const highSeverityCount = alerts.filter(a => a.severity === "HIGH").length;
  const totalAlertsCount = activeAlertsCount + resolvedCount;
  const resolutionRate = totalAlertsCount > 0 ? (resolvedCount / totalAlertsCount) * 100 : 100;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <ShieldAlert className="w-8 h-8 text-destructive animate-pulse" />
            Fraud Monitoring Dashboard
          </h2>
          <p className="text-muted-foreground mt-1">Real-time payment network anomaly detection and heuristic threat analysis.</p>
        </div>

        <button 
          onClick={() => { fetchAlerts(); fetchRules(); }} 
          disabled={loadingAlerts || loadingRules}
          className="glass hover:bg-white/10 px-4 py-2 rounded-lg flex items-center gap-2 text-sm text-foreground transition-all duration-300 active:scale-95 disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${(loadingAlerts || loadingRules) ? 'animate-spin' : ''}`} />
          Refresh Threat Feed
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {[
          { title: "Active Incidents", value: activeAlertsCount, subtitle: "Awaiting investigation", color: "text-red-500", icon: AlertTriangle },
          { title: "Critical Threats", value: highSeverityCount, subtitle: "Severity level: HIGH", color: "text-orange-500", icon: ShieldAlert },
          { title: "Resolution Rate", value: `${resolutionRate.toFixed(1)}%`, subtitle: `${resolvedCount} resolved incidents`, color: "text-green-500", icon: CheckCircle2 },
          { title: "Monitoring Rules", value: rules.filter(r => r.enabled).length, subtitle: `Out of ${rules.length} rules active`, color: "text-blue-500", icon: Shield }
        ].map((kpi, idx) => (
          <motion.div
            key={kpi.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.05 }}
            className="glass p-6 rounded-xl relative overflow-hidden group"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
            <div className="flex justify-between items-start mb-4 relative z-10">
              <p className="text-sm font-medium text-muted-foreground">{kpi.title}</p>
              <kpi.icon className={`h-5 w-5 ${kpi.color}`} />
            </div>
            <div className="relative z-10">
              <h3 className="text-3xl font-bold text-foreground">{kpi.value}</h3>
              <p className="text-xs text-muted-foreground mt-2">{kpi.subtitle}</p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Grid Layout: Active Feed & Rules */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Active Alerts Feed */}
        <div className="glass rounded-xl p-6 lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between border-b border-border/50 pb-4">
            <div>
              <h3 className="text-lg font-bold flex items-center gap-2 text-foreground">
                <Server className="w-5 h-5 text-red-500" />
                Live Anomaly Feed
              </h3>
              <p className="text-xs text-muted-foreground">Showing raw merchant card network risk triggers.</p>
            </div>
            <span className="text-xs bg-red-500/10 text-red-400 px-2.5 py-1 rounded-full border border-red-500/20 font-semibold animate-pulse">
              Real-time Ingestion
            </span>
          </div>

          <div className="overflow-y-auto max-h-[500px] pr-2 space-y-4 relative min-h-[300px]">
            {loadingAlerts && alerts.length === 0 ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
                <RefreshCw className="w-8 h-8 text-primary animate-spin" />
                <p className="text-sm text-muted-foreground">Parsing transaction ledger...</p>
              </div>
            ) : null}

            <AnimatePresence initial={false}>
              {alerts.map((alert) => (
                <motion.div
                  key={alert.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 50, height: 0, margin: 0, padding: 0 }}
                  transition={{ type: "spring", stiffness: 300, damping: 30 }}
                  className="p-4 bg-white/5 border border-border rounded-lg flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 hover:bg-white/10 transition-colors"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                        alert.severity === 'HIGH' ? 'bg-red-500/10 text-red-400 border-red-500/20' : 
                        alert.severity === 'MEDIUM' ? 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20' :
                        'bg-blue-500/10 text-blue-400 border-blue-500/20'
                      }`}>
                        {alert.severity} SEVERITY
                      </span>
                      <span className="text-xs text-muted-foreground font-mono">{alert.transaction_id.substring(0, 8)}...</span>
                    </div>
                    <h4 className="font-semibold text-foreground">{alert.merchant_name}</h4>
                    <p className="text-xs text-muted-foreground">{alert.reason}</p>
                    <p className="text-[10px] text-muted-foreground/60">{alert.created_at}</p>
                  </div>

                  <div className="flex sm:flex-col items-end gap-3 sm:gap-1.5 w-full sm:w-auto shrink-0 border-t sm:border-t-0 border-white/5 pt-3 sm:pt-0">
                    <p className="font-bold text-lg text-foreground mr-auto sm:mr-0">${alert.amount.toFixed(2)}</p>
                    <button 
                      onClick={() => handleResolveAlert(alert.id)}
                      className="px-3 py-1 bg-green-500/15 hover:bg-green-500 text-green-400 hover:text-white rounded text-xs font-semibold border border-green-500/30 transition-all active:scale-95 cursor-pointer"
                    >
                      Mark Resolved
                    </button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>

            {!loadingAlerts && alerts.length === 0 && (
              <div className="flex flex-col items-center justify-center py-20 text-center text-muted-foreground gap-3">
                <ShieldCheck className="w-12 h-12 text-green-400" />
                <div>
                  <h4 className="font-semibold text-foreground text-sm">All Clear</h4>
                  <p className="text-xs mt-1 max-w-xs mx-auto">No outstanding fraud threats have been detected in the current cohort window.</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Heuristic Rules Panel */}
        <div className="glass rounded-xl p-6 space-y-6">
          <div className="border-b border-border/50 pb-4">
            <h3 className="text-lg font-bold flex items-center gap-2 text-foreground">
              <Shield className="w-5 h-5 text-primary" />
              Heuristic Rule Deck
            </h3>
            <p className="text-xs text-muted-foreground">Configure the active rule engine parameters.</p>
          </div>

          <div className="space-y-4">
            {loadingRules ? (
              <div className="flex flex-col items-center justify-center py-10 gap-2">
                <RefreshCw className="w-6 h-6 text-primary animate-spin" />
                <p className="text-xs text-muted-foreground font-mono">Syncing parameters...</p>
              </div>
            ) : (
              rules.map((rule) => (
                <div 
                  key={rule.id} 
                  className={`p-4 rounded-lg border transition-all duration-300 ${
                    rule.enabled 
                      ? "bg-primary/5 border-primary/20" 
                      : "bg-white/[0.02] border-border opacity-70"
                  }`}
                >
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <h4 className="font-semibold text-sm text-foreground">{rule.name}</h4>
                      <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{rule.description}</p>
                    </div>
                    <button
                      onClick={() => handleToggleRule(rule.id)}
                      className={`p-1.5 rounded-lg border transition-all cursor-pointer ${
                        rule.enabled 
                          ? "bg-primary/20 text-primary border-primary/30" 
                          : "bg-white/5 text-muted-foreground border-border hover:bg-white/10"
                      }`}
                      title={rule.enabled ? "Disable Rule" : "Enable Rule"}
                    >
                      <Power className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex items-center gap-2 mt-3">
                    <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                      rule.severity === 'HIGH' ? 'bg-red-500/10 text-red-400' :
                      rule.severity === 'MEDIUM' ? 'bg-yellow-500/10 text-yellow-400' :
                      'bg-blue-500/10 text-blue-400'
                    }`}>
                      {rule.severity} RISK
                    </span>
                    <span className="text-[9px] font-medium text-muted-foreground/60">• Engine Block: active</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
