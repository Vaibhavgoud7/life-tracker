import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  FileDown,
  Pencil,
  Plus,
  Settings2,
  Trash2,
} from 'lucide-react';
import Card from '../components/ui/Card';
import CircleCheckbox from '../components/ui/CircleCheckbox';
import Modal from '../components/ui/Modal';
import PillButton from '../components/ui/PillButton';
import { useAuth } from '../context/AuthContext';
import { financeApi } from '../services/api';
import { formatMonthTitle, getTodayString, shiftMonthKey } from '../utils/dateUtils';

const EXPENSE_CATEGORIES = [
  'Groceries',
  'Rent',
  'Gas',
  'Bills & subscriptions',
  'Loans & credit cards',
  'Fun & entertainment',
  'Clothes',
  'Other',
];

const CATEGORY_COLORS = {
  Groceries: '#22C55E',
  Rent: '#F59E0B',
  Gas: '#3B82F6',
  'Bills & subscriptions': '#F97316',
  'Loans & credit cards': '#F97316',
  'Fun & entertainment': '#8B5CF6',
  Clothes: '#EC4899',
  Other: '#71717A',
  Left: '#8B5CF6',
};

const BUDGET_STORAGE_KEY = 'lifeos-money-category-budgets';

const readCategoryBudgets = (storageKey) => {
  try {
    const saved = window.localStorage.getItem(storageKey);
    if (!saved) return {};

    const parsed = JSON.parse(saved);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};

    return Object.fromEntries(
      Object.entries(parsed).filter(
        ([category, amount]) =>
          EXPENSE_CATEGORIES.includes(category) && Number.isFinite(amount) && amount > 0
      )
    );
  } catch (error) {
    console.error('[Money] Could not read saved category budgets:', error);
    return {};
  }
};

const formatCurrency = (val) => {
  const amount = Number(val) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
};

