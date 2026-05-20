"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { 
  BarChart3, RefreshCw, Database, DollarSign, AlertTriangle, 
  Users, Activity, Calendar, ShieldCheck, HelpCircle
} from "lucide-react";
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, 
  ResponsiveContainer, BarChart, Bar, Legend
} from "recharts";

type DailyTrend = {
  transaction_date: string;
  total_transactions: number;
  total_volume: number;
  fraud_count: number;
  fraud_volume: number;
};

type MerchantPerformance = {
  merchant_id: string;
  merchant_name: string;
  category: string;
  total_transactions: number;
  total_revenue: number;
  avg_transaction_value: number;
  fraud_rate: number;
};

type CustomerClv = {
  customer_id: string;
  segment: string;
  total_purchases: number;
  lifetime_value: number;
  average_order_value: number;
};

type HourlyHeatmap = {
  day_of_week: number;
  hour_of_day: number;
  transaction_count: number;
  fraud_count: number;
};

export default function AnalyticsPage() {
  const [activeTab, setActiveTab] = useState<"trends" | "merchants" | "clv" | "heatmap">("trends");
  const [loading, setLoading] = useState(true);
  
  const [trends, setTrends] = useState<DailyTrend[]>([]);
  const [merchants, setMerchants] = useState<MerchantPerformance[]>([]);
  const [clv, setClv] = useState<CustomerClv[]>([]);
  const [heatmap, setHeatmap] = useState<HourlyHeatmap[]>([]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [trendsRes, merchantsRes, clvRes, heatmapRes] = await Promise.all([
        fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/v1/analytics/daily-trends`).then(res => res.json()),
        fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/v1/analytics/merchant-performance`).then(res => res.json()),
        fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/v1/analytics/customer-clv`).then(res => res.json()),
        fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/v1/analytics/hourly-heatmap`).then(res => res.json())
      ]);

      setTrends(trendsRes.data || []);
      setMerchants(merchantsRes.data || []);
      setClv(clvRes.data || []);
      setHeatmap(heatmapRes.data || []);
    } catch (error) {
      console.error("Error fetching analytics data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const daysOfWeek = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  // Helper for generating custom heatmap grid density colors
  const getDensityColor = (count: number) => {
    if (count === 0) return "bg-white/[0.02] border-white/5";
    if (count < 5) return "bg-red-500/10 border-red-500/20 text-red-400";
    if (count < 15) return "bg-red-500/30 border-red-500/40 text-red-300";
    if (count < 30) return "bg-red-500/60 border-red-500/70 text-white font-semibold";
    return "bg-red-600 border-red-500 text-white font-bold animate-pulse";
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <BarChart3 className="w-8 h-8 text-primary" />
            Interactive BI Analytics
          </h2>
          <p className="text-muted-foreground mt-1">Live data visualizations derived directly from PostgreSQL views.</p>
        </div>

        <button 
          onClick={fetchData} 
          disabled={loading}
          className="glass hover:bg-white/10 px-4 py-2 rounded-lg flex items-center gap-2 text-sm text-foreground transition-all duration-300 active:scale-95 disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh Live Data
        </button>
      </div>

      {/* Info Banner */}
      <motion.div 
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass border-primary/20 bg-gradient-to-r from-primary/5 to-transparent p-5 rounded-xl flex flex-col md:flex-row gap-4 justify-between items-start md:items-center"
      >
        <div className="flex items-center gap-3">
          <div className="p-3 bg-primary/10 rounded-lg text-primary">
            <Database className="w-6 h-6" />
          </div>
          <div>
            <h4 className="font-semibold text-foreground">Power BI Direct Connection Active</h4>
            <p className="text-xs text-muted-foreground mt-0.5">
              These views are optimized for DAX. Connect Power BI Desktop to <code className="bg-white/10 px-1.5 py-0.5 rounded text-primary">localhost:5435</code>, Database <code className="bg-white/10 px-1.5 py-0.5 rounded text-primary">fintech_db</code>.
            </p>
          </div>
        </div>
        <div className="text-xs font-semibold text-primary glass px-3 py-1.5 rounded-lg border-primary/30 flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5" />
          SSL Encryption Bypassed
        </div>
      </motion.div>

      {/* Tab Selectors */}
      <div className="flex gap-2 border-b border-white/10 pb-1">
        {[
          { id: "trends", label: "Daily Trends" },
          { id: "merchants", label: "Merchant Risk" },
          { id: "clv", label: "Customer Lifetime Value" },
          { id: "heatmap", label: "Fraud Heatmap" }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-5 py-3 text-sm font-semibold transition-all duration-300 relative ${
              activeTab === tab.id 
                ? "text-primary border-b-2 border-primary" 
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Contents */}
      {loading ? (
        <div className="glass min-h-[450px] rounded-xl flex flex-col items-center justify-center gap-4">
          <RefreshCw className="w-8 h-8 text-primary animate-spin" />
          <p className="text-muted-foreground text-sm">Aggregating PostgreSQL View Records...</p>
        </div>
      ) : (
        <motion.div 
          key={activeTab}
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3 }}
          className="glass p-6 rounded-xl min-h-[450px]"
        >
          {activeTab === "trends" && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="text-lg font-bold">Transaction Volume vs Fraud Trends (30 Days)</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">Aggregated hourly from transactional raw ledger records.</p>
                </div>
              </div>
              
              <div className="h-[350px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trends} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorVolume" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.25}/>
                        <stop offset="95%" stopColor="#3B82F6" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorFraud" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#EF4444" stopOpacity={0.25}/>
                        <stop offset="95%" stopColor="#EF4444" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="transaction_date" stroke="#64748B" fontSize={11} />
                    <YAxis stroke="#64748B" fontSize={11} tickFormatter={(val) => `$${(val/1000).toFixed(0)}k`} />
                    <Tooltip contentStyle={{ backgroundColor: '#0F172A', border: '1px solid rgba(51, 65, 85, 0.5)', borderRadius: '8px', color: '#F8FAFC' }} />
                    <Legend />
                    <Area type="monotone" dataKey="total_volume" name="Transaction Volume ($)" stroke="#3B82F6" strokeWidth={2.5} fillOpacity={1} fill="url(#colorVolume)" />
                    <Area type="monotone" dataKey="fraud_volume" name="Fraud Volume ($)" stroke="#EF4444" strokeWidth={2.5} fillOpacity={1} fill="url(#colorFraud)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {activeTab === "merchants" && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-bold">Top Merchant Revenues & Fraud Rates</h3>
                <p className="text-xs text-muted-foreground mt-0.5">Helps risk analysts identify high-exposure merchants.</p>
              </div>

              <div className="grid md:grid-cols-2 gap-8">
                {/* Chart */}
                <div className="h-[320px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={merchants}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                      <XAxis dataKey="merchant_name" stroke="#64748B" fontSize={9} />
                      <YAxis stroke="#64748B" fontSize={11} tickFormatter={(val) => `$${(val/1000).toFixed(0)}k`} />
                      <Tooltip contentStyle={{ backgroundColor: '#0F172A', border: '1px solid rgba(51, 65, 85, 0.5)', borderRadius: '8px' }} />
                      <Bar dataKey="total_revenue" name="Total Revenue ($)" fill="#A855F7" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                {/* Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left text-muted-foreground">
                    <thead className="text-xs text-foreground uppercase bg-white/5 border-b border-white/10">
                      <tr>
                        <th className="px-4 py-3">Merchant</th>
                        <th className="px-4 py-3">Category</th>
                        <th className="px-4 py-3 text-right">Revenue</th>
                        <th className="px-4 py-3 text-right">Fraud Rate</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {merchants.map((m) => (
                        <tr key={m.merchant_id} className="hover:bg-white/[0.02]">
                          <td className="px-4 py-3 font-semibold text-foreground">{m.merchant_name}</td>
                          <td className="px-4 py-3">{m.category}</td>
                          <td className="px-4 py-3 text-right text-foreground font-bold">${m.total_revenue.toLocaleString(undefined, {maximumFractionDigits: 0})}</td>
                          <td className="px-4 py-3 text-right">
                            <span className={`px-2 py-0.5 rounded text-xs font-semibold ${
                              m.fraud_rate > 0.02 ? "bg-red-500/10 text-red-400" : "bg-green-500/10 text-green-400"
                            }`}>
                              {(m.fraud_rate * 100).toFixed(2)}%
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === "clv" && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-bold">Top High-Value Customer Cohorts</h3>
                <p className="text-xs text-muted-foreground mt-0.5">Lifetime purchasing patterns and average values.</p>
              </div>

              <div className="grid md:grid-cols-2 gap-8">
                {/* Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left text-muted-foreground">
                    <thead className="text-xs text-foreground uppercase bg-white/5 border-b border-white/10">
                      <tr>
                        <th className="px-4 py-3">Customer ID</th>
                        <th className="px-4 py-3">Purchases</th>
                        <th className="px-4 py-3 text-right">Avg Order</th>
                        <th className="px-4 py-3 text-right">Lifetime Value</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {clv.map((c) => (
                        <tr key={c.customer_id} className="hover:bg-white/[0.02]">
                          <td className="px-4 py-3 font-mono text-xs text-foreground">{c.customer_id.substring(0, 8)}...</td>
                          <td className="px-4 py-3">{c.total_purchases}</td>
                          <td className="px-4 py-3 text-right">${c.average_order_value.toFixed(2)}</td>
                          <td className="px-4 py-3 text-right text-green-400 font-bold">${c.lifetime_value.toLocaleString(undefined, {maximumFractionDigits: 2})}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Chart */}
                <div className="h-[320px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={clv} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                      <XAxis type="number" stroke="#64748B" fontSize={11} tickFormatter={(val) => `$${val}`} />
                      <YAxis dataKey="customer_id" type="category" stroke="#64748B" fontSize={9} tickFormatter={(val) => `${val.substring(0, 5)}...`} />
                      <Tooltip contentStyle={{ backgroundColor: '#0F172A', border: '1px solid rgba(51, 65, 85, 0.5)', borderRadius: '8px' }} />
                      <Bar dataKey="lifetime_value" name="CLV ($)" fill="#22C55E" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {activeTab === "heatmap" && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-bold">Hourly Fraud Velocity Heatmap</h3>
                <p className="text-xs text-muted-foreground mt-0.5">Matrix mapping transaction hour against days of the week to visualize fraud velocity spikes.</p>
              </div>

              {/* Grid Density Plot */}
              <div className="space-y-2 select-none overflow-x-auto pb-4">
                <div className="flex min-w-[800px]">
                  {/* Empty corner block */}
                  <div className="w-24 shrink-0" />
                  {/* Hours Headers */}
                  <div className="flex-1 grid grid-cols-24 gap-1">
                    {Array.from({ length: 24 }).map((_, hour) => (
                      <div key={hour} className="text-[10px] font-mono text-center text-muted-foreground">
                        {hour.toString().padStart(2, "0")}
                      </div>
                    ))}
                  </div>
                </div>

                {daysOfWeek.map((dayName, dayIndex) => {
                  return (
                    <div key={dayIndex} className="flex items-center min-w-[800px]">
                      {/* Day Header */}
                      <div className="w-24 shrink-0 text-xs font-semibold text-foreground pr-4 text-right">
                        {dayName.substring(0, 3)}
                      </div>
                      
                      {/* Hour blocks */}
                      <div className="flex-1 grid grid-cols-24 gap-1">
                        {Array.from({ length: 24 }).map((_, hourIndex) => {
                          const matchingHeat = heatmap.find(
                            h => h.day_of_week === dayIndex && h.hour_of_day === hourIndex
                          );
                          const fraudCount = matchingHeat ? matchingHeat.fraud_count : 0;
                          
                          return (
                            <div 
                              key={hourIndex}
                              title={`${dayName} at ${hourIndex}:00\nFraud Spikes: ${fraudCount}`}
                              className={`h-8 rounded border flex items-center justify-center text-[10px] font-semibold transition-all duration-300 hover:scale-110 hover:shadow-lg ${getDensityColor(fraudCount)}`}
                            >
                              {fraudCount > 0 ? fraudCount : ""}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Heatmap Legend */}
              <div className="flex items-center justify-end gap-6 text-xs text-muted-foreground pr-2 pt-2">
                <span className="flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded border border-white/5 bg-white/[0.02]" />
                  Zero Fraud
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded border border-red-500/20 bg-red-500/10" />
                  Low Fraud (&lt;5)
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded border border-red-500/40 bg-red-500/30" />
                  Moderate
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded border border-red-500/70 bg-red-500/60" />
                  High
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded border border-red-500 bg-red-600 animate-pulse" />
                  Critical Critical (30+)
                </span>
              </div>
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
}
