"use client";

import { useState, useEffect } from "react";
import axios from "axios";
import { useSession } from "next-auth/react";
import Spinner from "@/components/Spinner/Spinner";
import styles from "./changeClass.module.css";

const ChangeClass = () => {
  const { data: session } = useSession();

  const [levels, setLevels] = useState([]);
  const [variants, setVariants] = useState([]);

  const [academicYear, setAcademicYear] = useState("");
  const [selectedLevel, setSelectedLevel] = useState("");
  const [variant, setVariant] = useState("");

  const [nextLevel, setNextLevel] = useState("");
  const [nextVariant, setNextVariant] = useState("");

  const [students, setStudents] = useState([]);

  const [loading, setLoading] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [message, setMessage] = useState("");

  // FETCH SCHOOL LEVELS AND VARIANTS
  useEffect(() => {
    const fetchSchool = async () => {
      try {
        const { data } = await axios.get(`/api/school/${session.schoolId}`);

        const extractedLevels = [
          ...new Set(data.classes.map((cls) => cls.split("-")[0])),
        ];

        const extractedVariants = [
          ...new Set(
            data.classes.map((cls) => cls.split("-")[1] || "").filter(Boolean),
          ),
        ];

        setLevels(extractedLevels);
        setVariants(extractedVariants);
      } catch (err) {
        console.error("Error fetching school:", err);
        setMessage("Failed to load school data.");
      }
    };

    if (session?.schoolId) fetchSchool();
  }, [session?.schoolId]);

  // FETCH STUDENTS
  const fetchStudents = async () => {
    if (!academicYear || !selectedLevel) {
      setMessage("Please select academic year and current class.");
      return;
    }

    setLoading(true);
    setMessage("");
    setStudents([]);

    try {
      const encodedAcademicYear = encodeURIComponent(academicYear);
      const variantParam = encodeURIComponent(variant || "");

      const { data } = await axios.get(
        `/api/move_students/${session.schoolId}-${encodeURIComponent(
          selectedLevel,
        )}-${variantParam}-${encodedAcademicYear}`,
      );

      setStudents(data);

      setMessage(
        data.length > 0
          ? `${data.length} student(s) found in ${selectedLevel}${
              variant ? ` - ${variant}` : ""
            }.`
          : "No students found for the selected class.",
      );
    } catch (err) {
      console.error("Fetch students error:", err);
      setMessage("Error fetching students.");
    } finally {
      setLoading(false);
    }
  };

  // CHANGE CLASS
  const changeClass = async () => {
    if (!nextLevel) {
      setMessage("Please enter the new class.");
      return;
    }

    if (students.length === 0) {
      setMessage("No students available to update.");
      return;
    }

    if (selectedLevel === nextLevel && variant === nextVariant) {
      setMessage("The new class is the same as the current class.");
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to change ${students.length} student(s) from ${
        selectedLevel
      }${variant ? ` - ${variant}` : ""} to ${nextLevel}${
        nextVariant ? ` - ${nextVariant}` : ""
      }?`,
    );

    if (!confirmed) return;

    setUpdating(true);
    setMessage("");

    try {
      const body = {
        schoolId: session.schoolId,

        // Current class information
        level: selectedLevel,
        variant,
        academicYear,

        // New class information
        nextLevel,
        nextVariant,
      };

      const { data } = await axios.put("/api/change_class", body);

      setMessage(data.message || "Class changed successfully.");
      setStudents([]);
    } catch (err) {
      console.error("Change class error:", err);

      setMessage(
        err.response?.data?.error ||
          "An error occurred while changing the class.",
      );
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className={styles.container}>
      <h1 className={styles.title}>Change Student Class</h1>

      {/* CURRENT CLASS */}
      <div className={styles.filters}>
        <select
          value={academicYear}
          onChange={(e) => setAcademicYear(e.target.value)}
        >
          <option value="">Select Academic Year</option>
          <option value="2025/2026">2025/2026</option>
          <option value="2026/2027">2026/2027</option>
        </select>

        <select
          value={selectedLevel}
          onChange={(e) => {
            setSelectedLevel(e.target.value);
            setVariant("");
            setStudents([]);
          }}
        >
          <option value="">Select Current Class</option>

          {levels.map((lvl) => (
            <option key={lvl} value={lvl}>
              {lvl}
            </option>
          ))}
        </select>

        <select
          value={variant}
          onChange={(e) => {
            setVariant(e.target.value);
            setStudents([]);
          }}
        >
          <option value="">All / No Variant</option>

          {variants.map((v) => (
            <option key={v} value={v}>
              {v}
            </option>
          ))}
        </select>

        <button onClick={fetchStudents} disabled={loading || updating}>
          {loading ? "Loading..." : "Get Students"}
        </button>
      </div>

      {message && <p className={styles.message}>{message}</p>}

      {/* STUDENT LIST */}
      {loading ? (
        <div className={styles.loading}>
          <Spinner /> Fetching students...
        </div>
      ) : (
        students.length > 0 && (
          <div className={styles.list}>
            <h3>Students Found ({students.length})</h3>

            <ul>
              {students.map((student) => (
                <li key={student.id}>
                  {student.name} {student.surname} ({student.level}
                  {student.variant ? ` - ${student.variant}` : ""})
                </li>
              ))}
            </ul>
          </div>
        )
      )}

      {/* NEW CLASS */}
      {students.length > 0 && (
        <div className={styles.promoteSection}>
          <h3>New Class Details</h3>

          <div className={styles.nextSelectors}>
            <input
              type="text"
              value={nextLevel}
              onChange={(e) => setNextLevel(e.target.value)}
              placeholder="Enter new class (e.g. JSS1)"
            />

            <input
              type="text"
              value={nextVariant}
              onChange={(e) => setNextVariant(e.target.value)}
              placeholder="Enter new variant (optional)"
            />

            <button
              className={styles.promoteBtn}
              onClick={changeClass}
              disabled={updating || loading}
            >
              {updating ? "Updating..." : "Change Class"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ChangeClass;
