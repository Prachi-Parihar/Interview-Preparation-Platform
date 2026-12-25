import React, { useState, useEffect } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { useDispatch } from "react-redux";

import Home from "./pages/Home.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Scorer from "./pages/Scorer.jsx";
import ResumeBuilder from "./pages/ResumeBuilder.jsx";
import InterviewStart from "./pages/InterviewStart.jsx";
import InterviewPage from "./pages/InterviewPage.jsx";
import InterviewReport from "./pages/InterviewReport.jsx";
import Roadmap from "./pages/Roadmap.jsx";

import { getCurrentUser } from "./apis/userApi.js";
import { getResume } from "./apis/resumeApi.js";
import { setResume } from "./redux/resumeSlice.js";

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const dispatch = useDispatch();

  useEffect(() => {
    const getUser = async () => {
      try {
        const data = await getCurrentUser();
        setUser(data?.user || null);
      } catch (error) {
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    getUser();
  }, []);

  useEffect(() => {
    if (!user) return;

    const getResumeData = async () => {
      try {
        const result = await getResume();
        dispatch(setResume(result?.data));
      } catch (error) {
        console.error("Get Resume Error:", error);
      }
    };

    getResumeData();
  }, [user, dispatch]);

  if (loading) {
    return (
      <div className="fixed top-0 left-0 w-full z-[9999]">
        <div className="h-1 bg-black animate-pulse w-full" />
      </div>
    );
  }

  return (
    <Routes>
      <Route
        path="/"
        element={
          user ? (
            <Navigate to="/dashboard" replace />
          ) : (
            <Home setUser={setUser} />
          )
        }
      />

      <Route
        path="/dashboard"
        element={
          user ? <Dashboard user={user} setUser={setUser} /> : <Navigate to="/" replace />
        }
      />

      <Route
        path="/scorer"
        element={
          user ? <Scorer user={user} setUser={setUser} /> : <Navigate to="/" replace />
        }
      />

      <Route
        path="/resume"
        element={
          user ? <ResumeBuilder user={user} setUser={setUser} /> : <Navigate to="/" replace />
        }
      />

      <Route
        path="/interview"
        element={
          user ? <InterviewStart user={user} setUser={setUser} /> : <Navigate to="/" replace />
        }
      />

      <Route
        path="/interview/:id"
        element={
          user ? <InterviewPage user={user} setUser={setUser} /> : <Navigate to="/" replace />
        }
      />

      <Route
        path="/interview/:id/report"
        element={
          user ? <InterviewReport user={user} setUser={setUser} /> : <Navigate to="/" replace />
        }
      />

      <Route
        path="/roadmap"
        element={
          user ? <Roadmap user={user} setUser={setUser} /> : <Navigate to="/" replace />
        }
      />
    </Routes>
  );
}

export default App;