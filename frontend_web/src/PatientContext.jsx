import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { getUsers } from "./api.js";

const PatientContext = createContext(null);
const STORAGE_KEY = "hab_patient_id";

export function PatientProvider({ children }) {
  const [users, setUsers] = useState([]);
  const [patientId, setPatientId] = useState(() => {
    return Number(localStorage.getItem(STORAGE_KEY)) || null;
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    getUsers()
      .then((payload) => {
        if (cancelled) return;
        const list = payload.data || [];
        setUsers(list);
        setPatientId((current) => {
          if (current && list.some((user) => user.id === current)) {
            return current;
          }
          return list[0]?.id ?? null;
        });
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (patientId) {
      localStorage.setItem(STORAGE_KEY, String(patientId));
    }
  }, [patientId]);

  const patient = useMemo(
    () => users.find((user) => user.id === patientId) || null,
    [users, patientId]
  );

  const value = {
    users,
    patient,
    patientId,
    setPatientId,
    loading,
    error,
  };

  return (
    <PatientContext.Provider value={value}>{children}</PatientContext.Provider>
  );
}

export function usePatient() {
  const context = useContext(PatientContext);
  if (!context) {
    throw new Error("usePatient must be used inside PatientProvider");
  }
  return context;
}
