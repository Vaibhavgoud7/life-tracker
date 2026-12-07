import Transaction from '../models/Transaction.js';
import Bill from '../models/Bill.js';

const getWeekBucket = (dateString) => {
  const day = parseInt(dateString.split('-')[2], 10);
  if (day <= 7) return 1;
  if (day <= 14) return 2;
  if (day <= 21) return 3;
  return 4;
};

export const getFinanceSummary = async (req, res, next) => {
  try {
    const month = req.query.month || new Date().toISOString().slice(0, 7);
    const week = req.query.week ? parseInt(req.query.week, 10) : null;

    const [allTransactions, bills] = await Promise.all([
      Transaction.find({ userId: req.user._id, date: { $regex: `^${month}` } }).sort({
        date: -1,
        createdAt: -1,
      }),
      Bill.find({ userId: req.user._id, monthKey: month }).sort({ dueDay: 1 }),
    ]);

    const filteredTransactions = week
      ? allTransactions.filter((tx) => getWeekBucket(tx.date) === week)
      : allTransactions;

    const incomeTransactions = allTransactions.filter((t) => t.type === 'income');
    const income1 = incomeTransactions
      .filter((t) => t.incomeSlot === 'Income 1')
      .reduce((acc, t) => acc + t.amount, 0);
    const income2 = incomeTransactions
      .filter((t) => t.incomeSlot === 'Income 2' || !t.incomeSlot)
      .reduce((acc, t) => acc + t.amount, 0);
    const totalIncome = income1 + income2;

    const expenseTransactions = filteredTransactions.filter((t) => t.type === 'expense');
    const spendingTotal = expenseTransactions.reduce((acc, t) => acc + t.amount, 0);

    const billsTotal = bills.reduce((acc, b) => acc + b.amount, 0);
    const billsPaidTotal = bills
      .filter((b) => b.isPaid)
      .reduce((acc, b) => acc + b.amount, 0);

    const effectiveBills = week
      ? bills
          .filter((b) => Math.min(4, Math.ceil(b.dueDay / 7)) === week)
          .reduce((acc, b) => acc + b.amount, 0)
      : billsTotal;

    const totalSpent = effectiveBills + spendingTotal;
    const remainingBalance = (week ? totalIncome / 4 : totalIncome) - totalSpent;

    // Category breakdown combining expenses + bills
    const categoryTotals = {};
    for (const tx of expenseTransactions) {
      categoryTotals[tx.category] = (categoryTotals[tx.category] || 0) + tx.amount;
    }
    const relevantBills = week
      ? bills.filter((b) => Math.min(4, Math.ceil(b.dueDay / 7)) === week)
      : bills;
    for (const bill of relevantBills) {
      categoryTotals[bill.category] = (categoryTotals[bill.category] || 0) + bill.amount;
    }

    const totalCategorySpend = Object.values(categoryTotals).reduce((a, b) => a + b, 0) || 1;
    const categoryBreakdown = Object.entries(categoryTotals)
      .map(([category, amount]) => ({
        category,
        amount: Math.round(amount * 100) / 100,
        percentage: Math.round((amount / totalCategorySpend) * 100),
      }))
      .sort((a, b) => b.amount - a.amount);

    // Weekly spending bar chart (Week 1 to Week 4 across full month)
    const weeklyMap = { 1: 0, 2: 0, 3: 0, 4: 0 };
    for (const tx of allTransactions.filter((t) => t.type === 'expense')) {
      const bucket = getWeekBucket(tx.date);
      weeklyMap[bucket] += tx.amount;
    }
    const weeklyBreakdown = [1, 2, 3, 4].map((w) => ({
      week: `Week ${w}`,
      weekNumber: w,
      amount: Math.round(weeklyMap[w] * 100) / 100,
    }));

    res.json({
      month,
      week,
      summary: {
        income1: Math.round(income1 * 100) / 100,
        income2: Math.round(income2 * 100) / 100,
        totalIncome: Math.round(totalIncome * 100) / 100,
        billsTotal: Math.round(effectiveBills * 100) / 100,
        billsPaidTotal: Math.round(billsPaidTotal * 100) / 100,
        spendingTotal: Math.round(spendingTotal * 100) / 100,
        totalSpent: Math.round(totalSpent * 100) / 100,
        remainingBalance: Math.round(remainingBalance * 100) / 100,
      },
      transactions: filteredTransactions,
      bills,
      categoryBreakdown,
      weeklyBreakdown,
    });
  } catch (err) {
    next(err);
  }
};

