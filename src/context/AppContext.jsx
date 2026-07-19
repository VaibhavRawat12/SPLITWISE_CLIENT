import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from "react";
import api, { extractErrorMessage } from "../lib/axios.js";

// ── Backend response shape → frontend shape ───────────────────────────────
// The backend (Mongoose) returns `_id`; every component in this app was
// written expecting `id`. These small mappers live right next to the calls
// that use them, instead of in a separate api/ folder.
function mapUser(u) {
  return { id: u._id || u.id, name: u.name, email: u.email, createdAt: u.createdAt };
}
function mapGroup(g) {
  return { id: g._id, name: g.name, emoji: g.emoji, members: g.members, createdAt: g.createdAt };
}
function mapExpense(e) {
  return {
    id: e._id,
    groupId: e.groupId,
    description: e.description,
    amount: e.amount,
    category: e.category,
    paidBy: e.paidBy,
    splitAmong: e.splitAmong,
    createdAt: e.createdAt,
  };
}
function mapSettlement(s) {
  return {
    id: s._id,
    groupId: s.groupId,
    from: s.from,
    to: s.to,
    amount: s.amount,
    note: s.note,
    createdAt: s.createdAt,
  };
}

const AppContext = createContext(null);
export function useApp() { return useContext(AppContext); }

function loadUser() {
  try { const raw = localStorage.getItem("se_user"); return raw ? JSON.parse(raw) : null; }
  catch { return null; }
}

