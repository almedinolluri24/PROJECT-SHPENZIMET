import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import DashboardScreen from "./screens/DashboardScreen";
import ReportsScreen from "./screens/ReportsScreen";
import IncomesScreen from "./screens/IncomesScreen";
import ExpensesScreen from "./screens/ExpensesScreen";
import CategoriesScreen from "./screens/CategoriesScreen";
import SettingsScreen from "./screens/SettingsScreen";

const API_URL = Platform.OS === 'android' ? 'http://10.0.2.2:5000' : 'http://192.168.0.107:5000';

const DEFAULT_CATEGORIES = [
  "Ushqim",
  "Transport",
  "Fatura",
  "Arsim",
  "Shëndet",
  "Argëtim",
  "Të tjera",
];

const emptyForm = {
  amount: "",
  description: "",
  category: DEFAULT_CATEGORIES[0],
  date: new Date().toISOString().slice(0, 10),
};

export default function App() {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [authMode, setAuthMode] = useState("login");
  const [authForm, setAuthForm] = useState({ name: "", email: "", password: "" });
  const [activeTab, setActiveTab] = useState("dashboard");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [incomes, setIncomes] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [report, setReport] = useState(null);
  const [incomeForm, setIncomeForm] = useState(emptyForm);
  const [expenseForm, setExpenseForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);

  const request = async (path, options = {}) => {
    let response;
    try {
      response = await fetch(`${API_URL}${path}`, {
        ...options,
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(options.headers || {}),
        },
      });
    } catch (_) {
      throw new Error("Nuk po lidhet me serverin. Kontrollo qe Flask eshte i hapur dhe IP-ja eshte e sakte.");
    }
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.error || "Kërkesa dështoi.");
    }
    return data;
  };

  const loadData = async () => {
    if (!token) return;
    setLoading(true);
    setMessage("");
    try {
      const [incomeData, expenseData, categoryData, reportData] = await Promise.all([
        request("/api/incomes"),
        request("/api/expenses"),
        request("/api/categories"),
        request("/api/reports/monthly"),
      ]);
      setIncomes(incomeData.incomes || []);
      setExpenses(expenseData.expenses || []);
      setCategories((categoryData.categories || DEFAULT_CATEGORIES).map((item) => item.name || item));
      setReport(reportData);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [token]);

  const totals = useMemo(() => {
    const incomeTotal = incomes.reduce((sum, item) => sum + Number(item.amount || 0), 0);
    const expenseTotal = expenses.reduce((sum, item) => sum + Number(item.amount || 0), 0);
    return {
      incomeTotal,
      expenseTotal,
      balance: incomeTotal - expenseTotal,
    };
  }, [incomes, expenses]);

  const submitAuth = async () => {
    setLoading(true);
    setMessage("");
    try {
      const path = authMode === "login" ? "/api/login" : "/api/register";
      const data = await request(path, {
        method: "POST",
        body: JSON.stringify(authForm),
      });
      setToken(data.token);
      setUser(data.user);
      setAuthForm({ name: "", email: "", password: "" });
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      if (token) await request("/api/logout", { method: "POST" });
    } catch (_) {
      // Local logout should still work if the server is unreachable.
    }
    setToken(null);
    setUser(null);
    setIncomes([]);
    setExpenses([]);
    setReport(null);
  };

  const saveTransaction = async (type) => {
    const isIncome = type === "income";
    const form = isIncome ? incomeForm : expenseForm;
    const resource = isIncome ? "incomes" : "expenses";

    if (!form.amount || Number(form.amount) <= 0) {
      Alert.alert("Shuma mungon", "Vendos një shumë më të madhe se 0.");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        amount: Number(form.amount),
        description: form.description,
        date: form.date,
        ...(isIncome ? {} : { category: form.category }),
      };
      const isEditing = editing?.type === type;
      await request(`/api/${resource}${isEditing ? `/${editing.id}` : ""}`, {
        method: isEditing ? "PUT" : "POST",
        body: JSON.stringify(payload),
      });
      if (isIncome) setIncomeForm(emptyForm);
      else setExpenseForm(emptyForm);
      setEditing(null);
      await loadData();
    } catch (error) {
      Alert.alert("Gabim", error.message);
    } finally {
      setLoading(false);
    }
  };

  const deleteTransaction = async (type, id) => {
    const resource = type === "income" ? "incomes" : "expenses";
    setLoading(true);
    try {
      await request(`/api/${resource}/${id}`, { method: "DELETE" });
      await loadData();
    } catch (error) {
      Alert.alert("Gabim", error.message);
    } finally {
      setLoading(false);
    }
  };

  const startEdit = (type, item) => {
    setEditing({ type, id: item.id });
    const nextForm = {
      amount: String(item.amount),
      description: item.description || "",
      category: item.category || categories[0],
      date: item.date,
    };
    if (type === "income") {
      setIncomeForm(nextForm);
      setActiveTab("incomes");
    } else {
      setExpenseForm(nextForm);
      setActiveTab("expenses");
    }
  };

  if (!token) {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" />
        <View style={styles.authWrap}>
          <Text style={styles.logo}>Shpenzimet</Text>
          <Text style={styles.subtitle}>Menaxho të ardhurat, shpenzimet dhe raportet mujore.</Text>

          <View style={styles.switchRow}>
            <Pressable
              style={[styles.switchButton, authMode === "login" && styles.switchActive]}
              onPress={() => setAuthMode("login")}
            >
              <Text style={[styles.switchText, authMode === "login" && styles.switchTextActive]}>Login</Text>
            </Pressable>
            <Pressable
              style={[styles.switchButton, authMode === "register" && styles.switchActive]}
              onPress={() => setAuthMode("register")}
            >
              <Text style={[styles.switchText, authMode === "register" && styles.switchTextActive]}>
                Regjistrim
              </Text>
            </Pressable>
          </View>

          {authMode === "register" && (
            <TextInput
              style={styles.input}
              placeholder="Emri"
              value={authForm.name}
              onChangeText={(name) => setAuthForm((form) => ({ ...form, name }))}
            />
          )}
          <TextInput
            style={styles.input}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="Email"
            value={authForm.email}
            onChangeText={(email) => setAuthForm((form) => ({ ...form, email }))}
          />
          <TextInput
            style={styles.input}
            placeholder="Fjalëkalimi"
            secureTextEntry
            value={authForm.password}
            onChangeText={(password) => setAuthForm((form) => ({ ...form, password }))}
          />
          {message ? <Text style={styles.error}>{message}</Text> : null}
          <Pressable style={styles.primaryButton} onPress={submitAuth} disabled={loading}>
            {loading ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.primaryText}>{authMode === "login" ? "Hyr" : "Krijo llogari"}</Text>
            )}
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Përshëndetje, {user?.name || "përdorues"}</Text>
          <Text style={styles.headerSub}>Bilanci aktual: {formatMoney(totals.balance)}</Text>
        </View>
        <Pressable style={styles.logoutButton} onPress={logout}>
          <Text style={styles.logoutText}>Logout</Text>
        </Pressable>
      </View>

      <View style={styles.tabs}>
        <Tab title="Dashboard" id="dashboard" activeTab={activeTab} setActiveTab={setActiveTab} />
        <Tab title="Raporte" id="reports" activeTab={activeTab} setActiveTab={setActiveTab} />
        <Tab title="Të ardhura" id="incomes" activeTab={activeTab} setActiveTab={setActiveTab} />
        <Tab title="Shpenzime" id="expenses" activeTab={activeTab} setActiveTab={setActiveTab} />
        <Tab title="Kategoritë" id="categories" activeTab={activeTab} setActiveTab={setActiveTab} />
        <Tab title="Cilësimet" id="settings" activeTab={activeTab} setActiveTab={setActiveTab} />
      </View>

      {message ? <Text style={styles.errorInline}>{message}</Text> : null}
      {loading && <ActivityIndicator style={styles.loader} color="#0f766e" />}

      {activeTab === "dashboard" && <DashboardScreen totals={totals} report={report} />}
      {activeTab === "reports" && <ReportsScreen report={report} />}
      {activeTab === "incomes" && (
        <IncomesScreen
          form={incomeForm}
          setForm={setIncomeForm}
          items={incomes}
          editing={editing}
          onSave={() => saveTransaction("income")}
          onCancel={() => {
            setEditing(null);
            setIncomeForm(emptyForm);
          }}
          onEdit={(item) => startEdit("income", item)}
          onDelete={(id) => deleteTransaction("income", id)}
        />
      )}
      {activeTab === "expenses" && (
        <ExpensesScreen
          form={expenseForm}
          setForm={setExpenseForm}
          items={expenses}
          categories={categories}
          editing={editing}
          onSave={() => saveTransaction("expense")}
          onCancel={() => {
            setEditing(null);
            setExpenseForm(emptyForm);
          }}
          onEdit={(item) => startEdit("expense", item)}
          onDelete={(id) => deleteTransaction("expense", id)}
        />
      )}
      {activeTab === "categories" && <CategoriesScreen categories={categories} />}
      {activeTab === "settings" && <SettingsScreen user={user} onLogout={logout} />}
    </SafeAreaView>
  );
}