const formatReportAmount = (value) =>
  `INR ${(Number(value) || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export default function MoneyPage() {
  const { user } = useAuth();
  const budgetStorageKey = `${BUDGET_STORAGE_KEY}:${user.id}`;
  const todayStr = getTodayString();
  const [monthKey, setMonthKey] = useState(todayStr.slice(0, 7));
  const [period, setPeriod] = useState('month'); // 'month' | 'week'
  const [selectedWeek, setSelectedWeek] = useState(1);

  const [data, setData] = useState({
    summary: {
      income1: 0,
      income2: 0,
      totalIncome: 0,
      billsTotal: 0,
      billsPaidTotal: 0,
      spendingTotal: 0,
      totalSpent: 0,
      remainingBalance: 0,
    },
    transactions: [],
    bills: [],
    categoryBreakdown: [],
    weeklyBreakdown: [
      { week: 'Week 1', weekNumber: 1, amount: 0 },
      { week: 'Week 2', weekNumber: 2, amount: 0 },
      { week: 'Week 3', weekNumber: 3, amount: 0 },
      { week: 'Week 4', weekNumber: 4, amount: 0 },
    ],
  });
  const [monthlyData, setMonthlyData] = useState({ categoryBreakdown: [] });
  const [categoryBudgets, setCategoryBudgets] = useState(() =>
    readCategoryBudgets(budgetStorageKey)
  );
  const [budgetDraft, setBudgetDraft] = useState({});
  const [budgetStorageError, setBudgetStorageError] = useState('');
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState('');
  const [financeError, setFinanceError] = useState('');
  const [allTransactionsOpen, setAllTransactionsOpen] = useState(false);
  const [allTransactions, setAllTransactions] = useState([]);
  const [allTransactionsLoading, setAllTransactionsLoading] = useState(false);
  const [transactionModalOpen, setTransactionModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState(null);
  const [editingBillId, setEditingBillId] = useState(null);

  // Quick spending form
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [txDate, setTxDate] = useState(todayStr);
  const [category, setCategory] = useState('Groceries');

  // Modals
  const [billModalOpen, setBillModalOpen] = useState(false);
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [billForm, setBillForm] = useState({
    title: '',
    amount: '',
    category: 'Bills & subscriptions',
    dueDay: 1,
  });
  const [transactionForm, setTransactionForm] = useState({
    title: '',
    amount: '',
    category: 'Groceries',
    date: todayStr,
    incomeSlot: 'Income 1',
  });

  const [incomeModalOpen, setIncomeModalOpen] = useState(false);
  const [incomeForm, setIncomeForm] = useState({
    title: '',
    amount: '',
    incomeSlot: 'Income 1',
    date: todayStr,
  });

  const loadFinance = useCallback(async () => {
    try {
      const params = { month: monthKey };
      if (period === 'week') params.week = selectedWeek;
      const [res, monthlyRes] = await Promise.all([
        financeApi.getSummary(params),
        period === 'week' ? financeApi.getSummary({ month: monthKey }) : Promise.resolve(null),
      ]);
      setData(res);
      setMonthlyData(monthlyRes || res);
      setFinanceError('');
    } catch (error) {
      setFinanceError(error.response?.data?.message || 'Finance data could not be loaded.');
    }
  }, [monthKey, period, selectedWeek]);

  const loadAllTransactions = async () => {
    setAllTransactionsLoading(true);
    setFinanceError('');
    try {
      setAllTransactions(await financeApi.getTransactions());
      setFinanceError('');
    } catch (error) {
      setFinanceError(error.response?.data?.message || 'Transactions could not be loaded.');
    } finally {
      setAllTransactionsLoading(false);
    }
  };

  useEffect(() => {
    loadFinance();
  }, [loadFinance]);

  useEffect(() => {
    try {
      window.localStorage.setItem(budgetStorageKey, JSON.stringify(categoryBudgets));
      setBudgetStorageError('');
    } catch (error) {
      console.error('[Money] Could not save category budgets:', error);
      setBudgetStorageError('Budget targets could not be saved on this device.');
    }
  }, [categoryBudgets, budgetStorageKey]);

  const handleAddExpense = async (e) => {
    e.preventDefault();
    const numeric = parseFloat(amount);
    if (!numeric || numeric <= 0) return;
    try {
      await financeApi.createTransaction({
        title: description.trim() || category,
        amount: numeric,
        category,
        date: txDate,
        type: 'expense',
      });
      setAmount('');
      setDescription('');
      await loadFinance();
    } catch (error) {
      setFinanceError(error.response?.data?.message || 'Expense could not be saved.');
    }
  };

  const handleDeleteTx = async (id) => {
    try {
      await financeApi.deleteTransaction(id);
      await loadFinance();
      if (allTransactionsOpen) await loadAllTransactions();
    } catch (error) {
      setFinanceError(error.response?.data?.message || 'Transaction could not be deleted.');
    }
  };

  const openEditTransaction = (tx) => {
    setFinanceError('');
    setEditingTransaction(tx);
    setTransactionForm({
      title: tx.title,
      amount: String(tx.amount),
      category: tx.category,
      date: tx.date,
      incomeSlot: tx.incomeSlot || 'Income 1',
    });
    setTransactionModalOpen(true);
  };

  const handleUpdateTransaction = async (e) => {
    e.preventDefault();
    if (!editingTransaction) return;
    try {
      await financeApi.updateTransaction(editingTransaction._id, {
        ...transactionForm,
        amount: parseFloat(transactionForm.amount),
      });
      setTransactionModalOpen(false);
      setEditingTransaction(null);
      await loadFinance();
      if (allTransactionsOpen) await loadAllTransactions();
    } catch (error) {
      setFinanceError(error.response?.data?.message || 'Transaction could not be updated.');
    }
  };

  const handleToggleBill = async (id) => {
    try {
      await financeApi.toggleBill(id);
      await loadFinance();
    } catch (error) {
      setFinanceError(error.response?.data?.message || 'Bill status could not be updated.');
    }
  };

  const handleCreateBill = async (e) => {
    e.preventDefault();
    if (!billForm.title.trim() || !billForm.amount) return;
    try {
      const payload = {
        ...billForm,
        amount: parseFloat(billForm.amount),
        dueDay: parseInt(billForm.dueDay, 10),
      };
      if (editingBillId) {
        await financeApi.updateBill(editingBillId, payload);
      } else {
        await financeApi.createBill({ ...payload, monthKey });
      }
      setBillForm({ title: '', amount: '', category: 'Bills & subscriptions', dueDay: 1 });
      setEditingBillId(null);
      setBillModalOpen(false);
      await loadFinance();
    } catch (error) {
      setFinanceError(error.response?.data?.message || 'Bill could not be saved.');
    }
  };

  const openEditBill = (bill) => {
    setFinanceError('');
    setEditingBillId(bill._id);
    setBillForm({
      title: bill.title,
      amount: String(bill.amount),
      category: bill.category,
      dueDay: bill.dueDay,
    });
    setBillModalOpen(true);
  };

  const handleCreateIncome = async (e) => {
    e.preventDefault();
    if (!incomeForm.amount) return;
    try {
      await financeApi.createTransaction({
        title: incomeForm.title.trim() || incomeForm.incomeSlot,
        amount: parseFloat(incomeForm.amount),
        category: 'Income',
        date: incomeForm.date,
        type: 'income',
        incomeSlot: incomeForm.incomeSlot,
      });
      setIncomeForm({ title: '', amount: '', incomeSlot: 'Income 1', date: todayStr });
      setIncomeModalOpen(false);
      await loadFinance();
    } catch (error) {
      setFinanceError(error.response?.data?.message || 'Income could not be saved.');
    }
  };

  const openBudgetSettings = () => {
    setBudgetDraft(categoryBudgets);
    setBudgetModalOpen(true);
  };

  const updateBudgetDraft = (budgetCategory, value) => {
    setBudgetDraft((previous) => {
      const updated = { ...previous };
      if (value === '') {
        delete updated[budgetCategory];
      } else {
        updated[budgetCategory] = value;
      }
      return updated;
    });
  };

  const saveCategoryBudgets = () => {
    const savedBudgets = Object.fromEntries(
      Object.entries(budgetDraft)
        .map(([budgetCategory, value]) => [budgetCategory, Number(value)])
        .filter(([, value]) => Number.isFinite(value) && value > 0)
    );
    setCategoryBudgets(savedBudgets);
    setBudgetModalOpen(false);
  };

  const handleDownloadReport = async () => {
    setReportLoading(true);
    setReportError('');

    try {
      const [{ jsPDF }, report] = await Promise.all([
        import('jspdf'),
        financeApi.getSummary({ month: monthKey }),
      ]);
      const pdf = new jsPDF();
      let y = 18;

      const ensureSpace = (height = 8) => {
        if (y + height > 282) {
          pdf.addPage();
          y = 18;
        }
      };

      const addHeading = (text) => {
        ensureSpace(12);
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(12);
        pdf.text(text, 14, y);
        y += 8;
      };

      const addSummaryRow = (label, value) => {
        ensureSpace();
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(10);
        pdf.text(label, 14, y);
        pdf.text(value, 196, y, { align: 'right' });
        y += 7;
      };

      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(18);
      pdf.text('Monthly Expenditure Summary', 14, y);
      y += 8;
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(11);
      pdf.text(formatMonthTitle(monthKey), 14, y);
      y += 11;

      addHeading('Monthly overview');
      addSummaryRow('Total income', formatReportAmount(report.summary.totalIncome));
      addSummaryRow('Expense transactions', formatReportAmount(report.summary.spendingTotal));
      addSummaryRow('Bills and commitments', formatReportAmount(report.summary.billsTotal));
      addSummaryRow('Total expenditure', formatReportAmount(report.summary.totalSpent));
      addSummaryRow('Remaining balance', formatReportAmount(report.summary.remainingBalance));

      addHeading('Expenditure by category');
      if (report.categoryBreakdown.length === 0) {
        addSummaryRow('No expenditure recorded', formatReportAmount(0));
      } else {
        report.categoryBreakdown.forEach((item) => {
          addSummaryRow(`${item.category} (${item.percentage}%)`, formatReportAmount(item.amount));
        });
      }

      addHeading('Expense transactions');
      const transactions = report.transactions.filter((transaction) => transaction.type === 'expense');
      if (transactions.length === 0) {
        addSummaryRow('No expense transactions recorded', formatReportAmount(0));
      } else {
        transactions.forEach((transaction) => {
          const label = pdf.splitTextToSize(
            `${transaction.date} · ${transaction.title} · ${transaction.category}`,
            140
          );
          const rowHeight = label.length * 5 + 2;
          ensureSpace(rowHeight);
          pdf.setFont('helvetica', 'normal');
          pdf.setFontSize(9);
          pdf.text(label, 14, y);
          pdf.text(formatReportAmount(transaction.amount), 196, y, { align: 'right' });
          y += rowHeight;
        });
      }

      const reportBudgets = EXPENSE_CATEGORIES.filter((categoryName) => categoryBudgets[categoryName] > 0);
      if (reportBudgets.length > 0) {
        addHeading('Category budget progress');
        const amountsByCategory = new Map(
          report.categoryBreakdown.map((item) => [item.category, item.amount])
        );
        reportBudgets.forEach((categoryName) => {
          const spent = amountsByCategory.get(categoryName) || 0;
          addSummaryRow(
            categoryName,
            `${formatReportAmount(spent)} / ${formatReportAmount(categoryBudgets[categoryName])}`
          );
        });
      }

      addHeading('Monthly bills');
      if (report.bills.length === 0) {
        addSummaryRow('No bills recorded', formatReportAmount(0));
      } else {
        report.bills.forEach((bill) => {
          const status = bill.isPaid ? 'Paid' : 'Unpaid';
          addSummaryRow(
            `${bill.title} · Due day ${bill.dueDay} · ${status}`,
            formatReportAmount(bill.amount)
          );
        });
      }

      pdf.save(`life-os-expenditure-${monthKey}.pdf`);
    } catch (error) {
      console.error('[Money] Could not generate monthly report:', error);
      setReportError('The monthly PDF could not be generated. Please try again.');
    } finally {
      setReportLoading(false);
    }
  };

  const { summary, transactions, bills, categoryBreakdown, weeklyBreakdown } = data;
  const paidBillsCount = bills.filter((b) => b.isPaid).length;

  // Stacked cashflow segments
  const cashflowSegments = useMemo(() => {
    const map = {};
    for (const item of categoryBreakdown) {
      map[item.category] = item.amount;
    }
    const groceries = map['Groceries'] || 0;
    const rent = map['Rent'] || 0;
    const gas = map['Gas'] || 0;
    const otherBills =
      (map['Bills & subscriptions'] || 0) +
      (map['Loans & credit cards'] || 0) +
      (map['Fun & entertainment'] || 0) +
      (map['Clothes'] || 0) +
      (map['Other'] || 0);
    const left = Math.max(0, summary.remainingBalance);
    const denom = groceries + rent + gas + otherBills + left || 1;

    return [
      { label: 'Groceries', value: groceries, pct: (groceries / denom) * 100, color: '#22C55E' },
      { label: 'Rent', value: rent, pct: (rent / denom) * 100, color: '#F59E0B' },
      { label: 'Gas', value: gas, pct: (gas / denom) * 100, color: '#3B82F6' },
      { label: 'Bills', value: otherBills, pct: (otherBills / denom) * 100, color: '#F97316' },
      { label: 'Left', value: left, pct: (left / denom) * 100, color: '#8B5CF6' },
    ];
  }, [categoryBreakdown, summary.remainingBalance]);

  const maxWeeklySpend = Math.max(...weeklyBreakdown.map((w) => w.amount), 1);
  const pieSegments = useMemo(() => {
    const items = categoryBreakdown.filter((item) => item.amount > 0);
    const total = items.reduce((sum, item) => sum + item.amount, 0);
    if (!total) return [];
    let position = 0;
    return items.map((item) => {
      const start = position;
      position += (item.amount / total) * 100;
      return {
        ...item,
        color: CATEGORY_COLORS[item.category] || '#18181B',
        start,
        end: position,
      };
    });
  }, [categoryBreakdown]);
  const pieChartBackground = pieSegments.length
    ? `conic-gradient(${pieSegments
        .map((item) => `${item.color} ${item.start}% ${item.end}%`)
        .join(', ')})`
    : 'conic-gradient(#E8E4DC 0% 100%)';
  const monthlySpendingByCategory = new Map(
    monthlyData.categoryBreakdown.map((item) => [item.category, item.amount])
  );
  const budgetedCategories = EXPENSE_CATEGORIES.filter((budgetCategory) =>
    categoryBudgets[budgetCategory] > 0
  );
  const monthShortName = new Date(`${monthKey}-01T00:00:00`).toLocaleDateString('en-US', {
    month: 'short',
  });

  return (
    <div className="space-y-5">
      {/* Header + Period Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-widest text-[#71717A] dark:text-[#A1A1AA]">
            PERSONAL FINANCE
          </p>
          <div className="mt-1 flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-[#18181B] dark:text-[#F5F2EB]">
              Money
            </h1>
            <div className="flex items-center gap-1 pl-2">
              <button
                type="button"
                onClick={() => setMonthKey(shiftMonthKey(monthKey, -1))}
                className="flex h-7 w-7 items-center justify-center rounded-full border border-[#E8E4DC] bg-white text-[#18181B] dark:border-[#2E2E2E] dark:bg-[#1E1E1E] dark:text-[#F5F2EB]"
              >
                <ChevronLeft size={14} />
              </button>
              <span className="tabular-nums px-2 text-xs font-semibold text-[#52525B] dark:text-[#A1A1AA]">
                {formatMonthTitle(monthKey)}
              </span>
              <button
                type="button"
                onClick={() => setMonthKey(shiftMonthKey(monthKey, 1))}
                className="flex h-7 w-7 items-center justify-center rounded-full border border-[#E8E4DC] bg-white text-[#18181B] dark:border-[#2E2E2E] dark:bg-[#1E1E1E] dark:text-[#F5F2EB]"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          <PillButton
            onClick={handleDownloadReport}
            disabled={reportLoading}
            className="px-3 py-1.5 text-xs"
          >
            <FileDown size={14} />
            {reportLoading ? 'Preparing PDF…' : 'Monthly PDF'}
          </PillButton>

          {period === 'week' && (
            <div className="flex items-center gap-1 rounded-full border border-[#E8E4DC] bg-white p-1 dark:border-[#2E2E2E] dark:bg-[#1E1E1E]">
              {[1, 2, 3, 4].map((w) => (
                <PillButton
                  key={w}
                  active={selectedWeek === w}
                  variant="ghost"
                  onClick={() => setSelectedWeek(w)}
                  className="px-2.5 py-1 text-xs"
                >
                  W{w}
                </PillButton>
              ))}
            </div>
          )}

          <div className="flex items-center rounded-full border border-[#E8E4DC] bg-white p-1 dark:border-[#2E2E2E] dark:bg-[#1E1E1E]">
            <PillButton
              active={period === 'month'}
              variant="ghost"
              onClick={() => setPeriod('month')}
              className="px-3.5 py-1 text-xs"
            >
              Month
            </PillButton>
            <PillButton
              active={period === 'week'}
              variant="ghost"
              onClick={() => setPeriod('week')}
              className="px-3.5 py-1 text-xs"
            >
              Week
            </PillButton>
          </div>
        </div>
        {reportError && (
          <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
            {reportError}
          </p>
        )}
      </div>
      {financeError && (
        <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700 dark:bg-red-950/30 dark:text-red-300">
          {financeError}
        </p>
      )}

      {/* Hero Balance & Cash-Flow Card */}
      <Card padding="p-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-4">
            <p className="text-xs font-medium text-[#71717A] dark:text-[#A1A1AA]">
              {period === 'month' ? 'Left this month' : `Left in Week ${selectedWeek}`}
            </p>
            <p className="tabular-nums mt-1 text-4xl font-bold tracking-tight text-[#18181B] dark:text-[#F5F2EB]">
              {formatCurrency(summary.remainingBalance)}
            </p>
            <p className="tabular-nums mt-1 text-xs text-[#71717A] dark:text-[#A1A1AA]">
              Income {formatCurrency(summary.totalIncome)} − spent{' '}
              {formatCurrency(summary.totalSpent)}
            </p>
          </div>

          <div className="lg:col-span-8 space-y-4">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-[#71717A] dark:text-[#A1A1AA]">Income 1</span>
                  <button
                    type="button"
                    onClick={() => setIncomeModalOpen(true)}
                    title="Log income"
                    className="rounded-full bg-[#F5F2EB] p-0.5 text-[#18181B] hover:bg-[#E8E4DC] dark:bg-[#2A2A2A] dark:text-[#F5F2EB]"
                  >
                    <Plus size={11} />
                  </button>
                </div>
                <p className="tabular-nums mt-1 text-lg font-bold text-[#18181B] dark:text-[#F5F2EB]">
                  {formatCurrency(summary.income1)}
                </p>
              </div>
              <div>
                <span className="text-xs text-[#71717A] dark:text-[#A1A1AA]">Income 2</span>
                <p className="tabular-nums mt-1 text-lg font-bold text-[#18181B] dark:text-[#F5F2EB]">
                  {formatCurrency(summary.income2)}
                </p>
              </div>
              <div>
                <span className="text-xs text-[#71717A] dark:text-[#A1A1AA]">Bills</span>
                <p className="tabular-nums mt-1 text-lg font-bold text-[#18181B] dark:text-[#F5F2EB]">
                  {formatCurrency(summary.billsTotal)}
                </p>
              </div>
              <div>
                <span className="text-xs text-[#71717A] dark:text-[#A1A1AA]">Spending</span>
                <p className="tabular-nums mt-1 text-lg font-bold text-[#18181B] dark:text-[#F5F2EB]">
                  {formatCurrency(summary.spendingTotal)}
                </p>
              </div>
            </div>

            {/* Segmented Horizontal Stacked Progress Bar */}
            <div>
              <div className="flex h-3 w-full overflow-hidden rounded-full bg-[#F5F2EB] dark:bg-[#2A2A2A]">
                {cashflowSegments.map(
                  (seg) =>
                    seg.pct > 0 && (
                      <div
                        key={seg.label}
                        style={{ width: `${seg.pct}%`, backgroundColor: seg.color }}
                        title={`${seg.label}: ${formatCurrency(seg.value)}`}
                        className="h-full transition-all duration-300"
                      />
                    )
                )}
              </div>
              <div className="mt-2.5 flex flex-wrap gap-4 text-xs text-[#71717A] dark:text-[#A1A1AA]">
                {cashflowSegments.map((seg) => (
                  <span key={seg.label} className="inline-flex items-center gap-1.5">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: seg.color }}
                    />
                    {seg.label}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* 3-Column Bottom Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Col 1 — Quick Spending Form + Recent Transactions */}
        <Card className="lg:col-span-4 space-y-4">
          <h2 className="text-base font-semibold text-[#18181B] dark:text-[#F5F2EB]">
            Quick spending
          </h2>

          <form onSubmit={handleAddExpense} className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#71717A] dark:text-[#A1A1AA]">
                Amount
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-[#71717A]">
                  ₹
                </span>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="tabular-nums w-full rounded-xl border border-[#E8E4DC] bg-[#FAF8F4] py-2 pl-7 pr-3 text-sm text-[#18181B] focus:border-[#18181B] focus:outline-none dark:border-[#2E2E2E] dark:bg-[#262626] dark:text-[#F5F2EB]"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#71717A] dark:text-[#A1A1AA]">
                  What for
                </label>
                <input
                  type="text"
                  placeholder="Description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-xl border border-[#E8E4DC] bg-[#FAF8F4] px-3 py-2 text-sm text-[#18181B] focus:border-[#18181B] focus:outline-none dark:border-[#2E2E2E] dark:bg-[#262626] dark:text-[#F5F2EB]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#71717A] dark:text-[#A1A1AA]">
                  Date
                </label>
                <input
                  type="date"
                  value={txDate}
                  onChange={(e) => setTxDate(e.target.value)}
                  className="tabular-nums w-full rounded-xl border border-[#E8E4DC] bg-[#FAF8F4] px-3 py-2 text-xs text-[#18181B] focus:border-[#18181B] focus:outline-none dark:border-[#2E2E2E] dark:bg-[#262626] dark:text-[#F5F2EB]"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {EXPENSE_CATEGORIES.map((cat) => (
                <PillButton
                  key={cat}
                  active={category === cat}
                  onClick={() => setCategory(cat)}
                  className="px-3 py-1 text-xs"
                >
                  {cat}
                </PillButton>
              ))}
            </div>

            <PillButton type="submit" variant="solid" className="w-full py-2.5 text-sm">
              Add expense
            </PillButton>
          </form>

          {/* Recent Transactions */}
          <div className="border-t border-[#E5E0D8] pt-3 dark:border-[#2A2A2A]">
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA]">
                Recent transactions
              </p>
              <button
                type="button"
                onClick={() => {
                  setAllTransactionsOpen(true);
                  loadAllTransactions();
                }}
                className="text-xs font-semibold text-[#52525B] underline-offset-2 hover:underline dark:text-[#A1A1AA]"
              >
                View all
              </button>
            </div>
            <div className="max-h-52 space-y-2 overflow-y-auto pr-1">
              {transactions
                .filter((t) => t.type === 'expense')
                .slice(0, 8)
                .map((tx) => (
                  <div
                    key={tx._id}
                    className="group flex items-center justify-between gap-2 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-[#18181B] dark:text-[#F5F2EB]">
                        {tx.title}
                      </p>
                      <p className="tabular-nums text-[11px] text-[#71717A] dark:text-[#A1A1AA]">
                        {tx.date} · {tx.category}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="tabular-nums font-semibold text-[#18181B] dark:text-[#F5F2EB]">
                        −{formatCurrency(tx.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => openEditTransaction(tx)}
                        aria-label={`Edit ${tx.title}`}
                        className="text-[#A1A1AA] transition hover:text-[#18181B] dark:hover:text-white"
                      >
                        <Pencil size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteTx(tx._id)}
                        aria-label={`Delete ${tx.title}`}
                        className="text-[#A1A1AA] transition hover:text-red-500"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </Card>

        {/* Col 2 — Monthly Bills Checklist */}
        <Card className="lg:col-span-4 flex flex-col">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#18181B] dark:text-[#F5F2EB]">
              Monthly bills
            </h2>
            <div className="flex items-center gap-2">
              <span className="tabular-nums rounded-full border border-[#E8E4DC] bg-[#FAF8F4] px-2.5 py-0.5 text-xs font-medium text-[#18181B] dark:border-[#2E2E2E] dark:bg-[#262626] dark:text-[#F5F2EB]">
                {paidBillsCount}/{bills.length} paid · {formatCurrency(summary.billsTotal)}
              </span>
              <button
                type="button"
                onClick={() => {
                  setEditingBillId(null);
                  setBillForm({ title: '', amount: '', category: 'Bills & subscriptions', dueDay: 1 });
                  setBillModalOpen(true);
                }}
                aria-label="Add monthly bill"
                className="flex h-7 w-7 items-center justify-center rounded-full bg-[#18181B] text-white transition hover:opacity-90 dark:bg-[#F5F2EB] dark:text-[#18181B]"
              >
                <Plus size={14} />
              </button>
            </div>
          </div>

          <p className="mb-2 text-[11px] text-[#71717A] dark:text-[#A1A1AA]">
            Only bills marked paid count toward spending.
          </p>
          <div className="divide-y divide-[#E5E0D8] dark:divide-[#2A2A2A]">
            {bills.map((bill) => (
              <div
                key={bill._id}
                className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <CircleCheckbox
                    checked={bill.isPaid}
                    onChange={() => handleToggleBill(bill._id)}
                    label={`Mark ${bill.title} paid`}
                  />
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{
                      backgroundColor: CATEGORY_COLORS[bill.category] || '#3B82F6',
                    }}
                  />
                  <div className="min-w-0">
                    <p
                      className={`truncate text-sm font-medium ${
                        bill.isPaid
                          ? 'text-[#71717A] line-through'
                          : 'text-[#18181B] dark:text-[#F5F2EB]'
                      }`}
                    >
                      {bill.title}
                    </p>
                    <p className="tabular-nums text-[11px] text-[#71717A] dark:text-[#A1A1AA]">
                      Due {monthShortName} {bill.dueDay}
                    </p>
                  </div>
                </div>
                <span className="tabular-nums shrink-0 text-sm font-semibold text-[#18181B] dark:text-[#F5F2EB]">
                  {formatCurrency(bill.amount)}
                </span>
                <button
                  type="button"
                  onClick={() => openEditBill(bill)}
                  aria-label={`Edit ${bill.title}`}
                  className="shrink-0 text-[#A1A1AA] transition hover:text-[#18181B] dark:hover:text-white"
                >
                  <Pencil size={13} />
                </button>
              </div>
            ))}
          </div>
        </Card>

        {/* Col 3 — Analytics (Where it went & Spending by week) */}
        <Card className="lg:col-span-4 flex flex-col justify-between space-y-6">
          <div>
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[#18181B] dark:text-[#F5F2EB]">
                Where it went
              </h2>
              <button
                type="button"
                onClick={openBudgetSettings}
                className="inline-flex items-center gap-1 rounded-full border border-[#E8E4DC] bg-white px-2.5 py-1 text-[11px] font-medium text-[#52525B] transition hover:bg-[#FAF8F4] dark:border-[#2E2E2E] dark:bg-[#1E1E1E] dark:text-[#A1A1AA] dark:hover:bg-[#262626]"
              >
                <Settings2 size={12} />
                Budgets
              </button>
            </div>
            <div className="mb-4 flex items-center gap-4">
              <div
                role="img"
                aria-label={
                  pieSegments.length
                    ? `Spending pie chart: ${pieSegments
                        .map((item) => `${item.category} ${item.percentage}%`)
                        .join(', ')}`
                    : 'No spending recorded for this period'
                }
                className="h-24 w-24 shrink-0 rounded-full"
                style={{ background: pieChartBackground }}
              />
              <div className="max-h-24 min-w-0 flex-1 space-y-1 overflow-y-auto">
                {pieSegments.length ? (
                  pieSegments.map((item) => (
                    <div
                      key={item.category}
                      className="flex items-center justify-between gap-2 text-[11px]"
                    >
                      <span className="flex min-w-0 items-center gap-1.5 text-[#52525B] dark:text-[#A1A1AA]">
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="truncate">{item.category}</span>
                      </span>
                      <span className="tabular-nums shrink-0 font-semibold text-[#18181B] dark:text-[#F5F2EB]">
                        {item.percentage}%
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
                    No spending recorded yet.
                  </p>
                )}
              </div>
            </div>
            <div className="space-y-3">
              {categoryBreakdown.slice(0, 5).map((item) => {
                const barColor = CATEGORY_COLORS[item.category] || '#18181B';
                return (
                  <div key={item.category} className="grid grid-cols-12 items-center gap-2 text-xs">
                    <span className="col-span-4 truncate font-medium text-[#52525B] dark:text-[#A1A1AA]">
                      {item.category === 'Bills & subscriptions'
                        ? 'Bills'
                        : item.category === 'Fun & entertainment'
                        ? 'Fun'
                        : item.category}
                    </span>
                    <div className="col-span-6 h-2 overflow-hidden rounded-full bg-[#F5F2EB] dark:bg-[#2A2A2A]">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${Math.max(4, item.percentage)}%`,
                          backgroundColor: barColor,
                        }}
                      />
                    </div>
                    <span className="tabular-nums col-span-2 text-right font-semibold text-[#18181B] dark:text-[#F5F2EB]">
                      {item.percentage}%
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="border-t border-[#E5E0D8] pt-4 dark:border-[#2A2A2A]">
            <h3 className="mb-3 text-sm font-semibold text-[#18181B] dark:text-[#F5F2EB]">
              Monthly category budgets
            </h3>
            {budgetedCategories.length === 0 ? (
              <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
                Set category limits to track monthly spending.
              </p>
            ) : (
              <div className="space-y-3">
                {budgetedCategories.map((budgetCategory) => {
                  const target = categoryBudgets[budgetCategory];
                  const spent = monthlySpendingByCategory.get(budgetCategory) || 0;
                  const progress = Math.min(100, (spent / target) * 100);
                  const isOverBudget = spent > target;

                  return (
                    <div key={budgetCategory}>
                      <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                        <span className="truncate font-medium text-[#52525B] dark:text-[#A1A1AA]">
                          {budgetCategory}
                        </span>
                        <span
                          className={`shrink-0 font-semibold ${
                            isOverBudget ? 'text-red-600 dark:text-red-400' : 'text-[#18181B] dark:text-[#F5F2EB]'
                          }`}
                        >
                          {formatCurrency(spent)} / {formatCurrency(target)}
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-[#F5F2EB] dark:bg-[#2A2A2A]">
                        <div
                          className={`h-full rounded-full transition-all ${
                            isOverBudget ? 'bg-red-500' : 'bg-[#8B5CF6]'
                          }`}
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                      <p className="mt-1 text-[10px] text-[#71717A] dark:text-[#A1A1AA]">
                        {isOverBudget
                          ? `${formatCurrency(spent - target)} over budget`
                          : `${formatCurrency(target - spent)} remaining`}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
            {budgetStorageError && (
              <p role="alert" className="mt-2 text-xs text-red-600 dark:text-red-400">
                {budgetStorageError}
              </p>
            )}
          </div>

          <div className="border-t border-[#E5E0D8] pt-4 dark:border-[#2A2A2A]">
            <h3 className="mb-4 text-sm font-semibold text-[#18181B] dark:text-[#F5F2EB]">
              Spending by week
            </h3>
            <div className="flex h-36 items-end justify-between gap-4 px-2">
              {weeklyBreakdown.map((w) => {
                const heightPct = Math.max(12, Math.round((w.amount / maxWeeklySpend) * 100));
                return (
                  <div key={w.week} className="flex flex-1 flex-col items-center gap-2 h-full justify-end">
                    <span className="tabular-nums text-[10px] font-medium text-[#71717A] dark:text-[#A1A1AA]">
                      {formatCurrency(w.amount)}
                    </span>
                    <div className="flex w-full items-end justify-center h-24">
                      <div
                        style={{ height: `${heightPct}%` }}
                        className="w-full max-w-[44px] rounded-t-xl bg-[#18181B] transition-all duration-300 dark:bg-[#F5F2EB]"
                      />
                    </div>
                    <span className="text-[11px] font-medium text-[#71717A] dark:text-[#A1A1AA]">
                      {w.week}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </Card>
      </div>

      <Modal
        open={allTransactionsOpen}
        onClose={() => setAllTransactionsOpen(false)}
        title="All transactions"
        subtitle="Your complete transaction history, newest first."
        maxWidth="max-w-3xl"
      >
        {financeError && (
          <p role="alert" className="mb-3 text-xs text-red-600 dark:text-red-400">
            {financeError}
          </p>
        )}
        <div className="max-h-[65vh] divide-y divide-[#E5E0D8] overflow-y-auto dark:divide-[#2A2A2A]">
          {allTransactionsLoading ? (
            <p className="py-8 text-center text-sm text-[#71717A] dark:text-[#A1A1AA]">
              Loading transactions…
            </p>
          ) : allTransactions.length ? (
            allTransactions.map((tx) => (
              <div
                key={tx._id}
                className="flex items-center justify-between gap-3 py-3 first:pt-1"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-[#18181B] dark:text-[#F5F2EB]">
                    {tx.title}
                  </p>
                  <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA]">
                    {tx.date} · {tx.type === 'income' ? tx.incomeSlot || 'Income' : tx.category}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className={`tabular-nums text-sm font-semibold ${
                      tx.type === 'income'
                        ? 'text-green-600 dark:text-green-400'
                        : 'text-[#18181B] dark:text-[#F5F2EB]'
                    }`}
                  >
                    {tx.type === 'income' ? '+' : '−'}
                    {formatCurrency(tx.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => openEditTransaction(tx)}
                    aria-label={`Edit ${tx.title}`}
                    className="text-[#A1A1AA] transition hover:text-[#18181B] dark:hover:text-white"
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteTx(tx._id)}
                    aria-label={`Delete ${tx.title}`}
                    className="text-[#A1A1AA] transition hover:text-red-500"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))
          ) : (
            <p className="py-8 text-center text-sm text-[#71717A] dark:text-[#A1A1AA]">
              No transactions logged yet.
            </p>
          )}
        </div>
      </Modal>

      <Modal
        open={transactionModalOpen}
        onClose={() => setTransactionModalOpen(false)}
        title="Edit transaction"
      >
        <form onSubmit={handleUpdateTransaction} className="space-y-3">
          {financeError && (
            <p role="alert" className="text-xs text-red-600 dark:text-red-400">
              {financeError}
            </p>
          )}
          <div>
            <label className="mb-1 block text-xs font-medium text-[#71717A]">Description</label>
            <input
              type="text"
              value={transactionForm.title}
              onChange={(e) => setTransactionForm({ ...transactionForm, title: e.target.value })}
              className="w-full rounded-xl border border-[#E8E4DC] bg-[#FAF8F4] px-3 py-2 text-sm text-[#18181B] focus:border-[#18181B] focus:outline-none dark:border-[#2E2E2E] dark:bg-[#262626] dark:text-[#F5F2EB]"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#71717A]">Amount (₹)</label>
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={transactionForm.amount}
                onChange={(e) =>
                  setTransactionForm({ ...transactionForm, amount: e.target.value })
                }
                className="w-full rounded-xl border border-[#E8E4DC] bg-[#FAF8F4] px-3 py-2 text-sm text-[#18181B] focus:border-[#18181B] focus:outline-none dark:border-[#2E2E2E] dark:bg-[#262626] dark:text-[#F5F2EB]"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#71717A]">Date</label>
              <input
                type="date"
                value={transactionForm.date}
                onChange={(e) => setTransactionForm({ ...transactionForm, date: e.target.value })}
                className="w-full rounded-xl border border-[#E8E4DC] bg-[#FAF8F4] px-3 py-2 text-sm text-[#18181B] focus:border-[#18181B] focus:outline-none dark:border-[#2E2E2E] dark:bg-[#262626] dark:text-[#F5F2EB]"
                required
              />
            </div>
          </div>
          {editingTransaction?.type === 'income' ? (
            <div>
              <label className="mb-1 block text-xs font-medium text-[#71717A]">Income slot</label>
              <select
                value={transactionForm.incomeSlot}
                onChange={(e) =>
                  setTransactionForm({ ...transactionForm, incomeSlot: e.target.value })
                }
                className="w-full rounded-xl border border-[#E8E4DC] bg-[#FAF8F4] px-3 py-2 text-sm text-[#18181B] dark:border-[#2E2E2E] dark:bg-[#262626] dark:text-[#F5F2EB]"
              >
                <option value="Income 1">Income 1</option>
                <option value="Income 2">Income 2</option>
              </select>
            </div>
          ) : (
            <div>
              <label className="mb-1 block text-xs font-medium text-[#71717A]">Category</label>
              <select
                value={transactionForm.category}
                onChange={(e) =>
                  setTransactionForm({ ...transactionForm, category: e.target.value })
                }
                className="w-full rounded-xl border border-[#E8E4DC] bg-[#FAF8F4] px-3 py-2 text-sm text-[#18181B] dark:border-[#2E2E2E] dark:bg-[#262626] dark:text-[#F5F2EB]"
              >
                {EXPENSE_CATEGORIES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <PillButton
              onClick={() => setTransactionModalOpen(false)}
              className="px-4 py-1.5 text-xs"
            >
              Cancel
            </PillButton>
            <PillButton type="submit" variant="solid" className="px-4 py-1.5 text-xs">
              Save changes
            </PillButton>
          </div>
        </form>
      </Modal>

      {/* Add Bill Modal */}
      <Modal
        open={billModalOpen}
        onClose={() => {
          setBillModalOpen(false);
          setEditingBillId(null);
        }}
        title={editingBillId ? 'Edit monthly bill' : 'Add recurring bill'}
      >
        <form onSubmit={handleCreateBill} className="space-y-3">
          {financeError && (
            <p role="alert" className="text-xs text-red-600 dark:text-red-400">
              {financeError}
            </p>
          )}
          <div>
            <label className="mb-1 block text-xs font-medium text-[#71717A]">Bill title</label>
            <input
              type="text"
              placeholder="e.g. Water & trash"
              value={billForm.title}
              onChange={(e) => setBillForm({ ...billForm, title: e.target.value })}
              className="w-full rounded-xl border border-[#E8E4DC] bg-[#FAF8F4] px-3 py-2 text-sm text-[#18181B] focus:border-[#18181B] focus:outline-none dark:border-[#2E2E2E] dark:bg-[#262626] dark:text-[#F5F2EB]"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#71717A]">Amount (₹)</label>
              <input
                type="number"
                min="0.01"
                step="0.01"
                placeholder="85.00"
                value={billForm.amount}
                onChange={(e) => setBillForm({ ...billForm, amount: e.target.value })}
                className="w-full rounded-xl border border-[#E8E4DC] bg-[#FAF8F4] px-3 py-2 text-sm text-[#18181B] focus:border-[#18181B] focus:outline-none dark:border-[#2E2E2E] dark:bg-[#262626] dark:text-[#F5F2EB]"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#71717A]">Due day</label>
              <input
                type="number"
                min="1"
                max="31"
                value={billForm.dueDay}
                onChange={(e) => setBillForm({ ...billForm, dueDay: e.target.value })}
                className="w-full rounded-xl border border-[#E8E4DC] bg-[#FAF8F4] px-3 py-2 text-sm text-[#18181B] focus:border-[#18181B] focus:outline-none dark:border-[#2E2E2E] dark:bg-[#262626] dark:text-[#F5F2EB]"
                required
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#71717A]">Category</label>
            <select
              value={billForm.category}
              onChange={(e) => setBillForm({ ...billForm, category: e.target.value })}
              className="w-full rounded-xl border border-[#E8E4DC] bg-[#FAF8F4] px-3 py-2 text-sm text-[#18181B] focus:border-[#18181B] focus:outline-none dark:border-[#2E2E2E] dark:bg-[#262626] dark:text-[#F5F2EB]"
            >
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <PillButton
              onClick={() => {
                setBillModalOpen(false);
                setEditingBillId(null);
              }}
              className="px-4 py-1.5 text-xs"
            >
              Cancel
            </PillButton>
            <PillButton type="submit" variant="solid" className="px-4 py-1.5 text-xs">
              {editingBillId ? 'Save changes' : 'Add bill'}
            </PillButton>
          </div>
        </form>
      </Modal>

      {/* Category Budget Settings */}
      <Modal
        open={budgetModalOpen}
        onClose={() => setBudgetModalOpen(false)}
        title="Monthly category budgets"
        subtitle="Set optional spending limits. These targets are saved in this browser."
        maxWidth="max-w-xl"
      >
        <div className="max-h-[55vh] space-y-3 overflow-y-auto pr-1">
          {EXPENSE_CATEGORIES.map((budgetCategory) => (
            <label
              key={budgetCategory}
              className="grid grid-cols-2 items-center gap-3 text-sm text-[#52525B] dark:text-[#A1A1AA]"
            >
              <span>{budgetCategory}</span>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-[#71717A]">
                  ₹
                </span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="No limit"
                  value={budgetDraft[budgetCategory] ?? ''}
                  onChange={(event) => updateBudgetDraft(budgetCategory, event.target.value)}
                  className="w-full rounded-xl border border-[#E8E4DC] bg-[#FAF8F4] py-2 pl-7 pr-3 text-sm text-[#18181B] focus:border-[#18181B] focus:outline-none dark:border-[#2E2E2E] dark:bg-[#262626] dark:text-[#F5F2EB]"
                />
              </div>
            </label>
          ))}
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <PillButton onClick={() => setBudgetModalOpen(false)} className="px-4 py-1.5 text-xs">
            Cancel
          </PillButton>
          <PillButton onClick={saveCategoryBudgets} variant="solid" className="px-4 py-1.5 text-xs">
            Save budgets
          </PillButton>
        </div>
      </Modal>

      {/* Log Income Modal */}
      <Modal
        open={incomeModalOpen}
        onClose={() => setIncomeModalOpen(false)}
        title="Log income"
      >
        <form onSubmit={handleCreateIncome} className="space-y-3">
          {financeError && (
            <p role="alert" className="text-xs text-red-600 dark:text-red-400">
              {financeError}
            </p>
          )}
          <div>
            <label className="mb-1 block text-xs font-medium text-[#71717A]">Source</label>
            <input
              type="text"
              placeholder="e.g. Monthly paycheck"
              value={incomeForm.title}
              onChange={(e) => setIncomeForm({ ...incomeForm, title: e.target.value })}
              className="w-full rounded-xl border border-[#E8E4DC] bg-[#FAF8F4] px-3 py-2 text-sm text-[#18181B] focus:border-[#18181B] focus:outline-none dark:border-[#2E2E2E] dark:bg-[#262626] dark:text-[#F5F2EB]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#71717A]">Amount (₹)</label>
              <input
                type="number"
                step="0.01"
                placeholder="2500"
                value={incomeForm.amount}
                onChange={(e) => setIncomeForm({ ...incomeForm, amount: e.target.value })}
                className="w-full rounded-xl border border-[#E8E4DC] bg-[#FAF8F4] px-3 py-2 text-sm text-[#18181B] focus:border-[#18181B] focus:outline-none dark:border-[#2E2E2E] dark:bg-[#262626] dark:text-[#F5F2EB]"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#71717A]">Slot</label>
              <select
                value={incomeForm.incomeSlot}
                onChange={(e) => setIncomeForm({ ...incomeForm, incomeSlot: e.target.value })}
                className="w-full rounded-xl border border-[#E8E4DC] bg-[#FAF8F4] px-3 py-2 text-sm text-[#18181B] focus:border-[#18181B] focus:outline-none dark:border-[#2E2E2E] dark:bg-[#262626] dark:text-[#F5F2EB]"
              >
                <option value="Income 1">Income 1</option>
                <option value="Income 2">Income 2</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <PillButton onClick={() => setIncomeModalOpen(false)} className="px-4 py-1.5 text-xs">
              Cancel
            </PillButton>
            <PillButton type="submit" variant="solid" className="px-4 py-1.5 text-xs">
              Save income
            </PillButton>
          </div>
        </form>
      </Modal>
    </div>
  );
}
