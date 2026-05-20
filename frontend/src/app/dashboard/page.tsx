"use client";

import { motion } from "framer-motion";
import { Activity, CreditCard, DollarSign, Users, AlertTriangle } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useEffect, useState } from "react";

const chartData = [
  { time: '00:00', volume: 4000, fraud: 24 },
  { time: '04:00', volume: 3000, fraud: 13 },
  { time: '08:00', volume: 8000, fraud: 45 },
  { time: '12:00', volume: 15000, fraud: 85 },
  { time: '16:00', volume: 12000, fraud: 65 },
  { time: '20:00', volume: 9000, fraud: 35 },
  { time: '24:00', volume: 5000, fraud: 15 },
];

export default function DashboardPage() {
  const [mounted, setMounted] = useState(false);
  const [stats, setStats] = useState([
    { title: "Total Volume", value: "$0.0", icon: DollarSign, trend: "+12.5%", color: "text-blue-500" },
    { title: "Transactions", value: "0", icon: CreditCard, trend: "+8.2%", color: "text-purple-500" },
    { title: "Active Customers", value: "0", icon: Users, trend: "+3.1%", color: "text-green-500" },
    { title: "Fraud Rate", value: "0.0%", icon: AlertTriangle, trend: "-0.4%", color: "text-red-500" },
  ]);

  useEffect(() => {
    setMounted(true);
    fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/v1/analytics/kpis`)
      .then(res => res.json())
      .then(data => {
        setStats([
          { 
            title: "Total Volume", 
            value: `$${(data.total_volume / 1000000).toFixed(1)}M`, 
            icon: DollarSign, 
            trend: "+12.5%", 
            color: "text-blue-500" 
          },
          { 
            title: "Transactions", 
            value: data.total_transactions.toLocaleString(), 
            icon: CreditCard, 
            trend: "+8.2%", 
            color: "text-purple-500" 
          },
          { 
            title: "Active Customers", 
            value: data.active_customers.toLocaleString(), 
            icon: Users, 
            trend: "+3.1%", 
            color: "text-green-500" 
          },
          { 
            title: "Fraud Rate", 
            value: `${(data.fraud_rate * 100).toFixed(2)}%`, 
            icon: AlertTriangle, 
            trend: "-0.4%", 
            color: "text-red-500" 
          },
        ]);
      })
      .catch(err => console.error("Failed to fetch KPIs:", err));
  }, []);

  if (!mounted) return null; // Avoid hydration mismatch for charts

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-foreground">Executive Overview</h2>
        <p className="text-muted-foreground mt-1">Real-time payment transaction analytics.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat, index) => (
          <motion.div
            key={stat.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="glass p-6 rounded-xl relative overflow-hidden group"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
            <div className="flex justify-between items-start mb-4 relative z-10">
              <p className="text-sm font-medium text-muted-foreground">{stat.title}</p>
              <stat.icon className={`h-5 w-5 ${stat.color}`} />
            </div>
            <div className="relative z-10">
              <h3 className="text-3xl font-bold text-foreground">{stat.value}</h3>
              <p className={`text-sm mt-2 ${stat.trend.startsWith('+') ? 'text-green-400' : 'text-red-400'}`}>
                {stat.trend} from last month
              </p>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid gap-6 md:grid-cols-7">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.4 }}
          className="glass p-6 rounded-xl md:col-span-4"
        >
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Activity className="w-5 h-5 text-primary" />
              Transaction Velocity (24h)
            </h3>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorVolume" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#3B82F6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="time" stroke="#64748B" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#64748B" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `$${value/1000}k`} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0F172A', border: '1px solid rgba(51, 65, 85, 0.5)', borderRadius: '8px' }}
                  itemStyle={{ color: '#F8FAFC' }}
                />
                <Area type="monotone" dataKey="volume" stroke="#3B82F6" strokeWidth={3} fillOpacity={1} fill="url(#colorVolume)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.5 }}
          className="glass p-6 rounded-xl md:col-span-3 flex flex-col"
        >
          <h3 className="text-lg font-semibold flex items-center gap-2 mb-6">
            <AlertTriangle className="w-5 h-5 text-destructive" />
            High-Risk Transactions
          </h3>
          <div className="flex-1 overflow-y-auto pr-2 space-y-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="flex justify-between items-center p-4 bg-white/5 rounded-lg border border-white/5 hover:bg-white/10 transition-colors">
                <div>
                  <p className="font-medium text-foreground">TXN-{Math.random().toString(36).substr(2, 6).toUpperCase()}</p>
                  <p className="text-xs text-muted-foreground mt-1">Velocity Spike Detected</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-destructive">${(Math.random() * 5000 + 1000).toFixed(2)}</p>
                  <button className="text-xs text-primary hover:underline mt-1">Review</button>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
