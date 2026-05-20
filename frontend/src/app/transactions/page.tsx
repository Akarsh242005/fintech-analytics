"use client";

import { motion } from "framer-motion";
import { Download, Search, RefreshCw, ChevronLeft, ChevronRight } from "lucide-react";
import { useState, useEffect, useCallback } from "react";

type Transaction = {
  id: string;
  merchant: string;
  date: string;
  amount: number;
  status: string;
  risk: string;
};

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [riskFilter, setRiskFilter] = useState("");
  const [page, setPage] = useState(1);
  const limit = 10;

  const fetchTransactions = useCallback(async () => {
    setLoading(true);
    try {
      const skip = (page - 1) * limit;
      let url = `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/v1/transactions?skip=${skip}&limit=${limit}`;
      if (searchTerm) url += `&search=${encodeURIComponent(searchTerm)}`;
      if (statusFilter) url += `&status=${statusFilter}`;
      if (riskFilter) url += `&risk=${riskFilter}`;

      const res = await fetch(url);
      const data = await res.json();
      setTransactions(data.data || []);
      setTotal(data.total || 0);
    } catch (err) {
      console.error("Failed to fetch transactions:", err);
    } finally {
      setLoading(false);
    }
  }, [page, searchTerm, statusFilter, riskFilter]);

  useEffect(() => {
    const delayDebounce = setTimeout(() => {
      fetchTransactions();
    }, 300); // Debounce search queries

    return () => clearTimeout(delayDebounce);
  }, [searchTerm, statusFilter, riskFilter, page, fetchTransactions]);

  const handleExport = () => {
    const csvContent = "data:text/csv;charset=utf-8," 
      + "ID,Merchant,Date,Amount,Status,Risk\n"
      + transactions.map(e => `${e.id},${e.merchant},${e.date},${e.amount},${e.status},${e.risk}`).join("\n");
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `transactions_page_${page}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-foreground">Transactions</h2>
          <p className="text-muted-foreground mt-1">Search, filter, and export transaction data.</p>
        </div>
        
        <button 
          onClick={handleExport}
          className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground px-4 py-2 rounded-lg transition-colors shadow-lg shadow-primary/20"
        >
          <Download className="w-4 h-4" />
          Export Current Page
        </button>
      </div>

      <div className="glass rounded-xl overflow-hidden">
        {/* Filters Panel */}
        <div className="p-4 border-b border-border/50 flex flex-wrap gap-4 bg-white/5">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input 
              type="text" 
              placeholder="Search by ID or Merchant..." 
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setPage(1); }}
              className="w-full bg-black/20 border border-border rounded-lg pl-10 pr-4 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary transition-all"
            />
          </div>
          
          <div className="flex gap-2">
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
              className="bg-black/20 border border-border rounded-lg px-4 py-2 text-sm text-muted-foreground hover:text-foreground focus:outline-none focus:ring-1 focus:ring-primary transition-all cursor-pointer"
            >
              <option value="" className="bg-popover text-foreground">All Statuses</option>
              <option value="COMPLETED" className="bg-popover text-foreground">Completed</option>
              <option value="FAILED" className="bg-popover text-foreground">Failed</option>
            </select>

            <select
              value={riskFilter}
              onChange={(e) => { setRiskFilter(e.target.value); setPage(1); }}
              className="bg-black/20 border border-border rounded-lg px-4 py-2 text-sm text-muted-foreground hover:text-foreground focus:outline-none focus:ring-1 focus:ring-primary transition-all cursor-pointer"
            >
              <option value="" className="bg-popover text-foreground">All Risk Levels</option>
              <option value="LOW" className="bg-popover text-foreground">Low Risk</option>
              <option value="MEDIUM" className="bg-popover text-foreground">Medium Risk</option>
              <option value="HIGH" className="bg-popover text-foreground">High Risk</option>
            </select>
          </div>
        </div>

        {/* Table Content */}
        <div className="overflow-x-auto min-h-[350px] relative">
          {loading ? (
            <div className="absolute inset-0 bg-background/50 backdrop-blur-xs flex flex-col items-center justify-center gap-2 z-10">
              <RefreshCw className="w-8 h-8 text-primary animate-spin" />
              <p className="text-sm text-muted-foreground">Fetching records...</p>
            </div>
          ) : null}

          <table className="w-full text-sm text-left">
            <thead className="text-xs text-muted-foreground uppercase bg-white/5 border-b border-border/50">
              <tr>
                <th className="px-6 py-4 font-medium">Transaction ID</th>
                <th className="px-6 py-4 font-medium">Merchant</th>
                <th className="px-6 py-4 font-medium">Date & Time</th>
                <th className="px-6 py-4 font-medium">Amount</th>
                <th className="px-6 py-4 font-medium">Status</th>
                <th className="px-6 py-4 font-medium">Risk Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {transactions.map((txn, idx) => (
                <motion.tr 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.02 }}
                  key={txn.id} 
                  className="hover:bg-white/5 transition-colors group cursor-pointer"
                >
                  <td className="px-6 py-4 font-medium text-foreground group-hover:text-primary transition-colors">{txn.id}</td>
                  <td className="px-6 py-4 text-muted-foreground">{txn.merchant}</td>
                  <td className="px-6 py-4 text-muted-foreground">{txn.date}</td>
                  <td className="px-6 py-4 font-bold text-foreground">${txn.amount.toFixed(2)}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-medium border ${
                      txn.status === 'COMPLETED' ? 'bg-green-500/10 text-green-400 border-green-500/20' : 
                      'bg-red-500/10 text-red-400 border-red-500/20'
                    }`}>
                      {txn.status}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-medium border ${
                      txn.risk === 'LOW' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' : 
                      txn.risk === 'MEDIUM' ? 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20' :
                      'bg-red-500/10 text-red-400 border-red-500/20'
                    }`}>
                      {txn.risk}
                    </span>
                  </td>
                </motion.tr>
              ))}
              {!loading && transactions.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-muted-foreground">
                    No transactions found matching your criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="p-4 border-t border-border/50 flex items-center justify-between bg-white/5 text-xs text-muted-foreground">
          <div>
            Showing {Math.min(total, (page - 1) * limit + 1)} to {Math.min(total, page * limit)} of {total} results
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="p-1.5 rounded border border-border bg-black/20 hover:text-foreground disabled:opacity-40 disabled:hover:text-muted-foreground transition-all cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-semibold text-foreground">Page {page} of {totalPages}</span>
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="p-1.5 rounded border border-border bg-black/20 hover:text-foreground disabled:opacity-40 disabled:hover:text-muted-foreground transition-all cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