export function AppProvider({ children }) {
  // ── Auth state ────────────────────────────────────────────────────────
  // `user` is restored from localStorage immediately so the UI doesn't
  // flash unauthenticated, but `authLoading` stays true until we've
  // confirmed the stored token is still valid with the backend.
  const [user,        setUser]        = useState(() => loadUser());
  const [authLoading, setAuthLoading] = useState(true);
  const [authError,   setAuthError]   = useState("");

  // ── App data (backend-driven) ──────────────────────────────────────────
  const [groups,        setGroups]        = useState([]);
  const [expenses,      setExpenses]      = useState([]);
  const [settlements,   setSettlements]   = useState([]);
  const [activeGroupId, setActiveGroupId] = useState("all");

  const [dataLoading, setDataLoading] = useState(false);
  const [dataError,   setDataError]   = useState("");

  const activeGroup = groups.find((g) => g.id === activeGroupId) || null;

  // Compute balances: payers split the credit equally among themselves,
  // each split member gets debited their equal share. Mirrors the backend's
  // Utils/balanceCalculator.js exactly.
  const balances = useMemo(() => {
    const b = {};
    expenses.forEach((exp) => {
      const payerShare = exp.amount / exp.paidBy.length;
      exp.paidBy.forEach((p) => { b[p] = (b[p] || 0) + payerShare; });

      const splitShare = exp.amount / exp.splitAmong.length;
      exp.splitAmong.forEach((m) => { b[m] = (b[m] || 0) - splitShare; });
    });
    settlements.forEach((s) => {
      b[s.from] = (b[s.from] || 0) + s.amount;
      b[s.to]   = (b[s.to]   || 0) - s.amount;
    });
    return b;
  }, [expenses, settlements]);

  // Pulls groups/expenses/settlements from the backend.
  // Called right after login/signup, and again on session restore.
  const refreshData = useCallback(async () => {
    setDataLoading(true);
    setDataError("");
    try {
      const [groupsRes, expensesRes, settlementsRes] = await Promise.all([
        api.get("/api/get/groups"),
        api.get("/api/get/expenses"),
        api.get("/api/get/settlements"),
      ]);
      setGroups((groupsRes.data.data || []).map(mapGroup));
      setExpenses((expensesRes.data.data || []).map(mapExpense));
      setSettlements((settlementsRes.data.data || []).map(mapSettlement));
    } catch (err) {
      setDataError(extractErrorMessage(err, "Couldn't load your data. Please refresh the page."));
    } finally {
      setDataLoading(false);
    }
  }, []);

  // On first mount: if a token is stored, verify it's still valid and
  // restore the session + data. If it's not (expired/invalid), log out.
  useEffect(() => {
    const token = localStorage.getItem("se_token");
    if (!token) {
      setAuthLoading(false);
      return;
    }

    (async () => {
      try {
        const { data } = await api.get("/api/me");
        const freshUser = mapUser(data.user);
        setUser(freshUser);
        localStorage.setItem("se_user", JSON.stringify(freshUser));
        await refreshData();
      } catch {
        localStorage.removeItem("se_token");
        localStorage.removeItem("se_user");
        setUser(null);
      } finally {
        setAuthLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // If the Axios interceptor sees a 401 anywhere in the app, log out client-side.
  useEffect(() => {
    function handleUnauthorized() {
      setUser(null);
      setGroups([]);
      setExpenses([]);
      setSettlements([]);
    }
    window.addEventListener("se:unauthorized", handleUnauthorized);
    return () => window.removeEventListener("se:unauthorized", handleUnauthorized);
  }, []);

  async function login(email, password) {
    setAuthError("");
    try {
      const { data } = await api.post("/api/login", { email, password });
      const loggedInUser = mapUser(data.user);
      localStorage.setItem("se_token", data.token);
      localStorage.setItem("se_user", JSON.stringify(loggedInUser));
      setUser(loggedInUser);
      await refreshData();
      return loggedInUser;
    } catch (err) {
      const msg = extractErrorMessage(err, "Couldn't log in. Please try again.");
      setAuthError(msg);
      throw new Error(msg);
    }
  }

  async function register(name, email, password) {
    setAuthError("");
    try {
      const { data } = await api.post("/api/signup", { name, email, password });
      const newUser = mapUser(data.user);
      localStorage.setItem("se_token", data.token);
      localStorage.setItem("se_user", JSON.stringify(newUser));
      setUser(newUser);
      await refreshData();
      return newUser;
    } catch (err) {
      const msg = extractErrorMessage(err, "Couldn't create your account. Please try again.");
      setAuthError(msg);
      throw new Error(msg);
    }
  }

  function logout() {
    localStorage.removeItem("se_token");
    localStorage.removeItem("se_user");
    setUser(null);
    setGroups([]);
    setExpenses([]);
    setSettlements([]);
    setActiveGroupId("all");
  }

  // ── Settings page ──────────────────────────────────────────────────────
  // Updates the user's display name. Keeps localStorage in sync so a
  // refresh doesn't briefly show the old name before /api/me resolves.
  async function updateProfile(name) {
    let updated;
    try {
      const { data } = await api.put("/api/update/profile", { name });
      updated = mapUser(data.user);
    } catch (err) {
      throw new Error(extractErrorMessage(err, "Couldn't update your profile. Please try again."));
    }
    setUser((prev) => {
      const next = { ...prev, ...updated };
      localStorage.setItem("se_user", JSON.stringify(next));
      return next;
    });
    return updated;
  }

  // Changes the password. Doesn't touch `user` state — nothing about the
  // profile itself changes, just the credential used to log in next time.
  async function changePassword(currentPassword, newPassword) {
    try {
      await api.put("/api/update/password", { currentPassword, newPassword });
    } catch (err) {
      throw new Error(extractErrorMessage(err, "Couldn't change your password. Please try again."));
    }
  }

  // Group creation IS wired to the backend — Groups.jsx is integrated.
  async function createGroup(payload) {
    let created;
    try {
      const { data } = await api.post("/api/post/group", payload);
      created = mapGroup(data.data);
    } catch (err) {
      throw new Error(extractErrorMessage(err, "Couldn't create this group. Please try again."));
    }
    setGroups((prev) => [...prev, created]);
    return created;
  }

  // Updates a group's name/emoji/members. Patches the local `groups` array
  // in place — no refetch, no page reload.
  async function editGroup(groupId, payload) {
    let updated;
    try {
      const { data } = await api.put(`/api/update/group/${groupId}`, payload);
      updated = mapGroup(data.data);
    } catch (err) {
      throw new Error(extractErrorMessage(err, "Couldn't update this group. Please try again."));
    }
    setGroups((prev) => prev.map((g) => (g.id === groupId ? updated : g)));
    return updated;
  }

  // Deletes a group. The backend also cascade-deletes that group's
  // expenses/settlements, so we mirror that locally too, and clear
  // activeGroupId if the deleted group was the one currently selected.
  async function deleteGroup(groupId) {
    try {
      await api.delete(`/api/delete/group/${groupId}`);
    } catch (err) {
      throw new Error(extractErrorMessage(err, "Couldn't delete this group. Please try again."));
    }
    setGroups((prev) => prev.filter((g) => g.id !== groupId));
    setExpenses((prev) => prev.filter((e) => e.groupId !== groupId));
    setSettlements((prev) => prev.filter((s) => s.groupId !== groupId));
    setActiveGroupId((prev) => (prev === groupId ? "all" : prev));
  }

  // Adding an expense IS wired to the backend — the "Add Expense" flow
  // lives entirely on the Dashboard.
  async function addExpense(payload) {
    let created;
    try {
      const { data } = await api.post("/api/post/expense", payload);
      created = mapExpense(data.data);
    } catch (err) {
      throw new Error(extractErrorMessage(err, "Couldn't save this expense. Please try again."));
    }
    setExpenses((prev) => [...prev, created]);
  }

  // Deleting an expense IS wired to the backend — History.jsx is integrated.
  async function deleteExpense(id) {
    try {
      await api.delete(`/api/delete/expense/${id}`);
    } catch (err) {
      throw new Error(extractErrorMessage(err, "Couldn't delete this expense. Please try again."));
    }
    setExpenses((prev) => prev.filter((e) => e.id !== id));
  }

  // Settlements ARE wired to the backend — Settle.jsx is integrated.
  // Balances recompute automatically (see the `balances` useMemo above,
  // which depends on `settlements`) as soon as this updates state.
  async function addSettlement(payload) {
    let created;
    try {
      const { data } = await api.post("/api/post/settlement", payload);
      created = mapSettlement(data.data);
    } catch (err) {
      throw new Error(extractErrorMessage(err, "Couldn't record this settlement. Please try again."));
    }
    setSettlements((prev) => [...prev, created]);
    return created;
  }

  const value = {
    user, authLoading, authError,
    groups, expenses, settlements, balances,
    activeGroupId, activeGroup,
    dataLoading, dataError, refreshData,
    login, register, logout, createGroup, editGroup, deleteGroup, addExpense, deleteExpense, addSettlement,
    setActiveGroupId,
    updateProfile, changePassword,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
