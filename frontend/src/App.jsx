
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
    let isMounted = true;

    const initializeApp = async () => {
      try {
        const currentUser = await getCurrentUser();

        if (!isMounted) return;

        setUser(currentUser);

        if (currentUser) {
          try {
            const result = await getResume();

            if (isMounted) {
              dispatch(setResume(result?.data));
            }
          } catch (error) {
            console.error("Get Resume Error:", error);
          }
        }
      } catch (error) {
        if (isMounted) {
          setUser(null);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    initializeApp();

    return () => {
      isMounted = false;
    };
  }, [dispatch]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-white gap-4">
        <div className="w-10 h-10 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin" />
        <p className="text-sm text-gray-500 font-medium">
          Preparing your InterviewOS...
        </p>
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

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