function Tab({ title, id, activeTab, setActiveTab }) {
  const active = activeTab === id;
  return (
    <Pressable style={[styles.tab, active && styles.tabActive]} onPress={() => setActiveTab(id)}>
      <Text style={[styles.tabText, active && styles.tabTextActive]}>{title}</Text>
    </Pressable>
  );
}

function SummaryCard({ label, value, color }) {
  return (
    <View style={styles.summaryCard}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={[styles.summaryValue, { color }]}>{value}</Text>
    </View>
  );
}

function CategoryBar({ item, max }) {
  const width = `${Math.max(8, (Number(item.total) / max) * 100)}%`;
  return (
    <View style={styles.barWrap}>
      <View style={styles.barHeader}>
        <Text style={styles.barLabel}>{item.category}</Text>
        <Text style={styles.barValue}>{formatMoney(item.total)}</Text>
      </View>
      <View style={styles.barTrack}>
        <View style={[styles.barFill, { width }]} />
      </View>
    </View>
  );
}

function formatMoney(value) {
  return `${Number(value || 0).toFixed(2)} €`;
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: "#f7faf9",
  },
  authWrap: {
    flex: 1,
    justifyContent: "center",
    padding: 22,
  },
  logo: {
    fontSize: 34,
    fontWeight: "800",
    color: "#0f172a",
  },
  subtitle: {
    marginTop: 8,
    marginBottom: 26,
    color: "#475569",
    fontSize: 16,
    lineHeight: 23,
  },
  switchRow: {
    flexDirection: "row",
    backgroundColor: "#e2e8f0",
    borderRadius: 8,
    padding: 4,
    marginBottom: 16,
  },
  switchButton: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 6,
    alignItems: "center",
  },
  switchActive: {
    backgroundColor: "#ffffff",
  },
  switchText: {
    color: "#475569",
    fontWeight: "700",
  },
  switchTextActive: {
    color: "#0f766e",
  },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 8,
    backgroundColor: "#ffffff",
    paddingHorizontal: 14,
    marginBottom: 12,
    fontSize: 15,
    color: "#0f172a",
  },
  primaryButton: {
    minHeight: 48,
    borderRadius: 8,
    backgroundColor: "#0f766e",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  primaryText: {
    color: "#ffffff",
    fontWeight: "800",
    fontSize: 15,
  },
  secondaryButton: {
    minHeight: 48,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#94a3b8",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  secondaryText: {
    color: "#334155",
    fontWeight: "800",
  },
  error: {
    color: "#b91c1c",
    marginBottom: 12,
    fontWeight: "700",
  },
  errorInline: {
    color: "#b91c1c",
    paddingHorizontal: 18,
    paddingVertical: 8,
    fontWeight: "700",
  },
  header: {
    padding: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#ffffff",
    borderBottomWidth: 1,
    borderBottomColor: "#e2e8f0",
  },
  greeting: {
    color: "#0f172a",
    fontSize: 18,
    fontWeight: "800",
  },
  headerSub: {
    color: "#475569",
    marginTop: 3,
    fontWeight: "600",
  },
  logoutButton: {
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  logoutText: {
    color: "#334155",
    fontWeight: "800",
  },
  tabs: {
    flexDirection: "row",
    gap: 8,
    padding: 12,
    backgroundColor: "#ffffff",
  },
  tab: {
    flex: 1,
    borderRadius: 8,
    paddingVertical: 11,
    alignItems: "center",
    backgroundColor: "#edf2f7",
  },
  tabActive: {
    backgroundColor: "#0f766e",
  },
  tabText: {
    color: "#475569",
    fontWeight: "800",
    fontSize: 13,
  },
  tabTextActive: {
    color: "#ffffff",
  },
  loader: {
    marginTop: 10,
  },
  content: {
    padding: 16,
    paddingBottom: 36,
  },
  summaryGrid: {
    gap: 12,
  },
  summaryCard: {
    backgroundColor: "#ffffff",
    borderRadius: 8,
    padding: 16,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  summaryLabel: {
    color: "#64748b",
    fontWeight: "700",
  },
  summaryValue: {
    marginTop: 8,
    fontSize: 25,
    fontWeight: "900",
  },
  sectionTitle: {
    marginTop: 22,
    marginBottom: 12,
    fontSize: 18,
    color: "#0f172a",
    fontWeight: "900",
  },
  reportBox: {
    backgroundColor: "#ffffff",
    borderRadius: 8,
    padding: 16,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  reportLine: {
    color: "#334155",
    fontSize: 15,
    fontWeight: "700",
    marginBottom: 8,
  },
  formBox: {
    backgroundColor: "#ffffff",
    borderRadius: 8,
    padding: 14,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  categoryRow: {
    marginBottom: 12,
  },
  categoryChip: {
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginRight: 8,
    backgroundColor: "#ffffff",
  },
  categoryChipActive: {
    borderColor: "#0f766e",
    backgroundColor: "#ccfbf1",
  },
  categoryChipText: {
    color: "#475569",
    fontWeight: "800",
  },
  categoryChipTextActive: {
    color: "#0f766e",
  },
  actionRow: {
    flexDirection: "row",
    gap: 10,
  },
  transactionItem: {
    backgroundColor: "#ffffff",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    padding: 14,
    marginBottom: 10,
  },
  transactionMain: {
    marginBottom: 8,
  },
  transactionTitle: {
    color: "#0f172a",
    fontWeight: "900",
    fontSize: 16,
  },
  transactionMeta: {
    color: "#64748b",
    marginTop: 4,
    fontWeight: "600",
  },
  transactionAmount: {
    fontSize: 18,
    fontWeight: "900",
    marginBottom: 10,
  },
  incomeText: {
    color: "#047857",
  },
  expenseText: {
    color: "#b91c1c",
  },
  itemActions: {
    flexDirection: "row",
    gap: 8,
  },
  smallButton: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#cbd5e1",
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  smallButtonText: {
    color: "#334155",
    fontWeight: "800",
  },
  deleteButton: {
    borderColor: "#fecaca",
    backgroundColor: "#fef2f2",
  },
  deleteText: {
    color: "#b91c1c",
    fontWeight: "800",
  },
  empty: {
    color: "#64748b",
    fontWeight: "700",
    paddingVertical: 12,
  },
  barWrap: {
    marginBottom: 14,
  },
  barHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 7,
  },
  barLabel: {
    color: "#334155",
    fontWeight: "800",
  },
  barValue: {
    color: "#475569",
    fontWeight: "800",
  },
  barTrack: {
    height: 12,
    backgroundColor: "#e2e8f0",
    borderRadius: 8,
    overflow: "hidden",
  },
  barFill: {
    height: "100%",
    backgroundColor: "#14b8a6",
    borderRadius: 8,
  },
});