export const getTransactions = async (req, res, next) => {
  try {
    const transactions = await Transaction.find({ userId: req.user._id }).sort({
      date: -1,
      createdAt: -1,
    });
    res.json(transactions);
  } catch (err) {
    next(err);
  }
};

export const createTransaction = async (req, res, next) => {
  try {
    const { title, amount, category = 'Other', date, type = 'expense', incomeSlot = null } = req.body;
    const parsedAmount = Number(amount);
    if (!parsedAmount || parsedAmount <= 0) {
      return res.status(400).json({ message: 'Amount must be greater than 0' });
    }
    const tx = await Transaction.create({
      userId: req.user._id,
      title: title?.trim() || category,
      amount: parsedAmount,
      category: type === 'income' ? 'Income' : category,
      date: date || new Date().toISOString().slice(0, 10),
      type,
      incomeSlot: type === 'income' ? incomeSlot || 'Income 1' : null,
    });
    res.status(201).json(tx);
  } catch (err) {
    next(err);
  }
};

export const updateTransaction = async (req, res, next) => {
  try {
    const tx = await Transaction.findOne({ _id: req.params.id, userId: req.user._id });
    if (!tx) return res.status(404).json({ message: 'Transaction not found' });

    const { title, amount, category, date, incomeSlot } = req.body;
    if (amount !== undefined) {
      const parsedAmount = Number(amount);
      if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
        return res.status(400).json({ message: 'Amount must be greater than 0' });
      }
      tx.amount = parsedAmount;
    }
    if (title !== undefined) {
      if (typeof title !== 'string' || !title.trim()) {
        return res.status(400).json({ message: 'Transaction title is required' });
      }
      tx.title = title.trim();
    }
    if (date !== undefined) tx.date = date;
    if (tx.type === 'expense' && category !== undefined) tx.category = category;
    if (tx.type === 'income') {
      tx.category = 'Income';
      if (incomeSlot !== undefined) tx.incomeSlot = incomeSlot;
    }

    await tx.save();
    res.json(tx);
  } catch (err) {
    next(err);
  }
};

export const deleteTransaction = async (req, res, next) => {
  try {
    await Transaction.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
};

export const createBill = async (req, res, next) => {
  try {
    const { title, amount, category = 'Bills & subscriptions', dueDay = 1, monthKey } = req.body;
    if (!title?.trim() || Number(amount) <= 0) {
      return res.status(400).json({ message: 'Bill title and valid amount are required' });
    }
    const bill = await Bill.create({
      userId: req.user._id,
      title: title.trim(),
      amount: Number(amount),
      category,
      dueDay: Number(dueDay),
      monthKey: monthKey || new Date().toISOString().slice(0, 7),
      isPaid: false,
    });
    res.status(201).json(bill);
  } catch (err) {
    next(err);
  }
};

export const updateBill = async (req, res, next) => {
  try {
    const bill = await Bill.findOne({ _id: req.params.id, userId: req.user._id });
    if (!bill) return res.status(404).json({ message: 'Bill not found' });

    const { title, amount, category, dueDay } = req.body;
    if (title !== undefined) {
      if (typeof title !== 'string' || !title.trim()) {
        return res.status(400).json({ message: 'Bill title is required' });
      }
      bill.title = title.trim();
    }
    if (amount !== undefined) {
      const parsedAmount = Number(amount);
      if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
        return res.status(400).json({ message: 'Amount must be greater than 0' });
      }
      bill.amount = parsedAmount;
    }
    if (category !== undefined) bill.category = category;
    if (dueDay !== undefined) {
      const parsedDueDay = Number(dueDay);
      if (!Number.isInteger(parsedDueDay) || parsedDueDay < 1 || parsedDueDay > 31) {
        return res.status(400).json({ message: 'Due day must be between 1 and 31' });
      }
      bill.dueDay = parsedDueDay;
    }

    await bill.save();
    res.json(bill);
  } catch (err) {
    next(err);
  }
};

export const toggleBillPaid = async (req, res, next) => {
  try {
    const bill = await Bill.findOne({ _id: req.params.id, userId: req.user._id });
    if (!bill) return res.status(404).json({ message: 'Bill not found' });
    bill.isPaid = !bill.isPaid;
    await bill.save();
    res.json(bill);
  } catch (err) {
    next(err);
  }
};

